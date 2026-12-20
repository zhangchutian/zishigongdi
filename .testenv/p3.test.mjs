// 第三批改造的验收：首页故事感 / 一键静音 / 新手软分层 / 答题车身反应 / 车库详情卡 / 修好横幅
// 跑法（必须在 .testenv 里）：node p3.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';

const HTML = fs.readFileSync(path.resolve('../web/index.html'), 'utf8');
const wait = (ms) => new Promise(r => setTimeout(r, ms));

const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => errors.push('jsdomError: ' + e.message));
vc.on('error', (...a) => errors.push('console.error: ' + a.join(' ')));

const dom = new JSDOM(HTML, {
  runScripts: 'dangerously',
  url: 'http://localhost/',
  pretendToBeVisual: true,
  virtualConsole: vc,
  beforeParse(window) {
    let seed = 424242;
    window.Math.random = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    window.SpeechSynthesisUtterance = function (text) { this.text = text; };
    window.speechSynthesis = {
      speaking: false, pending: false,
      getVoices: () => [{ lang: 'zh-CN', name: 'Test Chinese' }],
      speak(u) { setTimeout(() => u.onend && u.onend(), 4); },
      cancel() {},
    };
  },
});

const { window } = dom;
const doc = window.document;
const $ = (s) => doc.querySelector(s);
const $$ = (s) => Array.from(doc.querySelectorAll(s));
const txt = () => $('#screen').textContent;
const getS = () => window.eval('S');
const ev = (code) => window.eval(code);

let pass = 0, fail = 0;
const check = (name, cond, extra) => {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  → ' + extra : '')); }
};

console.log('\n=== 1. 首页：有故事、有进度条、按钮说人话 ===');
await wait(60);
check('首页有一句小朋友看得懂的故事', txt().includes('小工程师'), txt().slice(0, 80));
check('主按钮写的是"开工！去修车"', /开 工 ！ 去 修 车/.test($('#startBtn').textContent), $('#startBtn').textContent);
check('首页有进度条（不只是数字）', !!$('.pbar') && !!$('.pbar i'));
check('进度条宽度跟着解锁数走（0 辆 = 0%）', ($('.pbar i').style.width || '0%') === '0%', $('.pbar i').style.width);

console.log('\n=== 2. 新手软分层：先推荐最简单的 5 辆 ===');
const starter = ev('STARTER_IDS');
const picks = $$('.pickcard').map(n => n.dataset.val);
check('首页 3 张卡都在"新手工地"里', picks.length === 3 && picks.every(id => starter.includes(id)), picks.join(','));
check('标题写着"新手工地"', $$('.pickhead')[0].textContent.includes('新手工地'), $$('.pickhead')[0].textContent);
check('5 辆新手车跑完就不再限制（OPEN_AFTER=5）', (function () {
  ev(`S.unlocked = STARTER_IDS.slice(); renderHome();`);
  return !ev('noviceMode()');
})(), 'noviceMode 没关掉');
ev('S.unlocked = []; S.openAll = false; renderHome();');
await wait(80);
check('家长页"全部开放"能强制解除新手推荐', (function () {
  ev('S.openAll = true;');
  const off = !ev('noviceMode()');
  ev('S.openAll = false; renderHome();');
  return off;
})());

console.log('\n=== 3. 一键静音：点一下就全安静 ===');
check('顶栏有小喇叭', !!$('[data-act="mute"]'), $('#topbar') && $('#topbar').innerHTML.slice(0, 80));
$('[data-act="mute"]').click();
await wait(80);
check('点了之后 S.mute = true 并存进存档', getS().mute === true && /"mute":true/.test(window.localStorage.getItem('zishigongdi.save.v1') || ''),
  window.localStorage.getItem('zishigongdi.save.v1'));
check('图标变成 🔇', $('[data-act="mute"]').textContent.includes('🔇'));
check('静音时说话立刻返回（不会把流程卡住）',
  ev('(function(){let hit=false; SAY("开工啦，帮小车找到它的字", function(){hit=true}); return hit})()') === true);
await wait(60);
$('[data-act="mute"]').click();
await wait(80);
check('再点一下就恢复', getS().mute === false && $('[data-act="mute"]').textContent.includes('🔊'));

