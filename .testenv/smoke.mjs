// 冒烟测试：在 jsdom 里把一整局从头点到收工，检查状态机
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';

const HTML = fs.readFileSync(path.resolve('../web/index.html'), 'utf8');
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const log = (...a) => console.log(...a);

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
    // 固定随机种子：洗牌结果可复现，测试不会因为抽到不同字而假失败
    let seed = 20261210;
    window.Math.random = () => {
      seed = (seed * 1103515245 + 12345) % 2147483648;
      return seed / 2147483648;
    };
    // 假 TTS：立刻念完，测试才跑得快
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

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; log('  ok   ' + name); }
  else { fail++; log('  FAIL ' + name + (extra ? '  → ' + extra : '')); }
}

async function clickAct(act, val) {
  const sel = val ? `[data-act="${act}"][data-val="${val}"]` : `[data-act="${act}"]`;
  const el = $(sel);
  if (!el) throw new Error(`找不到元素 ${sel}，当前画面：${txt().slice(0, 160)}`);
  el.click();
  return el;
}
/* 家长入口改成"长按 0.8 秒"才进：这里用 pointerdown + 等 900ms 模拟按住。
   孩子点一下应该进不去（见下面 parenthint 的断言）。 */
async function holdAct(name, ms = 900) {
  const el = $(`[data-hold="${name}"]`);
  if (!el) throw new Error(`找不到元素 [data-hold="${name}"]，当前画面：${txt().slice(0, 160)}`);
  el.dispatchEvent(new window.MouseEvent('pointerdown', { bubbles: true }));
  await wait(ms);
  el.dispatchEvent(new window.MouseEvent('pointerup', { bubbles: true }));
  // 真浏览器在 pointerup 之后会补一个 click；游戏靠吞掉这一下来防误触，
  // 所以测试也要把它放出来，否则后面第一下正常点击会被吞。
  // 注意：长按成功后页面已经换掉了，那一下 click 落在"新页面"上，所以要点 body。
  el.ownerDocument.body.click();
  await wait(30);
  return el;
}
async function waitFor(sel, ms = 4000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if ($(sel)) return true; await wait(30); }
  return false;
}
async function waitReady(ms = 4000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if ($$('.opt.ready').length > 0 && $$('.opt.waiting').length === 0) return true;
    await wait(30);
  }
  return false;
}
// 把当前这一局一路点完，直到出现「车开走」画面
let sawWord = '';          // 这一局最后拼出来的词（给断言用）
async function playRunToEnd(assertPrefix) {
  const learned = [];
  let guard = 0;
  while (guard++ < 60) {
    if (txt().includes('开 走 啦')) return learned;
    if ($('[data-act="learned"]')) {
      learned.push(getS()._run.steps[getS()._run.i].c);
      await clickAct('learned');
      await wait(120);
      continue;
    }
    if ($('.opt')) {
      await waitReady();
      const target = getS()._run.steps[getS()._run.i].c;
      await clickAct('answer', target);
      await wait(1150);
      continue;
    }
    if ($('.wcard')) {                       // 组词：点两块零件，再点「装 上 了」
      sawWord = getS()._run.steps[getS()._run.i].w || '';
      const first = $$('.wcard')[0];
      if (first) { await clickAct('wcard', first.dataset.val); await wait(300); }
      const rest = $$('.wcard:not(.gone)');
      if (rest[0]) { await clickAct('wcard', rest[0].dataset.val); await wait(450); }
      if ($('[data-act="wgo"]')) { await clickAct('wgo'); await wait(900); }
      continue;
    }
    await wait(60);
  }
  return learned;
}

