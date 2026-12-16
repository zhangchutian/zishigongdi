// 小程序版的核心测试：状态机 + 语音文件完整性
// 之所以能这么测，是因为 session.js 故意不碰任何 wx.* API
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const S = require('../miniprogram/utils/session.js');
const L = require('../miniprogram/utils/logic.js');
const { CHARS, CARS, ALL_CHARS } = require('../miniprogram/utils/data.js');
const MAP = require('../miniprogram/utils/audiomap.js');

const AUDIO = path.resolve('../miniprogram/audio');
const has = (clip) => fs.existsSync(path.join(AUDIO, clip + '.mp3'));

let pass = 0, fail = 0;
const check = (n, c, e) => { if (c) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + (e ? '  → ' + e : '')); } };

/* ---------- 1. 语音包完整性 ---------- */
console.log('\n=== 语音包 ===');
const missing = [];
for (const c of ALL_CHARS) {
  const clip = 'a/' + S.hex(c);
  if (!has(clip)) missing.push(clip);
}
check('每个字都有一条「土，泥土」式语音', missing.length === 0,
  '缺 ' + missing.length + ' 条：' + missing.slice(0, 8).join(', '));
check('字表规模是 177 字 / 59 车', ALL_CHARS.length === 177 && CARS.length === 59,
  ALL_CHARS.length + ' 字 / ' + CARS.length + ' 车');
check('提示语都在', ['start','listen','pic','review','again','star','fixed','done','demote','garage']
  .every(k => has('ui/' + k)));
check('audiomap 列出的都能在磁盘上找到', MAP.clips.every(has), MAP.clips.filter(c => !has(c)).join(', '));
const totalKB = fs.readdirSync(AUDIO, { recursive: true })
  .filter(f => String(f).endsWith('.mp3'))
  .reduce((a, f) => a + fs.statSync(path.join(AUDIO, String(f))).size, 0) / 1024;
check('语音总量在预算内（< 1.8 MB）', totalKB < 1800, totalKB.toFixed(0) + ' KB');

// 真正的约束是"整个主包 < 2 MB"，所以按整个 miniprogram 目录算
const PKG = path.resolve('../miniprogram');
function dirBytes(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).reduce((sum, e) => {
    const p = path.join(dir, e.name);
    return sum + (e.isDirectory() ? dirBytes(p) : fs.statSync(p).size);
  }, 0);
}
const pkgKB = dirBytes(PKG) / 1024;
check('整个小程序主包 < 2 MB（微信硬限制）', pkgKB < 2000, pkgKB.toFixed(0) + ' KB');
check('还剩 40 KB 以上余量（加字/加图之前先看这条）', pkgKB < 1960, pkgKB.toFixed(1) + ' KB，只剩 ' + (2000 - pkgKB).toFixed(0) + ' KB');
console.log(`  （主包 ${pkgKB.toFixed(0)} KB ≈ 上限的 ${(pkgKB / 2048 * 100).toFixed(0)}%，其中语音 ${totalKB.toFixed(0)} KB）`);

/* ---------- 2. 一局的流程 ---------- */
console.log('\n=== 一局的流程 ===');
const car = CARS[0];
let s = S.start(car, [], {}).s;

check('开局是讲字', S.view(s).kind === 'learn');
check('开局锁着（还没念完）', S.view(s).kind === 'learn' && s.locked === true);

// 讲字这一屏不参与点击，直接下一步
let res = S.advance(s);
check('讲字之后是看图', res.view.kind === 'quiz' && res.view.mode === 'pic');
check('看图这一步念的是"点出它的样子"',
  res.effects.length === 1 && res.effects[0].clip === 'ui/pic',
  JSON.stringify(res.effects));

// 锁着的时候点，必须无效
const lockedTry = S.answer(s, S.step(s).c);
check('没解锁时点击不生效', lockedTry.ok === false && lockedTry.reason === 'locked');

S.unlock(s);
const optsBefore = S.view(s).options.map(o => o.c).join('');
S.view(s);
check('重复渲染不会把选项重新洗牌', S.view(s).options.map(o => o.c).join('') === optsBefore);

