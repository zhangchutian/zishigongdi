// 运货组词的验收：首页入口 / 六个字里挑两个 / 装错退回 / 送满三件收工 / 词本与家长页
// 跑法（必须在 .testenv 里）：node p4.test.mjs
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
const getS = () => window.eval('S');
const ev = (code) => window.eval(code);

let pass = 0, fail = 0;
const check = (name, cond, extra) => {
  if (cond) { pass++; console.log('  ok   ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? '  → ' + extra : '')); }
};

console.log('\n=== 1. 入口：修好几辆车，首页才出现"运货组词" ===');
ev(`S.probed = true; S.unlocked = []; S.words = {}; S.haulLog = []; S.haulN = 0;
    S.today = {day:'', chars:[], stars:0, reviewed:0, haul:0}; clearRun(); renderHome();`);
await wait(200);
check('一辆车都没修时没有入口', !$('[data-act="haul"]'));
// 头三辆车只有 一大小/二三四/五六七，凑不出词；修到 8 辆才够拼三个词
ev(`S.unlocked = CARS.slice(0, 8).map(c => c.id); renderHome();`);
await wait(200);
check('修好 8 辆车后首页出现 🚚 运货组词', !!$('[data-act="haul"]'),
  $('[data-act="haul"]') && $('[data-act="haul"]').textContent);
check('至少能凑出 3 个词', ev('haulWords().length >= 3'), String(ev('haulWords().length')));
check('可送货的词都来自已经见过的字', (function () {
  const met = ev('Object.keys(metChars())');
  return ev('haulWords()').every(x => met.includes(x.a) && met.includes(x.b));
})(), JSON.stringify(ev('haulWords()').slice(0, 3)));

console.log('\n=== 2. 打开游戏：六个格子、两个货位 ===');
$('[data-act="haul"]').click();
await wait(250);
const H = ev('S._haul');
check('有 6 个汉字格子', $$('.tile').length === 6, String($$('.tile').length));
check('有两个货位', $$('.cargo .cslot').length === 2);
check('三个进度点', $$('.hauldots i').length === 3);
check('一局最多 3 个词', H.list.length === 3, H.list.map(x => x.w).join(','));
const wd = H.list[0];
check('答案的两个字都在格子里',
  !!$(`.tile[data-val="${wd.a}"]`) && !!$(`.tile[data-val="${wd.b}"]`), wd.w);

console.log('\n=== 3. 装错：货退回，不扣分，不往前走 ===');
const tiles = $$('.tile').map(t => t.dataset.val);
const wrong = tiles.filter(ch => ch !== wd.a && ch !== wd.b).slice(0, 2);
$(`.tile[data-val="${wrong[0]}"]`).click();
$(`.tile[data-val="${wrong[1]}"]`).click();
await wait(320);
check('车厢抖一下（不是红叉）', !!$('.cargo.bad'), $('.cargo') && $('.cargo').className);
await wait(400);
check('货退回来了，格子没被锁死', ev('S._haul.pick.length') === 0 && $$('.tile.picked').length === 0);
check('没有送出去（件数还是 0）', getS().haulN === 0);
check('还在第一个词上', ev('S._haul.i') === 0);
ev('S._haul.miss = 0; renderHaul();');   // 把 miss 清零，下一段从"第一次错"重新算
await wait(200);

console.log('\n=== 4. 连错两次：把该装的字亮起来（递把手，不代劳）===');
$(`.tile[data-val="${wrong[0]}"]`).click();
$(`.tile[data-val="${wrong[1]}"]`).click();
await wait(700);
check('第一次错只晃一下，不给提示', ev('S._haul.miss') >= 1 && $$('.tile.hint').length === 0);
$(`.tile[data-val="${wrong[0]}"]`).click();
$(`.tile[data-val="${wrong[1]}"]`).click();
await wait(800);
const hints = $$('.tile.hint').map(t => t.dataset.val);
check('第二次错，两个该装的格子亮起来', hints.length === 2 &&
  hints.every(ch => ch === wd.a || ch === wd.b), hints.join(','));
check('货单上一直写着这个词', $('#screen').textContent.includes(wd.w), $('#screen').textContent.slice(0, 50));

console.log('\n=== 5. 装对：车厢亮、车开走、词落进词本 ===');
$(`.tile[data-val="${wd.a}"]`).click();
$(`.tile[data-val="${wd.b}"]`).click();
await wait(400);
check('车厢装满（绿色）', !!$('.cargo.full'), $('.cargo') && $('.cargo').className);
check('小车开走（.go）', !!$('.haulcar.go'));
check('送出去一件货', getS().haulN === 1, String(getS().haulN));
check('词进了词本记录', (getS().haulLog || []).some(x => x.w === wd.w), JSON.stringify(getS().haulLog));
check('今天送了 1 件', getS().today.haul === 1);
// 车都开走了还去点格子：不能一单算两次
$(`.tile[data-val="${wd.a}"]`).click();
$(`.tile[data-val="${wd.b}"]`).click();
await wait(120);
check('开走以后乱点不重复计件', getS().haulN === 1, String(getS().haulN));

console.log('\n=== 6. 送满三件：收工页 ===');
async function deliverNext() {
  await wait(1300);
  const h = ev('S._haul');
  if (!h || h.i >= h.list.length) return;
  const w = h.list[h.i];
  $(`.tile[data-val="${w.a}"]`).click();
  $(`.tile[data-val="${w.b}"]`).click();
  await wait(400);
}
await deliverNext();
await deliverNext();
await wait(1400);
check('三件送完出现收工页', /货 都 送 到 啦/.test($('#screen').textContent), $('#screen').textContent.slice(0, 40));
check('收工页列出送出去的词', $$('.wcardtag').length === 3, String($$('.wcardtag').length));
check('总件数是 3', getS().haulN === 3);

console.log('\n=== 7. 词本和家长页都能看到送货 ===');
ev('renderWords();');
await wait(200);
check('词本里有"送货送出来的词"', /送货送出来的词/.test($('#screen').textContent));
ev('renderParent();');
await wait(200);
check('家长页有运货组词一件数', /运货组词/.test($('#screen').textContent) && /3 件货送出去/.test($('#screen').textContent));

console.log('\n=== 8. 静音也能玩（不出声、不卡流程）===');
ev('S.mute = true; save(); S._haul = null; startHaul();');
await wait(200);
const h2 = ev('S._haul');
$( `.tile[data-val="${h2.list[0].a}"]` ).click();
$( `.tile[data-val="${h2.list[0].b}"]` ).click();
await wait(400);
check('静音下照样能装车', !!$('.cargo.full') && getS().haulN === 4, String(getS().haulN));
ev('S.mute = false; save();');

console.log('\n=== 9. 存档与运行期 ===');
await wait(1300);
const saved = JSON.parse(window.localStorage.getItem('zishigongdi.save.v1') || '{}');
check('送货记录进了存档', Array.isArray(saved.haulLog) && saved.haulLog.length >= 4, JSON.stringify(saved.haulLog && saved.haulLog.length));
check('无 jsdomError / console.error', errors.length === 0, errors.join(' | '));

console.log(`\n──────── 通过 ${pass}  失败 ${fail} ────────`);
process.exit(fail ? 1 : 0);
