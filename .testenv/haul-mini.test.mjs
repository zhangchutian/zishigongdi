// 小程序「运货组词」逻辑：不碰 wx.*，所以能像 session.js 一样在 node 里直接测
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const H = require('../miniprogram/utils/haul.js');
const L = require('../miniprogram/utils/logic.js');
const { CHARS, CARS, ALL_CHARS } = require('../miniprogram/utils/data.js');

let pass = 0, fail = 0;
const check = (n, c, e) => { if (c) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + (e ? '  → ' + e : '')); } };

/* 造一个"修过几辆车"的存档：done 里放这些车的零件 */
function storeOf(carIds, extra) {
  const chars = [];
  CARS.filter(c => carIds.indexOf(c.id) >= 0).forEach(c => c.chars.forEach(ch => { if (chars.indexOf(ch) < 0) chars.push(ch); }));
  return Object.assign({ done: chars, known: [], unlocked: carIds.slice() }, extra || {});
}

console.log('\n=== 1. 什么时候能开 ===');
check('空存档：没有可送的词', H.playableWords({}) .length === 0 && H.canPlay({}) === false);
const s3 = storeOf(['num1', 'num2', 'num3']);
const w3 = H.playableWords(s3);
check('只认得一二三：词还不够（' + w3.length + ' 个）', w3.length < 2);
const s5 = storeOf(['num1', 'num2', 'num3', 'bus', 'truck']);
const w5 = H.playableWords(s5);
check('修到 5 辆就有词可送（' + w5.length + ' 个）', w5.length >= 2 && H.canPlay(s5));
check('每个可送的词，两个字都在他见过的字里', w5.every(x => s5.done.indexOf(x.a) >= 0 && s5.done.indexOf(x.b) >= 0),
  w5.filter(x => s5.done.indexOf(x.a) < 0 || s5.done.indexOf(x.b) < 0).map(x => x.w).join(','));
check('可送的词都在 logic.js 的 WORDS 里（读音录过）', w5.every(x => L.WORDS.some(y => y.w === x.w)));

console.log('\n=== 2. 开局与格子 ===');
const r = H.newRound(s5);
check('一局 3 件货', r && r.words.length === 3, r && r.words.length);
check('同一局不重样', new Set(r.words.map(x => x.w)).size === 3, r.words.map(x => x.w).join(','));
check('开局在第 1 件、车厢空、没锁', r.i === 0 && r.pick.length === 0 && r.locked === false && r.done === false);
const cur = H.current(r);
check('货单摆在眼前', r.word === cur.w && r.word.length === 2, r.word);
check('6 个格子、互不重复', r.tiles.length === 6 && new Set(r.tiles).size === 6, r.tiles.join(''));
check('格子里一定有该装的两个字', r.tiles.indexOf(cur.a) >= 0 && r.tiles.indexOf(cur.b) >= 0, r.tiles.join(''));
check('干扰项优先用认过的字', r.tiles.filter(c => s5.done.indexOf(c) < 0).length <= 2,
  '生字 ' + r.tiles.filter(c => s5.done.indexOf(c) < 0).length + ' 个');

console.log('\n=== 3. 装货 ===');
check('点一下装进车厢', H.pick(r, cur.a).ok === true && r.pick.length === 1);
check('同一个字不会装两次', H.pick(r, cur.a).ok === false && r.pick.length === 1);
check('第二个格子装满', H.pick(r, cur.b).full === true && r.pick.length === 2);
const good = H.submit(r);
check('两个字都对了才开走', good.ok === true && good.word === cur.w);
check('开走时念的是这个字自己的录音（录音里含这个词）', CHARS[good.owner].word === cur.w, good.clip + ' / ' + CHARS[good.owner].word);
check('开走后锁住，乱点不重复计件', H.pick(r, cur.a).ok === false && r.locked === true);
check('进下一件', H.advance(r).i === 1 && r.pick.length === 0 && r.locked === false && r.word !== cur.w);

console.log('\n=== 4. 装错了 ===');
const r2 = H.newRound(s5);
const c2 = H.current(r2);
const decoy = r2.tiles.filter(c => c !== c2.a && c !== c2.b)[0];
H.pick(r2, c2.a); H.pick(r2, decoy);
const bad = H.submit(r2);
check('装反了不算，也不扣星星', bad.ok === false && bad.word === c2.w && r2.miss === 1);
check('错一次先不给提示（不夺走任务）', r2.hinted === false);
H.clearPick(r2);
check('货退回来，格子还能点', r2.pick.length === 0 && H.pick(r2, c2.a).ok === true);
H.pick(r2, decoy);
H.submit(r2);
check('错两次把该装的格子亮起来', r2.miss === 2 && r2.hinted === true);
check('亮起来的正好是该装的两个字', r2.tiles.filter(c => c === c2.a || c === c2.b).length === 2);

console.log('\n=== 5. 送完 ===');
const r3 = H.newRound(s5);
while (!r3.done) {
  const w = H.current(r3);
  H.pick(r3, w.a); H.pick(r3, w.b);
  check('这一单装对了：' + w.w, H.submit(r3).ok === true);
  H.advance(r3);
}
check('三件送完就是 done', r3.done === true && r3.i === 3);
check('送完以后不再给货单', r3.word === '' && r3.tiles.length === 0);
check('送完以后再点没有反应', H.pick(r3, r3.tiles[0]).ok === false);

console.log('\n=== 6. 字表边界 ===');
check('CANPLAY 至少要 2 个词', H.canPlay(s5) === true && H.canPlay(Object.assign({}, s5, { done: [] })) === false);
check('词里的字都在 168 字表里', L.WORDS.every(x => ALL_CHARS.indexOf(x.a) >= 0 && ALL_CHARS.indexOf(x.b) >= 0));
check('叠词和表外字已被 logic.js 挡掉', L.WORDS.every(x => x.a !== x.b && !!CHARS[x.a] && !!CHARS[x.b]));

console.log('\n结果：' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
