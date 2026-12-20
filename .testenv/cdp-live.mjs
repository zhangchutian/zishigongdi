// 用真 Chrome（无头）跑一遍真页面：抓控制台报错 + 每个界面截图。
// 不依赖任何第三方包，走 CDP over WebSocket（Node 22 自带 WebSocket）。
// 用法：node cdp-smoke.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

import { findChrome } from './chrome-path.mjs';
const CHROME = findChrome();
const PAGE = 'https://zhangchutian.github.io/zishigongdi/web/index.html';
const OUT = path.resolve('shots-live');
fs.mkdirSync(OUT, { recursive: true });

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'zg-cdp-'));
const chrome = spawn(CHROME, [
  '--headless=new',
  '--remote-debugging-port=0',
  '--user-data-dir=' + profile,
  '--no-first-run', '--no-default-browser-check',
  '--disable-gpu', '--hide-scrollbars', '--mute-audio',
  '--window-size=390,844',
  '--allow-file-access-from-files',
  'about:blank',
], { stdio: 'ignore' });

const wait = ms => new Promise(r => setTimeout(r, ms));

// 等 DevToolsActivePort
let port = 0;
for (let i = 0; i < 100; i++) {
  const f = path.join(profile, 'DevToolsActivePort');
  if (fs.existsSync(f)) {
    const line = fs.readFileSync(f, 'utf8').split('\n')[0].trim();
    if (line) { port = Number(line); break; }
  }
  await wait(100);
}
if (!port) { console.log('FAIL 拿不到调试端口'); chrome.kill(); process.exit(1); }

const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
let target = targets.find(t => t.type === 'page');
if (!target) { console.log('FAIL 没有 page target'); chrome.kill(); process.exit(1); }

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r, { once: true }));

let id = 0;
const pend = new Map();
const errors = [];
const logs = [];

ws.addEventListener('message', ev => {
  const m = JSON.parse(ev.data);
  if (m.id && pend.has(m.id)) {
    const { res, rej } = pend.get(m.id);
    pend.delete(m.id);
    m.error ? rej(new Error(JSON.stringify(m.error))) : res(m.result);
    return;
  }
  if (m.method === 'Runtime.exceptionThrown') {
    const d = m.params.exceptionDetails;
    errors.push((d.exception && d.exception.description) || d.text);
  }
  if (m.method === 'Runtime.consoleAPICalled') {
    const txt = (m.params.args || []).map(a => a.value !== undefined ? a.value : a.description).join(' ');
    logs.push(m.params.type + ': ' + txt);
    if (m.params.type === 'error') errors.push(txt);
  }
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') {
    errors.push(m.params.entry.text);
  }
});

const send = (method, params = {}) => new Promise((res, rej) => {
  const mid = ++id;
  pend.set(mid, { res, rej });
  ws.send(JSON.stringify({ id: mid, method, params }));
});

const evalIn = async expr => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || 'eval failed');
  return r.result.value;
};

const shot = async name => {
  const r = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(r.data, 'base64'));
};

await send('Page.enable');
await send('Runtime.enable');
await send('Log.enable');

await send('Page.navigate', { url: PAGE });
await wait(1400);

const results = [];
const check = (name, ok, extra = '') => {
  results.push({ name, ok, extra });
  console.log((ok ? '  ok   ' : '  FAIL ') + name + (extra ? '  → ' + extra : ''));
};

check('页面已渲染首页', await evalIn(`!!document.querySelector('[data-act="start"]')`));
check('开工按钮在 .startwrap 里', await evalIn(`!!document.querySelector('.startwrap #startBtn')`));
check('手指提示存在且未显示', await evalIn(`(()=>{const h=document.getElementById('homeHand');return !!h && !h.classList.contains('on')})()`));
check('背景尘土铺好了', await evalIn(`document.querySelectorAll('.ambient i').length`) === 10);
await shot('01-home');

// 等久不点 → 提示该亮了
await wait(4400);
check('4.2s 后出现"手指"和呼吸动画', await evalIn(`(()=>{const h=document.getElementById('homeHand'),b=document.getElementById('startBtn');return !!h && h.classList.contains('on') && b.classList.contains('breathe')})()`));
await shot('02-home-hint');

