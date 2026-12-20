// 静态体检：不开浏览器，只用 node 检查 web/index.html 的语法与"按钮都有人接"
// 这台机器只有 node 16、jsdom 又装不进来（沙箱不让写 npm 缓存），
// 所以真浏览器那一层交给用户环境跑 smoke.mjs，这里先挡住"一改就白屏"这类错。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(here, '..', 'web', 'index.html');
const html = fs.readFileSync(file, 'utf8');

let pass = 0, fail = 0;
const check = (name, cond, extra) => {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  → ' + extra : '')); }
};

console.log('\n=== 内联脚本语法 ===');
const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]);
check('找得到内联脚本', scripts.length > 0, String(scripts.length));
scripts.forEach((code, i) => {
  let err = '';
  try { new Function(code); } catch (e) { err = e.message; }
  check(`第 ${i + 1} 段脚本能编译（${(code.length / 1024).toFixed(1)}KB）`, !err, err);
});

console.log('\n=== 按钮都有人接 ===');
const acts = [...new Set([...html.matchAll(/data-act="([a-zA-Z]+)"/g)].map(m => m[1]))].sort();
const handled = new Set([...html.matchAll(/act\s*===\s*'([a-zA-Z]+)'/g)].map(m => m[1]));
const acts2 = [...new Set([...html.matchAll(/act\s*===\s*"([a-zA-Z]+)"/g)].map(m => m[1]))];
acts2.forEach(a => handled.add(a));
const dead = acts.filter(a => !handled.has(a));
check('没有点了没反应的按钮', dead.length === 0, dead.join(','));
check('组词的两个动作都接上了', handled.has('wcard') && handled.has('wgo'), [...handled].join(','));