// 答对
const target = S.step(s).c;
const good = S.answer(s, target);
check('答对：ok', good.ok === true);
check('答对：翻出这个字的样子', good.effects.some(e => e.type === 'reveal' && e.c === target));
check('答对：视图里该选项标了 reveal', good.view.options.find(o => o.c === target).reveal === true);
check('答对：其它选项没翻',
  good.view.options.filter(o => o.c !== target).every(o => o.reveal === false));
check('答过之后再点无效', S.answer(s, target).reason === 'answered');

/* ---------- 3. 走完一整局 ---------- */
console.log('\n=== 走完一整局（全对）===');
let guard = 0, stars = 0, quizCount = 0;
while (S.view(s).kind !== 'fixed' && guard++ < 40) {
  if (S.view(s).kind === 'learn') { S.advance(s); continue; }
  if (s.locked) S.unlock(s);
  const t = S.step(s).c;
  const r = S.answer(s, t);
  quizCount++;
  stars += r.effects.filter(e => e.type === 'star').length;
  S.advance(s);
}
check('走得到"车修好"', S.view(s).kind === 'fixed', S.view(s).kind);
check('一辆车 3 个字一共 9 道题（图/听/复习各一）', quizCount === 9, String(quizCount));
check('全对 → 3 颗星', stars === 3, String(stars));
check('三个字都拿到星', car.chars.every(c => s.starred[c]));

/* ---------- 4. 错两次会怎样 ---------- */
console.log('\n=== 答错的处理 ===');
let s2 = S.start(CARS[1], [], {}).s;
S.advance(s2);                 // 到"看图"
S.unlock(s2);
const t2 = S.step(s2).c;
const wrong = S.view(s2).options.map(o => o.c).filter(c => c !== t2);

const w1 = S.answer(s2, wrong[0]);
check('错一次：题型不变', w1.view.kind === 'quiz');
check('错一次：不清空已选', w1.view.options.every(o => !o.reveal));
check('错一次：会再念一遍题面', w1.effects.some(e => e.type === 'say'), JSON.stringify(w1.effects.map(e => e.type)));
check('错一次：不给答案', w1.view.options.every(o => !o.hint));

const w2 = S.answer(s2, wrong[1]);
check('错两次：给出提示', w2.view.options.find(o => o.c === t2).hint === true);
check('错两次：把答案的样子亮出来', w2.effects.some(e => e.type === 'reveal' && e.c === t2));
check('提示后仍然要点，不自动跳题', S.step(s2).c === t2);

/* ---------- 5. 摸底蒙对 → 降级重教 ---------- */
console.log('\n=== 摸底蒙对的字 ===');
const car3 = CARS[2];
const guessed = car3.chars[0];
let s3 = S.start(car3, [guessed], {}).s;   // 假装摸底时"认得"第一个字

// 一路走到那个字的"确认题"
let g3 = 0;
while (S.view(s3).kind !== 'fixed' && g3++ < 20) {
  if (S.view(s3).kind === 'learn') { S.advance(s3); continue; }
  if (S.step(s3).t === 'known') break;
  if (s3.locked) S.unlock(s3);
  S.answer(s3, S.step(s3).c);
  S.advance(s3);
}
check('走到了确认题', S.step(s3) && S.step(s3).t === 'known', S.step(s3) && S.step(s3).t);

S.unlock(s3);
const opts3 = S.view(s3).options.map(o => o.c);
const wrongs3 = opts3.filter(c => c !== guessed);
const stepsBefore = s3.steps.length;
S.answer(s3, wrongs3[0]);
const d2 = S.answer(s3, wrongs3[1]);
check('错两次：发出去"降级"信号', d2.effects.some(e => e.type === 'demote' && e.c === guessed));
check('降级后补了"讲字 + 看图"两步', s3.steps.length === stepsBefore + 2, `${stepsBefore} → ${s3.steps.length}`);
check('补的步骤顺序对', s3.steps[s3.i + 1].t === 'learn' && s3.steps[s3.i + 2].t === 'pic');

