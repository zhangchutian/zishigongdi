// 记忆曲线（复习机制）的测试
// 规则：学过的字到期后会在下一局开头出现；答对升一级、间隔拉长；连对 4 次毕业。
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';

const HTML = fs.readFileSync(path.resolve('../web/index.html'), 'utf8');
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const errors = [];
const vc = new VirtualConsole();
vc.on('jsdomError', e => errors.push(e.message));

const dom = new JSDOM(HTML, {
  runScripts: 'dangerously', url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: vc,
  beforeParse(w) {
    let seed = 20261213;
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
const $ = (s) => doc.querySelector(s);
const $$ = (s) => Array.from(doc.querySelectorAll(s));
const txt = () => $('#screen').textContent;
const ev = (code) => window.eval(code);

let pass = 0, fail = 0;
const check = (n, c, e) => { if (c) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + (e ? '  → ' + e : '')); } };

async function until(fn, ms = 4000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (fn()) return true; await wait(25); }
  return false;
}
const waitReady = () => until(() => $$('.opt.ready').length > 0 && $$('.opt.waiting').length === 0);

// 把存档重置成"今天之前什么都没学过"
function resetStore() {
  ev("S.mem = {}; S.done = []; S.unlocked = []; S.known = []; S.stars = 0; S.probed = true;"
   + "S.today = {day:'', chars:[], stars:0, reviewed:0};");
  window.localStorage.removeItem('zishigongdi.run.v1');
}

// 造 n 个"早就到期"的字（避开第一辆车上的字，免得被排除规则挡掉）
function seedDue(n) {
  const list = ev(`ALL_CHARS.filter(c => CARS[0].chars.indexOf(c) < 0).slice(0, ${n})`);
  list.forEach(c => ev(`S.mem['${c}'] = {lv:0, due:0, ok:0, bad:0}`));
  return list;
}

async function startRun() {
  ev('renderHome()');            // 上一段可能停在答题界面，先回首页
  await wait(80);
  $('[data-act="start"]').click();
  await until(() => $('.opt') || $('.charbox') || $('[data-act="learned"]'));
  return ev('S._run.steps.map(s => s.t + ":" + s.c)');
}

