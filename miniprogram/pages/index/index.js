const { CHARS, CARS, PROBE_POOL, ALL_CHARS } = require('../../utils/data.js');
const L = require('../../utils/logic.js');
const S = require('../../utils/session.js');
const A = require('../../utils/audio.js');
const PICS = require('../../utils/picmap.js');
const Review = require('../../utils/review.js');
const H = require('../../utils/haul.js');

const KEY = 'zg_v1';
const RUN_KEY = 'zg_run_v1';
const PER_LEARN_FLIP = [[true, 1900], [false, 1150], [true, 1900], [false, 0]];

function defaultStore() {
  return {
    known: [], done: [], unlocked: [], stars: 0, probed: false,
    mem: {},                                           // 记忆曲线：每个学过的字下次该问的时间
    today: { day: '', chars: [], stars: 0, reviewed: 0, haul: 0 },
    haulN: 0,                                          // 累计送出去的货
    haulLog: [],                                       // 最近送过的词（家长页/收工页要看）
    mute: false,                                       // 一键静音
  };
}

Page({
  data: {
    view: 'home',
    stars: 0,
    unlockedCount: 0,
    carTotal: CARS.length,
    showPic: false,
    pendingCar: null,
    pendingLeft: 0,
    canHaul: false,
    todayHaul: false,
    garage: [],
    parentRows: [],
    dayChars: [],
    probeOptions: [],
    probeIndex: 0,
    probeTotal: 0,
    probeDots: [],
    learn: null,
    quiz: null,
    fixedCar: null,
    doneChars: [],
    doneStars: 0,
    doneMins: 1,
    haul: null,
    haulIndex: 0,
    haulDots: [0, 1, 2],
    haulTiles: [],
    haulSlots: [],
    haulGo: false,
    haulBad: false,
    haulFull: false,
    haulDone: [],
    mute: false,
    pct: 0,
    holding: false,
    card: null,
  },

  /* ---------------- 生命周期 ---------------- */
  onLoad() {
    const saved = wx.getStorageSync(KEY) || {};
    this.store = Object.assign(defaultStore(), saved);
    if (!this.store.today) this.store.today = { day: '', chars: [], stars: 0, haul: 0 };
    if (!(this.store.haulLog instanceof Array)) this.store.haulLog = [];
    if (typeof this.store.haulN !== 'number') this.store.haulN = 0;
    A.setMute(!!this.store.mute);
    // 老存档没有 mem：已经学过的字登记成"今天就该复习"，和网页版一致
    Review.migrate(this.store, (this.store.done || []).concat(this.store.known || []));
    this.rollDay();
    this.save();
    this.pending = null;
    this.goHome();
  },
  onUnload() { A.stop(); this.clearTimers(); },
  onHide() { A.stop(); },

  /* ---------------- 小工具 ---------------- */
  save() { try { wx.setStorageSync(KEY, this.store); } catch (e) {} },
  rollDay() {
    const d = new Date();
    const k = d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    if (this.store.today.day !== k) {
      this.store.today = { day: k, chars: [], stars: 0, reviewed: 0, haul: 0 };
      this.save();
    }
  },
  clearTimers() {
    (this.timers || []).forEach(clearTimeout);
    this.timers = [];
    this.clearParentHold();
  },
  clearParentHold() {
    if (this.parentTimer) { clearTimeout(this.parentTimer); this.parentTimer = null; }
  },
  after(ms, fn) {
    const t = setTimeout(fn, ms);
    this.timers = this.timers || [];
    this.timers.push(t);
    return t;
  },

  /* 有的字没有 emoji（比如"土"），改用打包的图片 */
  picOf(c) {
    const d = CHARS[c] || {};
    return { pic: d.emoji || '', img: d.emoji ? '' : (PICS[c] || '') };
  },

  /* 给 view 里的每个"字"补上图片信息，WXML 就不用做判断了 */
  decorate(v) {
    const out = Object.assign({}, v);
    if (v.kind === 'learn') {
      Object.assign(out, this.picOf(v.c));
      out.learn = Object.assign({}, v, this.picOf(v.c));
    }
    if (v.kind === 'quiz') {
      out.quiz = Object.assign({}, v, {
        options: v.options.map(o => Object.assign({}, o, this.picOf(o.c))),
      });
    }
    return out;
  },

  /* ---------------- effects ---------------- */
  runEffects(effects, done) {
    const q = (effects || []).slice();
    const next = () => {
      if (!q.length) { done && done(); return; }
      const e = q.shift();
      if (e.type === 'say') { A.play(e.clip, next); return; }
      if (e.type === 'sfx') { A.buzz(e.name); next(); return; }
      if (e.type === 'star') {
        this.store.stars++; this.store.today.stars++; this.save();
        wx.showToast({ title: '⭐ 一次就认出来了', icon: 'none', duration: 1200 });
        next(); return;
      }
      if (e.type === 'demote') {
        const k = this.store.known.indexOf(e.c);
        if (k >= 0) this.store.known.splice(k, 1);
        this.save();
        wx.showToast({ title: '再学一次', icon: 'none', duration: 1200 });
        next(); return;
      }
      next();
    };
    next();
  },

  /* ---------------- 首页 / 车库 / 家长 ---------------- */
  goHome() {
    this.clearTimers();
    const p = this.loadRun();
    this.pending = p;
    const pc = p ? CARS.find(c => c.id === p.carId) : null;
    const left = p ? new Set(p.steps.slice(p.i).map(s => s.c)).size : 0;
    this.setData({
      view: 'home',
      stars: this.store.stars,
      unlockedCount: this.store.unlocked.length,
      carTotal: CARS.length,
      pendingCar: pc || null,
      pendingLeft: left,
      canHaul: H.canPlay(this.store),
      todayHaul: (this.store.today.haul || 0) > 0,
      mute: !!this.store.mute,
      pct: Math.round(this.store.unlocked.length / CARS.length * 100),
    });
  },

  /* 一键静音：小车开会出声，界面上不再"等声音"，关掉只是不出声 */
  onMute() {
    this.store.mute = !this.store.mute;
    A.setMute(this.store.mute);
    this.save();
    this.setData({ mute: this.store.mute });
    wx.showToast({ title: this.store.mute ? '声音关掉了' : '声音打开了', icon: 'none', duration: 1200 });
  },

  /* ---------------- 运货组词 ----------------
     和修车是两条线：修车问"这个字读什么"，送货问"两个字能不能凑成词"。
     词只用他见过（修好的车上出现过）的字，读音直接用那个字的离线录音。 */
  onHaul() {
    A.unlockAudio();
    this.rollDay();
    const r = H.newRound(this.store);
    if (!r) { wx.showToast({ title: '再修几辆车就能送货啦', icon: 'none' }); return; }
    this.haul = r;
    this.renderHaul();
  },

  renderHaul() {
    const r = this.haul;
    if (!r) { this.goHome(); return; }
    if (r.done) { this.showHaulDone(); return; }
    this.setData({
      view: 'haul',
      haulIndex: r.i,
      haulDots: r.words.map((_, i) => i),
      haulTiles: r.tiles.map(c => ({ c, picked: r.pick.indexOf(c) >= 0, hint: r.hinted && (c === r.word[0] || c === r.word[1]) })),
      haulSlots: [0, 1].map(k => ({ k, c: r.pick[k] || '' })),
      haulGo: false,
      haulBad: false,
      haulFull: r.pick.length >= 2,
    });
    if (r.i === 0) A.play('ui/start');
  },

  onHaulTile(e) {
    const r = this.haul;
    if (!r) return;
    const c = e.currentTarget.dataset.c;
    const res = H.pick(r, c);
    if (!res.ok) return;
    this.setData({
      haulTiles: r.tiles.map(x => ({ c: x, picked: r.pick.indexOf(x) >= 0, hint: r.hinted && (x === r.word[0] || x === r.word[1]) })),
      haulSlots: [0, 1].map(k => ({ k, c: r.pick[k] || '' })),
      haulFull: res.full,
    });
    if (res.full) this.after(90, () => this.haulSubmit());
  },

  haulSubmit() {
    const r = this.haul;
    if (!r) return;
    const res = H.submit(r);
    if (res.ok) {
      this.store.haulN = (this.store.haulN || 0) + 1;
      this.store.today.haul = (this.store.today.haul || 0) + 1;
      this.store.haulLog.push({ w: res.word, owner: res.owner, at: Date.now() });
      if (this.store.haulLog.length > 40) this.store.haulLog = this.store.haulLog.slice(-40);
      this.save();
      this.setData({ haulGo: true, haulBad: false });
      A.buzz('good');
      A.play(res.clip, () => this.after(500, () => {
        H.advance(this.haul);
        this.renderHaul();
      }));
      return;
    }
    /* 装错：车厢晃一下、货退回来，不扣分 */
    A.buzz('bad');
    this.setData({ haulBad: true });
    this.after(460, () => {
      H.clearPick(this.haul);
      this.renderHaul();
    });
  },

  onHaulSay() {
    const r = this.haul;
    if (!r || !r.word) return;
    const w = H.current(r);
    A.play('a/' + H.hex(w.a));
  },

  showHaulDone() {
    const r = this.haul;
    this.setData({
      view: 'hauldone',
      haulDone: (r ? r.words : []).map(w => ({ w: w.w, owner: w.owner })),
      canHaul: H.canPlay(this.store),
    });
    A.play('ui/done');
  },

  onHaulSayWord(e) {
    const owner = e.currentTarget.dataset.owner;
    if (owner) A.play('a/' + H.hex(owner));
  },

  onHaulAgain() { this.onHaul(); },

  onStart() {
    A.unlockAudio();
    this.rollDay();
    if (!this.store.probed) { this.startProbe(); return; }
    const p = this.pending || this.loadRun();
    if (p) { this.resumeRun(p); return; }
    this.startRun();
  },

  resumeRun(data) {
    const car = CARS.find(c => c.id === data.carId);
    if (!car) { this.startRun(); return; }
    const res = S.restore(car, data);
    this.session = res.s;
    this.renderSession(res);
  },

  onGarage() {
    // 59 辆车一坨铺下来没法看，按 车队 / 军工 / 远古动物 分段
    const groups = [
      { key: 'fleet', name: '车 队', cars: CARS.filter(c => !c.kind) },
      { key: 'army', name: '军 工', cars: CARS.filter(c => c.kind === 'army') },
      { key: 'dino', name: '远 古 动 物', cars: CARS.filter(c => c.kind === 'dino') },
    ].filter(g => g.cars.length);

    const garage = groups.map(g => {
      const cars = g.cars.map(c => ({
        id: c.id, name: c.name, emoji: c.emoji, pic: c.pic || '',
        got: this.store.unlocked.indexOf(c.id) >= 0,
        chars: c.chars,
      }));
      return {
        key: g.key, name: g.name, cars,
        gotCount: cars.filter(c => c.got).length,
      };
    });

    this.setData({ view: 'garage', garage });
    A.play('ui/garage');
  },

  /* 车库点开一辆车：只给"修好的"开车；坏车给孩子一句提示，不让他对着点不动的格子使劲 */
  onCarTap(e) {
    const id = e.currentTarget.dataset.id;
    const car = CARS.find(c => c.id === id);
    if (!car) return;
    if (this.store.unlocked.indexOf(id) < 0) {
      wx.showToast({ title: '这辆车还没修好 · 先修首页推荐的那几辆', icon: 'none', duration: 1600 });
      return;
    }
    const wd = L.wordForCar(car, (this.store.done || []).concat(this.store.known || []));
    this.setData({
      view: 'card',
      card: { id: car.id, name: car.name, emoji: car.emoji, pic: car.pic || '', chars: car.chars, word: wd ? wd.w : '' },
    });
  },

  onCardChar(e) {
    const c = e.currentTarget.dataset.c;
    if (c) A.play('a/' + S.hex(c));
  },

  onCardClose() { this.onGarage(); },

  onCardReplay() {
    const card = this.data.card;
    if (!card) { this.onGarage(); return; }
    this.startRun(card.id);
  },

  /* ---------------- 中途存档 ---------------- */
  saveRun() {
    if (!this.session) return;
    try { wx.setStorageSync(RUN_KEY, S.serialize(this.session)); } catch (e) {}
  },
  clearRun() { try { wx.removeStorageSync(RUN_KEY); } catch (e) {} },
  loadRun() {
    let d = null;
    try { d = wx.getStorageSync(RUN_KEY); } catch (e) {}
    return S.canResume(d, CARS, CHARS) ? d : null;
  },

  onParent() {
    const learned = ALL_CHARS.filter(c => this.store.done.indexOf(c) >= 0).length;
    const rows = [
      { k: '已认字', v: learned + ' / ' + ALL_CHARS.length },
      { k: '摸底判定已会', v: this.store.known.length + ' 个' },
      { k: '修好的车', v: this.store.unlocked.length + ' / ' + CARS.length },
      { k: '累计星星', v: String(this.store.stars) },
      { k: '今天学了', v: (this.store.today.chars || []).length + ' 字' },
      { k: '今天复习', v: (this.store.today.reviewed || 0) + ' 次' },
      { k: '等着复习', v: Review.dueCount(this.store) + ' 个字' },
      { k: '运货组词', v: (this.store.haulN || 0) + ' 件货送出去（今天 ' + (this.store.today.haul || 0) + ' 件）' },
      { k: '语音', v: A.ready() ? '离线语音包（' + A.count() + ' 条）' : '没找到语音文件' },
    ];
    this.setData({ view: 'parent', parentRows: rows });
  },

  onReset() {
    wx.showModal({
      title: '清空记录',
      content: '孩子认过的字和车库都会回到初始，确定吗？',
      success: (r) => {
        if (!r.confirm) return;
        this.store = defaultStore();
        this.save();
        this.goHome();
        wx.showToast({ title: '已清空', icon: 'none' });
      },
    });
  },

  /* ---------------- 摸底 ---------------- */
  startProbe() {
    const list = L.shuffle(PROBE_POOL.slice()).slice(0, 6);
    const res = S.startProbe(list);
    this.probe = res.p;
    this.showProbe(res);
  },

  showProbe(res) {
    const v = res.view;
    if (v.kind === 'probeDone') { this.startRun(); return; }
    this.setData({
      view: 'probe',
      probeOptions: v.options.map(o => Object.assign({}, o, this.picOf(o.c))),
      probeIndex: v.index,
      probeTotal: v.total,
      probeDots: new Array(v.total).fill(0).map((_, i) => i),
      probeLocked: v.locked,
    });
    this.runEffects(res.effects, () => {
      S.probeUnlock(this.probe);
      this.setData({ probeLocked: false });
    });
  },

  onProbeAnswer(e) {
    if (!this.probe) return;
    const r = S.probeAnswer(this.probe, e.currentTarget.dataset.c);
    if (!r.effects.length) return;   // 锁着或者已答
    this.setData({
      probeOptions: r.view.options.map(o => Object.assign({}, o, this.picOf(o.c))),
    });
    this.runEffects(r.effects, () => {
      if (r.correct) {
        const k = r.effects.filter(e => e.type === 'known')[0];
        if (k && this.store.known.indexOf(k.c) < 0) this.store.known.push(k.c);
        this.save();
        this.after(650, () => this.showProbe(S.probeNext(this.probe)));
      } else {
        this.after(1200, () => this.showProbe(S.probeNext(this.probe)));
      }
    });
  },

  /* ---------------- 一局 ---------------- */
  /* carId 给了就修那辆（车库详情卡里的"再修一遍"），不给就按顺序挑下一辆 */
  startRun(carId) {
    this.pending = null;
    this.clearRun();
    const car = (carId && CARS.find(c => c.id === carId)) || L.nextCar(CARS, this.store.unlocked);
    const isReplay = this.store.unlocked.indexOf(car.id) >= 0;
    // 开局先问几道到期的旧字：宁可少学一个新字，也让学过的字别忘了
    const warm = Review.plan(this.store, car.chars);
    const res = S.start(car, this.store.known, { isReplay, warm });
    this.session = res.s;
    this.runStartedAt = Date.now();
    this.renderSession(res);
  },

  renderSession(res) {
    const v = res.view;
    if (v.kind === 'fixed') { this.finishCar(v.car); return; }
    this.saveRun();

    if (v.kind === 'learn') {
      this.setData({ view: 'learn', learn: this.decorate(v).learn, showPic: false });
      this.startLearnFlip();
    } else {
      this.setData({ view: 'quiz', quiz: this.decorate(v).quiz });
    }

    this.runEffects(res.effects, () => {
      if (v.kind === 'quiz') {
        S.unlock(this.session);
        this.setData({ 'quiz.locked': false });
      }
    });
  },

  startLearnFlip() {
    this.clearTimers();
    let i = 0;
    const step = () => {
      if (i >= PER_LEARN_FLIP.length) { this.setData({ showPic: false }); return; }
      const pair = PER_LEARN_FLIP[i++];
      this.setData({ showPic: pair[0] });
      if (pair[1]) this.after(pair[1], step);
    };
    this.after(950, step);
  },

  onReplay() {
    if (!this.session) return;
    const st = S.step(this.session);
    if (!st) return;
    this.startLearnFlip();
    A.play(S.clipFor(st));
  },

  onLearned() {
    this.nextStep();
  },

  nextStep() {
    if (!this.session) return;
    this.clearTimers();
    const res = S.advance(this.session);
    this.renderSession(res);
  },

  onAnswer(e) {
    if (!this.session) return;
    const st = S.step(this.session);
    const firstTry = this.session.wrong === 0;
    const r = S.answer(this.session, e.currentTarget.dataset.c);
    if (r.reason) return;                       // 还锁着 / 已经答过
    this.setData({ quiz: this.decorate(r.view).quiz });
    this.runEffects(r.effects, () => {
      if (!r.ok) return;
      // 复习题答完，更新记忆曲线（答错不惩罚，只是把间隔退回去）
      if (st && st.t === 'rq') { Review.burst(this.store, st.c, firstTry); this.save(); }
      this.after(900, () => this.nextStep());
    });
  },

  /* ---------------- 修好 / 收工 ---------------- */
  finishCar(car) {
    if (this.store.unlocked.indexOf(car.id) < 0) this.store.unlocked.push(car.id);
    const fresh = car.chars.filter(c => this.store.known.indexOf(c) < 0);
    fresh.forEach(c => {
      if (this.store.done.indexOf(c) < 0) this.store.done.push(c);
      if (this.store.today.chars.indexOf(c) < 0) this.store.today.chars.push(c);
      Review.init(this.store, c);   // 第一次学会：明天再问它一次
    });
    this.save();
    this.clearRun();
    this.pending = null;
    this.setData({ view: 'fixed', fixedCar: car });
    A.play('ui/fixed');
  },

  onDrive() {
    const car = this.data.fixedCar;
    const chars = (car ? car.chars : []).map(c => ({ c, py: (CHARS[c] || {}).py || '' }));
    const mins = Math.max(1, Math.round((Date.now() - (this.runStartedAt || Date.now())) / 60000));
    this.setData({
      view: 'done',
      doneChars: chars,
      doneStars: this.store.today.stars,
      doneMins: mins,
      canHaul: H.canPlay(this.store),
      todayHaul: (this.store.today.haul || 0) > 0,
    });
    A.play('ui/done');
  },

  onSayChar(e) {
    A.play('a/' + S.hex(e.currentTarget.dataset.c));
  },

  onAgain() { this.startRun(); },

  onBack() { this.goHome(); },

  /* ---------------- 家长入口：按住 0.8 秒 ---------------- */
  onParentDown() {
    this.clearParentHold();
    this.setData({ holding: true });
    this.parentTimer = setTimeout(() => {
      this.parentTimer = null;
      this.setData({ holding: false });
      this.onParent();
    }, 800);
  },

  onParentUp() {
    if (!this.parentTimer) return;          // 已经进去了，或者这次是长按成功后的抬手
    this.clearParentHold();
    this.setData({ holding: false });
    wx.showToast({ title: '按住不放，才能进家长页', icon: 'none', duration: 1500 });
  },

  noop() {},
});
