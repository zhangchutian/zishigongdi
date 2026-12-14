// 视觉回归：把关键界面截成固定尺寸的图存进 visual-baseline/，
// 之后每次改样式都跟基线逐像素比，改坏了能立刻发现，不用靠人眼看。
//
//   第一次（或确认要接受新样子）：node visual.mjs --update
//   平时检查：                    node visual.mjs
//
// 环境：本机 Chrome/Edge（自动探测，可用 CHROME_PATH 指定）。
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { findChrome } from './chrome-path.mjs';

const CHROME = findChrome();
const PAGE = 'file:///' + path.resolve('../web/index.html').replace(/\\/g, '/');
const BASE = path.resolve('visual-baseline');
const DIFF_DIR = path.resolve('visual-diff');
const UPDATE = process.argv.includes('--update');
const W = 390, H = 844;
const MAX_DIFF_RATIO = 0.002;   // 允许 0.2% 的像素抖动（字体抗锯齿）
const MAX_CHANNEL_DELTA = 16;

/* ---------- 场景：直接摆状态再渲染，不依赖点击 ---------- */
const FAKE_RUN = `S._run = {
  car: { id:'x', name:'消防车', emoji:'🚒', chars:['火','上','下'] }, replayMode:false,
  steps: [{t:'learn',c:'火'},{t:'listen',c:'火'},{t:'pic',c:'火'},
          {t:'learn',c:'上'},{t:'listen',c:'上'},{t:'pic',c:'上'},
          {t:'learn',c:'下'},{t:'listen',c:'下'},{t:'pic',c:'下'},
          {t:'review',c:'火'}],
  i: 0, wrong: 0, firstTry: {}, t0: 0 };`;

const SCENES = [
  ['home', `localStorage.clear(); S.probed=true; pendingRun=null; save(); renderHome();`],
  ['home-resume', `S.probed=true; pendingRun={ carId:'car1', steps:[{t:'learn',c:'一'},{t:'quiz',c:'一'},{t:'learn',c:'二'},{t:'quiz',c:'二'}], i:1 }; renderHome();`],
  ['garage', `S.probed=true; S.unlocked=CARS.map(c=>c.id); save(); renderGarage();`],
  ['learn', `${FAKE_RUN} renderLearn('火');`],
  ['quiz-listen', `${FAKE_RUN} S._run.i=2; renderQuiz('火','listen',false);`],
  ['quiz-pic', `${FAKE_RUN} S._run.i=3; renderQuiz('火','pic',false);`],
  ['done', `${FAKE_RUN} S.today={day:'?',chars:['火','上','下'],stars:2,reviewed:0}; S.unlocked=['car1','car2']; renderDone();`],
  ['parent', `S.probed=true; S.mem={火:{lv:2,due:0,ok:2,bad:0}}; S.today={day:'?',chars:['火'],stars:1,reviewed:3}; renderParent();`],
  ['probe', `S._probe={list:['山','水','火','大','小','车'],i:2}; renderProbe();`],
];

