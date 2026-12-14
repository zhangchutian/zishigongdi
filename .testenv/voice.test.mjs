// 语音兜底测试：没有中文系统语音时，能不能自动播离线语音包；家长能不能手动切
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

/**
 * 造一个"干净的浏览器"。
 *   tts: 'zh' 有中文系统语音 / 'none' 完全没有 / 'en' 有语音但没中文
 *   pack: 'ok' 语音包能播 / 'missing' 文件 404
 */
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

      window.__audios = [];
      window.__spoken = [];
      // 伪装成能播/播不了的 <audio>：src 一设就触发事件，play() 永远成功
      window.Audio = function (url) {
        const a = this;
        this.handlers = {};
        window.__audios.push(a);
        this._src = url || '';
        this.addEventListener = (t, f) => { (this.handlers[t] = this.handlers[t] || []).push(f); };
        this.play = () => Promise.resolve();
        this.pause = () => {};
        Object.defineProperty(this, 'src', {
          set(v) {
            this._src = v;
            const t = opt.pack === 'missing' ? 'error' : 'canplaythrough';
            setTimeout(() => (this.handlers[t] || []).forEach(f => f()), 0);
          },
          get() { return this._src; },
        });
        Object.defineProperty(this, 'currentTime', { get() { return 0; }, set() {} });
      };

      if (opt.tts === 'zh' || opt.tts === 'en'){
        window.SpeechSynthesisUtterance = function (text) { this.text = text; };
        window.speechSynthesis = {
          speaking: false, pending: false,
          getVoices: () => opt.voices || (opt.tts === 'zh'
            ? [{ lang: 'zh-CN', name: 'Test Chinese' }]
            : [{ lang: 'en-US', name: 'Test English' }]),
          speak(u) { window.__spoken.push(u.text); setTimeout(() => u.onend && u.onend(), 4); },
          cancel() {},
        };
      }
      // tts:'none' 就不定义 speechSynthesis 和 SpeechSynthesisUtterance

      if (opt.save) window.localStorage.setItem(SAVE_KEY, opt.save);
    },
  });
  const { window } = dom;
  return { window, doc: window.document, errors };
}

function lastAudioSrc(window) {
  const list = window.__audios;
  return list.length ? String(list[list.length - 1]._src) : '';
}