// 模拟一次真实触摸（pointerdown），看音频解锁有没有报错
await evalIn(`(()=>{const b=document.getElementById('startBtn');b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,clientX:195,clientY:560,pointerType:'touch'}));})()`);
await wait(80);
check('手指落下 → 出现涟漪', await evalIn(`document.querySelectorAll('.tap-ripple').length > 0`));
await wait(150);
check('AudioContext 状态可读', await evalIn(`typeof SFX.state === 'string'`), String(await evalIn('SFX.state')));
check('TTS 有 say/warm/unlock 接口', await evalIn(`typeof TTS.say==='function' && typeof TTS.warm==='function'`));

// 跳过摸底（真实用户第一次会先摸底，这里直接进一局看界面）
await evalIn(`S.probed = true; save();`);
await evalIn(`document.getElementById('startBtn').click()`);
await wait(600);
check('点到讲字页', await evalIn(`!!document.querySelector('.charbox')`));
check('首页手指提示已随换页消失', await evalIn(`!document.getElementById('homeHand')`));
check('讲字卡片上有手指提示', await evalIn(`!!document.querySelector('#learnMorph .hand.on')`));
await shot('03-learn');

await evalIn(`document.querySelector('#learnMorph').click()`);
await wait(150);
check('点卡片 → 有粒子/光环节点', await evalIn(`document.querySelectorAll('.fx-bit,.fx-ring').length > 0`), String(await evalIn('document.querySelectorAll(".fx-bit,.fx-ring").length')));
await shot('04-learn-tap');

// 走到选择题
await evalIn(`document.querySelector('[data-act="learned"]').click()`);
await wait(400);
await evalIn(`unlockOptions()`);
await wait(300);
check('到达选择题', await evalIn(`document.querySelectorAll('.opt').length >= 2`));
await shot('05-quiz');

const ans = await evalIn(`S._run.steps[S._run.i].c`);
// 把这字设成"已经答对两次"，再答对一次就该发星星（顺带检查飞星不破坏顶栏）
await evalIn(`S._run.hits = {}; S._run.hits[${JSON.stringify(ans)}] = 2;`);
await evalIn(`document.querySelector('.opt[data-val="'+${JSON.stringify(ans)}+'"]').click()`);
await wait(260);
check('答对 → 出现打勾 + 粒子', await evalIn(`(()=>{const r=document.querySelector('.opt.right');return !!r && !!r.classList.contains('pop')})()`));
check('答对 → 有飞出的星星或粒子', await evalIn(`document.querySelectorAll('.fx-bit,.fx-star,.fx-ring').length > 0`));
await shot('06-right');
await wait(700);
check('第三次答对 → 顶栏星星 +1', await evalIn(`/1/.test(document.querySelector('.stars').textContent.trim())`), await evalIn(`document.querySelector('.stars').textContent.trim()`));
check('飞星不会给答题页多画出返回键', await evalIn(`!document.querySelector('.back')`));

await wait(1100);
check('答题后能进下一步', await evalIn(`!!document.querySelector('.opt, .charbox')`));

// 收工页（星星雨）
await evalIn(`(function(){S._run.i = S._run.steps.length; renderStep();})()`);
await wait(400);
check('出现"开走"页', await evalIn(`!!document.querySelector('[data-act="driveon"]')`));
await shot('07-repaired');
await evalIn(`document.querySelector('[data-act="driveon"]').click()`);
await wait(300);
check('车开走了（.leave）', await evalIn(`!!document.querySelector('.car-big.leave')`));
await shot('08-leaving');
await wait(1000);
check('收到收工页', await evalIn(`!!document.querySelector('[data-act="again"]')`));
check('收工页有星星雨', await evalIn(`document.querySelectorAll('.rain').length > 0`));
await shot('09-done');

