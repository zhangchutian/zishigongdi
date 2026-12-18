// 响应式抽查：手机 / 平板 / 桌面视口下，逐屏量横向溢出与点击区，并留几张截图
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { findChrome } from './chrome-path.mjs';
const CHROME = findChrome();
const PAGE = 'file:///' + path.resolve('../web/index.html').replace(/\\/g, '/');
const OUT = path.resolve('shots-browser', 'responsive');
fs.mkdirSync(OUT, { recursive: true });
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'zg-resp-'));
const CHROME_ARGS = [
  '--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile,
  '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars',
  '--mute-audio', '--allow-file-access-from-files',
];
// 设 ZG_REAL_SCROLLBARS=1 时不加 --hide-scrollbars，用来核对滚动条本身是否被页面样式隐藏
if (process.env.ZG_REAL_SCROLLBARS === '1') CHROME_ARGS.splice(CHROME_ARGS.indexOf('--hide-scrollbars'), 1);
if (process.env.ZG_NO_SANDBOX) CHROME_ARGS.push('--no-sandbox');
CHROME_ARGS.push('about:blank');
const chrome = spawn(CHROME, CHROME_ARGS, { stdio: 'ignore' });
const wait = ms => new Promise(r => setTimeout(r, ms));
let port = 0;
for (let i = 0; i < 200; i++) {
  const f = path.join(profile, 'DevToolsActivePort');
  if (fs.existsSync(f)) {
    const l = fs.readFileSync(f, 'utf8').split('\n')[0].trim();
    if (l) { port = Number(l); break; }
  }
  await wait(100);
}
if (!port) { chrome.kill(); throw new Error('Chrome DevTools port not up'); }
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

const VIEWPORTS = [
  ['小屏手机', 320, 568, true],
  ['手机 SE', 375, 667, true],
  ['手机 14', 390, 844, true],
  ['大手机', 430, 932, true],
  ['手机横屏', 667, 375, true],
  ['小平板竖屏', 768, 1024, true],
  ['平板竖屏', 820, 1180, true],
  ['平板横屏', 1024, 768, true],
  ['平板横屏大', 1366, 1024, true],
  ['笔记本', 1280, 800, false],
  ['网页 1440', 1440, 900, false],
  ['网页 1920', 1920, 1080, false],
];

const SETUP = {
  home: `S.probed = true; S.unlocked = CARS.slice(0,8).map(c=>c.id); S.words = {a:1}; S.haulLog=[]; S.haulN=0; save(); renderHome();`,
  garage: `S.probed = true; S.unlocked = CARS.map(c=>c.id); save(); renderGarage();`,
  learn: `S.probed = true; S.unlocked = CARS.filter(c=>c.id!=='car1').map(c=>c.id); save(); startRun();`,
  word: `S._run={car:CARS[0],replayMode:false,fixed:{},steps:[{t:'word',w:'大山',a:'大',b:'山'}],i:0,wrong:0,starChars:[],firstTry:{},word:'大山'}; renderWord(S._run.steps[0]);`,
  quiz: `S._run={car:CARS[0],replayMode:false,fixed:{},steps:[{t:'listen',c:'大'}],i:0,wrong:0,starChars:[],firstTry:{}}; renderQuiz('大','listen',false);`,
  quizpic: `S._run={car:CARS[0],replayMode:false,fixed:{},steps:[{t:'pic',c:'大'}],i:0,wrong:0,starChars:[],firstTry:{}}; renderQuiz('大','pic',false);`,
  probe: `S._probe={list:['大','小','山','水','火','土'],i:2}; renderProbe();`,
  parent: `renderParent();`,
  rad: `S.rad = {done:0, rounds:0}; S._rad = null; radStart();`,
  radDone: `S._rad={target:'好',parts:['女','子'],layout:'lr'}; S.rad={done:5,rounds:5}; renderRadDone(S._rad);`,
  puzzle: `S.pz={pieces:9,done:0,streak:0}; S._run={car:CARS[0],steps:[],i:0,t0:Date.now()}; renderDone(); document.querySelector('[data-act="pzstart"]').click();`,
  puzzle12: `S._run={car:CARS[0],steps:[],i:0,t0:Date.now()}; S.pz={pieces:12}; pzStart();`,
  puzzle16: `S._run={car:CARS[0],steps:[],i:0,t0:Date.now()}; S.pz={pieces:16}; pzStart();`,
  words: `S.words={}; CARS.slice(0,12).forEach(c=>{S.words[c.id]=CHARS[c.chars[0]].word}); S.haulLog=[{w:'大山'},{w:'大火'}]; renderWords();`,
  haul: `S.unlocked=CARS.map(c=>c.id); save(); S._haul=null; startHaul();`,
  haulDone: `S._haul={got:['大山','大火','大小']}; renderHaulDone();`,
  done: `S.today.chars=['一','大','小']; S.today.stars=2; S._run={car:CARS[0],steps:[],i:0,t0:Date.now()}; renderDone();`,
  badges: `renderBadges();`,
};

