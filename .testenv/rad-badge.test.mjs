// 偏旁拼字 + 荣誉徽章（网页版）：数据、存档迁移、发徽章、拼字交互与弹层队列。
// 在 .testenv 目录里用 Node 22+ 跑：node rad-badge.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';

const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const HTML = fs.readFileSync(path.join(HERE, '..', 'web', 'index.html'), 'utf8');
const SAVE_KEY = 'zishigongdi.save.v1';
const wait = ms => new Promise(r => setTimeout(r, ms));

let pass = 0, fail = 0;
const check = (name, cond, extra) => {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  → ' + extra : '')); }
};

function boot(save) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => { if (!/Not implemented: HTMLMediaElement/.test(e.message)) errors.push('jsdomError: ' + e.message); });
  vc.on('error', (...a) => errors.push('console.error: ' + a.join(' ')));
  const dom = new JSDOM(HTML, {
    runScripts: 'dangerously',
    url: 'http://localhost/',
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(window) {
      if (save) window.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
      let seed = /^u/.test(process.version) ? 987654 : 987654;
      window.Math.random = () => {
        seed = (seed * 1103515245 + 12345) % 2147483648;
        return seed / 2147483648;
      };
      window.matchMedia = () => ({ matches: false, addListener(){}, removeListener(){}, addEventListener(){}, removeEventListener(){} });
      window.SpeechSynthesisUtterance = function (text) { this.text = text; };
      window.speechSynthesis = {
        speaking: false, pending: false,
        getVoices: () => [{ lang: 'zh-CN', name: 'Test Chinese' }],
        speak(u) { setTimeout(() => u.onend && u.onend(), 4); },
        cancel() {},
      };
    },
  });
  const { window } = dom;
  const doc = window.document;
  return {
    dom, window, doc, errors,
    $: s => doc.querySelector(s),
    $$: s => Array.from(doc.querySelectorAll(s)),
    ev: code => window.eval(code),
    j: code => JSON.parse(window.eval('JSON.stringify(' + code + ')')),
  };
}

console.log('\n=== 1. 数据：题目、部件与门槛 ===');
{
  const t = boot(null);
  await wait(70);
  const badges = t.j('BADGES');
  const radicals = t.j('RADICALS');
  const tb = t.ev('RAD_TB');
  const chars = t.ev('Object.keys(CHARS)');
  check('三枚徽章，门槛 5 / 20 / 56', JSON.stringify(badges.map(b => b.need)) === '[5,20,56]' &&
    JSON.stringify(badges.map(b => b.id)) === '["engineer","crane","site"]', JSON.stringify(badges));
  check('偏旁拼字有 41 个目标字，且不重复', radicals.length === 41 && new Set(radicals.map(r => r.c)).size === 41, String(radicals.length));
  check('所有目标字都在现行字表里（64 车 × 3 字），不扩字表、不录新音', radicals.every(r => chars.includes(r.c)) &&
    t.ev('RADICALS.every(r => !!(CHARS[r.c] && CHARS[r.c].word))') &&
    t.ev('Object.keys(CHARS).length') === t.ev('CARS.length * 3') && t.ev('CARS.length') === 102,
    `字表 ${chars.length} / 车 ${t.ev('CARS.length')}`);
  check('每题两块不同零件，都是非空字符串', radicals.every(r => Array.isArray(r.parts) && r.parts.length === 2 &&
    r.parts.every(x => typeof x === 'string' && x.length > 0) && r.parts[0] !== r.parts[1]));
  const tbTargets = new Set(radicals.filter(r => tb.includes(r.c)).map(r => r.c));
  check('上下结构表 8 个字都有题，其余按左右结构', tb.length === 8 && tbTargets.size === 8 && [...tb].every(c => chars.includes(c)),
    tb + ' / ' + [...tbTargets].join(''));
  check('部件池去重，干扰项不会和正确答案撞车', t.ev('RAD_PARTS.length') === new Set(radicals.flatMap(r => r.parts)).size &&
    t.ev('RADICALS.every(r => shuffle(RAD_PARTS.filter(p => r.parts.indexOf(p) < 0)).length >= 2)'));
  check('运行期没有报错', t.errors.length === 0, t.errors.join('\n')); t.dom.window.close();
}

