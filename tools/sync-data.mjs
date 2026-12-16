// 从 web/index.html 抽出字表/车队，生成 miniprogram/utils/data.js
// 目的：字表只有一处真相，网页版和小程序不会各改各的
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const WEB = fileURLToPath(new URL('../web/index.html', import.meta.url));
const OUT = fileURLToPath(new URL('../miniprogram/utils/data.js', import.meta.url));
const html = fs.readFileSync(WEB, 'utf8');

function slice(startMarker, endMarker, label) {
  const i = html.indexOf(startMarker);
  if (i < 0) throw new Error('找不到 ' + label + ' 的起点');
  const j = html.indexOf(endMarker, i);
  if (j < 0) throw new Error('找不到 ' + label + ' 的终点');
  return html.slice(i + startMarker.length, j);
}

const charsSrc = slice('const CHARS = ', '\n};', 'CHARS') + '\n}';
const carsSrc = slice('const CARS = ', '\n];', 'CARS') + '\n]';
const probeSrc = slice('const PROBE_POOL = ', ';\n', 'PROBE_POOL');
// 字的难易档也是字表的一部分；以前只同步了字/车/摸底，重跑会把小程序里的 DIFF 弄丢。
const diffStart = html.indexOf('const DIFF1 = ');
const diffEnd = html.indexOf('\n}', diffStart);
if (diffStart < 0 || diffEnd < 0) throw new Error('找不到 DIFF1 / DIFF3 难易档');
const diffSrc = html.slice(diffStart, diffEnd + 2);

// 在 node 里跑一遍，确认语法正确且确实是我们要的东西
const CHARS = new Function('return ' + charsSrc)();
const CARS = new Function('return ' + carsSrc)();
const PROBE_POOL = new Function('return ' + probeSrc)();

const allChars = Object.keys(CHARS);
const carChars = new Set(CARS.flatMap(c => c.chars));
const missing = [...carChars].filter(c => !allChars.includes(c));
if (missing.length) throw new Error('车队里有字不在字表里：' + missing.join(''));
const orphan = allChars.filter(c => !carChars.has(c));
if (orphan.length) console.warn('⚠ 字表里这些字没有分到任何车：' + orphan.join(''));

const out = `/* 自动生成，不要手改。来源：web/index.html
   重新生成：node tools/sync-data.mjs
   字 ${allChars.length} 个 / 车 ${CARS.length} 辆 / 摸底库 ${PROBE_POOL.length} 字 */

const CHARS = ${charsSrc};

const CARS = ${carsSrc};

const PROBE_POOL = ${probeSrc};

const ALL_CHARS = Object.keys(CHARS);

${diffSrc}

module.exports = { CHARS, CARS, PROBE_POOL, ALL_CHARS };
`;

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, out, 'utf8');
console.log(`✓ ${path.relative(process.cwd(), OUT)}`);
console.log(`  字 ${allChars.length} 个 · 车 ${CARS.length} 辆 · 摸底 ${PROBE_POOL.length} 字`);
