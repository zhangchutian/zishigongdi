// 生成小程序用的离线语音包
// 为什么预录：小程序没有 speechSynthesis，用它自带的同声传译插件需要你在
// 微信公众平台里"添加插件"，而预录音频不需要任何后台配置，断网也能响。
//
// 体积账（168 字）：每个字只留一条"土，泥土"，
//   单条约 7 KB × 168 ≈ 1.2 MB，加上十几条提示语，主包放得下（上限 2 MB）。
//   如果给每题再单独录一条短音，总数会到 2.9 MB，超限，得改分包——先不折腾。
//
// 用法： node tools/gen-audio.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';

const require = createRequire(import.meta.url);
const ROOT = fileURLToPath(new URL('..', import.meta.url));
const { CHARS, ALL_CHARS } = require(path.join(ROOT, 'miniprogram/utils/data.js'));

const hex = (c) => c.codePointAt(0).toString(16).padStart(4, '0');

// 固定提示语：改文案要重新生成
const UI = {
  start:   '开工啦，帮小车找到它的字',
  listen:  '点一下你听到的字',
  pic:     '这个字是什么？点出它的样子',
  review:  '还记得吗',
  again:   '再听一次',
  star:    '一次就认出来了',
  fixed:   '修好了，让它开走吧',
  done:    '今天收工啦',
  demote:  '这个字还没记住，再学一次',
  garage:  '这是我的车库',
};

const jobs = [];
for (const c of ALL_CHARS) {
  const d = CHARS[c];
  const word = d.word && d.word !== c ? d.word : '';
  const text = word ? `${c}，${word}` : c;
  jobs.push({ key: 'a/' + hex(c), text, note: c });
}
for (const [k, t] of Object.entries(UI)) jobs.push({ key: 'ui/' + k, text: t, note: '提示 ' + k });

const OUT = path.join(ROOT, 'miniprogram/audio');
fs.mkdirSync(OUT, { recursive: true });

const manifest = path.join(ROOT, 'tools', '.audio-manifest.json');
fs.writeFileSync(manifest, JSON.stringify({ out: OUT, jobs }, null, 2), 'utf8');

console.log(`共 ${jobs.length} 条语音，开始合成…`);
try {
  // stdio 用 inherit：python 往 Windows 控制台打中文是 GBK，
  // node 按 utf8 解会抛 "Command failed" 假错，之前就这么被误导过。
  execFileSync('python', [path.join(ROOT, 'tools/gen_audio.py'), manifest], {
    env: Object.assign({}, process.env, { PYTHONIOENCODING: 'utf-8', HTTPS_PROXY: '', HTTP_PROXY: '' }),
    stdio: 'inherit',
  });
} catch (e) {
  console.error('合成失败（退出码 ' + (e.status === undefined ? '?' : e.status) + '）');
  process.exit(1);
} finally {
  try { fs.unlinkSync(manifest); } catch {}
}
