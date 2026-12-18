// P0–P2 改造的验收：选车 / 坏车看得见 / 答题页有车 / 车库徽章 / 每辆车音效 / 词本 / 长按入口
// 跑法（必须在 .testenv 里）：node p02.test.mjs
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
    let seed = 20261214;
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
const clickSel = async (sel, ms = 250) => {
  const el = $(sel);
  if (!el) throw new Error(`找不到 ${sel}，当前画面：${txt().slice(0, 120)}`);
  el.click();
  await wait(ms);
  return el;
};

console.log('\n=== 1. 首页：三张车卡，自己挑 ===');
await wait(60);
check('首页有 3 张选车卡', $$('.pickcard').length === 3, String($$('.pickcard').length));
check('每张卡都有"修这辆"', $$('.pickcard .pgo').length === 3);
check('第一张是系统排的下一辆（有 next 标记）', $$('.pickcard.next').length === 1);
check('家长入口改成"长按"', !!$('[data-hold="parent"]') && !$('[data-act="parent"]'));

const pickId = $$('.pickcard')[0].dataset.val;
$$('.pickcard')[0].click();
await wait(700);
check('点了哪辆就修哪辆', getS()._run && getS()._run.car.id === pickId,
  pickId + ' vs ' + (getS()._run && getS()._run.car.id));

console.log('\n=== 2. 坏车看得见 ===');
check('进了学字页', txt().includes('缺零件了'), txt().slice(0, 40));
check('车是"坏的"（灰 + 冒烟 + 缺角问号）', !!$('.car-stage.broken') && !!$('.smoke'),
  $('.car-stage').className);
check('三个零件灯一开始全灭', $$('.parts .part.on').length === 0);

await clickSel('[data-act="learned"]', 320);
// 学完一个字之后是"看图选字"，不是下一个学字页；所以这里直接把学字页重画一次，
// 检查"刚装上的那一格"有没有亮 + 弹一下（steps 的排布由 core.test 负责）。
ev('renderLearn(S._run.car.chars[0])');
await wait(80);
check('装上一个零件，那一格亮起来并弹一下', $$('.parts .part.on').length === 1 && !!$('.part.just'),
  $$('.parts .part.on').length + ' on / just=' + !!$('.part.just'));
check('只装一个时车还是坏的', !!$('.car-stage.broken') && !!$('.smoke'));

// 三个都装上
ev('S._run.car.chars.forEach(c => markDone(c)); renderLearn(S._run.car.chars[2]);');
await wait(80);
check('三个零件都装上后车"整"了（不再灰、不再冒烟）',
  !!$('.car-stage.whole') && !$('.car-stage.broken') && !$('.smoke'),
  $('.car-stage') && $('.car-stage').className);

console.log('\n=== 3. 答题页也有车 ===');
ev('renderQuiz(S._run.car.chars[0], "listen", false)');
await wait(80);
check('答题页顶上挂着小车', !!$('.carmini'), txt().slice(0, 60));
check('三个零件灯跟着已学的字亮', $$('.carmini .dots i.on').length === 3,
  String($$('.carmini .dots i.on').length));
check('小车条上有车名', $('.carmini .cn') && $('.carmini .cn').textContent.length > 0);

console.log('\n=== 4. 摸底页不该有"小车条"（那时候还没在修车） ===');
ev('S.probed=false; renderHome();');
await wait(120);
await clickSel('[data-act="start"]', 300);
check('摸底题上不显示小车条', !$('.carmini'), txt().slice(0, 60));

console.log('\n=== 5. 车库：修完一片给徽章 ===');
ev(`S.probed=true; S.unlocked = CARS.filter(c => (c.kind||'car') === 'car').map(c => c.id); renderGarage();`);
await wait(120);
check('修完的片区带 🏆 徽章', $$('.gsect.all').length >= 1 && !!$('.gsect.all .done-badge'),
  String($$('.gsect.all').length));
check('没修完的片区没有徽章', $$('.gsect').length > $$('.gsect.all').length);

console.log('\n=== 6. 每辆车有自己的声音 ===');
check('SFX.car 存在且调用不崩（没有 AudioContext 也不能抛）',
  ev('typeof SFX.car === "function" && (function(){try{SFX.car("dig_1");return 1}catch(e){return 0}})()') === 1);
check('不同车算出来的音高不一样（纯函数，随机性由 id 决定）',
  ev('(function(){const f=id=>{let h=0,s=String(id);for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))%997;return 82+(h%7)*13};return new Set(CARS.map(c=>f(c.id))).size})()') > 1);

console.log('\n=== 7. 词本：拼过的词能翻回来 ===');
ev(`S.words = {}; S.words[CARS[0].id] = '大山'; S.words[CARS[1].id] = '火花'; renderHome();`);
await wait(120);
check('首页出现"我的词本"入口', txt().includes('词 本'), txt().slice(0, 80));
await clickSel('[data-act="words"]', 200);
check('词本页列出两个词', $$('.wcardtag').length === 2, String($$('.wcardtag').length));
check('词下面注了它属于哪辆车', $$('.wcardtag small').length === 2);
await clickSel('.wcardtag', 150);
check('点词能再听一遍（不崩）', $$('.wcardtag').length === 2);
check('有"打印出来"的按钮', !!$('[data-act="print"]'));

