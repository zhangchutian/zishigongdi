// 把小程序那套离线语音包同步到网页版（web/audio/），并生成清单给 Service Worker 用。
//
// 为什么必须复制一份：
//   Service Worker 只能缓存自己作用域里的东西。sw.js 在 /web/ 下，作用域就是 /web/，
//   而语音原来放在 ../miniprogram/audio/ —— 够不着，等于每条语音都要跨境去 GitHub 取，
//   这就是网页版"念一个字卡一下"、断网就没声的根因。
//
// 一份源（miniprogram/audio/，小程序要打包进去，动不了），一份副本（web/audio/），
// 由这个脚本保证两边永远一致；gen-audio.mjs 录完新字会自动调它。
//
// 用法：node tools/sync-audio.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SRC = path.join(ROOT, 'miniprogram/audio');
const DST = path.join(ROOT, 'web/audio');

function walk(dir, base = '') {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(d => {
    const rel = base ? base + '/' + d.name : d.name;
    return d.isDirectory() ? walk(path.join(dir, d.name), rel) : [rel];
  });
}

export function syncAudio({ quiet = false } = {}) {
  if (!fs.existsSync(SRC)) throw new Error('找不到语音包：' + SRC);
  fs.mkdirSync(DST, { recursive: true });

  const srcFiles = walk(SRC).filter(f => f.endsWith('.mp3')).sort();

  let copied = 0, skipped = 0, bytes = 0;
  for (const rel of srcFiles) {
    const from = path.join(SRC, rel);
    const to = path.join(DST, rel);
    const a = fs.statSync(from);
    bytes += a.size;
    if (fs.existsSync(to)) {
      const b = fs.statSync(to);
      // 大小一样、而且副本不比源旧，就认为没改过（copyFile 会把 mtime 刷成当下）
      if (b.size === a.size && b.mtimeMs >= a.mtimeMs) { skipped++; continue; }
    }
    fs.mkdirSync(path.dirname(to), { recursive: true });
    fs.copyFileSync(from, to);
    copied++;
  }

  // 源里删掉的字（换声音、删词条），副本里也不留孤儿
  const alive = new Set(srcFiles);
  let removed = 0;
  for (const rel of walk(DST).filter(f => f.endsWith('.mp3'))) {
    if (!alive.has(rel)) { fs.unlinkSync(path.join(DST, rel)); removed++; }
  }

  // SW 靠这份清单在后台把语音全部预热进缓存；顺序固定，改了字表就重写
  fs.writeFileSync(path.join(DST, 'manifest.json'), JSON.stringify(srcFiles), 'utf8');

  if (!quiet) {
    console.log(`语音包已同步：${srcFiles.length} 条 / ${(bytes / 1024).toFixed(0)} KB`
      + `（复制 ${copied}，跳过 ${skipped}，清理 ${removed}）→ web/audio/`);
  }
  return { count: srcFiles.length, copied, skipped, removed, bytes };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  syncAudio();
}
