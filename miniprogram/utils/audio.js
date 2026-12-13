/* 语音与触感反馈。
   小程序没有 speechSynthesis，这里播的是打包进来的离线 mp3：
   audio/c/xxxx.mp3 单字音，audio/l/xxxx.mp3 "土，泥土的土"，audio/ui/*.mp3 提示语。
   文件名里的 xxxx 是汉字的 Unicode 码位，纯 ASCII，避免中文文件名在包里出问题。 */

let current = null;
let seq = 0;
let map = null;

try { map = require('./audiomap.js'); } catch (e) { map = null; }

function stop() {
  if (!current) return;
  try { current.stop(); } catch (e) {}
  try { current.destroy(); } catch (e) {}
  current = null;
}

/* 播一段语音；播完（或出错/超时）一定回调，绝不让界面卡在"等声音"上 */
function play(clip, cb) {
  if (!clip) { cb && cb(); return; }
  const my = ++seq;
  let done = false;
  let guard = null;
  const fin = () => {
    if (done || my !== seq) return;
    done = true;
    if (guard) clearTimeout(guard);
    cb && cb();
  };

  stop();

  let a = null;
  try { a = wx.createInnerAudioContext(); } catch (e) { fin(); return; }
  if (!a) { fin(); return; }
  current = a;

  a.src = '/audio/' + clip + '.mp3';
  a.onEnded(() => { fin(); });
  a.onError(() => { fin(); });
  guard = setTimeout(fin, 6000);          // 兜底

  try { a.play(); } catch (e) { fin(); }
}

/* 用震动代替网页版那两个"嘟"声——小程序里造音效要额外音频文件，不值得 */
function buzz(kind) {
  try {
    if (kind === 'bad') wx.vibrateShort({ type: 'medium' });
    else wx.vibrateShort({ type: 'light' });
  } catch (e) {}
}

/* iOS 上第一次出声必须由真实点击触发，首页的"开工"就是那个开关 */
function unlockAudio() {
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

module.exports = { play, stop, buzz, unlockAudio, ready, count };