(async () => {
  await wait(120);
  log('\n=== 1. 首页 ===');
  check('渲染出「开 工」', txt().includes('开 工'));
  check('车库计数 0/102', txt().includes('0 / 102'), txt().slice(0, 80));

  log('\n=== 2. 摸底：6 题全对，应全部判为已会 ===');
  await clickAct('start');
  await waitFor('.opt');
  let n = 0;
  while (getS()._probe.i < getS()._probe.list.length) {
    if (++n > 10) throw new Error('摸底没收敛');
    await waitReady();
    const before = getS()._probe.i;
    const locked = $$('.opt.waiting')[0];
    if (locked) { locked.click(); await wait(30); }
    check(`未解锁时点击无效（第${n}题）`, getS()._probe.i === before);
    await clickAct('probe', getS()._probe.list[before]);
    await wait(1150);
  }
  check('摸底答满 6 题', getS()._probe.i === 6, String(getS()._probe.i));
  check('6 个字判为已会', getS().known.length === 6, JSON.stringify(getS().known));

  log('\n=== 3. 主局：全对走到收工 ===');
  const carChars = getS()._run.car.chars;
  const knownInCar = carChars.filter(c => getS().known.indexOf(c) >= 0);
  const learned = await playRunToEnd();
  check('走到「车开走」', txt().includes('开 走 啦'), txt().slice(-90));
  check('只学车里"不会"的字', learned.length === 3 - knownInCar.length,
        `车=${carChars.join('')} 已会=${knownInCar.join('') || '无'} 学了=${learned.join('')}`);
  check('最后拼了一个词，词里沾着车上的字',
        sawWord.length === 2 && (carChars.indexOf(sawWord[0]) >= 0 || carChars.indexOf(sawWord[1]) >= 0),
        `词=${sawWord || '无'} 车=${carChars.join('')}`);
  check('车开走那页上看得到这个词', !!sawWord && txt().includes(sawWord), txt().slice(-80));
  check('车库解锁 1 辆', getS().unlocked.length === 1, JSON.stringify(getS().unlocked));
  check('今天记录 = 本轮新学', getS().today.chars.length === learned.length,
        JSON.stringify(getS().today.chars));

  log('\n=== 4. 收工页 ===');
  await clickAct('driveon');
  await waitFor('[data-act="again"]');   // 车会先开走（约 1s），收工页随后才出来
  check('收工页出现', txt().includes('收 工'));
  check('可点字回听，数量与新学一致', $$('[data-act="say"]').length === learned.length,
        `${$$('[data-act="say"]').length} vs ${learned.length}`);
  check('每个字首答全对 → 各一颗星', getS().stars === learned.length, 'stars=' + getS().stars);

  log('\n=== 5. 错两次 → 给提示，但仍要孩子自己点 ===');
  await clickAct('home');            // 收工页「明天再来」
  await wait(150);
  await clickAct('start');           // 再开一局
  await wait(150);
  // 一路前进到第一道选择题：讲字要点「记住了」，已会的字会自动划过
  let g = 0;
  while (!$('.opt')) {
    if (++g > 20) throw new Error('没走到选择题');
    if ($('[data-act="learned"]')) { await clickAct('learned'); await wait(120); }
    else await wait(150);
  }
  await waitReady();
  const cur = () => getS()._run.steps[getS()._run.i];
  const target = cur().c;
  const wrong = $$('.opt').filter(o => o.dataset.val !== target);
  check('有 2 个干扰项', wrong.length === 2, String(wrong.length));
  wrong[0].click(); await wait(100);
  check('错一次：不给提示', $$('.opt.hint').length === 0);
  check('错一次：不跳题', cur().c === target);
  wrong[1].click(); await wait(100);
  check('错两次：给出提示', $$('.opt.hint').length === 1);
  check('错两次：仍停在本题', cur().c === target);
  const idx0 = getS()._run.i;
  await clickAct('answer', target);
  await wait(1150);
  check('点对后进入下一步', getS()._run.i > idx0, `${idx0} → ${getS()._run.i}`);

  log('\n=== 6. 把这一局打完 → 收工 → 回首页 ===');
  const learned2 = await playRunToEnd();
  check('第二局也走完了', txt().includes('开 走 啦'), txt().slice(-90));
  await clickAct('driveon'); await waitFor('[data-act="again"]');
  check('第二次收工页出现', txt().includes('收 工'));
  check('车库变成 2 辆', getS().unlocked.length === 2, JSON.stringify(getS().unlocked));

  log('\n=== 7. 家长页 / 车库 ===');
  await clickAct('home'); await wait(150);
  check('孩子点一下进不了家长页（要长按）', !txt().includes('已认字'), txt().slice(0, 40));
  await clickAct('parenthint'); await wait(120);
  check('点一下只给提示，不进门', !txt().includes('已认字'), txt().slice(0, 40));
  await holdAct('parent');
  // 长按松手会补一个 click，游戏会吞掉它（防误触），所以这里多等一会儿再点"来"
  await wait(420);
  check('家长页有统计', txt().includes('已认字'), txt().slice(0, 60));
  await clickAct('back'); await wait(150);
  await clickAct('garage'); await wait(150);
  check('车库 102 个格子', $$('.gslot').length === 102, String($$('.gslot').length));
  check('车库里有 2 辆已解锁', $$('.gslot:not(.locked)').length === 2, String($$('.gslot:not(.locked)').length));

  log('\n=== 8. 存档 ===');
  const raw = window.localStorage.getItem('zishigongdi.save.v1');
  check('写入了 localStorage', !!raw);
  check('存档不含临时字段', raw && !raw.includes('"_run"') && !raw.includes('"_probe"'));

  log('\n=== 9. 运行期错误 ===');
  if (errors.length) { fail += errors.length; errors.forEach(e => log('  ERR ' + e)); }
  else log('  ok   无 jsdomError / console.error');

  log(`\n──────── 通过 ${pass}  失败 ${fail} ────────`);
  process.exit(fail ? 1 : 0);
})().catch(e => {
  console.error('\n测试崩了：', e.message);
  process.exit(2);
});