const CHECK = `(() => {
  const vw = document.documentElement.clientWidth;
  const screen = document.querySelector('.screen');
  const sr = screen ? screen.getBoundingClientRect() : null;
  const out = [];
  const small = [];
  if (screen) {
    screen.querySelectorAll('*').forEach(el => {
      if (el.closest('.award-mask,.fw-layer,.toast')) return;
      if (el.ownerSVGElement) return; // SVG 内部图元由根 <svg> 裁剪，只量根节点
      const cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden') return;
      const r = el.getBoundingClientRect();
      if (r.width < 1 || r.height < 1) return;
      if (r.right > vw + 1 || r.left < -1 || r.right > sr.right + 1 || r.left < sr.left - 1)
        out.push({ t:'overflow', tag: el.tagName + '.' + (typeof el.className === 'string' ? el.className.slice(0,28) : ''), l:Math.round(r.left), r:Math.round(r.right) });
    });
  }
  document.querySelectorAll('button').forEach(b => {
    if (!b.offsetParent || b.closest('.award-mask')) return;
    const r = b.getBoundingClientRect();
    if (r.width < 44 || r.height < 44) small.push({ text:(b.textContent||'').trim().slice(0,14), w:Math.round(r.width), h:Math.round(r.height) });
  });
  const startBtn = document.getElementById('startBtn');
  let cta = null;
  if (startBtn) { const r = startBtn.getBoundingClientRect(); cta = { top:Math.round(r.top), bottom:Math.round(r.bottom), inFold: r.bottom <= innerHeight + 1 }; }
  return {
    vw, scrollW: document.documentElement.scrollWidth,
    screenW: sr ? Math.round(sr.width) : null,
    screenScroll: screen ? { sh: screen.scrollHeight, ch: screen.clientHeight } : null,
    overflow: out.slice(0, 6), overflowN: out.length,
    small: small.slice(0, 6), smallN: small.length, cta,
  };
})()`;

const SHOTS = new Set(['390x844 home', '768x1024 home', '1024x768 home', '1440x900 home', '1024x768 learn', '390x844 rad', '1280x800 home', '1024x768 parent', '320x568 home']);
const ONLY_VIEWS = (process.env.ZG_VIEWS || '').split(',').filter(Boolean).map(Number);
const SHOT_ALL = process.env.ZG_SHOTS === 'all';
const REPORT = process.env.ZG_TAG ? `report-${process.env.ZG_TAG}.json` : 'report.json';
const report = [];
try {
  await send('Page.enable'); await send('Runtime.enable');
  for (const [label, w, h, mobile] of VIEWPORTS) {
    if (ONLY_VIEWS.length && !ONLY_VIEWS.includes(w)) continue;
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile });
    await send('Page.navigate', { url: PAGE + '?vp=' + w + 'x' + h });
    for (let i = 0; i < 60; i++) { await wait(100); try { if (await evalIn(`typeof S === 'object' && typeof renderHome === 'function'`)) break; } catch {} }
    await evalIn(`try{localStorage.clear()}catch(e){}; location.reload(); true`);
    for (let i = 0; i < 80; i++) { await wait(100); try { if (await evalIn(`typeof S === 'object' && typeof S.probed !== 'undefined' && typeof renderHome === 'function' && document.getElementById('screen').children.length > 0`)) break; } catch {} }
    await wait(300);
    const meta = await evalIn(`JSON.stringify({ innerW:innerWidth, innerH:innerHeight, mq600: matchMedia('(min-width:600px)').matches, mq1000: matchMedia('(min-width:1000px)').matches, screenMax: getComputedStyle(document.querySelector('.screen')).maxWidth })`);
    const m = JSON.parse(meta);
    console.log(`\n=== ${label} ${w}x${h}${mobile ? ' (触摸/移动)' : ' (桌面)'} | 600宽=${m.mq600} 1000宽=${m.mq1000} 内容宽上限=${m.screenMax}`);
    for (const [name, setup] of Object.entries(SETUP)) {
      try {
        await evalIn(setup);
        await wait(450);
        const r = await evalIn(CHECK);
        report.push({ label, w, h, name, ...r });
        const flags = [];
        if (r.overflowN) flags.push(`横向溢出 ${r.overflowN}`);
        if (r.smallN) flags.push(`小点击区 ${r.smallN}`);
        if (r.scrollW > r.vw + 1) flags.push(`文档横向滚动 ${r.scrollW}>${r.vw}`);
        if (name === 'home' && r.cta && !r.cta.inFold) flags.push(`开工按钮在折叠线下(bottom=${r.cta.bottom}>${h})`);
        if (name === 'home' && r.screenScroll && r.screenScroll.sh > r.screenScroll.ch + 1) flags.push(`首页内容高于视口(可滚 ${r.screenScroll.sh}/${r.screenScroll.ch})`);
        if (name === 'garage') {
          const cols = await evalIn(`getComputedStyle(document.querySelector('.garage')).gridTemplateColumns.split(' ').length`);
          r.garageCols = cols;
        }
        console.log(`  ${flags.length ? 'WARN' : 'ok  '} ${name}${flags.length ? '  ' + flags.join('；') : ''}  [屏宽${r.screenW}${name === 'garage' ? ' 车库' + r.garageCols + '列' : ''}]`);
        if (r.overflowN) for (const o of r.overflow) console.log('        ', JSON.stringify(o));
        if (r.smallN) for (const o of r.small) console.log('         小按钮', JSON.stringify(o));
        if (SHOT_ALL || SHOTS.has(`${w}x${h} ${name}`)) {
          const shot = await send('Page.captureScreenshot', { format: 'png' });
          fs.writeFileSync(path.join(OUT, `${label}-${w}x${h}-${name}.png`), Buffer.from(shot.data, 'base64'));
        }
      } catch (e) {
        console.log(`  ERR  ${name}: ${String(e.message).slice(0, 160)}`);
      }
    }
  }
  fs.writeFileSync(path.join(OUT, REPORT), JSON.stringify(report, null, 1));
} finally {
  try { ws.close(); } catch {}
  try { chrome.kill(); } catch {}
}
console.log('\n截图与明细:', OUT);
process.exit(0);
