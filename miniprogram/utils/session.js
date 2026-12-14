/* 一局游戏的状态机。故意不碰 wx.* —— 这样可以在 node 里直接测。
   页面只做三件事：把 view 渲染出来、把点击翻译成 action、把 effects 执行掉。

   effects 是副作用清单：
     {type:'say',  clip}     播放某段语音（念完之前不能点选项）
     {type:'sfx',  name}     音效 good / bad
     {type:'reveal', c}      把某个选项翻成"样子"
     {type:'wrong', c}       抖一下那个选项
     {type:'star', c}        这个字拿到星星
     {type:'demote', c}      这个字其实是蒙的，降级重教
*/

const { CHARS } = require('./data.js');
const L = require('./logic.js');

const HINT_AFTER = 2;   // 错几次才把答案亮出来

const hex = (c) => c.codePointAt(0).toString(16).padStart(4, '0');

function clipFor(step) {
  if (!step) return null;
  const c = step.c;
  // 每个字只录了一条"土，泥土"，讲字和听音都用它——声音一致，孩子更容易对上
  if (step.t === 'pic') return 'ui/pic';
  return 'a/' + hex(c);
}

function create(car, known, opts) {
  const o = opts || {};
  return {
    car,
    // opts.warm：开局先问的到期旧字（{t:'rq'}），由 review.plan() 算出来
    steps: (o.warm || []).concat(L.buildSteps(car, known)),
    i: 0,
    wrong: 0,
    hits: {},
    starred: {},
    demoted: {},
    isReplay: !!o.isReplay,
    locked: true,
    answered: false,
    picked: null,        // 已经翻出画面的字
    hinted: null,        // 被提示亮出来的字
    _opts: null,
    _optFor: -1,
  };
}

function step(s) { return s.steps[s.i] || null; }
function finished(s) { return s.i >= s.steps.length; }

/* 选项只在"换到新的一题"时才重排，避免孩子手指还没落下按钮就换位置了 */
function optionsFor(s) {
  if (s._optFor !== s.i || !s._opts) {
    s._opts = L.makeOptions(step(s).c);
    s._optFor = s.i;
  }
  return s._opts;
}

function view(s) {
  if (finished(s)) return { kind: 'fixed', car: s.car };

  const st = step(s);
  const d = CHARS[st.c];
  const parts = s.car.chars.map(c => ({ c, on: (s.hits[c] || 0) > 0 }));

  if (st.t === 'learn') {
    return {
      kind: 'learn', c: st.c, py: d.py, word: d.word,
      pic: d.emoji || '', anim: d.anim || 'pulse',
      car: s.car, parts,
    };
  }

  const isPic = st.t === 'pic';
  const opts = optionsFor(s).map(c => ({
    c,
    pic: CHARS[c].emoji || '',
    anim: CHARS[c].anim || 'pulse',
    reveal: s.picked === c || s.hinted === c,
    wrong: s.wrongFlash === c,
    hint: s.hinted === c,
  }));

  return {
    kind: 'quiz',
    mode: isPic ? 'pic' : 'listen',
    confirm: st.t === 'known',
    review: st.t === 'review' || st.t === 'rq',
    target: st.c,
    title: isPic ? '这个字是什么？'
         : st.t === 'known' ? '这个字你会吧'
         : (st.t === 'review' || st.t === 'rq') ? '还 记 得 吗'
         : '点一下你听到的字',
    sub: isPic ? '点出它的样子' : '听清楚再点，慢慢来',
    options: opts,
    locked: s.locked,
    answered: s.answered,
    car: s.car, parts,
  };
}

function enter(s) {
  s.locked = true;
  s.answered = false;
  s.wrong = 0;
  s.picked = null;
  s.hinted = null;
  s.wrongFlash = null;
  const clip = clipFor(step(s));
  return { view: view(s), effects: clip ? [{ type: 'say', clip }] : [] };
}

function start(car, known, opts) {
  const s = create(car, known, opts);
  return Object.assign({ s }, enter(s));
}

/* 语音念完了，选项可以点了 */
function unlock(s) {
  s.locked = false;
  return view(s);
}

function advance(s) {
  s.i++;
  return enter(s);
}

