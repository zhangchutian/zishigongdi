// 真 Chrome 里跑一遍本轮网页新功能：偏旁拼字的点选 / 拖动 / 上下结构 / 完成页，
// 以及徽章弹层、连续两枚排队、荣誉墙、第 56 辆烟花和刷新后的持久化。
// 用法（在 .testenv 目录）：<Node 20+> rad-badge-browser.mjs
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { findChrome } from './chrome-path.mjs';

const CHROME = findChrome();
const PAGE = 'file:///' + path.resolve('../web/index.html').replace(/\\/g, '/');
const OUT = path.resolve('shots-browser');
fs.mkdirSync(OUT, { recursive: true });

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'zg-rad-'));
const chrome = spawn(CHROME, [
  '--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + profile,
  '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars',
  '--mute-audio', '--window-size=390,844', '--allow-file-access-from-files', 'about:blank',
], { stdio: 'ignore' });
const wait = ms => new Promise(r => setTimeout(r, ms));
const checks = [];
let failed = 0;
function check(name, ok, extra = '') {
  checks.push({ name, ok });
  if (!ok) failed++;
  console.log((ok ? '  ok   ' : '  FAIL ') + name + (extra ? '  → ' + extra : ''));
}

let port = 0;
for (let i = 0; i < 100; i++) {
  const f = path.join(profile, 'DevToolsActivePort');
  if (fs.existsSync(f)) {
    const line = fs.readFileSync(f, 'utf8').split('\n')[0].trim();
    if (line) { port = Number(line); break; }
  }
  await wait(100);
}
if (!port) { console.log('FAIL 拿不到 Chrome 调试端口'); chrome.kill(); process.exit(1); }

const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
const target = targets.find(t => t.type === 'page');
if (!target) { console.log('FAIL 没有 page target'); chrome.kill(); process.exit(1); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise(r => ws.addEventListener('open', r, { once: true }));

let id = 0;
const pend = new Map();
const errors = [];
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
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') {
    errors.push((m.params.args || []).map(a => a.value !== undefined ? a.value : a.description).join(' '));
  }
  if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push(m.params.entry.text);
});
const send = (method, params = {}) => new Promise((res, rej) => {
  const mid = ++id;
  pend.set(mid, { res, rej });
  ws.send(JSON.stringify({ id: mid, method, params }));
});
const ev = async expr => {
  const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};