console.log('\n=== 2. 存档：旧存档只补徽章，不丢进度，不弹旧奖 ===');
{
  const old = { known:['一'], stars:9, done:['一'], unlocked:['num1','num2','num3','num4','num5'], plays:12,
    mem:{}, words:{}, voice:'auto', tone:'soft', mute:false, openAll:false, haulN:0, haulLog:[],
    pz:{pieces:12, done:3, streak:1}, today:{day:'',chars:[],stars:0,reviewed:0,haul:0} };
  const t = boot(old);
  await wait(90);
  const s = t.j('S');
  check('老存档保留原有进度', s.unlocked.length === 5 && s.stars === 9 && s.pz.done === 3 && s.plays === 12, JSON.stringify(s).slice(0, 200));
  check('旧存档达到 5 辆的自动补发小工程师，且不越级', JSON.stringify(s.badges) === '["engineer"]', JSON.stringify(s.badges));
  check('旧存档补齐 rad 默认，不凭空加次数', s.rad.done === 0 && s.rad.rounds === 0 && s.rad && s.rad.pieces === undefined);
  const saved = JSON.parse(t.window.localStorage.getItem(SAVE_KEY));
  check('补发结果立即写回存档', JSON.stringify(saved.badges) === '["engineer"]' && saved.rad.done === 0);
  check('启动补发静默：没有弹层也没有烟花', !t.$('.award-mask') && !t.$('.fw-layer'));
  check('临时字段不入库', !Object.keys(saved).some(k => k.startsWith('_')));

  const s55 = Object.assign({}, old, { unlocked: Array.from({ length: 55 }, (_, i) => 'x' + i), badges: ['engineer','crane'] });
  const t2 = boot(s55); await wait(70);
  check('55 辆不发第 56 辆徽章；旧的已领不重复发', JSON.stringify(t2.j('S.badges')) === '["engineer","crane"]');
  const s56 = Object.assign({}, old, { unlocked: Array.from({ length: 56 }, (_, i) => 'x' + i), badges: [] });
  const t3 = boot(s56); await wait(70);
  check('56 辆启动时三枚一起补发（老玩家不被漏掉）', JSON.stringify(t3.j('S.badges')) === '["engineer","crane","site"]' &&
    !t3.$('.award-mask'));
  t.dom.window.close(); t2.dom.window.close(); t3.dom.window.close();
}

console.log('\n=== 3. 家页入口 + 徽章墙 ===');
let main;
{
  const t = boot({ unlocked:['num1','num2','num3','num4'], badges:[], pz:{pieces:9,done:0,streak:0}, rad:{done:0,rounds:0} });
  main = t;
  await wait(75);
  check('首页有偏旁拼字入口和荣誉墙入口', t.ev('!!document.querySelector(\'[data-act="rad"]\')') &&
    t.ev('document.querySelector(\'[data-act="badges"]\').textContent').then ? false : t.$('[data-act="rad"]').textContent.includes('偏 旁 拼 字') &&
    t.$('[data-act="badges"]').textContent.includes('0/3'));
  t.$('[data-act="badges"]').click();
  await wait(50);
  check('荣誉墙展示三枚，未达成标还差多少', t.$$('.bcard').length === 3 && t.$$('.bcard.earned').length === 0 &&
    t.$('.badge-screen').textContent.includes('还差 1 辆') && t.$('.badge-screen').textContent.includes('还差 16 辆') &&
    t.$('.badge-screen').textContent.includes('还差 52 辆'), t.$('.badge-screen').textContent);
  t.$('[data-act="back"]').click();
  await wait(50);
  check('从荣誉墙返回首页', !!t.$('[data-act="rad"]') && !t.$('.badge-screen'));
}

