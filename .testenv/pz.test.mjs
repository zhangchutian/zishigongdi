// 拼形状测试：入口在收工页、点选放置、放错退回、全拼好记账、连拼两辆涨块数
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';

const HTML = fs.readFileSync(path.resolve('../web/index.html'), 'utf8');
const SAVE_KEY = 'zishigongdi.save.v1';
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(...a);

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; log('  ok   ' + name); }
  else { fail++; log('  FAIL ' + name + (extra ? '  → ' + extra : '')); }
}

let pageNo = 0;
function makePage(opt = {}) {
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => errors.push('jsdomError: ' + e.message));
  const dom = new JSDOM(HTML, {
    runScripts: 'dangerously',
    url: 'http://localhost/',
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(window) {
      let seed = 20261214 + (++pageNo) * 7919;
      window.Math.random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
      window.SpeechSynthesisUtterance = function (text) { this.text = text; };
      window.speechSynthesis = {
        speaking: false, pending: false,
        getVoices: () => [{ lang: 'zh-CN', name: 'Test Chinese' }],
        speak(u) { setTimeout(() => u.onend && u.onend(), 4); },
        cancel() {},
      };
      window.Audio = function () {
        this.play = () => Promise.resolve();
        this.pause = () => {};
        this.addEventListener = () => {};
        Object.defineProperty(this, 'src', { get() { return ''; }, set() {} });
        Object.defineProperty(this, 'currentTime', { get() { return 0; }, set() {} });
      };
      if (opt.save) window.localStorage.setItem(SAVE_KEY, opt.save);
    },
  });
  const { window } = dom;
  return { window, doc: window.document, errors };
}

/* 把页面放到"刚修好一辆车"的收工页 */
function atDone(window, carId) {
  const id = carId || 'num1';
  window.eval(`S._run = {car: CARS.find(c => c.id === '${id}'), steps: [], i: 0, t0: Date.now()}; renderDone();`);
}

const $ = (doc, s) => doc.querySelector(s);
const $$ = (doc, s) => Array.from(doc.querySelectorAll(s));

/* 从 path d 里把所有命令拆出来。相邻两块共用同一条舌头：
   左边那块记作 (C1, C2, 终点)，右边那块必须记作 (C2, C1, 起点)——正好反着。 */
function pathBlocks(d) {
  const parts = d.match(/[MLC][^MLCZ]*|Z/g) || [];
  const out = [];
  let cur = null;
  for (const p of parts) {
    const cmd = p[0];
    const nums = p.slice(1).trim().split(/[\s,]+/).filter(Boolean).map(Number);
    if (cmd === 'M' || cmd === 'L'){
      cur = [nums[0], nums[1]];
      out.push({ cmd, pts: [[nums[0], nums[1]]], start: cur, end: cur });
    } else if (cmd === 'C'){
      out.push({ cmd, pts: [[nums[0], nums[1]], [nums[2], nums[3]], [nums[4], nums[5]]], start: cur, end: [nums[4], nums[5]] });
      cur = [nums[4], nums[5]];
    }
  }
  return out;
}

