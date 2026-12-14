// 小程序页面的"假运行时"：把 Page()/wx.* 换成内存实现，直接在 node 里点按钮。
// 真机跑不了，就靠这个把"点了没反应""跳错页"挡在提交前。
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

let pass = 0, fail = 0;
const check = (n, c, e) => { if (c) { pass++; console.log('  ok   ' + n); } else { fail++; console.log('  FAIL ' + n + (e ? '  → ' + e : '')); } };

/* ---------- 假 wx ---------- */
const storage = {};
const toasts = [];
const played = [];
let pageDef = null;
const timers = [];

global.wx = {
  getStorageSync: (k) => (k in storage ? JSON.parse(JSON.stringify(storage[k])) : ''),
  setStorageSync: (k, v) => { storage[k] = JSON.parse(JSON.stringify(v)); },
  removeStorageSync: (k) => { delete storage[k]; },
  showToast: (o) => toasts.push(o.title),
  showModal: (o) => { o.success && o.success({ confirm: true }); },
  vibrateShort: () => {},
  setInnerAudioOption: () => {},
  createInnerAudioContext: () => {
    /* 假的音频：play() 后 5ms 就"播完"，这样等声音的流程能在测试里走完 */
    const a = {
      src: '', volume: 1, _end: null, _err: null,
      onEnded(h) { a._end = h; }, onError(h) { a._err = h; },
      play() { setTimeout(() => { if (a._end) a._end(); }, 5); },
      stop() {}, destroy() {},
    };
    played.push(a);
    return a;
  },
};
global.Page = (def) => { pageDef = def; };

require('../miniprogram/pages/index/index.js');
const { CARS } = require('../miniprogram/utils/data.js');

/* ---------- 造一个页面实例 ---------- */
function setPath(obj, path, val) {
  const ks = path.split('.');
  let o = obj;
  for (let i = 0; i < ks.length - 1; i++) { if (o[ks[i]] == null) o[ks[i]] = {}; o = o[ks[i]]; }
  o[ks[ks.length - 1]] = val;
}
function makePage() {
  const p = Object.assign({}, pageDef);
  p.data = JSON.parse(JSON.stringify(pageDef.data));
  p.setData = (patch) => { for (const k of Object.keys(patch)) setPath(p.data, k, patch[k]); };
  for (const k of Object.keys(pageDef)) if (typeof pageDef[k] === 'function') p[k] = pageDef[k].bind(p);
  return p;
}
const tap = (dataset) => ({ currentTarget: { dataset } });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

console.log('\n=== 1. 启动 ===');
const p = makePage();
p.onLoad();
check('首页起来了', p.data.view === 'home');
check('新车库是空的', p.data.unlockedCount === 0 && p.data.stars === 0);
check('一开始没有送货入口（词不够）', p.data.canHaul === false);
check('开机不打扰家长页', p.data.view !== 'parent');

console.log('\n=== 2. 车库详情卡 ===');
p.store.unlocked = ['bus', 'num1', 'num2', 'num3', 'rocket'];
p.store.done = ['人', '口', '手', '一', '二', '三', '大'];
p.save();
p.onGarage();
check('车库按三段分组', p.data.garage.length === 3 && p.data.garage[0].cars.length > 0);
const lockedId = CARS.find(c => p.store.unlocked.indexOf(c.id) < 0).id;
p.onCarTap(tap({ id: lockedId }));     // 没修过的车
check('点没修好的车只提示、不跳页', p.data.view === 'garage' && toasts[toasts.length - 1].indexOf('还没修好') >= 0);
p.onCarTap(tap({ id: 'bus' }));
check('点修好的车 → 详情卡', p.data.view === 'card' && p.data.card.name === '校车');
check('详情卡带三个字和拼出的词', p.data.card.chars.join('') === '人口手' && p.data.card.word.length === 2, p.data.card.word);
p.onCardChar(tap({ c: '口' }));
check('点字会念它', played.length > 0 && /a\/53e3\.mp3$/.test(played[played.length - 1].src), played[played.length - 1] && played[played.length - 1].src);
p.onCardClose();
check('关上是回到车库，不是首页', p.data.view === 'garage');

console.log('\n=== 3. 再修一遍：从指定车开局 ===');
p.onCarTap(tap({ id: 'bus' }));
p.onCardReplay();
check('从详情卡开局修的就是这辆车', p.session && p.session.car.id === 'bus', p.session && p.session.car.id);
check('不是"下一辆没修好的车"', p.session.car.id !== 'num1' || p.store.unlocked.indexOf('bus') >= 0);
check('这一局标记成复习', p.session.isReplay === true);

console.log('\n=== 4. 家长入口：按住 0.8 秒 ===');
p.onLoad();
const p2 = makePage();
p2.onLoad();
p2.onParentDown();
p2.onParentUp();
check('点一下就抬手：不进家长页，只提示', p2.data.view === 'home' && toasts[toasts.length - 1].indexOf('按住不放') >= 0);
p2.onParentDown();
check('按住时底下出现进度条', p2.data.holding === true);
p2.onParentUp();
check('中途松手就取消', p2.data.holding === false);
p2.onParentDown();
await sleep(900);
check('按住 0.8 秒才进家长页', p2.data.view === 'parent');
check('家长页有运货一行和语音状态', p2.data.parentRows.some(r => r.k === '运货组词') && p2.data.parentRows.some(r => r.k === '语音'));

console.log('\n=== 5. 静音开关 ===');
const p3 = makePage();
p3.onLoad();
p3.onMute();
check('点一下静音：存档记住、按钮变成 🔇', p3.store.mute === true && p3.data.mute === true);
p3.onMute();
check('再点一下恢复', p3.store.mute === false && p3.data.mute === false);

console.log('\n=== 6. 运货组词整局 ===');
const p4 = makePage();
p4.onLoad();
p4.store.done = ['人', '口', '手', '大', '小', '火', '车'];
p4.save();
p4.goHome();
check('凑得出词以后出现送货入口', p4.data.canHaul === true);
p4.onHaul();
check('进了送货界面', p4.data.view === 'haul' && p4.data.haulTiles.length === 6);
const word = p4.haul.word;
const tiles = p4.data.haulTiles.map(t => t.c);
check('货单两个字都在格子里', tiles.indexOf(word[0]) >= 0 && tiles.indexOf(word[1]) >= 0, word + ' / ' + tiles.join(''));
p4.onHaulTile(tap({ c: word[0] }));
p4.onHaulTile(tap({ c: word[1] }));
await sleep(1400);
check('装对了：进度往后走、存档记件数', p4.store.haulN === 1 && p4.data.haulIndex === 1, p4.data.haulIndex + ' / ' + p4.store.haulN);
check('送过的词留在 haulLog 里', p4.store.haulLog.length === 1 && p4.store.haulLog[0].w === word);

console.log('\n结果：' + pass + ' 通过 / ' + fail + ' 失败');
process.exit(fail ? 1 : 0);
