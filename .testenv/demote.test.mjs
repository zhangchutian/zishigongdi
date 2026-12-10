// 专门测"摸底蒙对的字会被降级重教"
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';

const HTML = fs.readFileSync(path.resolve('../web/index.html'), 'utf8');
const wait = ms => new Promise(r => setTimeout(r, ms));
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => errors.push(e.message));

const dom = new JSDOM(HTML, {
  runScripts: 'dangerously', url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: vc,
  beforeParse(w) {
    let seed = 7;
    w.Math.random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    w.SpeechSynthesisUtterance = function (t) { this.text = t; };
    w.speechSynthesis = {
      speaking: false, pending: false,
      getVoices: () => [{ lang: 'zh-CN', name: 'T' }],
      speak(u) { setTimeout(() => u.onend && u.onend(), 3); }, cancel() {},
    };
  },
});

const { window } = dom;
const doc = window.document;
const $ = s => doc.querySelector(s);
const $$ = s => Array.from(doc.querySelectorAll(s));
const txt = () => $('#screen').textContent;
const getS = () => window.eval('S');

let pass = 0, fail = 0;
const check = (n, c, e) => { if (c) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + (e ? '  → ' + e : '')); } };

async function until(fn, ms = 4000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (fn()) return true; await wait(25); }
  return false;
}
const waitReady = () => until(() => $$('.opt.ready').length > 0 && $$('.opt.waiting').length === 0);

(async () => {
  await wait(150);
  // 直接把第一辆车的第一个字（挖）判定为"已会"，模拟摸底蒙对
  window.eval("S.probed = true; S.known = ['挖']; S.done = []; S.unlocked = [];");
  $('[data-act="start"]').click();
  await until(() => $('.charbox') || $('.opt'));

  check('这一局是挖掘机', txt().includes('挖') && txt().includes('掘'), txt().slice(0, 60));

  // 一路推进到"确认"那一步
  let guard = 0;
  while (guard++ < 30) {
    const st = getS()._run.steps[getS()._run.i];
    if (!st) break;
    if (st.t === 'known') break;
    if ($('[data-act="learned"]')) { $('[data-act="learned"]').click(); await wait(120); continue; }
    if ($('.opt')) {
      await waitReady();
      $(`[data-act="answer"][data-val="${st.c}"]`).click();
      await wait(1150);
      continue;
    }
    await wait(60);
  }

  const st = getS()._run.steps[getS()._run.i];
  check('走到了"这个字你会吧"确认题', st && st.t === 'known', st ? st.t : 'undefined');
  check('确认题的界面文案对', txt().includes('这个字你会吧'), txt().slice(0, 80));
  check('确认前 挖 还在已会里', getS().known.indexOf('挖') >= 0, JSON.stringify(getS().known));
  const stepsBefore = getS()._run.steps.length;

  // 连点两次错的
  await waitReady();
  const wrongs = $$('.opt').filter(o => o.dataset.val !== '挖');
  check('有 2 个干扰项可点', wrongs.length === 2, String(wrongs.length));
  wrongs[0].click(); await wait(90);
  check('错一次还没降级', getS().known.indexOf('挖') >= 0);
  wrongs[1].click(); await wait(120);

  check('错两次后 挖 从已会里移除', getS().known.indexOf('挖') < 0, JSON.stringify(getS().known));
  check('补了"讲字 + 选图"两步', getS()._run.steps.length === stepsBefore + 2,
        `${stepsBefore} → ${getS()._run.steps.length}`);
  const next1 = getS()._run.steps[getS()._run.i + 1];
  const next2 = getS()._run.steps[getS()._run.i + 2];
  check('补的步骤就是讲这个字', next1 && next1.t === 'learn' && next1.c === '挖',
        JSON.stringify([next1, next2]));

  // 答对当前题后应该进入"讲挖字"
  $('[data-act="answer"][data-val="挖"]').click();
  await wait(1150);
  check('答对后接着讲这个字', txt().includes('挖') && !!$('[data-act="learned"]'), txt().slice(0, 60));

  // 再连点两次错，不该重复补步骤
  const before2 = getS()._run.steps.length;
  console.log(`\n──────── 通过 ${pass}  失败 ${fail} ────────`);
  if (errors.length) errors.forEach(e => console.log('  ERR ' + e));
  process.exit(fail || errors.length ? 1 : 0);
})().catch(e => { console.error('崩了：', e.message); process.exit(2); });
