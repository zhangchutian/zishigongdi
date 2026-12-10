// 锁住这次改动的两条核心行为：
// 1) 答案揭晓前，选项里绝不能提前露出"样子"（否则孩子靠图片就能蒙，等于白刷）
// 2) 答对 / 提示时才把字变成会动的画（字和意思当场绑在一起）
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
    let seed = 99;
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
const getS = () => window.eval('S');
let pass = 0, fail = 0;
const check = (n, c, e) => { if (c) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + (e ? '  → ' + e : '')); } };

async function until(fn, ms = 4000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (fn()) return true; await wait(25); }
  return false;
}
const waitReady = () => until(() => $$('.opt.ready').length > 0 && $$('.opt.waiting').length === 0);

// 一路推进到指定类型的步骤（讲字页点按钮、选择题点对）
async function goTo(stepType) {
  let g = 0;
  while (g++ < 14) {
    const st = getS()._run && getS()._run.steps[getS()._run.i];
    if (!st) return false;
    if (st.t === stepType) return true;
    if ($('[data-act="learned"]')) { $('[data-act="learned"]').click(); await wait(150); continue; }
    if ($('.opt')) {
      await waitReady();
      const c = getS()._run.steps[getS()._run.i].c;
      $(`[data-act="answer"][data-val="${c}"]`).click();
      await wait(1150);
      continue;
    }
    await wait(80);
  }
  return false;
}
(async () => {
  await wait(150);
  window.eval("S.probed = true; S.known = []; S.done = []; S.unlocked = []; S.stars = 0;");
  $('[data-act="start"]').click();
  await until(() => $('.charbox') || $('.opt'));

  console.log('\n=== 讲字页 ===');
  check('讲字卡片可点击重放', !!$('#learnMorph[data-act="relearn"]'));
  check('卡片里同时有字形和样子两层',
    !!$('#learnMorph .m-char') && !!$('#learnMorph .m-pic'));
  check('一开始显示的是字，不是画',
    !$('#learnMorph').classList.contains('show-pic'));
  const picHTML = $('#learnMorph .m-pic').innerHTML;
  check('样子带了自己的动画类', /anim-[a-z]+/.test(picHTML), picHTML.slice(0, 60));

  // 点一下重放：动画序列会在约 950ms 后把画面切到"样子"
  $('#learnMorph').click();
  const flipped = await until(() => $('#learnMorph') && $('#learnMorph').classList.contains('show-pic'), 2500);
  check('点一下会重放（切到样子）', flipped);

  // 进到"听音选字"那一步（先经过"看字选图"，那一步选项本身就是图，没有字层）
  const reached = await goTo('listen');
  check('能走到听音选字这一步', reached);
  await waitReady();

  console.log('\n=== 选择题：答之前不能泄漏答案 ===');
  check('每个选项都是"字 + 画"两层',
    $$('.opt').every(o => o.querySelector('.m-char') && o.querySelector('.m-pic')));
  check('没有任何选项提前露出画',
    $$('.opt').every(o => !o.querySelector('.morph').classList.contains('show-pic')),
    $$('.opt').map(o => o.dataset.val + ':' + o.querySelector('.morph').className).join(' | '));
  check('画面对孩子是不可见的（透明度 0）',
    $$('.m-pic').every(e => window.getComputedStyle(e).opacity === '0'));

  console.log('\n=== 答对 → 揭示画面 ===');
  const target = getS()._run.steps[getS()._run.i].c;
  const right = $(`[data-act="answer"][data-val="${target}"]`);
  right.click();
  await wait(120);
  check('答对的那个变成了画', right.querySelector('.morph').classList.contains('show-pic'));
  check('其它选项仍然是字',
    $$('.opt').filter(o => o !== right).every(o => !o.querySelector('.morph').classList.contains('show-pic')));

  console.log('\n=== 错两次 → 把答案亮出来教 ===');
  await wait(1300);   // 等上一题的揭示动画走完、真正切到下一步
  await goTo('listen');
  await waitReady();
  const t2 = getS()._run.steps[getS()._run.i].c;
  const wrongs = $$('.opt').filter(o => o.dataset.val !== t2);
  wrongs[0].click(); await wait(100);
  check('错一次还不亮答案',
    $$('.opt').every(o => !o.querySelector('.morph').classList.contains('show-pic')));
  wrongs[1].click(); await wait(160);
  const right2 = $(`[data-act="answer"][data-val="${t2}"]`);
  check('错两次把正确答案的图画亮出来', right2.querySelector('.morph').classList.contains('show-pic'));
  check('亮出来后仍然是可点的（不会卡死）', !right2.classList.contains('waiting'));

  console.log(`\n──────── 通过 ${pass}  失败 ${fail} ────────`);
  if (errors.length) errors.forEach(e => console.log('  ERR ' + e));
  process.exit(fail || errors.length ? 1 : 0);
})().catch(e => { console.error('崩了：', e.message); process.exit(2); });
