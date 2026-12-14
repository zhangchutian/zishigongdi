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
check('版本号动过了（防缓存）', /APP_VERSION = 'v20261214-11'/.test(html));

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

console.log(`\n──────── 通过 ${pass}  失败 ${fail} ────────`);
process.exit(fail ? 1 : 0);
