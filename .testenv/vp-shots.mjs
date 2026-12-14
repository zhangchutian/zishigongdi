// 拼形状在「真实手机视口」下的样子：390x730（iPhone 13 类）、375x553（SE 带工具栏）
// 不再用 --window-size（无头窗口含浏览器 UI，实际视口会被减掉一大截），改用 Emulation 覆盖视口。
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { findChrome } from './chrome-path.mjs';

const CHROME = findChrome();
const PAGE = 'file:///' + path.resolve('../web/index.html').replace(/\\/g, '/');
const OUT = path.resolve('shots-browser');
fs.mkdirSync(OUT, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms));

async function shoot(width, height, tag) {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'zg-vp-'));
  const chrome = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile,
    '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars',
    '--mute-audio', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
  let port = 0;
  for (let i = 0; i < 100; i++) {
    const f = path.join(profile, 'DevToolsActivePort');
    if (fs.existsSync(f)) { port = Number(fs.readFileSync(f, 'utf8').split('\n')[0].trim()); if (port) break; }
    await wait(100);
  }
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r, { once: true }));
  let id = 0; const pend = new Map();
  ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id && pend.has(m.id)) { const p = pend.get(m.id); pend.delete(m.id); m.error ? p.rej(new Error(JSON.stringify(m.error))) : p.res(m.result); } });
  const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pend.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })); });
  const evalIn = async expr => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description); return r.result.value; };
  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: PAGE });
  await wait(1500);
  await evalIn(`S.probed=true; S.unlocked=CARS.map(c=>c.id); save(); S._run={car:CARS[0],steps:[],i:0,t0:Date.now()}; renderDone(); document.querySelector('[data-act="pzstart"]').click()`);
  await wait(500);
  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, `39-${tag}.png`), Buffer.from(r.data, 'base64'));
  console.log(tag, await evalIn(`JSON.stringify((()=>{
    const q=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return {t:Math.round(r.top),b:Math.round(r.bottom),h:Math.round(r.height)};};
    const tray=document.getElementById('pzTray');
    return {ih:innerHeight, board:q('#pzBoard'), tray:q('#pzTray'), btn:q('.ghost-btn'),
      tagDisp:(()=>{const t=document.querySelector('.pz-screen .tag');return t?getComputedStyle(t).display:'none'})()+(matchMedia('(max-height:700px)').matches?' MQ':' noMQ'), docH:document.documentElement.scrollHeight, screenH:q('.pz-screen'),
      traysBottom:Math.round(tray.getBoundingClientRect().bottom),
      overlap: tray.getBoundingClientRect().bottom > (document.querySelector('.ghost-btn').getBoundingClientRect().top || 1e9)};})())`));
  chrome.kill();
}

await shoot(390, 730, 'puzzle-390x730');
await shoot(375, 553, 'puzzle-375x553');