const shot = async name => {
  const r = await send('Page.captureScreenshot', { format: 'png', fromSurface: true });
  fs.writeFileSync(path.join(OUT, name + '.png'), Buffer.from(r.data, 'base64'));
};
const center = async selector => ev(`(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(!el)return null;const r=el.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}})()`);
const mouse = (type, p, extra = {}) => send('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button: 'left', ...extra });
const touch = (type, points) => send('Input.dispatchTouchEvent', {
  type, touchPoints: points.map((p, i) => ({ x: p.x, y: p.y, id: p.id ?? i + 1 })),
});
async function realClick(selector) {
  const p = await center(selector);
  if (!p) throw new Error('realClick: 找不到 ' + selector);
  await mouse('mouseMoved', p);
  await mouse('mousePressed', p, { clickCount: 1, buttons: 1 });
  await mouse('mouseReleased', p, { clickCount: 1, buttons: 0 });
}
async function dragTo(pieceChar, slotIndex) {
  const from = await center(`#radTray .rad-piece[data-val=${JSON.stringify(pieceChar)}]`);
  const dest = await center(`#radBoard .rslot[data-val="${slotIndex}"]`);
  if (!from || !dest) throw new Error('drag: 找不到零件或格子');
  await mouse('mouseMoved', from);
  await mouse('mousePressed', from, { clickCount: 1, buttons: 1 });
  await mouse('mouseMoved', { x: from.x + 6, y: from.y - 14 }, { buttons: 1 });
  await wait(30);
  const ghost = await ev(`!!document.querySelector('.rad-ghost')`);
  await mouse('mouseMoved', dest, { buttons: 1 });
  await wait(80);
  const over = await ev(`!!document.querySelector('#radBoard .rslot.over')`);
  check(`拖动「${pieceChar}」时出现跟手影子，移到格子上会高亮`, ghost && over);
  await mouse('mouseReleased', dest, { clickCount: 1, buttons: 0 });
  await wait(260);
}

try {
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await send('Page.navigate', { url: PAGE });
  await wait(1200);

  check('首页有两枚新入口（偏旁拼字 / 我的徽章）',
    await ev(`!!document.querySelector('[data-act="rad"]') && !!document.querySelector('[data-act="badges"]')`));
  check('初始存档已带 badges 和 rad', await ev(`Array.isArray(S.badges) && S.badges.length===0 && S.rad.done===0`));

  // 第一题：好 = 女 + 子，左右结构。全程用真 click 走点选。
  await ev(`document.querySelector('[data-act="rad"]').click()`);
  await wait(350);
  check('点首页入口进入偏旁拼字：好，2 格 4 块，左右布局',
    await ev(`S._rad.target==='好' && document.querySelectorAll('#radBoard .rslot').length===2 && document.querySelectorAll('#radTray .rad-piece').length===4 && document.querySelector('.rad-board.lr')!==null`));
  check('题面显示结构、操作提示，没有页面横向溢出',
    await ev(`document.querySelector('.rm-meta b').textContent.includes('左 右 结 构') && document.querySelector('#radHint').textContent.includes('直接拖过去') && document.documentElement.scrollWidth <= innerWidth`));
  await shot('rad-01-board');

  await ev(`document.querySelector('#radTray .rad-piece[data-val="女"]').click()`);
  await wait(120);
  check('点零件「女」→ 选中并给空位提示', await ev(`S._rad.selected==='女' && document.querySelector('.rad-piece[data-val="女"]').getAttribute('aria-pressed')==='true'`));
  await ev(`document.querySelector('#radBoard .rslot[data-val="0"]').click()`);
  await wait(160);
  check('点左格 → 「女」装上，不立即完成', await ev(`S._rad.placed[0]==='女' && !S._rad.solved && document.querySelector('.rslot[data-val="0"]').textContent.includes('女')`));

  const wrong = await ev(`S._rad.tiles.find(ch => S._rad.parts.indexOf(ch)<0)`);
  await ev(`document.querySelector('#radTray .rad-piece[data-val=${JSON.stringify(wrong)}]').click()`);
  await ev(`document.querySelector('#radBoard .rslot[data-val="1"]').click()`);
  await wait(100);
  check('右格放错：只记 miss 1，不扣分不结束', await ev(`S._rad.miss===1 && !S._rad.solved && S.rad.done===0`));
  await ev(`document.querySelector('#radBoard .rslot[data-val="1"]').click()`);
  await wait(120);
  check('同一格错第二次：亮出正确零件和提示格，再念目标字',
    await ev(`S._rad.miss===2 && document.querySelector('#radBoard .hintslot')?.dataset.val==='1' && !document.querySelector('#radBoard .rslot.bad') && document.querySelectorAll('#radTray .rad-piece.hint').length===1 && document.querySelector('#radHint').textContent.includes('右边要放')`));
  await shot('rad-02-hint');

  await ev(`document.querySelector('#radTray .rad-piece[data-val="子"]').click()`);
  await ev(`document.querySelector('#radBoard .rslot[data-val="1"]').click()`);
  await wait(180);
  check('两块都放对 → solved，进度 +1，存档写入', await ev(`S._rad.solved===true && S.rad.done===1 && JSON.parse(localStorage.getItem(SAVE_KEY)).rad.done===1`));
  await wait(1450);
  check('完成后进入结果页：显示 女 + 子 = 好，可再听 / 再拼 / 回去',
    await ev(`document.querySelector('.rad-done-card b')?.textContent==='好' && document.querySelector('.rad-done-card').textContent.includes('左：女') && document.querySelector('.rad-done-card').textContent.includes('右：子') && !!document.querySelector('[data-act="radnext"]') && !!document.querySelector('[data-act="home"]')`));
  await shot('rad-03-done');

  // 第二题：妈 = 女 + 马。用 CDP 真鼠标事件拖，不走 click。
  await ev(`document.querySelector('[data-act="radnext"]').click()`);
  await wait(300);
  check('再拼一个进入第二题：妈，进度 rounds=2', await ev(`S._rad.target==='妈' && S.rad.rounds===2 && S._rad.layout==='lr'`));
  await dragTo('女', 0);
  check('鼠标拖「女」到左格成功', await ev(`S._rad.placed[0]==='女' && !S._rad.solved && !document.querySelector('.rad-ghost')`));
  await dragTo('马', 1);
  await wait(1450);
  check('再拖「马」到右格 → 第二题完成页', await ev(`S.rad.done===2 && !!document.querySelector('.rad-done-card') && document.querySelector('.rad-done-card b').textContent==='妈'`));

  // 第三题：早 = 日 + 十，上下结构。验证按字出上 / 下格。
  await ev(`document.querySelector('[data-act="radnext"]').click()`);
  await wait(300);
  check('第三题是上下结构：早 = 日 + 十，格子写「上 / 下」',
    await ev(`S._rad.target==='早' && S._rad.layout==='tb' && document.querySelector('.rad-board.tb')!==null && document.querySelector('.rslot[data-val="0"] .rpos').textContent==='上' && document.querySelector('.rslot[data-val="1"] .rpos').textContent==='下' && document.querySelector('.rm-meta b').textContent.includes('上 下 结 构')`));
  await shot('rad-04-tb-board');
  await ev(`document.querySelector('#radTray .rad-piece[data-val="日"]').click()`);
  await ev(`document.querySelector('#radBoard .rslot[data-val="0"]').click()`);
  await wait(120);
  await ev(`document.querySelector('#radTray .rad-piece[data-val="十"]').click()`);
  await ev(`document.querySelector('#radBoard .rslot[data-val="1"]').click()`);
  await wait(1450);
  check('上下结构也完成：早的结果页写「上：日 / 下：十」', await ev(`S.rad.done===3 && document.querySelector('.rad-done-card b').textContent==='早' && document.querySelector('.rad-done-card').textContent.includes('上：日') && document.querySelector('.rad-done-card').textContent.includes('下：十')`));
  await shot('rad-05-tb-done');
  await ev(`document.querySelector('.rad-screen [data-act="home"]').click()`);
  await wait(220);
  check('从结果页回首页，临时局清掉，首页出现进度 0/3 的徽章入口', await ev(`S._rad===null && document.querySelector('.rad-screen')===null && document.querySelector('[data-act="badges"]').textContent.includes('0/3')`));

  // 空荣誉墙。
  await ev(`document.querySelector('[data-act="badges"]').click()`);
  await wait(220);
  check('荣誉墙空状态：三张卡都是未获得，明确显示差多少辆', await ev(`document.querySelectorAll('.badge-shelf .bcard').length===3 && document.querySelectorAll('.badge-shelf .bcard.locked').length===3 && document.querySelectorAll('.badge-shelf .bcard.earned').length===0 && [...document.querySelectorAll('.bstate')].map(x=>x.textContent).join('|')==='还差 5 辆|还差 20 辆|还差 56 辆'`));
  check('荣誉墙手机宽度不横向溢出，按钮不越界', await ev(`document.documentElement.scrollWidth<=innerWidth && [...document.querySelectorAll('.badge-shelf .bcard')].every(x=>{const r=x.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1})`));
  await shot('badge-01-wall-empty');
  await ev(`renderHome()`);
  await wait(200);

  // 第 5 辆：实际走 finishCar 的发奖链路，弹层真的出现。
  await ev(`(()=>{ S.unlocked=CARS.slice(0,4).map(c=>c.id); S.badges=[]; S._run={car:CARS[4],word:'',replayMode:false,t0:Date.now()}; finishCar(); })()`);
  await wait(450);
  check('修好第 5 辆：存档记下小工程师，正好弹一枚徽章', await ev(`S.unlocked.length===5 && JSON.stringify(S.badges)==='["engineer"]' && !!document.querySelector('.award-mask.show') && document.querySelector('.award-name').textContent==='小工程师' && !document.querySelector('.award-card.site')`));
  check('弹层为对话框，焦点已落到按钮且不触发脚本错误', await ev(`document.querySelector('.award-mask').getAttribute('role')==='dialog' && document.querySelector('.award-mask').getAttribute('aria-modal')==='true' && document.activeElement===document.querySelector('.award-btn')`));
  await shot('badge-02-first-award');
  await realClick('.award-btn');
  await wait(380);
  check('点「收下徽章」后弹层关闭，留在修好页', await ev(`!document.querySelector('.award-mask') && document.body.textContent.includes('开 走 啦')`));

  // 正常从 19 辆继续修第 20 辆：已有小工程师，只新发吊车徽章，不重发前一枚。
  await ev(`(()=>{ S.unlocked=CARS.slice(0,19).map(c=>c.id); S.badges=['engineer']; S._run={car:CARS[19],word:'',replayMode:false,t0:Date.now()}; finishCar(); })()`);
  await wait(420);
  check('自然修到第 20 辆：只新发吊车徽章，小工程师不重发', await ev(`S.unlocked.length===20 && JSON.stringify(S.badges)==='["engineer","crane"]' && document.querySelectorAll('.award-mask').length===1 && document.querySelector('.award-name').textContent==='吊车徽章'`));
  await shot('badge-03-second-queued');
  await realClick('.award-btn');
  await wait(380);
  check('吊车徽章收下后弹层关闭、留在修好页', await ev(`!document.querySelector('.award-mask') && document.body.textContent.includes('开 走 啦')`));

  // 奖励弹层的纯 UI 队列：一次来两枚时先弹第一枚；真的用鼠标点，验证烟花层/弹层不会挡住点击。
  await ev(`awardLater([BADGES[0], BADGES[1]])`);
  await wait(350);
  check('奖励队列一次只展示第一枚', await ev(`document.querySelectorAll('.award-mask').length===1 && document.querySelector('.award-name').textContent==='小工程师'`));
  await realClick('.award-btn');
  await wait(420);
  check('收下第一枚后第二枚自动接上，焦点也跟着过去', await ev(`document.querySelectorAll('.award-mask').length===1 && document.querySelector('.award-name').textContent==='吊车徽章' && document.activeElement===document.querySelector('.award-btn')`));
  await send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27, nativeVirtualKeyCode: 27 });
  await wait(380);
  check('Escape 收下第二枚，队列和弹层都清空且仍留在修好页', await ev(`!document.querySelector('.award-mask') && awardQueue.length===0 && document.body.textContent.includes('开 走 啦')`));

  // 刷新后徽章、拼字进度都还在；随后测第 56 辆的烟花和弹层。
  await ev(`renderHome()`);
  await wait(120);
  await send('Page.reload');
  await wait(1300);
  check('刷新后持久化：已有 20 辆车、2 枚徽章、拼字 progress 3 次，启动不重复弹', await ev(`S.unlocked.length===20 && JSON.stringify(S.badges)==='["engineer","crane"]' && S.rad.done===3 && !document.querySelector('.award-mask')`));
  await ev(`document.querySelector('[data-act="badges"]').click()`);
  await wait(250);
  check('荣誉墙显示 2 枚已获得、1 枚差 36 辆（56-20）', await ev(`document.querySelectorAll('.bcard.earned').length===2 && document.querySelectorAll('.bcard.locked').length===1 && document.querySelector('.bcard.locked .bstate').textContent==='还差 36 辆' && [...document.querySelectorAll('.bcard.earned .bstate')].every(x=>x.textContent==='已获得 ✓')`));
  await shot('badge-04-wall-earned');
  await ev(`renderHome()`);
  await wait(150);

  await ev(`(()=>{ S.unlocked=CARS.slice(0,55).map(c=>c.id); S.badges=['engineer','crane']; S._run={car:CARS[55],word:'',replayMode:false,t0:Date.now()}; finishCar(); })()`);
  await wait(300);
  const siteState = await ev(`JSON.stringify({unlocked:S.unlocked.length,badges:S.badges,mask:!!document.querySelector('.award-mask.show .award-card.site'),text:document.querySelector('.award-mask')?.textContent.includes('工地完工'),fw:!!document.querySelector('.fw-layer'),bursts:document.querySelectorAll('.fw-burst').length})`);
  const siteOk = await ev(`S.unlocked.length===56 && JSON.stringify(S.badges)==='["engineer","crane","site"]' && !!document.querySelector('.award-mask.show .award-card.site') && document.querySelector('.award-mask').textContent.includes('工地完工') && !!document.querySelector('.fw-layer') && document.querySelectorAll('.fw-burst').length>=1`);
  check('修好第 56 辆：工地完工徽章 + 全屏烟花层同时出现', siteOk, siteOk ? '' : siteState);
  check('烟花层不吞触摸（pointer-events:none），弹层仍在最上层', await ev(`getComputedStyle(document.querySelector('.fw-layer')).pointerEvents==='none' && getComputedStyle(document.querySelector('.fw-layer')).zIndex !== 'auto'`));
  await shot('badge-05-site-fireworks');
  await realClick('.award-btn');
  await wait(380);
  await ev(`renderHome()`);
  await wait(150);
  check('换页后烟花层和定时器收掉，不残留弹层', await ev(`!document.querySelector('.fw-layer') && fwRun===null && !document.querySelector('.award-mask')`));
  check('首页徽章入口显示 3/3', await ev(`document.querySelector('[data-act="badges"]').textContent.includes('3/3')`));

  // 淡出 260ms 也是受保护的窗口：收下吊车徽章后，真实鼠标去点底下的“开走”不该穿透，
  // 否则 1050ms 后 renderDone→drawScreen 会把下一条工地完工和烟花一起清掉。
  await ev(`(()=>{ S.unlocked=CARS.slice(0,55).map(c=>c.id); S.badges=['engineer']; S._run={car:CARS[55],word:'',replayMode:false,t0:Date.now()}; finishCar(); })()`);
  await wait(300);
  await ev(`document.querySelector('[data-act="driveon"]').scrollIntoView({block:'center'})`);
  check('淡出窗预置：55 辆且只有小工程师，修好第 56 辆先弹吊车、工地完工排队',
    await ev(`JSON.stringify(S.badges)==='["engineer","crane","site"]' && awardQueue.length===1 && document.querySelector('.award-name').textContent==='吊车徽章' && !!document.querySelector('[data-act="driveon"]')`));
  await realClick('.award-btn');
  const fadeProbe = await ev(`(()=>{ const m=document.querySelector('.award-mask'); const d=document.querySelector('[data-act="driveon"]'); if(!m||!d) return null;
    const r=d.getBoundingClientRect(), hit=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    const act=hit&&hit.closest('[data-act]');
    return { closing:m.classList.contains('closing'), shown:m.classList.contains('show'), pe:getComputedStyle(m).pointerEvents,
      hitAct:act?act.getAttribute('data-act'):null, inView:r.top>=0&&r.bottom<=innerHeight }; })()`);
  check('真实鼠标收下第一枚的淡出窗：遮罩仍接指针，底下“开走”被挡住', fadeProbe &&
    fadeProbe.closing && !fadeProbe.shown && fadeProbe.inView && fadeProbe.pe==='auto' && fadeProbe.hitAct!=='driveon', JSON.stringify(fadeProbe));
  await realClick('[data-act="driveon"]');
  await wait(360);
  check('淡出期点底层不触发开走：第二枚工地完工接上并放烟花', await ev(`!!document.querySelector('[data-act="driveon"]') && !!document.querySelector('.award-mask.show .award-card.site') && document.querySelector('.award-name').textContent==='工地完工' && !!document.querySelector('.fw-layer') && S.unlocked.length===56`));
  await wait(760);
  check('原本 1050ms 的换页没有发生：工地完工弹层和烟花仍在，没有被 drawScreen 清掉', await ev(`!!document.querySelector('[data-act="driveon"]') && !!document.querySelector('.award-mask.show .award-card.site') && !!document.querySelector('.fw-layer') && S.badges.includes('site')`));
  await realClick('.award-btn');
  await wait(380);
  check('第二枚工地完工由孩子亲手收下，队列清空，页面仍留在修好页（庆祝烟花继续自然放完）', await ev(`!document.querySelector('.award-mask') && awardQueue.length===0 && awardNow===null && !!document.querySelector('[data-act="driveon"]') && S.badges.includes('site')`));
  await wait(4300);
  check('收下后庆祝烟花按自己的计时自然收尾，不残留烟花层', await ev(`!document.querySelector('.fw-layer') && fwRun===null`));

  // 真触摸事件：手指按住「女」拖到左格，松手就放上，不靠鼠标或 DOM click。
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  await ev(`S.rad.rounds=0; S._rad=null; radStart()`);
  await wait(320);
  const touchFrom = await center('#radTray .rad-piece[data-val="女"]');
  const touchDest = await center('#radBoard .rslot[data-val="0"]');
  await touch('touchStart', [touchFrom]);
  await touch('touchMove', [{ x: touchFrom.x + 8, y: touchFrom.y - 16 }]);
  await wait(60);
  const touchGhost = await ev(`!!document.querySelector('.rad-ghost')`);
  await touch('touchMove', [touchDest]);
  await wait(90);
  const touchOver = await ev(`!!document.querySelector('#radBoard .rslot.over')`);
  await touch('touchEnd', []);
  await wait(320);
  check('真实触屏拖动：手指抓起「女」出现影子，拖到左格高亮并成功放下', touchGhost && touchOver &&
    await ev(`S._rad.placed[0]==='女' && !S._rad.solved && !document.querySelector('.rad-ghost') && !document.querySelector('.dragging')`));
  await ev(`renderHome()`);
  await wait(180);

  // 小屏压力测试：360×600（触发 max-height:620px 的紧凑规则）逐题看 41 个字。
  await send('Emulation.setDeviceMetricsOverride', { width: 360, height: 600, deviceScaleFactor: 1, mobile: true });
  await wait(180);
  const tinyProblems = await ev(`(()=>{
    const bad = [];
    for (let i = 0; i < RADICALS.length; i++){
      S.rad.rounds = i;
      radStart();
      const s = document.querySelector('.screen');
      const target = document.querySelector('.rm-char').textContent;
      const board = document.querySelector('#radBoard');
      const tray = document.querySelector('#radTray');
      const tiles = [...document.querySelectorAll('#radTray .rad-piece')];
      const br = board.getBoundingClientRect(), tr = tray.getBoundingClientRect();
      if (target !== RADICALS[i].c) bad.push(target + ' 题字不一致');
      if (tiles.length !== 4 || new Set(tiles.map(t => t.dataset.val)).size !== 4) bad.push(target + ' 不是四块各异的零件');
      if (s.scrollWidth > s.clientWidth + 1) bad.push(target + ' 横向溢出');
      if (br.left < -1 || br.right > innerWidth + 1 || tr.left < -1 || tr.right > innerWidth + 1) bad.push(target + ' 棋盘/托盘越界');
      if (![...board.querySelectorAll('.rslot')].every(el => el.getBoundingClientRect().width >= 60)) bad.push(target + ' 格子太窄');
    }
    return bad.join('；');
  })()`);
  check('360×600 全部 41 题：两格四块各异、不横向溢出、棋盘与托盘不出屏', tinyProblems === '', tinyProblems);
  const tinyScroll = await ev(`(()=>{ const s=document.querySelector('.screen'); s.scrollTop=s.scrollHeight; const b=document.querySelector('[data-act="radskip"]').getBoundingClientRect(); return {h:s.scrollHeight,ch:s.clientHeight,bottom:b.bottom,ih:innerHeight}; })()`);
  check('360×600 小屏可纵向滚动到“换一个字”', tinyScroll.bottom <= tinyScroll.ih + 1 && tinyScroll.bottom > 0, JSON.stringify(tinyScroll));
  await ev(`S.rad.rounds = RADICALS.findIndex(r => r.c === '跑'); radStart(); document.querySelector('.screen').scrollTop=0;`);
  await wait(260);
  await shot('rad-06-tiny-pao');
  await ev(`S.rad.rounds = RADICALS.findIndex(r => r.c === '笔'); radStart(); document.querySelector('.screen').scrollTop=0;`);
  await wait(260);
  await shot('rad-07-tiny-bi');

  check('全程真实 Chrome 无 JS 异常 / console.error', errors.length === 0, errors.slice(0, 4).join(' | '));
  const pass = checks.filter(x => x.ok).length;
  console.log(`\n──────── RAD/BADGE BROWSER CHECK: 通过 ${pass}  失败 ${failed} ────────`);
  console.log('截图: ' + OUT);
} catch (e) {
  failed++;
  console.log('FAIL ' + (e && e.stack || e));
  console.log('已收集错误: ' + errors.slice(0, 5).join(' | '));
} finally {
  try { ws.close(); } catch {}
  chrome.kill();
  await wait(250);
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
  process.exit(failed ? 1 : 0);
}
