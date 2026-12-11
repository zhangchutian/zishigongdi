// 内核单测：直接 node 跑，不需要小程序环境
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const L = require('../miniprogram/utils/logic.js');
const { CHARS, CARS, PROBE_POOL, ALL_CHARS } = require('../miniprogram/utils/data.js');

let pass = 0, fail = 0;
const check = (name, cond, extra) => {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  → ' + extra : '')); }
};

console.log('\n=== 字表一致性 ===');
check('159 个字', ALL_CHARS.length === 159, String(ALL_CHARS.length));
check('53 辆车（含军工/恐龙）', CARS.length === 53, String(CARS.length));
check('每个字都有图（emoji 或 svg）',
  ALL_CHARS.every(c => CHARS[c].emoji || CHARS[c].svg));
check('每个字都有读音和组词',
  ALL_CHARS.every(c => CHARS[c].py && CHARS[c].word));
check('字表的字都被分到车上了',
  ALL_CHARS.every(c => CARS.some(car => car.chars.indexOf(c) >= 0)));
check('车的字都在字表里',
  CARS.every(car => car.chars.every(c => ALL_CHARS.indexOf(c) >= 0)));
check('每辆车正好 3 个零件', CARS.every(car => car.chars.length === 3));
check('没有字被两辆车重复用',
  new Set(CARS.flatMap(c => c.chars)).size === ALL_CHARS.length);
check('每个字的图都不一样（防止靠图猜）',
  new Set(ALL_CHARS.map(c => CHARS[c].emoji || 'svg:' + c)).size === ALL_CHARS.length,
  ALL_CHARS.map(c => CHARS[c].emoji || 'svg:' + c).filter((p, i, a) => a.indexOf(p) !== i).join(','));
check('每辆车的图标都不一样',
  new Set(CARS.map(c => c.svg || c.emoji)).size === CARS.length,
  CARS.map(c => c.svg || c.emoji).filter((p, i, a) => a.indexOf(p) !== i).join(','));
check('车名不重复', new Set(CARS.map(c => c.name)).size === CARS.length);
check('车的 id 不重复', new Set(CARS.map(c => c.id)).size === CARS.length);
check('军工 3 辆、恐龙 6 辆都挂了分组',
  CARS.filter(c => c.kind === 'army').length === 3 && CARS.filter(c => c.kind === 'dino').length === 6);
check('组词里带着这个字',
  ALL_CHARS.every(c => CHARS[c].word.indexOf(c) >= 0),
  ALL_CHARS.filter(c => CHARS[c].word.indexOf(c) < 0).join(','));
check('摸底字都在字表里', PROBE_POOL.every(c => ALL_CHARS.indexOf(c) >= 0));

console.log('\n=== 出题 ===');
let dupPic = 0, samePos = 0, selfMissing = 0, prev = -1;
for (let i = 0; i < 400; i++) {
  const target = ALL_CHARS[i % ALL_CHARS.length];
  const opts = L.makeOptions(target);
  if (opts.indexOf(target) < 0) selfMissing++;
  if (opts.length !== 3) selfMissing++;
  const keys = opts.map(L.picKey);
  if (new Set(keys).size !== keys.length) dupPic++;
  const pos = opts.indexOf(target);
  if (pos === prev) samePos++;
  prev = pos;
}
check('答案永远在选项里，且 3 个选项', selfMissing === 0, String(selfMissing));
check('同一题不会出现两张一样的图', dupPic === 0, String(dupPic));
check('答案不会连续停在同一位置', samePos === 0, String(samePos));

console.log('\n=== 一轮的步骤 ===');
const car = CARS[0];
check('全不认：3 学 + 3 听 + 3 图 + 3 复习 = 12 步',
  L.buildSteps(car, []).length === 12, String(L.buildSteps(car, []).length));
check('全会：只剩 3 个"划过"步',
  L.buildSteps(car, car.chars).length === 3);
check('会 1 个：9 步（2×3 + 1 划过 + 2 复习）',
  L.buildSteps(car, [car.chars[0]]).length === 9,
  String(L.buildSteps(car, [car.chars[0]]).length));
check('步骤里不会重复教同一个字',
  (() => {
    const learn = L.buildSteps(car, []).filter(s => s.t === 'learn').map(s => s.c);
    return new Set(learn).size === learn.length;
  })());
check('顺序必须是 讲字 → 看字选图 → 听音选字（由易到难）',
  L.buildSteps(car, []).slice(0, 3).map(s => s.t).join('>') === 'learn>pic>listen',
  L.buildSteps(car, []).slice(0, 3).map(s => s.t).join('>'));

console.log('\n=== 选车 ===');
check('优先挑没修好的', L.nextCar(CARS, []).id === CARS[0].id);
check('跳过已修好的', L.nextCar(CARS, [CARS[0].id, CARS[1].id]).id === CARS[2].id);
check('全修好也有车可玩', !!L.nextCar(CARS, CARS.map(c => c.id)));

console.log(`\n──────── 通过 ${pass}  失败 ${fail} ────────`);
process.exit(fail ? 1 : 0);