console.log('\n=== 4. 完成第 5 辆：修好页上发徽章，只发一次 ===');
{
  const t = main;
  t.ev('S.unlocked = CARS.slice(0,4).map(c=>c.id); S.badges = []; S._run = {car:CARS[4], replayMode:false, word:null}; finishCar();');
  await wait(80);
  check('修好第 5 辆：解锁、存档、新徽章一次完成', t.j('S.unlocked.length') === 5 && JSON.stringify(t.j('S.badges')) === '["engineer"]' &&
    JSON.parse(t.window.localStorage.getItem(SAVE_KEY)).badges[0] === 'engineer');
  check('新徽章弹在修好页上层，一次一枚', !!t.$('.award-mask') && t.$('.award-card').textContent.includes('小工程师') &&
    t.$('.award-card').textContent.includes('已达成') && t.$('.award-card').classList.contains('site') === false);
  check('普通徽章不抢放烟花', !t.$('.fw-layer'));
  const awardBtn = t.$('[data-act="awardok"]');
  check('徽章弹层把焦点放到收下按钮', t.doc.activeElement === awardBtn);
  const tabKey = new t.window.KeyboardEvent('keydown', { key:'Tab', bubbles:true, cancelable:true });
  t.doc.dispatchEvent(tabKey);
  check('Tab 被留在徽章弹层，不会跑到背后页面', tabKey.defaultPrevented && t.doc.activeElement === awardBtn);
  t.$('[data-act="awardok"]').click();
  await wait(340);
  check('收下后弹层关闭，底下仍是修好页', !t.$('.award-mask') && !!t.$('[data-act="driveon"]') && !!t.$('#doneCar'));
  // 重玩老车（replayMode:true）不能再发一枚
  t.ev('S._run = {car:CARS[4], replayMode:true, word:null}; finishCar();');
  await wait(70);
  check('重玩已修好的车不会重复领徽章', t.j('S.badges.length') === 1 && !t.$('.award-mask'));
  t.ev('renderHome()'); await wait(50);
  check('首页徽章入口计数更新为 1/3', t.$('[data-act="badges"]').textContent.includes('1/3'), t.$('[data-act="badges"]').textContent);
  t.ev('renderBadges()'); await wait(50);
  check('徽章墙显示身份：1 已获得，下一枚吊车还差 15 辆', t.$$('.bcard.earned').length === 1 &&
    t.$('.badge-screen').textContent.includes('还差 15 辆') && t.$('.badge-screen').textContent.includes('下一枚'));
  t.$('[data-act="back"]').click(); await wait(40);
}

