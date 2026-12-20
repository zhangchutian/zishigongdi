// 只给网页版补录缺的字音：写进 web/audio/a/，然后重写 web/audio/manifest.json。
//
// 为什么不直接用 tools/gen-audio.mjs：那个是给小程序主包录的，跑完会把 miniprogram/audio
// 里的旧文件跳过、并调 sync-audio.mjs 用小程序那套覆盖 web/audio —— 网页版领先的独占字音
// （军工 15 条 + 2026-12-19 新字 114 条）会被删掉。网页版扩表时用这个脚本。
//
// 用法：node tools/gen-web-audio.mjs
//   （已经存在的字音会跳过；voice/rate 默认与网页版语音包一致：zh-CN-XiaoxiaoNeural +10%）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const html = fs.readFileSync(path.join(ROOT, 'web/index.html'), 'utf8');
const CHARS = new Function('return ' + html.match(/const CHARS = (\{[\s\S]*?\n\});/)[1])();
const hex = c => c.codePointAt(0).toString(16).padStart(4, '0');
const OUT = path.join(ROOT, 'web/audio');

const arg = (k, d) => {
  const hit = process.argv.slice(2).find(a => a.indexOf('--' + k + '=') === 0);
  return hit ? hit.slice(k.length + 3) : d;
};
const VOICE = arg('voice', 'zh-CN-XiaoxiaoNeural');
const RATE = arg('rate', '+10%');

const jobs = [];
for (const c of Object.keys(CHARS)) {
  const d = CHARS[c];
  const file = path.join(OUT, 'a', hex(c) + '.mp3');
  if (fs.existsSync(file) && fs.statSync(file).size > 500) continue;
  const word = d.word && d.word !== c ? d.word : '';
  jobs.push({ key: 'a/' + hex(c), text: word ? `${c}，${word}` : c, note: c });
}
console.log('待生成', jobs.length, '条');
if (jobs.length) {
  const mf = path.join(ROOT, 'tools/.web-audio-manifest.json');
  fs.writeFileSync(mf, JSON.stringify({ out: OUT, jobs }, null, 2), 'utf8');
  try {
    execFileSync('python', [path.join(ROOT, 'tools/gen_audio.py'), mf, VOICE, RATE], {
      stdio: 'inherit',
      env: Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8', HTTPS_PROXY: '', HTTP_PROXY: '' }),
    });
  } catch (e) {
    console.error('合成有失败，稍后重跑即可（已完成的会跳过）');
    process.exit(1);
  } finally {
    try { fs.unlinkSync(mf); } catch {}
  }
}

// 重写清单：web/audio 下所有 mp3（字音 + 提示音），SW 的预热按它来
const files = [];
function walk(dir, rel) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const r = rel ? rel + '/' + name : name;
    if (fs.statSync(full).isDirectory()) walk(full, r);
    else if (name.endsWith('.mp3')) files.push(r);
  }
}
walk(OUT, '');
files.sort();
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(files), 'utf8');
console.log('manifest 条数', files.length);
