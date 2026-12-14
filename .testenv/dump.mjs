// 临时：把首页/答题页/车库的可见文字按块打出来，方便对照描述
import fs from 'node:fs';
import path from 'node:path';
import { JSDOM, VirtualConsole } from 'jsdom';

const HTML = fs.readFileSync(path.resolve('../web/index.html'), 'utf8');
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const vc = new VirtualConsole();
const dom = new JSDOM(HTML, {
  runScripts: 'dangerously', url: 'http://localhost/', pretendToBeVisual: true, virtualConsole: vc,
  beforeParse(window) {
    let seed = 424242;
    window.Math.random = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
    window.SpeechSynthesisUtterance = function (t) { this.text = t; };
    window.speechSynthesis = { speaking: false, pending: false, getVoices: () => [{ lang: 'zh-CN', name: 'x' }], speak(u) {}, cancel() {} };
  },
});
const { window } = dom;
const ev = (c) => window.eval(c);
const $ = (s) => window.document.querySelector(s);
const T = (n) => n ? n.textContent.replace(/\s+/g, ' ').trim() : '';

function dump(tag) {
  const scr = $('#screen');
  console.log(`\n===== ${tag} =====`);
  const lines = [];
  const walk = (n) => {
    if (n.nodeType === 3) { const t = n.textContent.trim(); if (t) lines.push(t); return; }
    if (n.nodeType !== 1) return;
    const cls = (n.className || '').toString().split(' ')[0];
    const tagName = n.tagName.toLowerCase();
    if (/^(button|small|b|i|span|h1|h2|p|li|img)$/.test(tagName) && n.children.length === 0) {
      lines.push(`${cls ? '.' + cls : tagName}{${T(n)}}`);
      return;
    }
    for (const c of n.childNodes) walk(c);
  };
  walk(scr);
  console.log('  ' + lines.join('\n  ').slice(0, 2600));
}

ev('S.probed = true; S.done = []; S.known = []; S.unlocked = []; S.words = {}; S.mute = false; clearRun(); renderHome();');
await wait(200);
dump('首页 · 新档案');

ev('S.unlocked = CARS.slice(0, 40).map(c => c.id); S.words = {}; renderHome();');
await wait(200);
dump('首页 · 已修 40 辆');

ev('S._run = null; clearRun(); startRun("num1");');
await wait(250);
ev('unlockOptions()');
await wait(300);
dump('答题页（第 1 个字·看车猜字）');

ev('S._run = null; clearRun(); renderGarage();');
await wait(250);
dump('车库 · 已修 40 辆');

ev('renderParent();');
await wait(200);
dump('家长页（节选）');
process.exit(0);