console.log('\n=== 5. 偏旁拼字：点选、放错不扣分、连错两次给提示、齐了合体 ===');
{
  const t = main;
  t.ev('S.rad = {done:0, rounds:0}; S._rad = null; radStart();');
  await wait(80);
  let R = t.j('S._rad');
  check('第一题「好」是左右结构，4 块零件、2 个空格', R.target === '好' && R.layout === 'lr' && R.tiles.length === 4 && R.placed.length === 2 &&
    t.$$('.rad-piece').length === 4 && t.$$('.rslot').length === 2 && t.$('.rad-board').classList.contains('lr'));
  check('空格左右位置标清楚', t.$$('.rslot .rpos').map(n => n.textContent).join('') === '左右');
  // 点选正确的左件，故意放错到右格
  t.$('#radTray .rad-piece[data-val="女"]').click(); await wait(20);
  check('点零件后出现选中态，空格有提示态', t.$('#radTray .rad-piece[data-val="女"]').classList.contains('sel') &&
    t.$$('.rslot.over').length === 2);
  t.$('#radBoard .rslot[data-val="1"]').click(); await wait(30);
  R = t.j('S._rad');
  check('放错只晃一下，不扣分不判错，零件还能继续试', R.placed.every(x => x === null) && R.miss === 1 && R.selected === '女' &&
    R.solved === false && t.$('#radHint').textContent.includes('还不对') && !t.$('.hintslot'));
  check('第一次错只提示，不提前亮答案', t.$$('.hintslot').length === 0 && t.$$('#radTray .hint').length === 0);
  t.$('#radBoard .rslot[data-val="1"]').click(); await wait(30);
  R = t.j('S._rad');
  check('连错两次才点亮正确的格子与零件', R.miss === 2 && t.$$('.hintslot').length === 1 &&
    t.$$('.hintslot')[0].dataset.val === '1' && t.$$('#radTray .hint').length === 1 &&
    t.$('#radTray .hint').dataset.val === '子' && t.$('#radHint').textContent.includes('「子」'), t.$('#radHint').textContent);
  // 改选正确的「子」放到右格
  t.$('#radTray .rad-piece[data-val="子"]').click(); await wait(15);
  t.$('#radBoard .rslot[data-val="1"]').click(); await wait(35);
  R = t.j('S._rad');
  check('放对后零件锁住，提示清掉，进度保留', R.placed[1] === '子' && R.miss === 0 &&
    t.$('#radTray .rad-piece[data-val="子"]').disabled && t.$$('.hintslot').length === 0 && !t.$('.hintslot'));
  check('放对后提示条恢复操作说明，不残留刚才的提示', t.$('#radHint').textContent ===
    '点一块零件，再点它该去的格子；也可以直接拖过去', t.$('#radHint').textContent);
  // 已放好的格子轻点可以把零件拿回来
  t.$('#radHint').textContent = '右边要放「子」，再看看好';   // 模拟提示仍停留在旧文案
  t.$('#radBoard .rslot[data-val="1"]').click(); await wait(25);
  R = t.j('S._rad');
  check('点已放好的格子可拿回来重新选', R.placed[1] === null && R.selected === '子' &&
    !t.$('#radTray .rad-piece[data-val="子"]').disabled);
  check('拿回零件时也同步清掉旧提示，恢复操作说明', t.$('#radHint').textContent ===
    '点一块零件，再点它该去的格子；也可以直接拖过去', t.$('#radHint').textContent);
  // 再放回右边，接着放左边
  t.$('#radBoard .rslot[data-val="1"]').click(); await wait(20);
  t.$('#radTray .rad-piece[data-val="女"]').click(); await wait(15);
  t.$('#radBoard .rslot[data-val="0"]').click(); await wait(60);
  check('两个都放对：立刻记一次拼对并存档', t.j('S.rad.done') === 1 && t.$('#radBoard').classList.contains('solved') &&
    JSON.parse(t.window.localStorage.getItem(SAVE_KEY)).rad.done === 1);
  check('合体瞬间板上出现目标字的结果层', !!t.$('.rad-result') && t.$('.rad-result').textContent === '好');
  await wait(1400);
  check('约 1.25 秒后进入拼对页，显示两件零件和目标字', !!t.$('.rad-screen .rad-done-grid') &&
    t.$('.rad-screen').textContent.includes('拼 对 啦') && t.$('.rad-done-card').textContent.includes('左：女') &&
    t.$('.rad-done-card').textContent.includes('右：子'));
}

