// 网页版 PWA 自检：本地起个静态服务器，用真 Chrome 验证
//   1) Service Worker 能注册、能接管页面
//   2) 离线（模拟断网）刷新还能打开、还能玩到首页
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { findChrome } from './chrome-path.mjs';

const ROOT = path.resolve('../web');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(ROOT, url === '/' ? 'index.html' : url);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('nope'); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/index.html`;

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'zg-pwa-'));
const chrome = spawn(findChrome(), ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile,
  '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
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
ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); } });
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pend.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })); });
const evalIn = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval failed'); return r.result.value; };

let pass = 0, fail = 0;
const check = (n, c, e) => { if (c) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + (e ? '  → ' + e : '')); } };

await send('Page.enable'); await send('Runtime.enable');
await send('Page.navigate', { url: BASE });
await wait(2500);

check('页面正常渲染', (await evalIn('document.title')).includes('识字工程队'), await evalIn('document.title'));
const regs = await evalIn(`navigator.serviceWorker.getRegistrations().then(r => r.length)`);
check('Service Worker 注册成功', regs === 1, String(regs));
await wait(1500);
const keys = await evalIn(`caches.keys()`);
check('缓存已建立', keys.length === 1, JSON.stringify(keys));
const cached = await evalIn(`caches.open(${JSON.stringify((await evalIn('caches.keys()'))[0])}).then(c => c.keys()).then(k => k.map(r => r.url))`);
check('index.html 进了缓存', cached.some(u => u.endsWith('/index.html')), JSON.stringify(cached));

// 再刷新一次，让 SW 接管（第一次导航时 SW 还没 claim）
await send('Page.navigate', { url: BASE });
await wait(2000);
check('刷新后由 SW 接管', await evalIn('!!navigator.serviceWorker.controller') === true);

// 断网 + 刷新
await send('Network.enable');
await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: 0, uploadThroughput: 0 });
await send('Page.reload', { ignoreCache: true });
await wait(2500);
const home = await evalIn('document.body.innerText');
check('断网也能打开首页', home.includes('识字工程队'), home.slice(0, 60).replace(/\s+/g, ' '));
check('断网时脚本也活着（按钮在）', await evalIn(`!!document.querySelector('[data-act="start"]')`));
check('断网时没有报错弹层', !home.includes('出错'));

console.log(`\n──────── 通过 ${pass}  失败 ${fail} ────────`);
ws.close(); chrome.kill(); server.close();
process.exit(fail ? 1 : 0);
