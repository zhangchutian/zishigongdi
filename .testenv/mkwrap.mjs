// 用固定 390x844 的 iframe 给每个页面一个真实手机视口，再整体缩放塞进截图窗口
import fs from 'node:fs';
import path from 'node:path';

const DIR = path.resolve('shots');
const SCALE = 0.78; // 844 * 0.78 = 658，能塞进 688 高的截图窗口

const files = fs.readdirSync(DIR).filter(f => /^\d\d-.*\.html$/.test(f) && !f.startsWith('wrap-'));
for (const f of files) {
  const wrap = `<!DOCTYPE html><html><head><meta charset="utf-8">
<style>html,body{margin:0;background:#2b2b2b}
#frame{transform:scale(${SCALE});transform-origin:0 0;width:390px;height:844px}
iframe{width:390px;height:844px;border:0;display:block}</style></head>
<body><div id="frame"><iframe src="${f}" allow="autoplay"></iframe></div></body></html>`;
  fs.writeFileSync(path.join(DIR, 'wrap-' + f), wrap, 'utf8');
}
console.log('wrapped ' + files.length + ' pages');
