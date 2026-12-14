/* 离线缓存（2026-12-14，第三版）
   这一版解决两件事：

   1) 语音包搬进 web/audio/（tools/sync-audio.mjs 从 miniprogram/audio/ 同步过来）。
      Service Worker 只拦得到自己作用域（/web/）里的请求，以前语音在
      ../miniprogram/audio/，它够不着 —— 结果每念一个字都要跨境去 GitHub 取一次，
      断网还没声。现在语音在作用域里：缓存优先、断网照响、发音零延迟。

   2) 页面导航从"网络优先"改成"缓存优先 + 后台更新"：先秒开缓存的界面，
      更新在后台悄悄拉，下一次打开生效。以前是先跨境请求、失败了才回落缓存，
      链路一慢就是白屏转圈 —— 大陆访问 GitHub Pages 的常态。

   发新版本时把 VERSION 改一下，旧缓存会在 activate 时清掉。 */
const VERSION = 'zg-v3-20261214-haul';
const SHELL = [
  './index.html',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './icon-maskable-512.png',
  './apple-touch-icon.png',
  './audio/manifest.json',   // 语音清单：后台预热按它来
];

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(VERSION)
      .then(c => c.addAll(SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
      .then(() => warmAudio())
  );
});

/* 页面每次打开都会喊一声，把上次没预热完的语音补上 */
self.addEventListener('message', e => {
  if (e.data === 'warm') e.waitUntil(warmAudio());
});

const isAudio = url => /\/audio\//.test(url.pathname);

/* 把 178 条语音一条条塞进缓存：6 路并发，单条失败不影响别的。
   已经缓存过的跳过，所以装完新版本只跑一次；中途被关掉，下次打开接着补。 */
async function warmAudio() {
  try {
    if (navigator.connection && navigator.connection.saveData) return;  // 省流量模式下别偷跑
    const cache = await caches.open(VERSION);
    const res = await cache.match('./audio/manifest.json');
    if (!res) return;
    const list = await res.json();
    if (!Array.isArray(list) || !list.length) return;

    const missing = [];
    for (const f of list) {
      if (!(await cache.match('./audio/' + f))) missing.push(f);
    }
    if (!missing.length) return;

    let i = 0;
    const run = async () => {
      while (i < missing.length) {
        const f = missing[i++];
        try {
          const r = await fetch('./audio/' + f);
          if (r && r.ok) await cache.put('./audio/' + f, r);
        } catch (err) { /* 一条失败不耽误别的，下次再补 */ }
      }
    };
    await Promise.all(Array.from({ length: Math.min(6, missing.length) }, run));
  } catch (err) {}
}

/* 存缓存的同时把响应还给页面。不存 opaque（跨域）和失败响应，免得把坏东西写进去 */
function putInCache(req, res) {
  if (!res || !res.ok || res.type === 'opaque') return res;
  const copy = res.clone();
  caches.open(VERSION).then(c => c.put(req, copy)).catch(() => {});
  return res;
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  let url;
  try { url = new URL(req.url); } catch (err) { return; }
  if (url.origin !== location.origin) return;

  /* 页面本身：有缓存先给缓存（秒开），同时后台拉新版存着，下次打开就是新的 */
  if (req.mode === 'navigate') {
    e.respondWith(
      caches.match(req).then(hit => {
        const net = fetch(req)
          .then(res => putInCache(req, res))
          .catch(() => hit || caches.match('./index.html'));
        return hit || net;
      })
    );
    return;
  }

  /* 语音：缓存优先，不再回源。mp3 按字命名、内容稳定，回源只会白等一轮跨境 */
  if (isAudio(url)) {
    e.respondWith(
      caches.match(req).then(hit =>
        hit || fetch(req).then(res => putInCache(req, res)).catch(() => hit)
      )
    );
    return;
  }

  /* 其它静态资源（图标、清单）：缓存优先 + 后台顺手更新 */
  e.respondWith(
    caches.match(req).then(hit => {
      if (hit) {
        fetch(req).then(res => putInCache(req, res)).catch(() => {});
        return hit;
      }
      return fetch(req).then(res => putInCache(req, res)).catch(() => hit);
    })
  );
});