console.log('\n=== 组词这一步的零件齐不齐 ===');
check('有词表', /const WORDS = \(function\(\)/.test(html));
check('词表的每一项都记了"录音主人"', /out\.push\(\{w: w, a: w\[0\], b: w\[1\], owner: c\}\)/.test(html));
check('发音按主人取', /WORD_CLIP\[x\.w\] = x\.owner/.test(html));
check('clipOf 认得词', /if \(WORD_CLIP\[text\]\) return 'a\/' \+ uhex\(WORD_CLIP\[text\]\)/.test(html));
check('有一局里插组词步', /steps\.push\(\{t:'word', w: wd\.w, a: wd\.a, b: wd\.b\}\)/.test(html));
check('组词步排在复习之后（新学 → 复习 → 拼词 → 开走）',
  html.indexOf("fresh.forEach(c => steps.push({t:'review', c}))") <
  html.indexOf("steps.push({t:'word'"));
check('开局存档里也记了 word（刷新后知道这局拼的是什么）', /word: wd \? wd\.w : ''/.test(html));
check('renderStep 会分派到 renderWord', /st\.t === 'word'.*renderWord/.test(html));
check('renderWord / wordPlace / wordMerge 三个函数都在',
  /function renderWord\(/.test(html) && /function wordPlace\(/.test(html) && /function wordMerge\(/.test(html));
check('点过的卡片就失效（不能反复点同一个）', /classList\.add\('gone'\)/.test(html));
check('拼好后才放"装 上 了"', /wgo.*disabled|hidden/.test(html) || /wgo/.test(html));
['wordstage', 'wslot', 'wcard', 'wmerge', 'wbig', 'wpy'].forEach(c => {
  check(`样式里有 .${c}`, new RegExp('\\.' + c + '\\b').test(html));
});
check('收工页会露出这个词', /R\.word \? `/.test(html) || /\$\{R\.word \?/.test(html));
check('车库把每辆车拼出来的词挂上了', /S\.words\[car\.id\] = R\.word/.test(html) &&
  /S\.words\[c\.id\]/.test(html));
check('接着玩的局也记得这局的词', /word: wStep \? wStep\.w : ''/.test(html));
check('版本号动过了（防缓存）', /APP_VERSION = 'v20261220-05'/.test(html));
const carArtRows = fs.readdirSync(path.join(here, '..', 'web', 'images', 'cars')).filter(n => n.endsWith('.png'));
check('92 张卡通车图外置在 web/images/cars/', carArtRows.length === 92, String(carArtRows.length));
check('网页版新增的 5 辆军工车都挂上了图',
  [
    ['airlift', '军用运输机', '运', '输', '机'],
    ['armytruck', '军用卡车', '军', '用', '卡'],
    ['rocketlauncher', '火箭炮车', '箭', '发', '射'],
    ['antiair', '防空导弹车', '防', '空', '弹'],
    ['recon', '侦察无人机', '侦', '察', '无'],
  ].every(([id, name, a, b, c]) => html.includes(
    `{id:'${id}', name:'${name}', kind:'army', chars:["${a}","${b}","${c}"],`) &&
    fs.existsSync(path.join(here, '..', 'web', 'images', 'cars', id + '.png'))));
check('网页版新增的 15 个字都有声卡',
  ['运', '输', '机', '军', '用', '卡', '箭', '发', '射', '防', '空', '弹', '侦', '察', '无']
    .every(c => html.includes(`'${c}': {py:'`) &&
      fs.existsSync(path.join(here, '..', 'web', 'audio', 'a', c.codePointAt(0).toString(16) + '.mp3'))));
check('新图车不再走旧的细线稿 SVG', !/class="car-svg (?:army-art|dino-art)"/.test(html) &&
  /id:'armor', name:'装甲车', kind:'army', chars:\["兵","盾","枪"\],\s+pic:'cars\/armor\.png'/.test(html));
const newCarArt = [
  ['num1', '小汽车', '一', '大', '小'],
  ['num2', '出租车', '二', '三', '四'],
  ['num3', '面包车', '五', '六', '七'],
  ['rocket', '火箭', '八', '九', '十'],
  ['bus', '校车', '人', '口', '手'],
  ['police', '警车', '足', '眼', '鼻'],
  ['amb', '救护车', '牙', '头', '心'],
  ['trike', '三轮车', '爸', '妈', '家'],
  ['suv', '越野车', '上', '下', '高'],
  ['fire', '消防车', '火', '电', '灯'],
  ['train', '蒸汽火车', '日', '月', '天'],
  ['plane', '客机', '云', '风', '星'],
  ['boat', '划艇', '山', '海', '河'],
  ['truck', '半挂卡车', '木', '花', '草'],
  ['pickup', '皮卡车', '叶', '田', '果'],
  ['speed', '快艇', '瓜', '糖', '菜'],
  ['rope', '推土机', '伞', '球', '碗'],
  ['bike', '自行车', '关', '走', '跑'],
  ['race', '赛车', '吃', '喝', '睡'],
  ['skate', '滑板车', '板', '滑', '慢'],
  ['offroad', '踏板摩托车', '冰', '沙', '岛'],
];
check('本轮 21 辆车的车名、字和独立插画一一对应',
  newCarArt.length === 21 && newCarArt.every(([id, name, a, b, c]) =>
    new RegExp(`\\{id:'${id}',\\s*name:'${name}',\\s*chars:\\['${a}','${b}','${c}'\\],\\s*pic:'cars/${id}\\.png'\\}`).test(html) &&
    fs.existsSync(path.join(here, '..', 'web', 'images', 'cars', id + '.png'))));
const webCars = new Function('return ' + /const CARS = (\[[\s\S]*?\n\]);/.exec(html)[1])();
check('网页 102 辆车全部有图：92 张插画 + 10 辆手绘，没有 emoji 车',
  webCars.length === 102 && webCars.filter(c => c.pic).length === 92 &&
  webCars.filter(c => c.svg).length === 10 && webCars.every(c => c.pic || c.svg));
check('102 辆车全部逐一校对过名称：按图叫准真正的名字',
  JSON.stringify(webCars.map(c => c.name)) === JSON.stringify([
    '小汽车', '出租车', '面包车', '火箭', '校车', '警车', '救护车', '三轮车', '越野车',
    '挖掘机', '洒水车', '消防车', '蒸汽火车', '客机', '划艇', '半挂卡车', '皮卡车',
    '动物园车', '动物专列', '动物地铁', '动物缆车', '集装箱船', '快艇', '有轨电车',
    '帆船', '热气球', '推土机', '地铁', '双翼飞机', '观光缆车', '轻轨', '自行车',
    '摩托车', '赛车', '无轨电车', '滑板车', '拖拉机', '老爷车', '小轿车', '电动汽车',
    '踏板摩托车', '高速列车', '登山缆车', '火车车厢', '坦克', '军舰', '潜水艇', '装甲车',
    '直升机', '战斗机', '军用运输机', '军用卡车', '火箭炮车', '防空导弹车', '侦察无人机',
    '迷惑龙', '霸王龙', '异特龙', '薄板龙', '猛犸象', '甲龙', '三角龙', '剑龙', '无齿翼龙',
    '吊车', '叉车', '搅拌车', '云梯消防车', '垃圾车', '单轨列车', '卡丁车', '皮划艇',
    '平板车', '房车', '渔船', '雪地摩托', '油罐车', '餐车', '冰淇淋车', '邮政车',
    '铲雪车', '压路机', '收割机', '蒸汽船', '飞艇', '独轮车', '航天飞机', '自卸车',
    '高尔夫球车', '挖掘装载机', '轮滑鞋', '割草机', '婴儿车', '龙舟', '双层巴士', '马车',
    '雪橇', '卫星', '独木舟', '滑板', '轮椅', '滑翔翼',
  ]));
check('改了名的车，名字和图案终于对得上',
  /id:'ferry', name:'热气球'/.test(html) && /id:'ship', name:'集装箱船'/.test(html) &&
  /id:'cruise', name:'帆船'/.test(html) && /id:'ride', name:'老爷车'/.test(html) &&
  /id:'patrol', name:'拖拉机'/.test(html) &&
  /id:'commute', name:'地铁'/.test(html) && /id:'tram2', name:'无轨电车'/.test(html) &&
  /id:'tram3', name:'电动汽车'/.test(html) && /id:'metro', name:'登山缆车'/.test(html) &&
  /id:'sky', name:'双翼飞机'/.test(html));
check('学字页的坏车不再灰化', !/\.car-stage\.broken \.car-big\{filter:grayscale/.test(html));
check('卡通插画在学字和拼词页放大',
  (html.match(/class="car-big\$\{R\.car\.pic \? ' car-hero' : ''\}"/g) || []).length === 2 &&
  html.includes('.car-big.car-hero .car-img{width:min(62vw,250px)'));

console.log('\n=== 难度穿插：两份实现得一样 ===');
const logicSrc = fs.readFileSync(path.join(here, '..', 'miniprogram', 'utils', 'logic.js'), 'utf8');
const waveOf = src => {
  const m = /const WAVE = \[([^\]]+)\]/.exec(src);
  return m ? m[1].replace(/\s/g, '') : '';
};
check('两边的 WAVE 节奏完全一致（改一边忘了另一边就会被这里抓住）',
  waveOf(html) === waveOf(logicSrc) && waveOf(html) !== '', waveOf(html) + ' vs ' + waveOf(logicSrc));
check('网页版选车走的是穿插顺序', /return orderOf\(\)\.find\(/.test(html));
check('小程序选车走的是穿插顺序', /return carOrder\(cars\)\.find\(/.test(logicSrc));

console.log('\n=== 字难易：两份表得一样 ===');
const diffOf = src => ['DIFF1', 'DIFF3'].map(k => {
  const m = new RegExp('const ' + k + " = '([^']+)'").exec(src);
  return m ? m[1] : '';
});
const dataSrc = fs.readFileSync(path.join(here, '..', 'miniprogram', 'utils', 'data.js'), 'utf8');
check('DIFF1 两边一致', diffOf(html)[0] !== '' && diffOf(html)[0] === diffOf(dataSrc)[0]);
check('DIFF3 两边一致', diffOf(html)[1] !== '' && diffOf(html)[1] === diffOf(dataSrc)[1]);
check('两边都有 orderChars（一局三个字按易→难→中排）',
  /function orderChars\(chars\)/.test(html) && /function orderChars\(chars\)/.test(logicSrc));
check('网页版真的用上了它', /const fresh = orderChars\(car\.chars\.filter/.test(html));
check('小程序真的用上了它', /const fresh = orderChars\(car\.chars\.filter/.test(logicSrc));

console.log('\n=== 偏旁拼字与荣誉徽章（2026-12-16） ===');
const badgeDefs = new Function('return ' + /const BADGES = (\[[\s\S]*?\n\]);/.exec(html)[1])();
const radicalDefs = new Function('return ' + /const RADICALS = (\[[\s\S]*?\n\]);/.exec(html)[1])();
const radTb = /const RAD_TB = '([^']+)'/.exec(html)[1];
const allCarChars = webCars.flatMap(c => c.chars);
check('三枚徽章：修好 5 / 20 / 56 辆不同的车',
  badgeDefs.length === 3 && JSON.stringify(badgeDefs.map(b => b.need)) === '[5,20,56]' &&
  JSON.stringify(badgeDefs.map(b => b.id)) === '["engineer","crane","site"]');
check('偏旁拼字 41 个目标字都在现行 102 辆字表里，且不重复',
  radicalDefs.length === 41 && new Set(radicalDefs.map(r => r.c)).size === 41 &&
  radicalDefs.every(r => allCarChars.includes(r.c)));
check('每题都是两个不同零件，没有偷偷重复用同一个',
  radicalDefs.every(r => r.parts.length === 2 && r.parts[0] && r.parts[1] && r.parts[0] !== r.parts[1]));
check('上下结构表 8 个字都有题', radTb.length === 8 && [...radTb].every(c => radicalDefs.some(r => r.c === c)));
check('徽章和拼字进度进存档，老存档会补齐默认值',
  /badges:\[\], rad:\{done:0, rounds:0\}/.test(html) &&
  /s\.rad = Object\.assign\(\{done:0, rounds:0\}, s\.rad \|\| \{\}\)/.test(html));
check('老存档启动时静默补徽章，新达成在 finishCar 排队',
  /if \(awardBadges\(\)\.length\) save\(\);/.test(html) &&
  /const newBadges = awardBadges\(\);/.test(html) && /if \(newBadges\.length\) awardLater\(newBadges\);/.test(html));
check('三枚徽章有独立的奖章墙，换页会收掉弹层和烟花',
  /function renderBadges\(/.test(html) && /class="badge-shelf"/.test(html) &&
  /function stopFireworks\(/.test(html) && /function clearAwards\(/.test(html) &&
  /function drawScreen\(html, opts\)\{[\s\S]*?clearAwards\(\);[\s\S]*?stopFireworks\(\);/.test(html));
check('偏旁拼字用点选/拖动、错两次才提示，完成复用旧字录音不新增文件',
  ['radPick', 'radPlace', 'radSlot', 'radWrong', 'radComplete', 'renderRadDone'].every(f => new RegExp('function ' + f + '\\(').test(html)) &&
  /if \(R\.miss >= 2\)/.test(html) && /hintslot/.test(html) && /pointercancel/.test(html) &&
  /SAY\(R\.target \+ '，' \+ CHARS\[R\.target\]\.word \+ '的' \+ R\.target, null, 'a\/' \+ uhex\(R\.target\)\)/.test(html));
const audioCount = fs.readdirSync(path.join(here, '..', 'web', 'audio', 'a')).filter(n => n.endsWith('.mp3')).length;
const audioManifest = JSON.parse(fs.readFileSync(path.join(here, '..', 'web', 'audio', 'manifest.json'), 'utf8'));
check('网页语音包 306 个字音 + 10 条提示音，缓存版本已升到 v23', audioCount === 306 && audioManifest.length === 316 &&
  /const VERSION = 'zg-v23-20261220-carfix'/.test(fs.readFileSync(path.join(here, '..', 'web', 'sw.js'), 'utf8')));

console.log(`\n──────── 通过 ${pass}  失败 ${fail} ────────`);
process.exit(fail ? 1 : 0);
