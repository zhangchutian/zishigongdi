// 体检：在小屏/常规屏上逐屏量宽度与点击目标，找出越界与过小按钮
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { findChrome } from './chrome-path.mjs';
const CHROME = findChrome();
const PAGE = 'file:///' + path.resolve('../web/index.html').replace(/\\/g, '/');
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'zg-lay-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile,
  '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars',
  '--mute-audio', '--allow-file-access-from-files', 'about:blank',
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

await send('Page.enable'); await send('Runtime.enable');

const CHECK = `(() => {
  const vw = document.documentElement.clientWidth;
  const out = [];
  document.querySelectorAll('#screen *').forEach(el => {
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    if (r.right > vw + 1 || r.left < -1) out.push({ t: 'overflow', tag: el.tagName + '.' + (el.className || ''), left: Math.round(r.left), right: Math.round(r.right), vw });
  });
  const btns = [...document.querySelectorAll('button')].filter(b => b.offsetParent);
  btns.forEach(b => {
    const r = b.getBoundingClientRect();
    if (r.height < 44 || r.width < 44) out.push({ t: 'small-btn', text: (b.textContent || '').trim().slice(0, 20), w: Math.round(r.width), h: Math.round(r.height) });
  });
  return { vw, scrollW: document.body.scrollWidth, out };
})()`;

for (const [w, h] of [[375, 667], [390, 844], [430, 932]]) {
  await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: PAGE });
  await wait(1200);
  const screens = [
    ['home', `S.probed = true; save(); renderHome();`],
    ['garage', `S.probed = true; S.unlocked = CARS.map(c=>c.id); save(); renderGarage();`],
    ['learn', `S.probed = true; S.unlocked = CARS.filter(c=>c.id!=='car1').map(c=>c.id); save(); startRun();`],
    ['parent', `renderParent();`],
  ];
  for (const [name, setup] of screens) {
    await evalIn(setup);
    await wait(700);
    const r = await evalIn(CHECK);
    const tag = `${w}x${h} ${name}`;
    if (r.out.length === 0) console.log(`ok   ${tag}`);
    else {
      console.log(`WARN ${tag}: scrollW=${r.scrollW} vw=${r.vw}`);
      for (const o of r.out.slice(0, 6)) console.log('     ' + JSON.stringify(o));
    }
  }
}
console.log('done');
chrome.kill();
process.exit(0);
