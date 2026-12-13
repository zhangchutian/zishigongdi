// 把 data.js 里手写 SVG 的字渲染成小程序能用的 PNG
// 小程序 WXML 没法内联 SVG，<image> 对 svg data URI 的支持也不稳，所以落成 PNG。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const { CHARS, ALL_CHARS } = require(path.join(ROOT, 'miniprogram/utils/data.js'));

const SIZE = 240;
const OUT = path.join(ROOT, 'miniprogram/images/pic');
const TMP = path.join(ROOT, '.testenv/.svgshot');
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(TMP, { recursive: true });

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const hex = (c) => c.codePointAt(0).toString(16).padStart(4, '0');

const targets = ALL_CHARS.filter((c) => !CHARS[c].emoji && CHARS[c].svg);
console.log('需要渲染的字：' + targets.join(' '));

for (const c of targets) {
  const svg = CHARS[c].svg.replace('class="pic-svg"', `width="${SIZE}" height="${SIZE}"`);
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
<style>html,body{margin:0;padding:0;background:transparent;width:${SIZE}px;height:${SIZE}px;overflow:hidden}
svg{display:block;width:${SIZE}px;height:${SIZE}px}</style></head>
<body>${svg}</body></html>`;
  const file = path.join(TMP, hex(c) + '.html');
  fs.writeFileSync(file, html, 'utf8');

  const png = path.join(OUT, hex(c) + '.png');
  execFileSync(CHROME, [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-crash-reporter',
    '--user-data-dir=' + path.join(TMP, 'prof'),
    '--hide-scrollbars', '--default-background-color=00000000',
    `--window-size=${SIZE},${SIZE}`,
    '--virtual-time-budget=1500',
    '--screenshot=' + png,
    'file:///' + file.replace(/\\/g, '/'),
  ], { stdio: 'ignore' });

  const ok = fs.existsSync(png);
  console.log(`  ${c} ${hex(c)}.png → ${ok ? Math.round(fs.statSync(png).size / 1024) + ' KB' : '失败'}`);
}
