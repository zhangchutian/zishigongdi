import fs from 'node:fs';
import path from 'node:path';
const WEB = path.resolve('../web');

const setups = {
  '_v_1-learn-char': `
     fakeRun(['火','上','下']); win.renderLearn('火');
     setTimeout(()=>{ win.eval('clearTimeout(morphTimer)');
       const el=win.document.querySelector('#learnMorph'); el.classList.remove('show-pic'); }, 260);`,

  '_v_2-learn-pic': `
     fakeRun(['火','上','下']); win.renderLearn('火');
     setTimeout(()=>{ win.eval('clearTimeout(morphTimer)');
       const el=win.document.querySelector('#learnMorph'); el.classList.add('show-pic'); }, 260);`,

  '_v_3-quiz-listen': `
     fakeRun(['火','上','下']); S._run.i=2; win.renderQuiz('火','listen',false);
     setTimeout(()=>win.unlockOptions(), 260);`,

  '_v_4-quiz-right': `
     fakeRun(['火','上','下']); S._run.i=2; win.renderQuiz('火','listen',false);
     setTimeout(()=>{ win.unlockOptions();
       const b=win.document.querySelector('[data-act="answer"][data-val="火"]');
       b.classList.add('right'); b.querySelector('.morph').classList.add('show-pic'); }, 300);`,

  '_v_5-quiz-pic': `
     fakeRun(['火','上','下']); S._run.i=1; win.renderQuiz('火','pic',false);
     setTimeout(()=>win.unlockOptions(), 260);`,
};

for (const [name, code] of Object.entries(setups)) {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8">
<style>html,body{margin:0;background:#000;overflow:hidden}iframe{width:390px;height:844px;border:0;display:block}</style>
</head><body><iframe id="f" src="index.html"></iframe>
<script>
const f=document.getElementById('f');
f.addEventListener('load',()=>setTimeout(()=>{
  try{
    const win=f.contentWindow, S=win.eval('S');
    win.localStorage.clear(); S.stars=4; S.done=[];
    function fakeRun(chars){
      const car={id:'x',name:'消防车',emoji:'🚒',chars:chars};
      S._run={car,replayMode:false,
        steps:chars.reduce((a,c)=>a.concat([{t:'learn',c},{t:'pic',c},{t:'listen',c}]),[]).concat(chars.map(c=>({t:'review',c}))),
        i:0,wrong:0,firstTry:{},t0:Date.now()};
      return S._run;
    }
    ${code}
  }catch(e){ document.body.innerHTML='<pre style="color:#f66;font:13px monospace">'+e.message+'</pre>'; }
},420));
</script></body></html>`;
  fs.writeFileSync(path.join(WEB, name + '.html'), html, 'utf8');
}
console.log('views: ' + Object.keys(setups).length);
