/* 语音与触感反馈。
   小程序没有 speechSynthesis，这里播的是打包进来的离线 mp3：
   audio/a/xxxx.mp3 单字音（"土，泥土"），audio/ui/*.mp3 提示语。
   文件名里的 xxxx 是汉字的 Unicode 码位，纯 ASCII，避免中文文件名在包里出问题。 */

let current = null;
let seq = 0;
let map = null;
let muted = false;
let pending = null;   // 等声音的那一步：播完要叫醒它；被掐断也要叫醒它

try { map = require('./audiomap.js'); } catch (e) { map = null; }

function destroy() {
  if (!current) return;
  try { current.stop(); } catch (e) {}
  try { current.destroy(); } catch (e) {}
  current = null;
}

/* 掐断声音：先把等着这两秒的流程放出来，再收音频。
   不这样做的话，静音/切题时那句还没播完，界面就永远停在"等声音"上。 */
function stop() {
  const cb = pending;
  pending = null;
  destroy();
  if (cb) { try { cb(); } catch (e) {} }
}

/* 播一段语音；播完（或出错/超时）一定回调，绝不让界面卡在"等声音"上 */
function play(clip, cb) {
  if (muted || !clip) { cb && cb(); return; }
  stop();                        // 上一条让位（会顺便叫醒它的回调）

  let a = null;
  try { a = wx.createInnerAudioContext(); } catch (e) { cb && cb(); return; }
  if (!a) { cb && cb(); return; }
  current = a;

  const my = ++seq;
  let done = false;
  let guard = null;
  const fin = () => {
    if (done || my !== seq) return;
    done = true;
    if (guard) clearTimeout(guard);
    if (pending === fin) pending = null;
    destroy();
    cb && cb();
  };
  pending = fin;

  a.src = '/audio/' + clip + '.mp3';
  a.onEnded(fin);
  a.onError(fin);
  guard = setTimeout(fin, 6000);          // 兜底

  try { a.play(); } catch (e) { fin(); }
}

/* 用震动代替网页版那两个"嘟"声——小程序里造音效要额外音频文件，不值得 */
function buzz(kind) {
  if (muted) return;
  try {
    if (kind === 'bad') wx.vibrateShort({ type: 'medium' });
    else wx.vibrateShort({ type: 'light' });
  } catch (e) {}
}

/* iOS 上第一次出声必须由真实点击触发，首页的"开工"就是那个开关 */
function unlockAudio() {
  if (muted) return;
  try {
    const a = wx.createInnerAudioContext();
    a.src = '/audio/ui/start.mp3';
    a.volume = 0;
    a.play();
    setTimeout(() => { try { a.stop(); a.destroy(); } catch (e) {} }, 60);
  } catch (e) {}
}

function ready() { return !!(map && map.count > 0); }
function count() { return map ? map.count : 0; }

function setMute(v) { muted = !!v; if (muted) stop(); }
function isMuted() { return muted; }

module.exports = { play, stop, buzz, unlockAudio, ready, count, setMute, isMuted };
