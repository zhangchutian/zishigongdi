// 小程序的记忆曲线（复习机制）测试
// 规则和网页版一致：到期旧字插到开局；答对升一级、间隔拉长；连对 4 次毕业；答错退回起点。
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const R = require('../miniprogram/utils/review.js');
const S = require('../miniprogram/utils/session.js');
const { CHARS, CARS, ALL_CHARS } = require('../miniprogram/utils/data.js');

let pass = 0, fail = 0;
const check = (n, c, e) => { if (c) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + (e ? '  → ' + e : '')); } };
const DAY = 86400000;
const store = () => ({ known: [], done: [], unlocked: [], stars: 0, probed: false, mem: {}, today: { day: '', chars: [], stars: 0, reviewed: 0 } });
const days = (ms) => (ms / DAY).toFixed(2);

const car = CARS[0];

console.log('\n=== 什么都没学过：没有复习题 ===');
let st = store();
check('dueCount = 0', R.dueCount(st) === 0);
check('plan 为空', R.plan(st, car.chars).length === 0);
check('ensure 补全字段', (() => { const s = {}; R.ensure(s); return Array.isArray(Object.keys(s.mem)) && s.today.reviewed === 0; })());

console.log('\n=== 老存档迁移：学过的字登记成就该复习 ===');
st = store();
st.done = ['一', '大', '小'];
R.migrate(st, st.done.concat(['不认识的字']));
check('三个字进了记忆曲线', Object.keys(st.mem).length === 3, JSON.stringify(Object.keys(st.mem)));
check('都标成今天到期', Object.keys(st.mem).every(c => st.mem[c].due <= Date.now()));
check('数据里没有的字被跳过', !st.mem['不认识的字']);

console.log('\n=== 到期的字插到开局最前面 ===');
st = store();
const dueChars = ALL_CHARS.filter(c => car.chars.indexOf(c) < 0).slice(0, 3);
dueChars.forEach((c, i) => { st.mem[c] = { lv: 0, due: 0 + i, ok: 0, bad: 0 }; });
const warm = R.plan(st, car.chars);
check('插 2 道复习题', warm.length === 2, JSON.stringify(warm.map(x => x.c)));
check('先问最久没问的', warm[0].c === dueChars[0], warm[0].c + ' vs ' + dueChars[0]);
check('都是 rq 步骤', warm.every(x => x.t === 'rq'));
check('不挑本车上的字', warm.every(x => car.chars.indexOf(x.c) < 0));

const res = S.start(car, st.known, { warm });
check('第一步就是复习题', res.view.kind === 'quiz' && res.view.review === true);
check('标题是「还 记 得 吗」', res.view.title.replace(/\s/g, '') === '还记得吗', res.view.title);
check('问的就是那个到期的字', res.view.target === warm[0].c);
check('按字音念', res.effects[0].type === 'say' && res.effects[0].clip === 'a/' + S.hex(warm[0].c), JSON.stringify(res.effects));

console.log('\n=== 答对：升一级、间隔拉长、计入今天复习 ===');
let sess = res.s;
check('没念完之前点不了', S.answer(sess, warm[0].c).reason === 'locked');
S.unlock(sess);
const now = Date.now();
const r = S.answer(sess, warm[0].c);
check('一次答对', r.ok === true);
const m = R.burst(st, warm[0].c, true);
check('熟练度 0 → 1', m.lv === 1, String(m.lv));
check('下次约 2 天后', m.due - now > 1.5 * DAY && m.due - now < 2.5 * DAY, days(m.due - now) + ' 天');
check('今天复习 +1', st.today.reviewed === 1, String(st.today.reviewed));

console.log('\n=== 蒙对的：退回起点，不惩罚 ===');
st = store();
const c2 = ALL_CHARS[0];
st.mem[c2] = { lv: 3, due: 0, ok: 3, bad: 0 };
const m2 = R.burst(st, c2, false);
check('熟练度退回 0', m2.lv === 0, String(m2.lv));
check('明天再问（约 1 天）', m2.due - now > 0.5 * DAY && m2.due - now < 1.5 * DAY, days(m2.due - now) + ' 天');
check('也计入次数', st.today.reviewed === 1);

console.log('\n=== 连对 4 次毕业 ===');
st = store();
st.mem[ALL_CHARS[1]] = { lv: 4, due: 0, ok: 4, bad: 0 };
check('毕业的字不再算到期', R.dueCount(st) === 0, String(R.dueCount(st)));
check('毕业数量 = 1', R.graduatedCount(st) === 1);
check('不会再插进复习题', R.plan(st, car.chars).length === 0);

console.log('\n=== 欠得多的时候多问一道 ===');
st = store();
ALL_CHARS.slice(0, 12).forEach(c => { st.mem[c] = { lv: 0, due: 0, ok: 0, bad: 0 }; });
check('到期数 > 8', R.dueCount(st) > 8, String(R.dueCount(st)));
check('这时插 3 道', R.plan(st, car.chars).length === 3, String(R.plan(st, car.chars).length));

console.log('\n=== 复习题答错过了，还能继续往后走 ===');
st = store();
const c3 = ALL_CHARS[2];
st.mem[c3] = { lv: 1, due: 0, ok: 1, bad: 0 };
sess = S.start(car, st.known, { warm: [{ t: 'rq', c: c3 }] }).s;
S.unlock(sess);
const wrong = S.answer(sess, car.chars[0] === c3 ? car.chars[1] : car.chars[0]);
check('选错不推进、不崩', wrong.ok === false && sess.i === 0);
const right = S.answer(sess, c3);
check('再选对就过', right.ok === true);
check('答错后 firstTry 为 false（练习时算蒙的）', sess.wrong > 0, String(sess.wrong));
const nxt = S.advance(sess);
check('下一题是这辆车的第一课', nxt.view.kind === 'learn', nxt.view.kind);

console.log(`\n──────── 通过 ${pass}  失败 ${fail} ────────`);
process.exit(fail ? 1 : 0);