(async () => {
  await wait(150);

  console.log('\n=== 没学过东西时，不该有复习题 ===');
  resetStore();
  let steps = await startRun();
  check('开局没有 rq 步骤', !steps.some(s => s.startsWith('rq:')), steps.slice(0, 4).join(' '));
  check('12 步照旧 + 最后拼一个词（3×(讲+图+听) + 3 复习 + 1 拼词）',
        steps.length === 13, String(steps.length));

  console.log('\n=== 到期的字会插到开局最前面 ===');
  resetStore();
  const due = seedDue(3);
  steps = await startRun();
  const rq = steps.filter(s => s.startsWith('rq:'));
  check('插进了 2 道复习题', rq.length === 2, JSON.stringify(rq));
  check('复习题在最前面（先热再学）', steps[0].startsWith('rq:') && steps[1].startsWith('rq:'));
  check('复习用的是到期的字', rq.every(s => due.includes(s.split(':')[1])), JSON.stringify(rq));
  check('界面上标了「复习」', txt().includes('复习'), txt().slice(0, 60));

  console.log('\n=== 答对 → 升一级、间隔变长 ===');
  await waitReady();
  const c0 = ev('S._run.steps[0].c');
  const before = ev(`S.mem['${c0}'].lv`);
  const now = Date.now();
  $(`[data-act="answer"][data-val="${c0}"]`).click();
  await wait(150);
  const after = ev(`S.mem['${c0}']`);
  check('熟练度 +1', after.lv === before + 1, `${before} → ${after.lv}`);
  check('下次要问的时间被推后了（约 2 天）',
    after.due - now > 1.5 * 86400000 && after.due - now < 2.5 * 86400000,
    ((after.due - now) / 86400000).toFixed(2) + ' 天');
  check('计入"今天复习"', ev('S.today.reviewed') === 1, String(ev('S.today.reviewed')));

  console.log('\n=== 答错两次 → 退回起点，不算惩罚 ===');
  resetStore();
  seedDue(1);
  await startRun();
  await waitReady();
  const c1 = ev('S._run.steps[0].c');
  ev(`S.mem['${c1}'].lv = 2;`);
  const wrongs = $$('.opt').filter(o => o.dataset.val !== c1);
  wrongs[0].click(); await wait(90);
  check('错一次还不改记忆曲线', ev(`S.mem['${c1}'].lv`) === 2, String(ev(`S.mem['${c1}'].lv`)));
  wrongs[1].click(); await wait(150);
  check('错两次退回 0 级', ev(`S.mem['${c1}'].lv`) === 0, String(ev(`S.mem['${c1}'].lv`)));
  check('仍然计入今天复习（说明它问过了）', ev('S.today.reviewed') >= 1);

  console.log('\n=== 连对 4 次就毕业，不再打扰 ===');
  resetStore();
  const g = seedDue(1)[0];
  ev(`S.mem['${g}'] = {lv:4, due:0, ok:4, bad:0}`);
  check('毕业的字不再算"到期"', ev('dueChars(99).indexOf("' + g + '")') < 0,
    JSON.stringify(ev('dueChars(99)')));
  check('毕业数量统计得到', ev('graduatedCount()') >= 1);

  console.log('\n=== 欠得多的时候多问一道 ===');
  resetStore();
  seedDue(12);
  check('到期数 > 8', ev('dueCount()') > 8, String(ev('dueCount()')));
  steps = await startRun();
  check('这时插 3 道复习题', steps.filter(s => s.startsWith('rq:')).length === 3,
    JSON.stringify(steps.filter(s => s.startsWith('rq:'))));

  console.log('\n=== 不会把本车上的字当复习题问你两遍 ===');
  resetStore();
  const car0 = ev('CARS[0].chars');
  car0.forEach(c => ev(`S.mem['${c}'] = {lv:0, due:0, ok:0, bad:0}`));
  steps = await startRun();
  const dup = steps.filter(s => s.startsWith('rq:')).map(s => s.split(':')[1]);
  check('本车上的字没被抽成复习题', dup.every(c => !car0.includes(c)), JSON.stringify(dup));

  console.log('\n=== 老存档（只有 done、没有 mem）会自动迁移 ===');
  window.localStorage.setItem('zishigongdi.save.v1', JSON.stringify({
    known: [], stars: 3, done: ['一', '大', '小'], unlocked: ['c1'], plays: 2,
    probed: true, lastDay: '', today: { day: '', chars: [], stars: 0 },
  }));
  const dom2 = new JSDOM(fs.readFileSync(path.resolve('../web/index.html'), 'utf8'), {
    runScripts: 'dangerously', url: 'http://localhost/', pretendToBeVisual: true,
    beforeParse(w) {
      w.SpeechSynthesisUtterance = function (t) { this.text = t; };
      w.speechSynthesis = { speaking: false, pending: false, getVoices: () => [{ lang: 'zh-CN', name: 'T' }], speak(u) { setTimeout(() => u.onend && u.onend(), 3); }, cancel() {} };
      // 让新页面读到刚才那份"老存档"
      w.localStorage.setItem('zishigongdi.save.v1', window.localStorage.getItem('zishigongdi.save.v1'));
    },
  });
  await wait(200);
  const ev2 = (code) => dom2.window.eval(code);
  check('老存档里的 3 个字被登记进记忆曲线',
    ev2("Object.keys(S.mem).length") === 3, String(ev2("Object.keys(S.mem).length")));
  check('它们被标成"今天就该复习"', ev2("Object.keys(S.mem).every(c => S.mem[c].due <= Date.now())"));

  console.log(`\n──────── 通过 ${pass}  失败 ${fail} ────────`);
  if (errors.length) errors.forEach(e => console.log('  ERR ' + e));
  process.exit(fail || errors.length ? 1 : 0);
})().catch(e => { console.error('崩了：', e.message); process.exit(2); });