function answer(s, choice) {
  if (finished(s)) return { ok: false, reason: 'finished', effects: [], view: view(s) };
  if (s.locked) return { ok: false, reason: 'locked', effects: [], view: view(s) };
  if (s.answered) return { ok: false, reason: 'answered', effects: [], view: view(s) };

  const st = step(s);
  const target = st.c;

  if (choice === target) {
    s.answered = true;
    s.picked = target;
    const effects = [{ type: 'sfx', name: 'good' }, { type: 'reveal', c: target }];

    if (s.wrong === 0) {
      s.hits[target] = (s.hits[target] || 0) + 1;
      if (s.hits[target] >= 3 && !s.starred[target]) {
        s.starred[target] = true;
        effects.push({ type: 'star', c: target });
      }
    }
    return { ok: true, effects, view: view(s) };
  }

  // 答错：不惩罚，不自动跳题
  s.wrong++;
  s.wrongFlash = choice;
  const effects = [{ type: 'sfx', name: 'bad' }, { type: 'wrong', c: choice }];

  if (s.wrong >= HINT_AFTER) {
    s.hinted = target;
    if (st.t === 'known' && !s.demoted[target]) {
      // 摸底时蒙对的字：摘掉"已会"，就地补讲
      s.demoted[target] = true;
      s.steps.splice(s.i + 1, 0, { t: 'learn', c: target }, { t: 'pic', c: target });
      effects.push({ type: 'demote', c: target });
    }
    effects.push({ type: 'reveal', c: target });
    effects.push({ type: 'say', clip: 'a/' + hex(target) });   // 把这个字再念一遍
  } else {
    effects.push({ type: 'say', clip: clipFor(st) });
  }
  return { ok: false, effects, view: view(s) };
}

/* ---------------- 摸底 ---------------- */

function createProbe(list) {
  return { list, i: 0, locked: true, _opts: null, _optFor: -1, wrongFlash: null };
}

function probeView(p) {
  if (p.i >= p.list.length) return { kind: 'probeDone' };
  if (p._optFor !== p.i || !p._opts) {
    p._opts = L.makeOptions(p.list[p.i]);
    p._optFor = p.i;
    p.wrongFlash = null;
  }
  return {
    kind: 'probe',
    options: p._opts.map(c => ({ c, pic: CHARS[c].emoji || '', anim: CHARS[c].anim || 'pulse', hint: p.wrongFlash && p.wrongFlash !== c && p._reveal })),
    locked: p.locked,
    index: p.i,
    total: p.list.length,
  };
}

function probeEnter(p) {
  p.locked = true;
  return { view: probeView(p), effects: [{ type: 'say', clip: 'a/' + hex(p.list[p.i]) }] };
}

function startProbe(list) {
  const p = createProbe(list);
  return Object.assign({ p }, probeEnter(p));
}

function probeUnlock(p) { p.locked = false; return probeView(p); }

function probeAnswer(p, choice) {
  if (p.locked || p.i >= p.list.length) return { effects: [], view: probeView(p) };
  const target = p.list[p.i];
  if (choice === target) {
    // 注意：这里不推进，交给 probeNext()。两处都 i++ 会跳过一道题。
    return { correct: true, effects: [{ type: 'sfx', name: 'good' }, { type: 'known', c: target }, { type: 'say', clip: 'ui/again' }], view: probeView(p) };
  }
  p.wrongFlash = choice;
  return { correct: false, effects: [{ type: 'sfx', name: 'bad' }, { type: 'say', clip: 'a/' + hex(target) }], view: probeView(p) };
}

function probeNext(p) {
  p.i++;
  if (p.i >= p.list.length) return { view: probeView(p), effects: [] };
  return probeEnter(p);
}


/* ---------------- 中途存档 ----------------
   微信里小程序随时可能被系统回收，一局玩了八成丢了，孩子会闹。
   只存"修到哪了"，不存动画状态；回来时从当前这一步重新开始。 */

function serialize(s) {
  return {
    carId: s.car.id,
    i: s.i,
    steps: s.steps,
    hits: s.hits,
    starred: s.starred,
    demoted: s.demoted,
    isReplay: !!s.isReplay,
    at: Date.now(),
  };
}

/* 存档能不能用：车还在、字还在、进度在范围内 */
function canResume(data, cars, chars) {
  if (!data || typeof data !== 'object') return false;
  if (!Array.isArray(data.steps) || data.steps.length === 0) return false;
  if (!(data.i >= 0) || data.i >= data.steps.length) return false;
  if (!cars.some(c => c.id === data.carId)) return false;
  return data.steps.every(st => st && chars[st.c]);
}

function restore(car, data) {
  const s = create(car, [], { isReplay: !!data.isReplay });
  s.steps = data.steps;
  s.i = data.i;
  s.hits = data.hits || {};
  s.starred = data.starred || {};
  s.demoted = data.demoted || {};
  return Object.assign({ s }, enter(s));
}module.exports = {
  start, unlock, advance, answer, view, step, finished,
  serialize, canResume, restore,
  startProbe, probeUnlock, probeAnswer, probeNext, probeView,
  HINT_AFTER, clipFor, hex,
};
