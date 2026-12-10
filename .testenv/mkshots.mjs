// 生成截图用的临时页面：每个文件驱动到指定界面，然后用 chrome --screenshot 拍
import fs from 'node:fs';
import path from 'node:path';

const WEB = path.resolve('../web/index.html');
const OUT = path.resolve('shots');
fs.mkdirSync(OUT, { recursive: true });
const base = fs.readFileSync(WEB, 'utf8');

const SAVE = {
  known: ['山', '大', '小'],
  stars: 4,
  done: ['挖', '土', '水', '火'],
  unlocked: ['dig', 'water'],
  plays: 3,
  probed: true,
  lastDay: '',
  today: { day: '', chars: ['挖', '土', '山'], stars: 2 },
};

const seed = `<script>try{localStorage.setItem('zishigongdi.save.v1', ${JSON.stringify(JSON.stringify(SAVE))})}catch(e){}</script>`;

const drivers = {
  '01-home': ``,
  '02-learn': `
    document.querySelector('[data-act="start"]').click();
    setTimeout(()=>{ try{ unlockOptions(); }catch(e){} }, 300);`,
  '03-listen': `
    document.querySelector('[data-act="start"]').click();
    setTimeout(()=>{ S._run.i = 1; renderStep(); setTimeout(()=>unlockOptions(), 400); }, 300);`,
  '04-pic': `
    document.querySelector('[data-act="start"]').click();
    setTimeout(()=>{ S._run.i = 2; renderStep(); setTimeout(()=>unlockOptions(), 400); }, 300);`,
  '05-unlock': `
    document.querySelector('[data-act="start"]').click();
    setTimeout(()=>{ S._run.i = S._run.steps.length; renderStep(); }, 300);`,
  '06-done': `
    document.querySelector('[data-act="start"]').click();
    setTimeout(()=>{ renderDone(); }, 300);`,
  '07-garage': `setTimeout(()=>{ renderGarage(); }, 200);`,
  '08-parent': `setTimeout(()=>{ renderParent(); }, 200);`,
  '09-hint': `
    document.querySelector('[data-act="start"]').click();
    setTimeout(()=>{
      S._run.i = 1; renderStep();
      setTimeout(()=>{
        unlockOptions();
        setTimeout(()=>{
          const t = S._run.steps[S._run.i].c;
          const w = Array.from(document.querySelectorAll('.opt')).filter(o=>o.dataset.val!==t);
          w[0].click(); w[1].click();
        }, 300);
      }, 300);
    }, 300);`,
};

for (const [name, code] of Object.entries(drivers)) {
  const html = base
    .replace('<head>', '<head>' + seed)
    .replace('</body>', `<script>window.addEventListener('load',()=>{try{${code}}catch(e){console.error('driver',e)}});</script></body>`);
  fs.writeFileSync(path.join(OUT, name + '.html'), html, 'utf8');
}
console.log('wrote ' + Object.keys(drivers).length + ' variant pages');