// 家长页
await evalIn(`renderParent()`);
await wait(300);
check('家长页有"试听声音"按钮', await evalIn(`!!document.querySelector('[data-act="soundtest"]')`));
check('家长页显示当前音色', await evalIn(`document.body.textContent.includes('当前音色')`));
const scr = await evalIn(`(()=>{const s=document.querySelector('.screen');return {sh:s.scrollHeight, ch:s.clientHeight, can:s.scrollHeight>s.clientHeight}})()`);
check('家长页内容超长时可滚动（不会把提示切掉）', scr.can ? scr.sh > scr.ch : true, `scrollH=${scr.sh} clientH=${scr.ch}`);
await evalIn(`document.querySelector('.screen').scrollTop = 9999`);
await wait(120);
const scrolled = await evalIn(`document.querySelector('.screen').scrollTop`);
check('滚到底能看到"只认第一次答对"那段', scr.can ? scrolled > 0 : true, `scrollTop=${scrolled}`);
await shot('10-parent');

// 车库
await evalIn(`renderGarage()`);
await wait(200);
  check('车库能渲染', await evalIn(`document.querySelectorAll('.gslot').length === 102`));
check('车库分三段：车队/军工/恐龙', (await evalIn(`document.querySelectorAll('.gsect').length`)) === 3);
check('军工 3 辆、恐龙 9 辆', await evalIn(`(()=>{const s=[...document.querySelectorAll('.gsect')];const t=s.map(x=>x.textContent.trim());const sq=x=>x.split(' ').join('');return t.some(x=>sq(x).includes('军工')&&x.includes('3'))&&t.some(x=>sq(x).includes('恐龙')&&x.includes('9'))})()`));
await shot('11-garage');

// 恐龙讲字页（手绘 SVG 车图 + 新字）
await evalIn(`S.unlocked = CARS.filter(c=>c.id!=='dino1').map(c=>c.id); save(); renderHome();`);
await wait(150);
await evalIn(`document.getElementById('startBtn').click()`);
await wait(500);
check('恐龙讲字页有车图', await evalIn(`!!document.querySelector('.car-big')`));
check('讲的是恐龙的字', await evalIn(`S._run.car.id === 'dino1'`));
await shot('14-dino-learn');

// 坦克讲字页（SVG 军车）
await evalIn(`S.unlocked = CARS.filter(c=>c.id!=='tank').map(c=>c.id); save(); renderHome();`);
await wait(150);
await evalIn(`document.getElementById('startBtn').click()`);
await wait(500);
check('坦克用 SVG 车图（不是 emoji 字）', await evalIn(`!!document.querySelector('.car-big svg.car-svg')`));
await shot('15-tank-learn');

// ---- 中途存档：真刷新一次，看能不能接着修 ----
console.log('\n--- 中途存档（真刷新） ---');
await evalIn(`renderHome()`);
await wait(200);
await evalIn(`document.getElementById('startBtn').click()`);
await wait(250);
check('开了新的一局（学字页）', await evalIn(`!!document.querySelector('[data-act="learned"]')`));
await evalIn(`document.querySelector('[data-act="learned"]').click()`);
await wait(300);
const iBefore = await evalIn('S._run.i');
const carBefore = await evalIn('S._run.car.id');
check('中途存档已写进 localStorage', !!await evalIn(`localStorage.getItem('zishigongdi.run.v1')`));

await send('Page.reload');
await wait(1300);
check('刷新后首页提示「接着修」', await evalIn(`document.body.textContent.includes('接 着 修')`));
check('刷新后首页点出"修到一半"', await evalIn(`document.body.textContent.includes('修到一半')`));
await shot('12-home-resume');
await evalIn(`document.getElementById('startBtn').click()`);
await wait(300);
check('点「接着修」回到原进度', (await evalIn('S._run.i')) === iBefore, `期望 ${iBefore}，实际 ${await evalIn('S._run.i')}`);
check('恢复的是同一辆车', (await evalIn('S._run.car.id')) === carBefore, String(await evalIn('S._run.car.id')));
check('恢复后直接是题目，不是从学字重来', await evalIn(`!!document.querySelector('.opt')`));
await shot('13-resume-quiz');

check('全程没有 JS 报错', errors.length === 0, errors.slice(0, 4).join(' | '));

const bad = results.filter(r => !r.ok).length;
console.log(`\n──────── 通过 ${results.length - bad}  失败 ${bad} ────────`);
if (logs.length) console.log('console: ' + logs.slice(0, 6).join(' | '));
console.log('截图: ' + OUT);

ws.close();
chrome.kill();
process.exit(bad ? 1 : 0);

