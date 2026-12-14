/* 记忆曲线（复习机制）—— 和小程序外的网页版是同一套规则，两边改动要一起改。
   纯函数：只改传进来的 store，不碰 wx.*，方便在 node 里直接测。

   规则：
   - 每个学过的字记 {lv 熟练度, due 下次该问的时间, ok 对过几次, bad 错过几次}
   - 到期（due <= 现在）的字，下一局开头先问几道
   - 答对：lv+1，间隔 1 天 → 2 天 → 5 天 → 12 天；连对 4 次毕业，不再打扰
   - 答错：lv 退回 0，隔天再问。答错不扣星星，只是把间隔退回去
*/
const { CHARS } = require('./data.js');

const DAY = 86400000;
const STEPS = [1 * DAY, 2 * DAY, 5 * DAY, 12 * DAY];
const GRADUATE = STEPS.length;
const PER_RUN = 2;      // 每局最多插几道复习题
const WHEN_BUSY = 3;    // 欠太多时多问一道
const BUSY_AT = 8;      // "欠太多"的门槛

function ensure(store) {
  if (!store.mem || typeof store.mem !== 'object' || Array.isArray(store.mem)) store.mem = {};
  if (!store.today || typeof store.today !== 'object') store.today = {};
  if (typeof store.today.reviewed !== 'number') store.today.reviewed = 0;
  return store;
}

function init(store, c) {
  ensure(store);
  if (!store.mem[c]) store.mem[c] = { lv: 0, due: Date.now() + STEPS[0], ok: 0, bad: 0 };
  return store.mem[c];
}

/* 到期的字，最久没问的排最前；exclude 里的（比如这辆车自己的字）跳过 */
function due(store, n, exclude) {
  ensure(store);
  const now = Date.now();
  const ex = exclude || [];
  return Object.keys(store.mem)
    .filter(c => CHARS[c] && ex.indexOf(c) < 0)
    .map(c => ({ c, m: store.mem[c] }))
    .filter(x => x.m && x.m.lv < GRADUATE && x.m.due <= now)
    .sort((a, b) => a.m.due - b.m.due)
    .slice(0, n)
    .map(x => x.c);
}

function dueCount(store) { return due(store, 9999).length; }

function graduatedCount(store) {
  ensure(store);
  return Object.keys(store.mem).filter(c => store.mem[c] && store.mem[c].lv >= GRADUATE).length;
}

/* 一道复习题问完：firstTry = 一次就答对 */
function burst(store, c, firstTry) {
  const m = init(store, c);
  if (firstTry) {
    m.lv = Math.min(GRADUATE, m.lv + 1);
    m.ok++;
    m.due = Date.now() + STEPS[Math.min(m.lv, STEPS.length - 1)];
  } else {
    m.lv = 0;
    m.bad++;
    m.due = Date.now() + STEPS[0];
  }
  store.today.reviewed = (store.today.reviewed || 0) + 1;
  return m;
}

/* 老存档迁移：已经学过的字（done/known）没有 mem 时，登记成"今天就该复习" */
function migrate(store, learned) {
  ensure(store);
  (learned || []).forEach(c => {
    if (CHARS[c] && !store.mem[c]) store.mem[c] = { lv: 0, due: Date.now(), ok: 0, bad: 0 };
  });
  return store;
}

/* 开局要插的复习步骤（session.create 的 opts.warm 用它） */
function plan(store, carChars) {
  const n = dueCount(store) > BUSY_AT ? WHEN_BUSY : PER_RUN;
  return due(store, n, carChars).map(c => ({ t: 'rq', c }));
}

module.exports = { DAY, STEPS, GRADUATE, PER_RUN, WHEN_BUSY, BUSY_AT, ensure, init, due, dueCount, graduatedCount, burst, migrate, plan };
