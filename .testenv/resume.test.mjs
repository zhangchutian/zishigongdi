// 中途存档测试：修到一半关掉页面，重新打开能接着修同一辆车，且不会被旧存档劫持
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';

const HTML = fs.readFileSync(path.resolve('../web/index.html'), 'utf8');
const SAVE_KEY = 'zishigongdi.save.v1';
const RUN_KEY = 'zishigongdi.run.v1';
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(...a);

const errors = [];
let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; log('  ok   ' + name); }
  else { fail++; log('  FAIL ' + name + (extra ? '  → ' + extra : '')); }
}

/** 造一个"干净的浏览器"：可注入存档，等价于用同一个浏览器重新打开页面 */
let pageNo = 0;
function makePage(inject) {
  const seed0 = 20261211 + (++pageNo) * 7919;   // 每个"页面"种子不同，PAGE_ID 才会不同
  const vc = new VirtualConsole();
  vc.on('jsdomError', e => errors.push('jsdomError: ' + e.message));
  vc.on('error', (...a) => errors.push('console.error: ' + a.join(' ')));
  const dom = new JSDOM(HTML, {
    runScripts: 'dangerously',
    url: 'http://localhost/',
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(window) {
      let seed = seed0;
      window.Math.random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
      // 假 TTS：立刻念完
      window.SpeechSynthesisUtterance = function (text) { this.text = text; };
      window.speechSynthesis = {
        speaking: false, pending: false,
        getVoices: () => [{ lang: 'zh-CN', name: 'Test Chinese' }],
        speak(u) { setTimeout(() => u.onend && u.onend(), 4); },
        cancel() {},
      };
      if (inject) {
        if (inject.save) window.localStorage.setItem(SAVE_KEY, inject.save);
        if (inject.run) window.localStorage.setItem(RUN_KEY, inject.run);
      }
    },
  });
  const { window } = dom;
  const doc = window.document;
  const api = {
    window, doc,
    $: (s) => doc.querySelector(s),
    $$: (s) => Array.from(doc.querySelectorAll(s)),
    txt: () => (doc.querySelector('#screen') || doc.body).textContent,
    S: () => window.eval('S'),
    click(act, val) {
      const sel = val ? `[data-act="${act}"][data-val="${val}"]` : `[data-act="${act}"]`;
      const el = api.$(sel);
      if (!el) throw new Error(`找不到 ${sel}，当前画面：${api.txt().slice(0, 120)}`);
      el.click();
      return el;
    },
    async waitReady(ms = 4000) {
      const t0 = Date.now();
      while (Date.now() - t0 < ms) {
        if (api.$$('.opt.ready').length > 0 && api.$$('.opt.waiting').length === 0) return true;
        await wait(30);
      }
      return false;
    },
    async waitFor(sel, ms = 4000) {
      const t0 = Date.now();
      while (Date.now() - t0 < ms) { if (api.$(sel)) return true; await wait(30); }
      return false;
    },
    run: () => window.localStorage.getItem(RUN_KEY),
    close: () => dom.window.close(),
  };
  return api;
}