(async () => {
  log('\n【1】文字 → 预制音频的映射（换不出来就返回 null，宁可不响）');
  {
    const { window } = makePage({ tts: 'none', pack: 'ok' });
    const clipOf = window.eval('clipOf');
    const cases = [
      ['一', 'a/4e00'],
      ['土，泥土的土', 'a/571f'],
      ['点一下，土', 'a/571f'],
      ['点一下你听到的字', 'ui/listen'],
      ['开工啦，帮小车找到它的字', 'ui/start'],
      ['上次还没修完，接着修', 'ui/start'],
      ['这是我的车库，修好的车都在这里', 'ui/garage'],
      ['这个字是什么？点出它的样子', 'ui/pic'],
      ['还记得吗', 'ui/review'],
      ['再听一次', 'ui/again'],
      ['看这里，这个是土，泥土的土', 'ui/again'],
      ['挖掘机修好了，挖、掘、机，都装上了', 'ui/fixed'],
      ['今天收工啦，你修好了3个字', 'ui/done'],
      ['点出它的样子', null],
      ['', null],
    ];
    cases.forEach(([text, want]) => check(`「${text}」→ ${want || '不响'}`, clipOf(text) === want, String(clipOf(text))));
  }

  log('\n【2】自动引擎：没有系统语音就用语音包');
  {
    const { window } = makePage({ tts: 'none', pack: 'ok' });
    const engine = window.eval('VOICE.engine()');
    check('没有 speechSynthesis → 语音包', engine === 'pack', engine);
    window.eval('SAY("土")');
    await wait(20);
    check('SAY 真的播了 a/571f.mp3', /a\/571f\.mp3$/.test(lastAudioSrc(window)), lastAudioSrc(window));
  }

  log('\n【3】默认选位：有中文系统语音就走系统，不碰语音包');
  {
    const { window } = makePage({ tts: 'zh', pack: 'ok' });
    check('有中文语音 → sys', window.eval('VOICE.engine()') === 'sys');
    window.eval('SAY("土")');
    await wait(20);
    check('走的是系统语音（念出「土」）', window.__spoken[window.__spoken.length - 1] === '土', JSON.stringify(window.__spoken));
    check('没有去播 mp3', !window.__audios.some(a => /\/a\//.test(a._src || '')));
  }

  log('\n【4】有语音引擎但没有中文 → 自动落到语音包');
  {
    const { window } = makePage({ tts: 'en', pack: 'ok' });
    check('只有英文语音 → pack', window.eval('VOICE.engine()') === 'pack');
  }

  log('\n【5】语音包都没有（文件 404）也不许静默卡死');
  {
    const { window } = makePage({ tts: 'none', pack: 'missing' });
    window.eval('VOICE.probe()');
    await wait(30);
    check('探到 packState === false', window.eval('VOICE.packState()') === false);
    check('这时自动引擎退回 sys（至少还能试系统语音）', window.eval('VOICE.engine()') === 'sys');
    let cbRan = false;
    window.eval('window.__cb=function(){window.__ran=true}');
    window.eval('SAY("土", function(){ window.__ran = true; })');
    await wait(30);
    check('回调照常执行（选项不会被锁死）', window.eval('window.__ran') === true);
  }

  log('\n【6】家长手动切换：强制语音包 / 强制系统语音');
  {
    const { window } = makePage({ tts: 'zh', pack: 'ok' });
    window.eval('S.voice = "pack"');
    check('强制 pack → pack', window.eval('VOICE.engine()') === 'pack');
    window.eval('SAY("大")');
    await wait(20);
    check('强制 pack 时播 a/5927.mp3', /a\/5927\.mp3$/.test(lastAudioSrc(window)), lastAudioSrc(window));

    window.eval('S.voice = "sys"');
    const before = window.__audios.length;
    window.eval('SAY("大")');
    await wait(20);
    check('强制 sys 时不再建音频元素', window.__audios.length === before);
    check('强制 sys 时系统语音念了「大」', window.__spoken[window.__spoken.length - 1] === '大');
  }

  log('\n【7】家长页三个切换按钮 + 状态行');
  {
    const { window } = makePage({ tts: 'none', pack: 'ok' });
    window.eval('renderParent()');
    const doc = window.document;
    const btns = Array.from(doc.querySelectorAll('[data-act="voice"]'));
    check('三个引擎按钮都在', btns.length === 3, btns.length);
    check('默认选中「自动」', doc.querySelector('[data-act="voice"][data-val="auto"]').classList.contains('on'));
    check('显示当前引擎', /离线语音包/.test(doc.body.textContent));
    const packBtn = doc.querySelector('[data-act="voice"][data-val="pack"]');
    packBtn.click();
    await wait(20);
    check('点「离线语音包」后存档记住', window.eval('S.voice') === 'pack');
    check('按钮高亮换到离线语音包', doc.querySelector('[data-act="voice"][data-val="pack"]').classList.contains('on'));
  }

  log('\n【8】老存档没有 voice 字段 / 字段坏了，自动补成 auto');
  {
    const { window } = makePage({ tts: 'zh', pack: 'ok', save: JSON.stringify({ stars: 3 }) });
    check('缺字段 → auto', window.eval('S.voice') === 'auto');
    const p2 = makePage({ tts: 'zh', pack: 'ok', save: JSON.stringify({ voice: '乱七八糟' }) });
    check('坏字段 → auto', p2.window.eval('S.voice') === 'auto');
  }

  log('\n【9】挑声音：有温柔的就挑温柔的，只剩机器嗓就改放语音包');
  {
    const { window } = makePage({ tts: 'zh', pack: 'ok', voices: [
      { lang: 'zh-CN', name: 'Microsoft Huihui Desktop', localService: true },
      { lang: 'zh-CN', name: 'Microsoft Xiaoxiao Online (Natural)', localService: false },
    ] });
    check('有晓晓就轮不到慧慧', /Xiaoxiao/.test(window.eval('TTS.voiceName()')), window.eval('TTS.voiceName()'));
    check('在线声音改用语音包（断网也不会哑）', window.eval('VOICE.engine()') === 'pack');
  }
  {
    const { window } = makePage({ tts: 'zh', pack: 'ok', voices: [
      { lang: 'zh-CN', name: 'Microsoft Huihui Desktop', localService: true },
    ] });
    check('只有慧慧 → 判定为机器嗓', window.eval('TTS.isStiff()') === true);
    check('机器嗓自动改走语音包', window.eval('VOICE.engine()') === 'pack');
  }
  {
    const { window } = makePage({ tts: 'zh', pack: 'ok', voices: [
      { lang: 'zh-CN', name: 'Ting-Ting', localService: true },
    ] });
    check('本机婷婷（温柔女声）→ 直接用系统语音',
      window.eval('VOICE.engine()') === 'sys' && window.eval('TTS.isStiff()') === false);
  }

  log('\n【9b】声音风格：默认温柔，换一个立刻生效，坏值回落');
  {
    const { window } = makePage({ tts: 'zh', pack: 'ok' });
    check('默认温柔', window.eval('S.tone') === 'soft' && window.eval('toneCfg().name') === '温柔');
    check('温柔：慢一点、音高一点',
      window.eval('toneCfg().rate') < 1 && window.eval('toneCfg().pitch') > 1.15);
    const p2 = makePage({ tts: 'zh', pack: 'ok', save: JSON.stringify({ tone: '乱写' }) });
    check('坏值 → soft', p2.window.eval('S.tone') === 'soft');

    window.eval('renderParent()');
    const btns = Array.from(window.document.querySelectorAll('[data-act="tone"]'));
    check('三个风格按钮都在', btns.length === 3, btns.length);
    check('默认高亮温柔', window.document.querySelector('[data-act="tone"][data-val="soft"]').classList.contains('on'));
    window.document.querySelector('[data-act="tone"][data-val="fun"]').click();
    await wait(20);
    check('点活泼 → 存档记住', window.eval('S.tone') === 'fun');
    check('活泼比温柔音更高', window.eval('toneCfg().pitch') > window.eval('TONES.soft.pitch'));
  }
  {
    const { window } = makePage({ tts: 'none', pack: 'ok' });
    window.eval('SAY("土")');
    await wait(20);
    const last = window.__audios[window.__audios.length - 1];
    check('语音包也跟着风格放慢一点（0.92）', Math.abs(last.playbackRate - 0.92) < 1e-6, String(last.playbackRate));
  }

  log('\n【10】页面没有 JS 报错');
  {
    const { errors } = makePage({ tts: 'none', pack: 'ok' });
    await wait(30);
    check('没有 jsdom 报错', errors.length === 0, errors.join(' | '));
  }

  log(`\n──────── 通过 ${pass}  失败 ${fail} ────────`);
  process.exit(fail ? 1 : 0);
})();