/* ---------- 6. 摸底 ---------- */
console.log('\n=== 摸底 ===');
let p = S.startProbe(['山', '水', '火']).p;
check('摸底开局念第一个字的音', S.probeView(p).kind === 'probe');
S.probeUnlock(p);
const r1 = S.probeAnswer(p, '山');
check('答对：记下这个字已会', r1.correct === true && r1.effects.some(e => e.type === 'known' && e.c === '山'));
check('答对本身不推进（推进只由 probeNext 做）', p.i === 0, String(p.i));
S.probeNext(p);
check('probeNext 推进一格', p.i === 1, String(p.i));
S.probeUnlock(p);
const r2 = S.probeAnswer(p, '山');   // 故意点错（这题答案是"水"）
check('答错：不记已会', !r2.correct && !r2.effects.some(e => e.type === 'known'));
S.probeNext(p); S.probeNext(p);
check('走完 3 题就结束', S.probeView(p).kind === 'probeDone', String(p.i));
check('3 题不会漏题也不会多答题', p.i === 3, String(p.i));

/* ---------- 7. 所有出题都引用得到语音 ---------- */
console.log('\n=== 全量校验：每个字、每一道题的语音都在 ===');
const badClips = [];
for (const c of CARS) {
  const st = S.start(c, [], {});
  const seen = new Set(st.effects.filter(e => e.type === 'say').map(e => e.clip));
  S.advance(st.s);
  seen.add(S.clipFor(S.step(st.s)));
  for (const clip of seen) {
    if (clip && !has(clip)) badClips.push(clip);
  }
}
check('每辆车的题目都能找到对应语音', badClips.length === 0, [...new Set(badClips)].join(', '));

/* ---------- 8. 中途存档 ---------- */
console.log('\n=== 中途存档 ===');
let s4 = S.start(CARS[3], [], {}).s;
S.advance(s4);                       // 讲字 → 看图
S.unlock(s4);
S.answer(s4, S.step(s4).c);          // 答对一题
S.advance(s4);                       // 到下一步
const snap = S.serialize(s4);

check('存档记下了是哪辆车', snap.carId === CARS[3].id);
check('存档记下了修到第几步', snap.i === s4.i, `${snap.i} vs ${s4.i}`);
check('存档是纯数据（能 JSON 往返）', (() => {
  try { JSON.parse(JSON.stringify(snap)); return true; } catch (e) { return false; }
})());

check('canResume 认这份存档', S.canResume(snap, CARS, CHARS));
check('canResume 拒绝空对象', !S.canResume(null, CARS, CHARS) && !S.canResume({}, CARS, CHARS));
check('canResume 拒绝越界的进度', !S.canResume(Object.assign({}, snap, { i: 999 }), CARS, CHARS));
check('canResume 拒绝不认识的车', !S.canResume(Object.assign({}, snap, { carId: 'nope' }), CARS, CHARS));
check('canResume 拒绝字表里没有的字',
  !S.canResume(Object.assign({}, snap, { steps: [{ t: 'learn', c: '鱻' }], i: 0 }), CARS, CHARS));

const restored = S.restore(CARS[3], snap);
check('恢复后停在同一步', restored.s.i === snap.i);
check('恢复后选项重新上锁（要等语音）', restored.s.locked === true);
check('恢复后重新念当前这一步', restored.effects.length === 1 && restored.effects[0].type === 'say',
  JSON.stringify(restored.effects));
check('恢复后已得的星不会丢', JSON.stringify(restored.s.starred) === JSON.stringify(snap.starred || {}));

// 从恢复点一路走，能正常到"车修好"
let g4 = 0;
while (S.view(restored.s).kind !== 'fixed' && g4++ < 30) {
  if (S.view(restored.s).kind === 'learn') { S.advance(restored.s); continue; }
  if (restored.s.locked) S.unlock(restored.s);
  S.answer(restored.s, S.step(restored.s).c);
  S.advance(restored.s);
}
check('从存档点能修复完这辆车', S.view(restored.s).kind === 'fixed', S.view(restored.s).kind);

console.log(`\n──────── 通过 ${pass}  失败 ${fail} ────────`);
process.exit(fail ? 1 : 0);
