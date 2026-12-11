// 只为看图：把全部车辆解锁，拍一张长图车库 + 恐龙/坦克的讲字页
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PAGE = 'file:///' + path.resolve('../web/index.html').replace(/\\/g, '/');
const OUT = path.resolve('shots-browser');
fs.mkdirSync(OUT, { recursive: true });

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'zg-shot-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile,
  '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars',
  '--mute-audio', '--window-size=390,844', '--allow-file-access-from-files', 'about:blank',
], { stdio: 'ignore' });

const wait = ms => new Promise(r => setTimeout(r, ms));
let port = 0;
for (let i = 0; i < 100; i++) {
  const f = path.join(profile, 'DevToolsActivePort');
  if (fs.existsSync(f)) { const l = fs.readFileSync(f, 'utf8').split('\n')[0].trim(); if (l) { port = Number(l); break; } }
  await wait(100);
}
const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r, { once: true }));
let id = 0; const pend = new Map();
ws.addEventListener('message', ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); }
});
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pend.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })); });
const evalIn = async expr => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval failed');
  return r.result.value;
};
const shot = async name => {
  const r = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(r.data, 'base64'));
};

await send('Page.enable'); await send('Runtime.enable');
await send('Page.navigate', { url: PAGE });
await wait(1200);

// 全部解锁 + 拉高视口拍整页
await evalIn(`S.unlocked = CARS.map(c=>c.id); save(); renderGarage();`);
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 3100, deviceScaleFactor: 2, mobile: true });
await wait(500);
await shot('20-garage-all');

// 恐龙讲字页：把除 dino1 外的车全解锁，下一辆就是它
await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
await evalIn(`S.unlocked = CARS.filter(c=>c.id!=='dino1').map(c=>c.id); save(); startRun();`);
await wait(1000);
await shot('21-dino-learn');

// 坦克讲字页
await evalIn(`S.unlocked = CARS.filter(c=>c.id!=='tank').map(c=>c.id); save(); startRun();`);
await wait(1000);
await shot('22-tank-learn');

// 坦克的答题页（看 SVG 在选项里的大小）
await evalIn(`document.querySelector('[data-act="learned"]') && document.querySelector('[data-act="learned"]').click()`);
await wait(1400);
await shot('23-tank-quiz');

console.log('done');
chrome.kill();
process.exit(0);
