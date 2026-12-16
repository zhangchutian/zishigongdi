// 验证全部 54 张卡通车图在手机视口：讲字页/拼词页够大、原色、不灰化
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { findChrome } from './chrome-path.mjs';

const CHROME = findChrome();
const PAGE = 'file:///' + path.resolve('../web/index.html').replace(/\\/g, '/');
const OUT = path.resolve('shots-browser');
const wait = ms => new Promise(r => setTimeout(r, ms));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'zg-art-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile,
  '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars',
  '--mute-audio', '--window-size=390,844', '--allow-file-access-from-files', 'about:blank',
], { stdio: 'ignore' });
let ok = true;
try {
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
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { const { res, rej } = pend.get(m.id); pend.delete(m.id); m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result); }
  });
  const send = (method, params = {}) => new Promise((res, rej) => { const mid = ++id; pend.set(mid, { res, rej }); ws.send(JSON.stringify({ id: mid, method, params })); });
  const ev = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval failed');
    return r.result.value;
  };
  const shot = async name => {
    const r = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(r.data, 'base64'));
  };
  const check = (name, pass, detail = '') => { console.log((pass ? 'ok   ' : 'FAIL ') + name + (detail ? '  → ' + detail : '')); if (!pass) ok = false; };

  await send('Page.enable'); await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await send('Page.navigate', { url: PAGE });
  await wait(1000);
  await ev(`S.probed=true; save();`);

  const ids = await ev(`CARS.filter(c => c.pic).map(c => c.id)`);
  check('网页里找到了 54 辆卡通车', ids.length === 54, ids.join(','));
  for (const cid of ids) {
    await ev(`S.unlocked = CARS.filter(c=>c.id!=='${cid}').map(c=>c.id); save(); renderHome(); startRun();`);
    await wait(800);
    const m = await ev(`(() => {
      const big = document.querySelector('.car-big .car-img');
      const r = big && big.getBoundingClientRect();
      const screen = document.querySelector('.screen');
      const btn = document.querySelector('[data-act="learned"]');
      const br = btn && btn.getBoundingClientRect();
      return { hero: !!big && !!big.closest('.car-big.car-hero'), data: !!big && big.src.startsWith('data:image/png;base64,'),
        natural: big && [big.naturalWidth, big.naturalHeight], w: r && r.width, h: r && r.height,
        filter: big && getComputedStyle(big.closest('.car-big')).filter, opacity: big && getComputedStyle(big.closest('.car-big')).opacity,
        buttonInView: br.bottom <= innerHeight + 1, bh: br.bottom, vh: innerHeight,
        scroll: screen && [screen.scrollHeight, screen.clientHeight], title: document.querySelector('.tag')?.textContent };
    })()`);
    check(cid + ' 讲字页卡通车图大而原色', m.hero && m.data && m.w >= 230 && m.natural[0] === 240 && m.filter === 'none' && m.opacity === '1',
      `w=${m.w?.toFixed(1)} h=${m.h?.toFixed(1)} natural=${m.natural} filter=${m.filter} opacity=${m.opacity}`);
    console.log(`     ${m.title} · button bottom ${m.bh?.toFixed(0)} / ${m.vh} · scroll ${m.scroll}`);
    if (cid === 'dino7') await shot('27-dino-hero-390x844');
  }

  // 拼词页：同一辆三角龙，车图也应当是同一张大图
  await ev(`(() => { const R=S._run; const i=R.steps.findIndex(s=>s.t==='word'); R.i=i; renderStep(); return i; })()`);
  await wait(600);
  const wm = await ev(`(() => { const big=document.querySelector('#wordCar .car-img'); const r=big.getBoundingClientRect();
    return { hero: !!big.closest('.car-big.car-hero'), w:r.width, h:r.height, filter:getComputedStyle(big.closest('.car-big')).filter,
      opacity:getComputedStyle(big.closest('.car-big')).opacity, title:document.querySelector('.tag')?.textContent,
      scroll:(s=>[s.scrollHeight,s.clientHeight])(document.querySelector('.screen')) }; })()`);
  check('三角龙拼词页卡通车图大而原色', wm.hero && wm.w >= 230 && wm.filter === 'none' && wm.opacity === '1',
    `${wm.title} w=${wm.w.toFixed(1)} h=${wm.h.toFixed(1)} filter=${wm.filter} opacity=${wm.opacity} scroll=${wm.scroll}`);
  await shot('28-dino-word-390x844');
  console.log(ok ? '\nART CHECK PASS' : '\nART CHECK FAIL');
  ws.close();
} finally {
  chrome.kill();
}
process.exit(ok ? 0 : 1);
