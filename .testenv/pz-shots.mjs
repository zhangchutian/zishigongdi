// 只为看图：拼形状（收工页入口 / 9 块 / 拿起 / 放错提示 / 拼好 / 12 块 / 16 块）
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { findChrome } from './chrome-path.mjs';
const CHROME = findChrome();
const PAGE = 'file:///' + path.resolve('../web/index.html').replace(/\\/g, '/');
const OUT = path.resolve('shots-browser');
fs.mkdirSync(OUT, { recursive: true });

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'zg-pz-'));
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
  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(r.data, 'base64'));
};

await send('Page.enable'); await send('Runtime.enable');
await send('Page.navigate', { url: PAGE });
await wait(1200);

// 收工页：车刚修好
await evalIn(`S.probed=true; S.unlocked=CARS.map(c=>c.id); save();
  S._run={car:CARS[0],steps:[],i:0,t0:Date.now()}; renderDone();`);
await wait(400);
await shot('30-done-pz-entry');

// 点进拼形状
await evalIn(`document.querySelector('[data-act="pzstart"]').click()`);
await wait(500);
await shot('31-puzzle-9');
console.log(await evalIn(`JSON.stringify({
  b:S._pz.b, cw:S._pz.geo.cw, ch:S._pz.geo.ch, car:S._pz.car.id,
  slotStyle:document.querySelector('.pz-slot').getAttribute('style'),
  boardStyle:document.getElementById('pzBoard').getAttribute('style'),
  board:(()=>{const r=document.getElementById('pzBoard').getBoundingClientRect();return [Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]})(),
  slots:[...document.querySelectorAll('.pz-slot')].map(s=>{const r=s.getBoundingClientRect();return [Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]}),
  ghost:(()=>{const r=document.querySelector('.pz-ghost svg').getBoundingClientRect();return [Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)]})(),
  cellbox:pzCellBox(S._pz.geo, S._pz.geo.pieces[0], S._pz.b),
  x0:S._pz.geo.pieces[0].x0,
  nslots:document.querySelectorAll('.pz-slot').length
})`));

// 拿起一块（看选中光圈）
await evalIn(`pzPick(0)`);
await wait(400);
await shot('32-puzzle-picked');

// 那一块连错两次（看提示框）
await evalIn(`pzSlot(1); pzSlot(1)`);
await wait(600);
await shot('33-puzzle-hint');

// 先放 5 块：看拼合处的舌头对不对
await evalIn(`pzSlot(0); pzPick(1);pzSlot(1); pzPick(2);pzSlot(2); pzPick(3);pzSlot(3); pzPick(4);pzSlot(4)`);
await wait(600);
await shot('34-puzzle-partial');
console.log(await evalIn(`JSON.stringify([...document.querySelectorAll('#pzBoard .pz-piece')].slice(0,1).map(p=>{
  const svg=p.querySelector('svg'); const t=p.querySelector('text'); const cs=getComputedStyle(t);
  const m=svg.getScreenCTM();
  return {viewBox:svg.getAttribute('viewBox'), fs:cs.fontSize, fam:cs.fontFamily.slice(0,60),
          ctm:[m.a,m.d], bb:t.getBBox() && [t.getBBox().x,t.getBBox().y,t.getBBox().width,t.getBBox().height]};
}))`));

// 再看一下整车（peek 蒙层）
await evalIn(`pzPeek()`);
await wait(600);
await shot('35-puzzle-peek');

// 全拼好（开走前的一下）
await evalIn(`const P=S._pz; for(let k=5;k<P.geo.pieces.length;k++){ if(!P.geo.pieces[k].placed){ pzPick(k); pzSlot(k); } }`);
await wait(400);
await shot('34b-puzzle-full');

// 12 块（4×3）
await evalIn(`S._pz=null; S.pz.pieces=12; renderDone(); document.querySelector('[data-act="pzstart"]').click()`);
await wait(500);
await shot('36-puzzle-12');

// 16 块（4×4）
await evalIn(`S._pz=null; S.pz.pieces=16; renderDone(); document.querySelector('[data-act="pzstart"]').click()`);
await wait(500);
await shot('37-puzzle-16');
console.log(await evalIn(`JSON.stringify({
  screen:(()=>{const s=document.querySelector('.screen');return [s.scrollHeight,s.clientHeight,s.scrollTop]})(),
  tray:(()=>{const r=document.getElementById('pzTray').getBoundingClientRect();return [Math.round(r.y),Math.round(r.height)]})(),
  btn:(()=>{const b=document.querySelector('.ghost-btn').getBoundingClientRect();return [Math.round(b.y),Math.round(b.height)]})(),
  tiles:[...document.querySelectorAll('#pzTray .pz-piece')].map(p=>Math.round(p.getBoundingClientRect().width))
})`));

console.log('done');
chrome.kill();
process.exit(0);