(async () => {
  /* ---------- 第一局：修到一半 ---------- */
  log('\n=== 1. 开一局，走到第二步 ===');
  const A = makePage(null);
  await wait(120);
  A.window.eval('S.probed = true');          // 跳过摸底，直接进车
  A.click('start');
  await wait(150);
  check('进了学字页', !!A.$('[data-act="learned"]'), A.txt().slice(0, 80));
  check('一开始就有中途存档', !!A.run());

  const carId = A.S()._run.car.id;
  const charA = A.S()._run.steps[0].c;
  A.click('learned'); await wait(200);        // 第 2 步：看图认字
  await A.waitReady();
  A.click('answer', charA); await wait(1150); // 第 3 步：听音选字
  check('走到第 3 步（index 2）', A.S()._run.i === 2, String(A.S()._run.i));

  const snap = A.run();
  check('存档里带着当前进度', !!snap && JSON.parse(snap).i === 2, snap && snap.slice(0, 120));
  const saveA = A.window.localStorage.getItem(SAVE_KEY);
  check('长期存档里仍然没有临时字段', saveA && !saveA.includes('"_run"'));
  A.close();

  /* ---------- 重开页面 ---------- */
  log('\n=== 2. 重新打开：首页提示"接着修" ----------');
  const B = makePage({ save: saveA, run: snap });
  await wait(150);
  check('首页出现「接 着 修」', B.txt().includes('接 着 修'), B.txt().slice(0, 120));
  check('首页点出是修到一半', B.txt().includes('修到一半'), B.txt().slice(0, 160));
  check('首页不再是「开 工」', !B.txt().includes('开 工'));

  log('\n=== 3. 接着修：回到原来的字、原来的题型 ===');
  B.click('start');
  await wait(200);
  const s = B.S();
  check('恢复到第 3 步，而不是从头', s._run.i === 2, String(s._run.i));
  check('还是同一辆车', s._run.car.id === carId, s._run.car.id);
  check('题型是听音选字', s._run.steps[2].t === 'listen' && s._run.steps[2].c === charA,
        JSON.stringify(s._run.steps[2]));
  check('画面上是选字题', !!B.$('.opt'), B.txt().slice(0, 80));

  /* ---------- 把这辆车修完 ---------- */
  log('\n=== 4. 修完这辆车 → 中途存档作废 ===');
  let guard = 0;
  while (guard++ < 40) {
    if (B.txt().includes('开 走 啦')) break;
    if (B.$('[data-act="learned"]')) { B.click('learned'); await wait(160); continue; }
    if (B.$('.opt')) {
      await B.waitReady();
      B.click('answer', B.S()._run.steps[B.S()._run.i].c);
      await wait(1150);
      continue;
    }
    if (B.$('.wcard')) {                       // 最后拼词：两块都点上，再点「装 上 了」
      const c1 = B.$$('.wcard')[0];
      if (c1) { B.click('wcard', c1.dataset.val); await wait(300); }
      const c2 = B.$$('.wcard:not(.gone)')[0];
      if (c2) { B.click('wcard', c2.dataset.val); await wait(450); }
      if (B.$('[data-act="wgo"]')) { B.click('wgo'); await wait(900); }
      continue;
    }
    await wait(50);
  }
  check('这辆车修好了', B.txt().includes('开 走 啦'), B.txt().slice(0, 90));
  check('修完后中途存档被清掉', B.run() === null, String(B.run()).slice(0, 80));

  log('\n=== 5. 再修一辆：从第一步开始，不被旧存档劫持 ===');
  B.click('driveon');
  check('车开走后进收工页', await B.waitFor('[data-act="again"]'));
  B.click('again');
  await wait(200);
  check('新车从第 1 步开始', B.S()._run.i === 0, String(B.S()._run.i));
  check('新车不是刚才那辆', B.S()._run.car.id !== carId || B.S()._run.replayMode === true,
        B.S()._run.car.id);

  log('\n=== 6. 同一页面里连点两次"开工"也不该恢复旧进度 ===');
  B.close();
  const C = makePage({ save: saveA, run: snap });
  await wait(150);
  C.click('start'); await wait(150);         // 第一次：恢复
  const i1 = C.S()._run.i;
  C.window.eval('renderHome()');             // 回首页，同一页面里再点一次开工
  await wait(120);
  C.click('start'); await wait(150);
  check('第二次点开工是正常开新局', C.S()._run.i === 0, `${i1} → ${C.S()._run.i}`);

  log('\n=== 7. 运行期错误 ===');
  if (errors.length) { fail += errors.length; errors.forEach(e => log('  ERR ' + e)); }
  else log('  ok   无 jsdomError / console.error');

  log(`\n──────── 通过 ${pass}  失败 ${fail} ────────`);
  process.exit(fail ? 1 : 0);
})().catch(e => {
  console.error('\n测试崩了：', e.message);
  process.exit(2);
});