(async () => {
  log('\n【1】入口只在"刚修好车"的收工页出现');
  {
    const { window, doc } = makePage();
    window.eval('renderDone()');
    check('没修车时没有拼形状按钮', !$(doc, '[data-act="pzstart"]'));
    atDone(window);
    const btn = $(doc, '[data-act="pzstart"]');
    check('修好车后收工页有入口', !!btn);
    check('按钮上写着是哪辆车', btn && btn.textContent.includes('小汽车'), btn && btn.textContent);
  }

  log('\n【2】点进去：9 块 + 9 个位置，块和位置一一对应');
  {
    const { window, doc, errors } = makePage();
    atDone(window);
    $(doc, '[data-act="pzstart"]').click();
    check('有画板', !!$(doc, '.pz-board'));
    check('块数是 9（3×3）', $$(doc, '.pz-tray .pz-piece').length === 9, String($$(doc, '.pz-tray .pz-piece').length));
    check('位置也是 9 个', $$(doc, '.pz-slot').length === 9, String($$(doc, '.pz-slot').length));
    const geo = window.eval('S._pz.geo');
    check('每块都有闭合的剪切路径', geo.pieces.every(q => /^M/.test(q.d) && /Z$/.test(q.d)));
    check('每块的画布都盖住自己的格子', geo.pieces.every(q => q.bx <= q.x0 && q.by <= q.y0 && q.bx + q.bw >= q.x1 && q.by + q.bh >= q.y1));
    /* 每条舌头在相邻两块里各出现一次，方向相反：拼回去才能严丝合缝 */
    const key = a => a.map(v => Math.round(v * 10) / 10).join(',');
    const all = [];
    geo.pieces.forEach((q, i) => pathBlocks(q.d).forEach(b => {
      if (b.cmd === 'C') all.push({ i, fwd: key([b.pts[0], b.pts[1], b.end]), rev: key([b.pts[1], b.pts[0], b.start]) });
    }));
    const unpaired = all.filter(b => !all.some(o => o !== b && o.fwd === b.rev));
    check(`每条舌头都被相邻的一块接走了（${all.length} 段曲线）`, all.length > 0 && unpaired.length === 0, String(unpaired.length));
    const stray = [];
    all.forEach(b => {
      const q = geo.pieces[b.i];
      const nums = b.fwd.split(',').map(Number);
      for (let k = 0; k < nums.length; k += 2){
        if (nums[k] < q.bx - 1 || nums[k] > q.bx + q.bw + 1 || nums[k+1] < q.by - 1 || nums[k+1] > q.by + q.bh + 1) stray.push(b.i);
      }
    });
    check('舌头没长到画布外面', stray.length === 0, stray.join(','));
    check('没有报错', errors.length === 0, errors.join(' | '));
  }

  log('\n【3】拿起来 → 点错位置：不装上，晃一下，算一次放错');
  {
    const { window, doc } = makePage();
    atDone(window);
    $(doc, '[data-act="pzstart"]').click();
    window.eval('pzPick(0)');
    check('拿起来的那块亮着', $(doc, '.pz-tray .pz-piece[data-val="0"]').classList.contains('sel'));
    window.eval('pzSlot(3)');
    check('放错没装进板子', window.eval('S._pz.placed') === 0, String(window.eval('S._pz.placed')));
    check('记了一次放错', window.eval('S._pz.miss[0]') === 1, String(window.eval('S._pz.miss[0]')));
    check('那块还在下面', $$(doc, '.pz-tray .pz-piece').length === 9);
    check('还亮着，等孩子再试', $(doc, '.pz-tray .pz-piece[data-val="0"]').classList.contains('sel'));
  }

  log('\n【4】同一块连错两次：把该放的位置点亮，递把手');
  {
    const { window, doc } = makePage();
    atDone(window);
    $(doc, '[data-act="pzstart"]').click();
    window.eval('pzPick(2); pzSlot(5); pzSlot(6);');
    check('该放的位置亮了', $(doc, '.pz-slot[data-val="2"]').classList.contains('hint'));
  }

  log('\n【5】放对：进板子，那个位置消失，不能再点');
  {
    const { window, doc } = makePage();
    atDone(window);
    $(doc, '[data-act="pzstart"]').click();
    window.eval('pzPick(4); pzSlot(4)');
    check('装上了一块', window.eval('S._pz.placed') === 1, String(window.eval('S._pz.placed')));
    check('下面的块少了一块', $$(doc, '.pz-tray .pz-piece').length === 8, String($$(doc, '.pz-tray .pz-piece').length));
    check('画板上多了一块', $$(doc, '.pz-board .pz-piece').length === 1);
    check('那个位置没了', !$(doc, '.pz-slot[data-val="4"]'));
    check('放好的块点不动了', !$(doc, '.pz-board .pz-piece[data-val="4"]').dataset.act);
  }

  log('\n【6】全拼好：记一辆、没有失误 streak 归零、过一会儿回收工页');
  {
    const { window, doc } = makePage();
    atDone(window);
    $(doc, '[data-act="pzstart"]').click();
    window.eval('pzPick(0); pzSlot(3);');   // 拿起 0 号，先点错一次
    check('放错记在 0 号身上', window.eval('S._pz.miss[0]') === 1);
    window.eval('pzSlot(0);');              // 再放对
    check('放错后 streak 还是 0', window.eval('S.pz.streak') === 0);
    for (let i = 0; i < 9; i++) window.eval(`if (!S._pz.geo.pieces[${i}].placed){ pzPick(${i}); pzSlot(${i}); }`);
    check('全装上了', window.eval('S._pz.placed') === 9, String(window.eval('S._pz.placed')));
    check('记了一辆拼好的', window.eval('S.pz.done') === 1, String(window.eval('S.pz.done')));
    check('有一次放错就不算零失误', window.eval('S.pz.streak') === 0);
    check('块数没变（还是 9）', window.eval('S.pz.pieces') === 9);
    window.eval('pzLeave()');
    check('回到收工页了', !$(doc, '.pz-board') && !!$(doc, '[data-act="pzstart"]'));
    check('收工页还认得这辆车', $(doc, '[data-act="pzstart"]').textContent.includes('小汽车'));
  }

  log('\n【7】零失误连拼两辆：9 块涨到 12 块（4×3）');
  {
    const { window, doc, errors } = makePage();
    atDone(window);
    for (let round = 0; round < 2; round++){
      $(doc, '[data-act="pzstart"]').click();
      const n = window.eval('S._pz.pieces');
      for (let i = 0; i < n; i++) window.eval(`pzPick(${i}); pzSlot(${i});`);
      window.eval('pzLeave()');
    }
    check('拼好两辆', window.eval('S.pz.done') === 2, String(window.eval('S.pz.done')));
    check('块数涨到 12', window.eval('S.pz.pieces') === 12, String(window.eval('S.pz.pieces')));
    check('streak 清零重新数', window.eval('S.pz.streak') === 0);
    $(doc, '[data-act="pzstart"]').click();
    check('12 块时真的是 12 块', $$(doc, '.pz-slot').length === 12, String($$(doc, '.pz-slot').length));
    check('12 块是 4 列 3 行', window.eval('JSON.stringify(S._pz.geo.G)') === '{"r":3,"c":4}', window.eval('JSON.stringify(S._pz.geo.G)'));
  }

  log('\n【8】16 块上限：4×4，不再往上涨');
  {
    const { window } = makePage({ save: JSON.stringify({ pz: { pieces: 16, done: 5, streak: 1 } }) });
    atDone(window);
    window.eval('pzStart()');
    check('16 块', window.eval('S._pz.pieces') === 16);
    check('4 行 4 列', window.eval('JSON.stringify(S._pz.geo.G)') === '{"r":4,"c":4}', window.eval('JSON.stringify(S._pz.geo.G)'));
    for (let i = 0; i < 16; i++) window.eval(`pzPick(${i}); pzSlot(${i});`);
    check('到顶了还是 16 块', window.eval('S.pz.pieces') === 16, String(window.eval('S.pz.pieces')));
    check('不会涨出第 3 档', window.eval('S.pz.pieces') <= 16);
  }

  log('\n【9】存档：拼过的记录刷新后还在');
  {
    const { window } = makePage();
    atDone(window);
    window.eval('pzStart(); for (let i = 0; i < 9; i++){ pzPick(i); pzSlot(i); }');
    const raw = window.localStorage.getItem(SAVE_KEY);
    const saved = JSON.parse(raw);
    check('存档里有 pz', !!saved.pz);
    check('记了拼好的辆数', saved.pz.done === 1, String(saved.pz.done));
    const { window: w2 } = makePage({ save: raw });
    check('刷新后读得回来', w2.eval('S.pz.done') === 1 && w2.eval('S.pz.pieces') === 9);
  }

  log('\n【10】收工页的 ‹：回收工页，不把这一局作废');
  {
    const { window, doc, errors } = makePage();
    atDone(window);
    $(doc, '[data-act="pzstart"]').click();
    $(doc, '.back').click();
    check('回到收工页', !$(doc, '.pz-board') && !!$(doc, '[data-act="pzstart"]'));
    check('这一局还活着（pz 临时状态收掉，run 还在）', window.eval('!S._pz && !!S._run'));
    check('没有报错', errors.length === 0);
  }

  log(`\n──────── 通过 ${pass}  失败 ${fail} ────────`);
  process.exit(fail ? 1 : 0);
})();
