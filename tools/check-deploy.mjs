// 部署前自检（无依赖）：node tools/check-deploy.mjs
// 检查：1) 音频清单与实际文件一致  2) 卡车图片引用都存在
//       3) sw.js 离线清单指向的文件都存在  4) web/ 里是否混入开发用文件
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const web = join(root, 'web');
const errors = [];
const warnings = [];

const read = p => readFileSync(join(web, p), 'utf8');

// 1) 音频清单 vs 文件
const manifest = JSON.parse(read('audio/manifest.json'));
const mp3 = [];
(function walk(dir, rel) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    const r = rel ? rel + '/' + name : name;
    if (statSync(full).isDirectory()) walk(full, r);
    else if (name.endsWith('.mp3')) mp3.push(r);
  }
})(join(web, 'audio'), '');
for (const f of manifest) if (!existsSync(join(web, 'audio', f))) errors.push(`音频清单缺文件: audio/${f}`);
if (mp3.length !== manifest.length) errors.push(`音频数量不一致: manifest=${manifest.length} 实际=${mp3.length}`);

// 2) index.html 里的卡车图片引用
const html = read('index.html');
const picRefs = [...new Set([...html.matchAll(/pic:\s*'(cars\/[^']+)'/g)].map(m => m[1]))];
for (const p of picRefs) if (!existsSync(join(web, 'images', p))) errors.push(`图片引用不存在: images/${p}`);

// 3) sw.js：版本号 + 离线清单
const sw = read('sw.js');
if (!/const VERSION = 'zg-v\d+/.test(sw)) errors.push('sw.js 缺少 VERSION 常量');
const shellBlock = (sw.match(/const SHELL = \[([\s\S]*?)\n\];/) || [])[1] || '';
for (const m of shellBlock.matchAll(/'\.\/([^']+)'/g)) {
  if (!existsSync(join(web, m[1]))) errors.push(`离线清单缺文件: web/${m[1]}`);
}

// 4) 开发用文件不应随页面发布
for (const dev of ['_audit.html']) {
  if (existsSync(join(web, dev))) warnings.push(`web/${dev} 是开发用页面，会随 GitHub Pages 一起发布`);
}

for (const w of warnings) console.warn('WARN ', w);
for (const e of errors) console.error('ERROR', e);
console.log(`音频 ${mp3.length}/${manifest.length}，车辆图 ${picRefs.length}，错误 ${errors.length}，警告 ${warnings.length}`);
process.exit(errors.length ? 1 : 0);
