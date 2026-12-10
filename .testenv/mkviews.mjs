// 每个界面一个 1:1 的 390x844 视图页：内部 iframe 直接调渲染函数，外部只负责截图
import fs from 'node:fs';
import path from 'node:path';

const WEB = path.resolve('../web');
const OUT = path.resolve('../web');
fs.mkdirSync(OUT, { recursive: true });

const setups = {
  '_view_1-home':    `win.renderHome();`,
  '_view_2-learn':   `fakeRun(['火','上','下']); win.renderLearn('火');`,
  '_view_3-listen':  `fakeRun(['火','上','下']); S._run.i = 1; win.renderQuiz('火','listen',false); setTimeout(()=>win.unlockOptions(),200);`,
  '_view_4-pic':     `fakeRun(['火','上','下']); S._run.i = 2; win.renderQuiz('火','pic',false); setTimeout(()=>win.unlockOptions(),200);`,
  '_view_5-unlock':  `fakeRun(['火','上','下']); S._run.i = S._run.steps.length; win.finishCar();`,
  '_view_6-done':    `fakeRun(['火','上','下']); win.renderDone();`,
  '_view_7-garage':  `S.unlocked = ['dig','water','fire']; win.renderGarage();`,
  '_view_8-parent':  `win.renderParent();`,
  '_view_9-probe':   `S._probe = { list:['山','水','火','大','小','车'], i:2 }; win.renderProbe(); setTimeout(()=>win.unlockOptions(),200);`,
  '_view_A-tu':      `fakeRun(['挖','土','山']); win.renderLearn('土');`,
  '_view_B-tupic':   `fakeRun(['挖','土','山']); S._run.i = 2; win.renderQuiz('土','pic',false); setTimeout(()=>win.unlockOptions(),200);`,
};

for (const [name, code] of Object.entries(setups)) {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
<style>html,body{margin:0;background:#000;overflow:hidden}iframe{width:390px;height:844px;border:0;display:block}</style>
</head><body>
<iframe id="f" src="index.html"></iframe>
<script>
const f = document.getElementById('f');
f.addEventListener('load', () => setTimeout(() => {
  try {
    const win = f.contentWindow;
    const S = win.eval('S');
    win.localStorage.clear();
    S.stars = 4;
    function fakeRun(chars) {
      const car = { id:'x', name:'消防车', emoji:'🚒', chars: chars };
      S._run = { car, replayMode:false,
        steps: chars.reduce((a,c)=>a.concat([{t:'learn',c},{t:'listen',c},{t:'pic',c}]),[]).concat(chars.map(c=>({t:'review',c}))),
        i:0, wrong:0, firstTry:{}, t0: Date.now() };
      return S._run;
    }
    ${code}
  } catch (e) { document.body.innerHTML = '<pre style="color:#f66;font:14px monospace">' + e.message + '</pre>'; }
}, 400));
</script></body></html>`;
  fs.writeFileSync(path.join(OUT, name + '.html'), html, 'utf8');
}
console.log('views: ' + Object.keys(setups).length);