/* ---------- 极简 PNG 解码（8 位 RGB/RGBA，非隔行，够读 Chrome 截图） ---------- */
function decodePng(buf){
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('不是 PNG');
  let off = 8, w = 0, h = 0, colorType = 0, bitDepth = 0, interlace = 0;
  const idat = [];
  while (off < buf.length){
    const len = buf.readUInt32BE(off); const type = buf.toString('ascii', off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR'){ w = data.readUInt32BE(0); h = data.readUInt32BE(4); bitDepth = data[8]; colorType = data[9]; interlace = data[12]; }
    else if (type === 'IDAT') idat.push(data);
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  if (bitDepth !== 8 || interlace !== 0 || (colorType !== 6 && colorType !== 2)) throw new Error('不支持的 PNG 格式');
  const bpp = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = w * bpp;
  const out = Buffer.alloc(w * h * bpp);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++){
    const f = raw[y * (stride + 1)];
    const line = Buffer.from(raw.subarray(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let x = 0; x < stride; x++){
      const a = x >= bpp ? line[x - bpp] : 0, b = prev[x], c = x >= bpp ? prev[x - bpp] : 0;
      let v = line[x];
      if (f === 1) v = (v + a) & 255;
      else if (f === 2) v = (v + b) & 255;
      else if (f === 3) v = (v + ((a + b) >> 1)) & 255;
      else if (f === 4){ const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v = (v + (pa <= pb && pa <= pc ? a : (pb <= pc ? b : c))) & 255; }
      line[x] = v;
    }
    line.copy(out, y * stride);
    prev = line;
  }
  return { w, h, bpp, data: out };
}

function diffPng(a, b){
  if (a.w !== b.w || a.h !== b.h) return { ratio: 1, note: `尺寸不同 ${a.w}x${a.h} vs ${b.w}x${b.h}` };
  let bad = 0, worst = 0;
  const n = a.w * a.h;
  for (let i = 0; i < n; i++){
    const oa = i * a.bpp, ob = i * b.bpp;
    const d = Math.max(Math.abs(a.data[oa] - b.data[ob]), Math.abs(a.data[oa + 1] - b.data[ob + 1]), Math.abs(a.data[oa + 2] - b.data[ob + 2]));
    if (d > worst) worst = d;
    if (d > MAX_CHANNEL_DELTA) bad++;
  }
  return { ratio: bad / n, worst, bad };
}

/* ---------- 驱动 Chrome ---------- */
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'zg-vis-'));
const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile,
  '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars', '--mute-audio',
  '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
const wait = ms => new Promise(r => setTimeout(r, ms));
let port = 0;
for (let i = 0; i < 100; i++){
  const f = path.join(profile, 'DevToolsActivePort');
  if (fs.existsSync(f)){ const l = fs.readFileSync(f, 'utf8').split('\n')[0].trim(); if (l){ port = Number(l); break; } }
  await wait(100);
}
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r, { once: true }));
let id = 0; const pend = new Map();
ws.addEventListener('message', ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pend.has(m.id)){ const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); }
});
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pend.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })); });
const evalIn = async expr => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval failed');
  return r.result.value;
};

await send('Page.enable'); await send('Runtime.enable');
await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: true });
await send('Page.navigate', { url: PAGE });
await wait(1200);
// 关掉所有动画和飘落粒子，截图才是确定的
await evalIn(`(() => {
  const st = document.createElement('style');
  st.textContent = '*,*::before,*::after{animation:none!important;transition:none!important}';
  document.head.appendChild(st);
  try { stopIdleHint(); } catch(e){}
  return true;
})()`);

fs.mkdirSync(DIFF_DIR, { recursive: true });
if (UPDATE) fs.mkdirSync(BASE, { recursive: true });

let failed = 0, compared = 0;
for (const [name, setup] of SCENES){
  // 每次都用同一个种子：题目选项会随机打乱，不固定种子的话每次截图都不一样
  await evalIn(`Math.random = (function(){ let s = 7; return function(){ s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; })();`);
  await evalIn(setup);
  await wait(220);
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  const png = Buffer.from(shot.data, 'base64');
  const file = path.join(BASE, name + '.png');
  if (UPDATE || !fs.existsSync(file)){
    fs.writeFileSync(file, png);
    console.log(`save ${name}${UPDATE ? '' : '（首次，已记为基线）'}`);
    continue;
  }
  const d = diffPng(decodePng(fs.readFileSync(file)), decodePng(png));
  compared++;
  if (d.ratio > MAX_DIFF_RATIO){
    failed++;
    fs.writeFileSync(path.join(DIFF_DIR, name + '-new.png'), png);
    console.log(`FAIL ${name}: ${(d.ratio * 100).toFixed(2)}% 像素不同（最大差 ${d.worst}），新图存到 visual-diff/`);
  } else {
    console.log(`ok   ${name}  ${(d.ratio * 100).toFixed(3)}%`);
  }
}

console.log('────────────────────────');
if (failed){
  console.log(`视觉回归失败 ${failed} 个；确认是有意改动就跑 node visual.mjs --update 接受新基线`);
  chrome.kill(); process.exit(1);
}
console.log(compared ? `视觉回归通过 ${compared} 个界面` : '已写入基线');
chrome.kill(); process.exit(0);
