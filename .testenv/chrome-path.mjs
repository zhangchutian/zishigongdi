// 找本机可用的 Chrome / Edge。测试脚本共用这一份，别再各自写死路径。
// 优先环境变量 CHROME_PATH（或 BROWSER_PATH），其次按平台探测常见安装位置。
import fs from 'node:fs';

const CANDIDATES = [
  process.env.CHROME_PATH,
  process.env.BROWSER_PATH,
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  process.env.LOCALAPPDATA ? process.env.LOCALAPPDATA + '\\Google\\Chrome\\Application\\chrome.exe' : '',
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

export function findChrome(){
  for (const p of CANDIDATES){
    try { if (fs.existsSync(p)) return p; } catch (e) { /* 没权限就当没有 */ }
  }
  throw new Error(
    '没找到 Chrome/Edge。装一个，或者设置环境变量 CHROME_PATH 指向浏览器可执行文件，例如：\n' +
    '  Windows: set CHROME_PATH=C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe\n' +
    '  macOS/Linux: export CHROME_PATH=/usr/bin/chromium'
  );
}