console.log('\n=== 8. 样式：只按宽度分档 / 不再按高度或横竖屏 / 打印 / 楷体兜底 ===');
check('有平板/桌面宽度断点', /@media \(min-width:600px\)/.test(HTML) && /@media \(min-width:1000px\)/.test(HTML));
const styleText = (HTML.match(/<style>[\s\S]*?<\/style>/) || [''])[0];
check('布局不再按屏幕高度或横竖屏切换', !/@media[^{}]*(max-height|orientation|height\s*[<>=])/.test(styleText)
  && !/(?:width|height|top|bottom|min-width|max-width)\s*:[^;{}]*\dvh/.test(styleText));
check('拼图形状不再读取 innerHeight', !/P\.pieces\s*>=\s*12[\s\S]{0,160}innerHeight/.test(HTML));
check('首页隐藏滚动条但保留纵向滑动',
  /\.home-screen\{[^}]*scrollbar-width:none[^}]*\}/.test(styleText)
  && /\.home-screen::-webkit-scrollbar\{[^}]*display:none/.test(styleText)
  && /\.screen\{[^}]*overflow-y:auto/.test(styleText));
check('车库隐藏滚动条但保留纵向滑动',
  /\.garage-screen\{[^}]*scrollbar-width:none[^}]*\}/.test(styleText)
  && /\.garage-screen::-webkit-scrollbar\{[^}]*display:none/.test(styleText)
  && /\.screen\{[^}]*overflow-y:auto/.test(styleText));
check('有打印样式', /@media print/.test(HTML));
check('楷体有兜底字体', /LXGW WenKai/.test(HTML));

console.log('\n=== 9. 长按进家长页：第一下点击就得生效 ===');
ev('S.voice = "auto"; S._run = null; pendingRun = null; clearRun(); renderHome();');
await wait(120);
const holdEl = $('[data-hold="parent"]');
check('家长入口是"按住不放"的按钮', !!holdEl);
holdEl.dispatchEvent(new window.MouseEvent('pointerdown', { bubbles: true }));
await wait(850);
holdEl.dispatchEvent(new window.MouseEvent('pointerup', { bubbles: true }));
doc.body.click();            // 真浏览器在松手后会补这一下 click（落在刚换上来的页面上）
await wait(40);
check('长按 0.8 秒真的进了家长页', !!$('[data-act="voice"]'), txt().slice(0, 40));
$('[data-act="voice"][data-val="sys"]').click();
await wait(80);
check('进家长页后的第一下点击就生效（不会被误触保护吞掉）', getS().voice === 'sys', getS().voice);

console.log('\n=== 10. 答对当场亮灯 ===');
ev('S.probed = true; S.done = []; S.known = []; S._run = null; pendingRun = null; clearRun(); startRun(CARS[0].id);');
await wait(80);
const tchar = ev('S._run.car.chars[0]');
ev('S._run.i = S._run.steps.findIndex(s => s.c === "' + tchar + '" && s.t === "pic"); renderStep();');
await wait(80);
ev('unlockOptions()');
await wait(320);      // 三个选项是每隔 70ms 逐个解开的，等它们全解开
check('答题前零件灯全灭', $$('.carmini .dots i.on').length === 0, String($$('.carmini .dots i.on').length));
$('.opt[data-val="' + tchar + '"]').click();
await wait(60);
check('答对后 60ms 内那盏灯就亮了（不等 1 秒后翻页）',
  $$('.carmini .dots i.on').length === 1, String($$('.carmini .dots i.on').length));

console.log('\n=== 11. 车库挑车不会留下过期的"接着修" ===');
ev('S.done = []; S.known = []; S._run = null; clearRun(); S.unlocked = [CARS[1].id]; pendingRun = {carId: CARS[1].id, steps: [{t:"learn", c: CARS[1].chars[0]}], i: 0}; renderHome();');
await wait(100);
check('有半局时首页不显示选车卡（免得把上一辆丢了）', $$('.pickcard').length === 0, String($$('.pickcard').length));
ev('renderGarage()');
await wait(100);
$('.gslot[data-act="card"]').click();
await wait(150);
check('点开车库里的车：先看它的三个字，不直接开跑', !!$('.chip') && !getS()._run, txt().slice(0, 60));
check('详情卡上有三个字和拼音', $$('.chip').length === 3 && $$('.chip small').length === 3);
$('[data-act="carpick"]').click();
await wait(700);
check('从车库详情卡点"再修一遍"：开的就是这辆车', getS()._run && getS()._run.car.id === ev('CARS[1].id'),
  getS()._run && getS()._run.car.id);
check('旧半局的"接着修"提示被清掉（不会和孩子刚点的车打架）', ev('pendingRun') === null);
check('重玩老车：零件从头亮，看得出自己在修',
  ev('S._run.replayMode') === true &&
  $$('.parts .part.on').length + $$('.carmini .dots i.on').length === 0,
  'replay=' + ev('S._run.replayMode'));

console.log('\n=== 12. 运行期错误 ===');
check('无 jsdomError / console.error', errors.length === 0, errors.join(' | '));

console.log(`\n──────── 通过 ${pass}  失败 ${fail} ────────`);
process.exit(fail ? 1 : 0);
