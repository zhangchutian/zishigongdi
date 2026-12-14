// 语音覆盖自检（真 Chrome）：没有中文系统语音的安卓机，网页版能不能自己改放离线语音包
//   1) 语音包文件真的能加载、能解码（不是 404、不是类型错）
//   2) 真正的播放路径：自动引擎选中语音包，SAY 会真的发出 mp3 请求
//   3) 整局开场没有任何 JS 报错（语音回调没把流程卡死）
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { findChrome } from './chrome-path.mjs';

// 服务器根必须是仓库根：网页在 /web/，语音包在 /miniprogram/audio/，用的就是线上那套相对路径
const ROOT = path.resolve('..');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.png': 'image/png',
  '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);
  const file = path.join(ROOT, url === '/' ? 'web/index.html' : url);
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); res.end('nope'); return; }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Accept-Ranges': 'bytes' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/web/index.html`;

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'zg-voice-'));
const chrome = spawn(findChrome(), ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile,
  '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--mute-audio',
  '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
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
let id = 0; const pend = new Map(); const errors = [];
ws.addEventListener('message', ev => { const m = JSON.parse(ev.data);
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text);
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text);
  if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); } });
const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pend.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })); });
const evalIn = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval failed'); return r.result.value; };

let pass = 0, fail = 0;
const check = (n, c, e) => { if (c) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + (e ? '  → ' + e : '')); } };

await send('Page.enable'); await send('Runtime.enable'); await send('Log.enable');
await send('Network.enable');
const mp3Requests = [];
ws.addEventListener('message', ev => { const m = JSON.parse(ev.data);
  if (m.method === 'Network.responseReceived' && /\.mp3$/.test(m.params.response.url)) mp3Requests.push(m.params.response.status); });
await send('Page.navigate', { url: BASE });
await wait(2500);

check('页面正常渲染', (await evalIn('document.title')).includes('识字工程队'));
check('语音包文件能解码（不是 404）', await evalIn(`new Promise((res) => {
  const a = new Audio('../miniprogram/audio/a/571f.mp3');
  a.onloadedmetadata = () => res(a.duration > 0);
  a.onerror = () => res(false);
  setTimeout(() => res(false), 3000);
})`) === true);

check('探测到语音包可用', await evalIn('VOICE.probe(); new Promise(r => setTimeout(() => r(VOICE.packState() === true), 1500))') === true);
// 有的 headless Chrome 自带中文语音，那就跳过"自动"断言，直接测强制语音包这条路
const hasZh = await evalIn('TTS.ok && TTS.hasZh()');
if (hasZh) console.log('  ..   这台 Chrome 自带中文语音，跳过「自动选语音包」断言');
else check('没有中文语音 → 自动选语音包', await evalIn('VOICE.engine()') === 'pack', await evalIn('VOICE.engine()'));
await evalIn(`S.voice = 'pack'; save();`);
check('强制语音包后引擎=pack', await evalIn('VOICE.engine()') === 'pack', await evalIn('VOICE.engine()'));

// 走一遍真实开场：点开始 → 讲字页，语音应该请求 a/xxxx.mp3
const before = mp3Requests.length;
await evalIn(`S.probed = true; save(); document.querySelector('[data-act="start"]').click()`);
await wait(2500);
check('开场后进入讲字页', (await evalIn('!!document.querySelector("#learnMorph")')) === true);
check('SAY 真的去取了字的 mp3', mp3Requests.length > before, mp3Requests.slice(before).join(','));
check('语音包请求全部 200', mp3Requests.every(s => s === 200), mp3Requests.join(','));
check('流程没被语音卡死（选项可点或已进入下一步）',
  (await evalIn(`!!document.querySelector('.opt.ready, .learn-next, [data-act="learned"]')`)) === true);

check('全程没有 JS 报错', errors.length === 0, errors.join(' | '));

console.log(`\n──────── 通过 ${pass}  失败 ${fail} ────────`);
chrome.kill(); server.close();
process.exit(fail ? 1 : 0);
