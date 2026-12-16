/* 游戏规则内核（纯逻辑，不碰任何 UI）。
   网页版里是同名的两份函数；这里是给小程序用的可 require 版本，
   两边改动要一起改 —— tools/sync-data.mjs 只同步字表，不同步这个文件。 */

const { CHARS, ALL_CHARS } = require('./data.js');

let lastCorrectIdx = -1;
function resetLast() { lastCorrectIdx = -1; }

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const t = a[i]; a[i] = a[j]; a[j] = t;
  }
  return a;
}

function picKey(c) {
  const d = CHARS[c];
  return d && d.svg ? 'svg:' + c : (d ? d.emoji : '');
}

/* 干扰项规则：
   1. 图不能重复（否则能靠"哪张图不一样"蒙）
   2. 正确答案的位置不与上一题相同（防肌肉记忆） */
function makeOptions(target) {
  const others = [];
  for (const c of ALL_CHARS) {
    if (c === target) continue;
    if (picKey(c) === picKey(target)) continue;
    others.push(c);
  }
  shuffle(others);
  const picks = [target, others[0], others[1]].filter(Boolean);
  shuffle(picks);

  let guard = 0;
  while (picks.indexOf(target) === lastCorrectIdx && guard++ < 20) shuffle(picks);
  lastCorrectIdx = picks.indexOf(target);
  return picks;
}

/* 一局里的三个字不按字表的书写顺序走，按 易 → 难 → 中 排：
   开头一个一眼认得出来的（拿住），中间夹一个难的（有意思），最后收一个中等的（收得住）。
   三个一样难就保持原顺序，别为了"排"而排。 */
function orderChars(chars) {
  const list = chars.map((c, i) => ({ c, i, d: (CHARS[c] && CHARS[c].d) || 2 }));
  if (list.length < 2) return chars.slice();
  const asc = list.slice().sort((a, b) => a.d - b.d || a.i - b.i);
  if (asc[0].d === asc[asc.length - 1].d) return chars.slice();
  if (asc.length === 2) return [asc[0].c, asc[1].c];
  return [asc[0].c, asc[asc.length - 1].c].concat(asc.slice(1, -1).map(x => x.c));
}

/* 一局 = 一辆车。已会的字只快速划过，不重学。 */
function buildSteps(car, known, opts) {
  const o = opts || {};
  const fresh = orderChars(car.chars.filter(c => known.indexOf(c) < 0));
  const knownOnes = car.chars.filter(c => known.indexOf(c) >= 0);

  const steps = [];
  fresh.forEach(c => {
    steps.push({ t: 'learn', c });
    steps.push({ t: 'pic', c });
    steps.push({ t: 'listen', c });
  });
  knownOnes.forEach(c => steps.push({ t: 'known', c }));
  fresh.forEach(c => steps.push({ t: 'review', c }));
  if (!steps.length) steps.push({ t: 'known', c: car.chars[0] });

  /* 组词放在最后：字都认完了，再拼一个词把车开走。
     网页版已经接上了（web/index.html 的 renderWord）；小程序的页面还只会渲染
     learn / quiz，所以默认不打开——等 index.wxml 跟上了再给小程序的 start() 传 {word:true}。 */
  if (o.word) {
    const wd = wordForCar(car, known);
    if (wd) steps.push({ t: 'word', w: wd.w, a: wd.a, b: wd.b });
  }
  return steps;
}

/* ---- 组词 ----
    只收"两个字都在字表里"的词：离线语音包只录了这 177 个字的声音，词里冒出一个
   表外的字，它就没声音、没图、也不会进复习。叠词（爸爸/妈妈/星星）也不收——
   两张一模一样的卡片，4 岁会以为自己点错了。 */
const WORD_SKIP = { '二月': 1, '冲刺': 1, '凶猛': 1, '飞快': 1, '巨大': 1 };
const WORDS = (function () {
  const out = [], seen = {};
  for (const c of ALL_CHARS) {
    const w = (CHARS[c] && CHARS[c].word) || '';
    if (w.length !== 2 || w[0] === w[1]) continue;
    if (!CHARS[w[0]] || !CHARS[w[1]]) continue;
    if (WORD_SKIP[w] || seen[w]) continue;
    seen[w] = 1;
    out.push({ w: w, a: w[0], b: w[1], owner: c });
  }
  return out;
})();

/* 这辆车能拼哪个词：词里至少有一个字是车上的零件。
   优先"两个都在本车上"，其次"另一个字已经认过"，都没有就随便沾一个。
   固定挑第一个、不随机——同一辆车每次拼同一个词，重复本身就是复习。 */
function wordForCar(car, known) {
  const learnt = known || [];
  const inCar = (c) => car.chars.indexOf(c) >= 0;
  const has = (c) => learnt.indexOf(c) >= 0;
  const hit = WORDS.filter((x) => inCar(x.a) || inCar(x.b));
  if (!hit.length) return null;
  const both = hit.filter((x) => inCar(x.a) && inCar(x.b));
  const near = hit.filter((x) => has(inCar(x.a) ? x.b : x.a));
  return both[0] || near[0] || hit[0];
}

/* 下一辆还没修好的车；全修好了就随机挑一辆复习 */
/* 难度穿插：`CARS` 里作者是按"数字 → 身体 → 家人 → 自然 → 动物 → 食物 → 物品 → 动作/形容 → 工程/军事 → 恐龙"
    排的，下标本身就是难度的粗略刻度（笔画和词义都随主题变重）。把这 59 辆车切成 4 档，
   再按 WAVE 的节奏交错着推：前 3 辆最简单，第 4 辆起就开始掺"水 雨 雪""红 黄 蓝"这类有形状的词。
   原来是一路按数组顺序走，孩子头 20 辆车全在啃"一二三 人口手"，最后一辆"翼龙"跳得太狠。 */
const WAVE = [0, 0, 0, 1, 0, 1, 2, 1, 2, 3];
function carOrder(cars) {
  const n = cars.length;
  const size = Math.ceil(n / 4);
  const tiers = [];
  const ptr = [];
  for (let t = 0; t < 4; t++) { tiers.push(cars.slice(t * size, (t + 1) * size)); ptr.push(0); }
  const out = [];
  const seen = {};
  let guard = 0;
  while (out.length < n && guard++ < n * 12) {
    const t0 = WAVE[(out.length) % WAVE.length];
    for (let k = 0; k < 4; k++) {
      const t = (t0 + k) % 4;
      if (ptr[t] < tiers[t].length) {
        const c = tiers[t][ptr[t]++];
        if (!seen[c.id]) { seen[c.id] = 1; out.push(c); }
        break;
      }
    }
  }
  return out;
}

function nextCar(cars, unlocked) {
  return carOrder(cars).find(c => unlocked.indexOf(c.id) < 0) || cars[Math.floor(Math.random() * cars.length)];
}

module.exports = { shuffle, makeOptions, buildSteps, nextCar, carOrder, orderChars, picKey, resetLast,
                   WORDS, wordForCar };