console.log('\n=== 6. 再拼一个（左右→上下） + 指针拖动 ===');
{
  const t = main;
  t.$('[data-act="radnext"]').click(); await wait(80);
  let R = t.j('S._rad');
  check('再拼一个换到第二题「妈」，轮换而不是重复同一题', R.target === '妈' && R.layout === 'lr' && R.parts.join('') === '女马' &&
    t.j('S.rad.rounds') === 2);
  // JSDOM 没有 elementFromPoint / PointerEvent：用 MouseEvent 带 pointer 语义，指针下面由测试指定为目标格。
  let under = null;
  t.doc.elementFromPoint = () => under;
  const right = t.$('#radBoard .rslot[data-val="1"]');
  const piece = t.$('#radTray .rad-piece[data-val="马"]');
  const pe = (target, type, x, y, id = 1) => {
    const e = new t.window.MouseEvent(type, { bubbles:true, cancelable:true, clientX:x, clientY:y, button:0 });
    Object.defineProperty(e, 'pointerId', { value:id });
    return target.dispatchEvent(e);
  };
  pe(piece, 'pointerdown', 80, 390);
  pe(t.doc, 'pointermove', 92, 360);
  check('按住零件移动超过阈值才生成跟随手指的幽灵块', !!t.$('.rad-ghost') && t.$('.rad-ghost').textContent === '马' &&
    piece.classList.contains('dragging'));
  // 第一根手指还拖着「马」时，第二根手指也按住「女」并乱动/松手：不能抢走第一趟拖动。
  const leftPiece = t.$('#radTray .rad-piece[data-val="女"]');
  pe(leftPiece, 'pointerdown', 60, 390, 2);
  pe(t.doc, 'pointermove', 150, 210, 2);
  under = right;
  pe(t.doc, 'pointerup', 150, 210, 2);
  R = t.j('S._rad');
  check('多指同时按住不会顶替当前拖动、留下幽灵块或误放', t.$$('.rad-ghost').length === 1 &&
    t.$('.rad-ghost').textContent === '马' && piece.classList.contains('dragging') && !leftPiece.classList.contains('dragging') &&
    R.placed.every(x => x === null) && R.miss === 0 && !R.selected, JSON.stringify({placed:R.placed, miss:R.miss, selected:R.selected}));
  under = right;
  pe(t.doc, 'pointermove', 150, 210);
  check('拖到正确的空格上会高亮落点', right.classList.contains('over') && !t.$('#radBoard .rslot[data-val="0"]').classList.contains('over'));
  pe(t.doc, 'pointerup', 150, 210);
  await wait(25);
  R = t.j('S._rad');
  check('松手即放进格子，幽灵消失，拖完的那次 click 不重复处理', R.placed[1] === '马' && !t.$('.rad-ghost') &&
    !piece.classList.contains('dragging') && right.classList.contains('full') && !right.classList.contains('over'));
  await wait(100);
  // 第二块用普通点选放上：女 → 左格
  t.$('#radTray .rad-piece[data-val="女"]').click(); await wait(15);
  t.$('#radBoard .rslot[data-val="0"]').click(); await wait(1350);
  check('点选与拖动混用也能完成，拼对次数 +1', t.j('S.rad.done') === 2 && !!t.$('.rad-done-grid') &&
    t.$('.rad-done-card').textContent.includes('左：女'));
  // 上下结构题：自己走到第三题「早」
  t.$('[data-act="home"]').click(); await wait(30);
  t.ev('S.rad.rounds = 2; S._rad = null; radStart();'); await wait(80);
  R = t.j('S._rad');
  check('上下结构题用上下两个格子，标清上/下', R.target === '早' && R.layout === 'tb' && t.$('.rad-board').classList.contains('tb') &&
    t.$$('.rslot .rpos').map(n => n.textContent).join('') === '上下');
  const top = t.$('#radBoard .rslot[data-val="0"]');
  const topPiece = t.$('#radTray .rad-piece[data-val="日"]');
  // 拖动到一半时换页（例如另一根手指点“换一个字”）：幽灵块、拖动态和落点高亮都要收掉。
  pe(topPiece, 'pointerdown', 60, 380, 3); pe(t.doc, 'pointermove', 80, 300, 3);
  const hadGhost = !!t.$('.rad-ghost') && topPiece.classList.contains('dragging');
  t.$('[data-act="radskip"]').click(); await wait(40);
  check('拖动中途换字会收掉幽灵块、拖动态和落点高亮', hadGhost && !t.$('.rad-ghost') &&
    t.$$('.dragging').length === 0 && t.$$('.rslot.over').length === 0 && t.j('S._rad.target') === '古');
  t.ev('S.rad.rounds = 2; S._rad = null; radStart();'); await wait(80);
  R = t.j('S._rad');
  check('换字取消拖动后还能重新进入上下结构题', R.target === '早' && R.layout === 'tb' && R.placed.every(x => x === null));
  const topNow = t.$('#radBoard .rslot[data-val="0"]');
  // 拖到没有格子的地方松手：不算错、不扣分、零件仍在
  under = null;
  t.doc.elementFromPoint = () => under;
  const topAgain = t.$('#radTray .rad-piece[data-val="日"]');
  pe(topAgain, 'pointerdown', 60, 380); pe(t.doc, 'pointermove', 80, 300); pe(t.doc, 'pointerup', 80, 300);
  await wait(100);
  R = t.j('S._rad');
  check('拖到空白处松手：不判错、不扣分、不消耗零件', R.placed.every(x => x === null) && R.miss === 0 && !topAgain.disabled && !t.$('.rad-ghost'));
  // 把正确的「日」拖到上格
  under = topNow;
  pe(topAgain, 'pointerdown', 60, 380); pe(t.doc, 'pointermove', 70, 350); pe(t.doc, 'pointermove', 140, 220); pe(t.doc, 'pointerup', 140, 220);
  await wait(100);
  R = t.j('S._rad');
  check('上下结构的正确零件拖进上格也认', R.placed[0] === '日' && R.placed[1] === null);
  // 取消拖动（pointercancel）不应把任何东西放错
  const bottomPiece = t.$('#radTray .rad-piece[data-val="十"]');
  under = t.$('#radBoard .rslot[data-val="1"]');
  pe(bottomPiece, 'pointerdown', 70, 380); pe(t.doc, 'pointermove', 80, 350); pe(t.doc, 'pointercancel', 130, 240);
  await wait(100);
  R = t.j('S._rad');
  check('拖动被系统取消时安静还原，不判错', R.placed[1] === null && R.miss === 0 && !t.$('.rad-ghost') && !t.$('.dragging'));
  pe(bottomPiece, 'pointerdown', 70, 380); pe(t.doc, 'pointermove', 80, 350); pe(t.doc, 'pointermove', 130, 240); pe(t.doc, 'pointerup', 130, 240);
  await wait(1350);
  check('上下结构拼成也记一次，并展示上/下零件', t.j('S.rad.done') === 3 && !!t.$('.rad-done-grid') &&
    t.$('.rad-done-card').textContent.includes('上：日') && t.$('.rad-done-card').textContent.includes('下：十'));
}

