// 内核单测：直接 node 跑，不需要小程序环境
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
const require = createRequire(import.meta.url);
const L = require('../miniprogram/utils/logic.js');
const { CHARS, CARS, PROBE_POOL, ALL_CHARS } = require('../miniprogram/utils/data.js');

let pass = 0, fail = 0;
const check = (name, cond, extra) => {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  → ' + extra : '')); }
};

console.log('\n=== 字表一致性 ===');
check('177 个字', ALL_CHARS.length === 177, String(ALL_CHARS.length));
check('59 辆车（含军工/远古动物）', CARS.length === 59, String(CARS.length));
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
const carArtKey = c => c.pic ? 'pic:' + c.pic : (c.svg || c.emoji);
check('每辆车的图标都不一样',
  new Set(CARS.map(carArtKey)).size === CARS.length,
  CARS.map(carArtKey).filter((p, i, a) => a.indexOf(p) !== i).join(','));
const picCars = CARS.filter(c => c.pic);
const imgDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'miniprogram', 'images');
const picHashes = picCars.map(c => createHash('sha256').update(fs.readFileSync(path.join(imgDir, c.pic))).digest('hex'));
check('28 辆卡通插画车都有各自的 PNG 文件，且画面互不重复',
  picCars.length === 28 && new Set(picCars.map(c => c.pic)).size === 28 &&
  picCars.every(c => fs.existsSync(path.join(imgDir, c.pic))) && new Set(picHashes).size === 28,
  picCars.map(c => c.id + ':' + c.pic).join(','));
check('车名不重复', new Set(CARS.map(c => c.name)).size === CARS.length);
check('车的 id 不重复', new Set(CARS.map(c => c.id)).size === CARS.length);
check('军工 6 辆、远古动物 9 辆都挂了分组',
  CARS.filter(c => c.kind === 'army').length === 6 && CARS.filter(c => c.kind === 'dino').length === 9);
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

console.log('\n=== 组词 ===');
check('词表的两个字都在字表里',
  L.WORDS.every(x => ALL_CHARS.indexOf(x.a) >= 0 && ALL_CHARS.indexOf(x.b) >= 0),
  L.WORDS.filter(x => ALL_CHARS.indexOf(x.a) < 0 || ALL_CHARS.indexOf(x.b) < 0).map(x => x.w).join(','));
check('没有叠词（两张一模一样的卡片会让 4 岁以为自己点错了）',
  L.WORDS.every(x => x.a !== x.b),
  L.WORDS.filter(x => x.a === x.b).map(x => x.w).join(','));
check('词表够用（这 177 个字能拼出 40 个以上的词）', L.WORDS.length >= 40, String(L.WORDS.length));
check('每个词都念得出来（录音的主人念的就是这个词）',
  L.WORDS.every(x => !!CHARS[x.owner] && (CHARS[x.owner].word || '') === x.w),
  L.WORDS.filter(x => !CHARS[x.owner] || CHARS[x.owner].word !== x.w)
          .map(x => x.w + '←' + x.owner).join(','));
const wordless = CARS.filter(c => !L.wordForCar(c, []));
check('绝大多数的车都能配到词（数字车、衣帽车、桌椅车没有）',
  CARS.length - wordless.length >= 45,
  '没有词的车 ' + wordless.length + ' 辆：' +
  wordless.map(c => c.name + '[' + c.chars.join('') + ']').join(' '));
check('配到的词一定沾着车上的字', CARS.filter(c => !wordless.includes(c)).every(c => {
  const w = L.wordForCar(c, []);
  return !!w && (c.chars.indexOf(w.a) >= 0 || c.chars.indexOf(w.b) >= 0);
}));
const bothCar = CARS.find(c => L.WORDS.some(w =>
  c.chars.indexOf(w.a) >= 0 && c.chars.indexOf(w.b) >= 0));
check('两个都在本车的，优先拼那个词',
  !!bothCar && (() => { const w = L.wordForCar(bothCar, []);
    return !!w && bothCar.chars.indexOf(w.a) >= 0 && bothCar.chars.indexOf(w.b) >= 0; })(),
  bothCar ? bothCar.name + ' → ' + (L.wordForCar(bothCar, []) || {}).w : '没有这种车');
check('小程序默认不带组词步（页面还只认 learn/quiz）',
  L.buildSteps(car, []).every(s => s.t !== 'word'));
const wordSteps = L.buildSteps(car, [], {word: true});
check('打开组词：正好多一步，且排在最后',
  wordSteps.length === 13 && wordSteps[12].t === 'word',
  wordSteps.map(s => s.t).join('>'));
check('组词步带齐 w/a/b（中途存档要原样存下来）',
  wordSteps[12].w === wordSteps[12].a + wordSteps[12].b && wordSteps[12].w.length === 2,
  JSON.stringify(wordSteps[12]));
check('全会的那辆车也有一个词可以拼（复玩不空转）',
  L.buildSteps(car, car.chars, {word: true}).some(s => s.t === 'word'));

console.log('\n=== 选车 ===');
check('优先挑没修好的', L.nextCar(CARS, []).id === CARS[0].id);
check('跳过已修好的', L.nextCar(CARS, [CARS[0].id, CARS[1].id]).id === CARS[2].id);
check('全修好也有车可玩', !!L.nextCar(CARS, CARS.map(c => c.id)));

console.log('\n=== 难度穿插 ===');
const order = L.carOrder(CARS);
const ids = order.map(c => c.id);
check('59 辆车一辆不少、不重复', order.length === CARS.length && new Set(ids).size === CARS.length);
check('不是原来的顺序（否则等于没做）',
  ids.slice(0, 8).join(',') !== CARS.slice(0, 8).map(c => c.id).join(','));
/* 前 10 辆要"简单为主、但已经掺进几辆难的"：太均匀了孩子吃力，全简单又没挑战 */
const tierOf = c => Math.floor(CARS.indexOf(c) / Math.ceil(CARS.length / 4));
const first10 = order.slice(0, 10).map(tierOf);
const easyN = first10.filter(t => t === 0).length;
const hardN = order.slice(0, 10).filter(c => tierOf(c) >= 2).length;
check('前 10 辆里简单的仍占多数（不是一上来就难）', easyN >= 4, `简单 ${easyN} / 10`);
check('前 10 辆里已经掺进 2 辆以上的难车', hardN >= 2, `难 ${hardN} / 10`);
check('整体难度是往上走的：后半程难车明显更多',
  order.slice(28).filter(c => tierOf(c) >= 2).length > order.slice(0, 28).filter(c => tierOf(c) >= 2).length);

console.log('\n=== 一局里的三个字 ===');
const police = CARS.find(c => c.id === 'police');       // 足(2) 眼(3) 鼻(3)
const po = L.orderChars(police.chars);
check('难易混着的车：先易、中间上难的、最后中等的', po[0] === '足' && po[1] === '鼻' && po[2] === '眼', po.join(''));
check('一局三个字一个不丢、一个不多', po.length === 3 && police.chars.every(c => po.indexOf(c) >= 0));
check('三个字一样难就别瞎动（小汽车 一大小 保持原样）',
  L.orderChars(CARS[0].chars).join('') === CARS[0].chars.join(''));
check('每个字都有难易档（少一个就会排错）', ALL_CHARS.every(c => CHARS[c].d >= 1 && CHARS[c].d <= 3));
check('难易档分得开（不是全堆在一档）',
  new Set(ALL_CHARS.map(c => CHARS[c].d)).size === 3);

console.log(`\n──────── 通过 ${pass}  失败 ${fail} ────────`);
process.exit(fail ? 1 : 0);
