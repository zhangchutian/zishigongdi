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

/* 一局 = 一辆车。已会的字只快速划过，不重学。 */
function buildSteps(car, known) {
  const fresh = car.chars.filter(c => known.indexOf(c) < 0);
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
  return steps;
}

/* 下一辆还没修好的车；全修好了就随机挑一辆复习 */
function nextCar(cars, unlocked) {
  return cars.find(c => unlocked.indexOf(c.id) < 0) || cars[Math.floor(Math.random() * cars.length)];
}

module.exports = { shuffle, makeOptions, buildSteps, nextCar, picKey, resetLast };