console.log('\n=== 4. 答题时车身有反应 ===');
ev('S.probed = true; S.done = []; S.known = []; S._run = null; clearRun(); startRun(CARS[0].id);');
await wait(80);
const tchar = ev('S._run.car.chars[0]');
ev('S._run.i = S._run.steps.findIndex(s => s.c === "' + tchar + '" && s.t === "pic"); renderStep();');
await wait(80);
ev('unlockOptions()');
await wait(320);
check('答题页上有小车', !!$('.carmini'));
const wrongOpt = $$('.opt').find(o => o.dataset.val !== tchar);
wrongOpt.click();
await wait(60);
check('答错：车轻轻晃一下（不是红叉）', !!$('.carmini.wobble'), $('.carmini').className);
$('.opt[data-val="' + tchar + '"]').click();
await wait(60);
check('答对：车抖一抖、高兴', !!$('.carmini.cheer'), $('.carmini').className);
check('答对仍然当场亮灯', $$('.carmini .dots i.on').length === 1);

console.log('\n=== 5. 车库详情卡：点开一辆车，看字听词 ===');
ev(`S._run = null; clearRun(); S.unlocked = [CARS[1].id]; S.words = {}; S.words[CARS[1].id] = '开学'; renderGarage();`);
await wait(120);
$('.gslot[data-act="card"]').click();
await wait(120);
check('详情卡上有这辆车的三个字', $$('.chip').length === 3, String($$('.chip').length));
check('每个字下面有拼音', $$('.chip small').length === 3);
check('能把拼过的词再点一遍听', !!$('[data-act="say"][data-val="开学"]'));
check('有"再修一遍"和"回车库"', !!$('[data-act="carpick"]') && !!$('[data-act="garage"]'));
$('[data-act="garage"]').click();
await wait(120);
check('回车库回到车库页', !!$('.garage') && $$('.gslot').length === 102);
const lockedPic = $('.gslot.locked .gpic');
const lockedImg = lockedPic && lockedPic.querySelector('img.car-img');
const lockedName = lockedPic && lockedPic.parentElement.querySelector('.nm').textContent;
check('没修的车也保留原色图案（不是问号），图片有可读名称', !!lockedPic &&
(lockedImg
? lockedImg.alt === lockedName && (lockedImg.getAttribute('src').startsWith('data:image/png;base64,') || lockedImg.getAttribute('src').includes('images/cars/'))
: !!lockedPic.querySelector('svg') || lockedPic.textContent.trim().length > 0));
const lockedStyle = lockedPic && dom.window.getComputedStyle(lockedPic);
check('没修的车图案不加灰也不变淡', lockedStyle && lockedStyle.filter === 'none' && lockedStyle.opacity === '1',
  lockedStyle && `filter=${lockedStyle.filter} opacity=${lockedStyle.opacity}`);

console.log('\n=== 5b. 车库空格与详情卡返回 ===');
ev(`S._run = null; clearRun(); S.unlocked = [CARS[1].id]; renderGarage();`);
await wait(120);
$('.gslot.locked').click();
await wait(60);
check('点没修的车：提示先修首页推荐的（不是死格子）',
  !!$('.toast') && /还没修好/.test($('.toast').textContent), $('.toast') && $('.toast').textContent);
ev(`renderCarCard(CARS[1].id)`);
await wait(120);
$('#topbar [data-act="back"]').click();
await wait(120);
check('详情卡左上 ‹ 回车库而不是首页', !!$('.garage'), $('.screen') && $('.screen').className);

console.log('\n=== 5c. 静音时试听不谎报"声音正常" ===');
ev('S.mute = true; renderParent();');
await wait(120);
$('[data-act="soundtest"]').click();
await wait(60);
check('静音下点试听：提醒先开声音', !!$('.toast') && /静音/.test($('.toast').textContent), $('.toast') && $('.toast').textContent);
ev('S.mute = false; save();');

console.log('\n=== 6. 修好一辆：太棒啦 ===');
ev('S.unlocked = []; S.done = []; S.known = []; S._run = null; clearRun(); startRun(CARS[0].id);');
await wait(100);
ev('S._run.i = S._run.steps.length; renderStep();');
await wait(200);
check('修好页出现"太 棒 啦"横幅', !!$('.bigcheer') && /太 棒 啦/.test($('.bigcheer').textContent), $('.bigcheer') && $('.bigcheer').textContent);
check('车真的收进车库了', getS().unlocked.includes(ev('CARS[0].id')));

console.log('\n=== 7. 运行期错误 ===');
check('无 jsdomError / console.error', errors.length === 0, errors.join(' | '));

console.log(`\n──────── 通过 ${pass}  失败 ${fail} ────────`);
process.exit(fail ? 1 : 0);