console.log('\n=== 7. 第 56 辆：徽章弹层 + 完工烟花，换页即收 ===');
{
  const t = main;
  t.ev('S.unlocked = CARS.slice(0,55).map(c=>c.id); S.badges = ["engineer","crane"]; S._run = {car:CARS[55], replayMode:false, word:null}; finishCar();');
  await wait(90);
  check('修好第 56 辆新发工地完工，不重发之前两枚', JSON.stringify(t.j('S.badges')) === '["engineer","crane","site"]' &&
    t.$('.award-card.site').textContent.includes('工地完工') && t.$('.award-card').textContent.includes('完 工 大 喜'));
  check('完工弹层带烟花层，烟花不抢点击', !!t.$('.fw-layer') && t.$$('.fw-burst').length >= 1 &&
    t.$$('.fw-spark').length >= 24 && t.ev('getComputedStyle(document.querySelector(".fw-layer")).pointerEvents') === 'none');
  t.ev('renderHome()'); await wait(70);
  check('换页回首页：弹层、烟花层与计时器都被清掉', !t.$('.award-mask') && !t.$('.fw-layer') && t.ev('fwRun === null') &&
    !!t.$('[data-act="rad"]'));
  // 两枚同时排队时一次一枚：直接测 queue（例如后台补发以外的极端情况）
  t.ev('awardLater([BADGES[0], BADGES[1]]);'); await wait(80);
  check('队列里两枚同时到达时先弹第一枚', t.$$('.award-mask').length === 1 && t.$('.award-card').textContent.includes('小工程师'));
  t.$('[data-act="awardok"]').click(); await wait(340);
  check('收下第一枚才弹第二枚', t.$$('.award-mask').length === 1 && t.$('.award-card').textContent.includes('吊车徽章'));
  const secondBtn = t.$('[data-act="awardok"]');
  check('第二枚接上后焦点跟着进入新弹层', t.doc.activeElement === secondBtn);
  const escKey = new t.window.KeyboardEvent('keydown', { key:'Escape', bubbles:true, cancelable:true });
  t.doc.dispatchEvent(escKey); await wait(340);
  check('Escape 收下第二枚，两枚都收下后弹层消失', escKey.defaultPrevented && !t.$('.award-mask'));
  // 淡出 260ms 也是受保护的窗口：撤掉 .show 后仍要拦点击；排队的下一枚不能叠在渐隐层上。
  const returnHere = t.$('[data-act="rad"]'); returnHere.focus();
  t.ev('awardLater([BADGES[0], BADGES[1]]);'); await wait(80);
  t.$('[data-act="awardok"]').click();
  const closing = t.$('.award-mask');
  check('点收下后的淡出窗：.show 已撤，但遮罩仍在 DOM、带 closing，继续接收指针事件',
    !!closing && closing.classList.contains('closing') && !closing.classList.contains('show') &&
    t.ev('getComputedStyle(document.querySelector(".award-mask")).pointerEvents') === 'auto');
  t.ev('awardLater([BADGES[0]]);');
  check('淡出窗里又来一枚：不叠层，排在后面等旧层退完',
    t.$$('.award-mask').length === 1 && t.ev('awardQueue.length') === 2 && t.j('awardNow.closing') === true);
  await wait(220);
  check('淡出窗内仍不提前弹下一枚', t.$$('.award-mask').length === 1 &&
    t.ev('awardNow && awardNow.closing && awardNow.mask === document.querySelector(".award-mask") && awardQueue.length === 2'));
  await wait(100);
  const nextClosingBtn = t.$('[data-act="awardok"]');
  check('260ms 后旧层退完，第二枚接上且焦点在新层按钮', t.$$('.award-mask').length === 1 &&
    t.$('.award-card').textContent.includes('吊车徽章') && t.doc.activeElement === nextClosingBtn);
  nextClosingBtn.click(); await wait(340);
  check('淡出窗中追加的第三枚接着展示，不丢队列', t.$$('.award-mask').length === 1 &&
    t.$('.award-card').textContent.includes('小工程师') && t.$('.award-mask').classList.contains('show'));
  const thirdBtn = t.$('[data-act="awardok"]'); thirdBtn.click(); await wait(340);
  check('三枚全部收下后，焦点交回最初触发拼字入口，而不是 body',
    !t.$('.award-mask') && t.ev('awardQueue.length === 0 && awardNow === null') && t.doc.activeElement === returnHere);
  // 淡出中换页：取消计时器，不把旧队列/焦点带过页。
  t.ev('awardLater([BADGES[0], BADGES[1]]);'); await wait(80);
  t.$('[data-act="awardok"]').click();
  t.ev('renderHome()'); await wait(340);
  check('淡出中换页：旧计时器被取消，不补弹也不残留遮罩', !t.$('.award-mask') &&
    t.ev('awardQueue.length === 0 && awardNow === null'));
  check('全程无 jsdom 报错', t.errors.length === 0, t.errors.join('\n'));
}
console.log(`\n──────── 通过 ${pass}  失败 ${fail} ────────`);
if (main) main.dom.window.close();
process.exit(fail ? 1 : 0);

