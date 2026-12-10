import fs from 'node:fs';
import path from 'node:path';
const WEB = path.resolve('../web/index.html');
const OUT = path.resolve('shots');
const base = fs.readFileSync(WEB, 'utf8');

const diag = `
<script>
window.addEventListener('load', () => setTimeout(() => {
  const s = document.querySelector('.screen');
  const r = el => el ? Math.round(el.getBoundingClientRect().width * 10) / 10 : null;
  const b = document.querySelector('.big-btn');
  const o = document.querySelector('.opts');
  const opt = document.querySelector('.opt');
  const info = {
    innerWidth: window.innerWidth,
    innerHeight: window.innerHeight,
    dpr: window.devicePixelRatio,
    docClientWidth: document.documentElement.clientWidth,
    appClientWidth: document.querySelector('#app').clientWidth,
    screenDivWidth: r(document.querySelector('#screen')),
    screenWidth: r(s),
    bigBtnWidth: r(b),
    bigBtnRight: b ? Math.round(b.getBoundingClientRect().right) : null,
    optsWidth: r(o),
    optWidth: r(opt),
    optsRight: o ? Math.round(o.getBoundingClientRect().right) : null,
  };
  document.body.innerHTML = '<pre style="font:16px monospace;white-space:pre-wrap;padding:8px">' +
    JSON.stringify(info, null, 2) + '</pre>';
}, 400));
</script>`;

// 让诊断页停在一个有 .opts 的界面
const driver = `
<script>
window.addEventListener('load', () => {
  try { document.querySelector('[data-act="start"]').click(); } catch (e) {}
  setTimeout(() => { try { S._run.i = 1; renderStep(); } catch (e) { document.title = 'ERR ' + e.message; } }, 200);
});
</script>`;

const seed = `<script>try{localStorage.setItem('zishigongdi.save.v1', JSON.stringify({known:[],stars:0,done:[],unlocked:[],plays:0,probed:true,today:{day:'',chars:[],stars:0}}))}catch(e){}</script>`;

const html = base.replace('<head>', '<head>' + seed).replace('</body>', driver + diag + '</body>');
fs.writeFileSync(path.join(OUT, '00-diag.html'), html, 'utf8');
console.log('wrote 00-diag.html');
