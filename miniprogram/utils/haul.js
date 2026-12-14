/* 运货组词：把两个字装上车，小车才开得走。
   和网页版 web/index.html 的「11b. 运货组词」是同一套规则：一局 3 件货、
   货单一直摆在眼前、装错只晃一下不扣分、连错两次把该装的格子亮起来。
   纯逻辑，不碰 wx.*，所以能在 node 里直接测（.testenv/haul-mini.test.mjs）。

   词只从"修好的车上出现过的字"里凑（不额外造生字），读音直接用那个字的录音
   ——语音包里每个字录的是「字，词」，正好把词也念出来了。 */

const { CHARS, ALL_CHARS } = require('./data.js');
const L = require('./logic.js');

const hex = (c) => c.codePointAt(0).toString(16).padStart(4, '0');

/* 孩子已经见过的字：修好的车上的 + 摸底判定的 */
function metChars(store) {
  const s = store || {};
  const seen = {};
  (s.done || []).concat(s.known || []).forEach((c) => { if (CHARS[c]) seen[c] = 1; });
  return seen;
}

/* 两个字的读音都录过、都见过，才算一件能送的货 */
function playableWords(store) {
  const met = metChars(store);
  return L.WORDS.filter((x) => met[x.a] && met[x.b]);
}

function canPlay(store) { return playableWords(store).length >= 2; }

/* 6 个汉字格子：该装的两个 + 4 个干扰。干扰优先用他认过的字，
   认过的字不够时再从不认识的字里补——一局里最好别有 4 个全是生字。 */
function tilesFor(w, met) {
  const near = [];
  const metList = Object.keys(met).filter((c) => c !== w.a && c !== w.b);
  L.shuffle(metList).forEach((c) => near.push(c));
  const rest = [];
  ALL_CHARS.forEach((c) => { if (c !== w.a && c !== w.b && !met[c]) rest.push(c); });
  L.shuffle(rest).forEach((c) => near.push(c));
  const decoys = near.slice(0, 4);
  return L.shuffle([w.a, w.b].concat(decoys));
}

function current(r) { return r.words[r.i] || null; }

/* 进下一件货：货单、格子、进度点全部换新 */
function enter(r) {
  const w = current(r);
  if (!w) { r.done = true; r.word = ''; r.tiles = []; r.pick = []; return r; }
  r.word = w.w;
  r.tiles = tilesFor(w, metChars(r._store || {}));
  r.pick = [];
  r.miss = 0;
  r.locked = false;
  r.hinted = false;
  return r;
}

/* 一局：3 件货，不够 3 件有几件送几件（至少 2 件才开得起来，见 canPlay） */
function newRound(store) {
  const words = playableWords(store);
  if (words.length < 2) return null;
  const r = {
    _store: store,
    words: L.shuffle(words.slice()).slice(0, 3),
    i: 0,
    pick: [],
    miss: 0,
    locked: false,
    done: false,
    word: '',
    tiles: [],
    hinted: false,
  };
  return enter(r);
}

/* 点一个格子：装满了要自己回来取，不自动松手 */
function pick(r, c) {
  if (!r || r.locked || r.done) return { ok: false, full: false };
  if (r.pick.indexOf(c) >= 0) return { ok: false, full: false };
  r.pick.push(c);
  return { ok: true, full: r.pick.length >= 2 };
}

/* 两个格子都装满了：对不对 */
function submit(r) {
  const w = current(r);
  if (!w || r.pick.length < 2) return { ok: false, need: true };
  const good = r.pick.slice().sort().join('') === [w.a, w.b].sort().join('');
  if (good) { r.locked = true; return { ok: true, word: w.w, owner: w.owner, clip: 'a/' + hex(w.owner) }; }
  r.miss++;
  if (r.miss >= 2) r.hinted = true;
  return { ok: false, word: w.w };
}

/* 装错以后把两个格子退回车厢，让他再来一次 */
function clearPick(r) { if (!r.locked) r.pick = []; }

function advance(r) {
  r.i++;
  if (r.i >= r.words.length) { r.done = true; r.word = ''; r.tiles = []; r.pick = []; return r; }
  return enter(r);
}

module.exports = { metChars, playableWords, canPlay, newRound, current, pick, submit, clearPick, advance, tilesFor, hex };
