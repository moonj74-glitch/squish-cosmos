// Screenshots every slide of one lesson (the scene box) and every lab task (picture and panel) for a visual check.
// Usage: node shot-lesson.js <lesson id> [outdir]   (default outdir: tools/out, which git ignores)
const { chromium } = (()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const id=process.argv[2],OUT=process.argv[3]||require('path').join(__dirname,'out');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:420,height:900}});const errs=[];pg.on('pageerror',e=>errs.push(e.message));pg.on('console',m=>{if(m.type()==='error')errs.push(m.text());});
await pg.goto('file://'+require('path').resolve(__dirname,'../squish-cosmos-site/play/index.html')+'#sctest');await pg.waitForTimeout(500);
await pg.fill('#ob-name','Shot');await pg.click('[data-act=onboardgo]');await pg.waitForTimeout(300);await pg.evaluate(()=>{__sc.S.set.voice=false;});
await pg.evaluate(id=>document.querySelector('[data-tab=learn]').click(),id);await pg.waitForTimeout(150);
await pg.evaluate(id=>{const L=__sc.LESSON[id];window.__L=L;},id);
const n=await pg.evaluate(id=>{document.querySelector(`[data-act=lesson][data-c="${id}"]`).click();return __sc.LESSON[id].slides.length;},id);await pg.waitForTimeout(200);
for(let i=0;i<n;i++){const st=await pg.$('#lpStage');await st.screenshot({path:`${OUT}/${id}_s${i+1}.png`});
 const info=await pg.evaluate(()=>{const svg=document.querySelector('#lpStage svg');const bb=svg&&[...svg.querySelectorAll('text')].map(t=>t.getBBox()).filter(b=>b.x<-1||b.y<-1||b.x+b.width>321||b.y+b.height>201).length;return {i:__sc.LP.i,overflowTexts:bb,alt:!!document.querySelector('.lp-alt')};});
 if(info.overflowTexts)console.log('slide',i+1,'text outside the box:',info.overflowTexts);
 const lab=await pg.evaluate(()=>{const s=__sc.LP.L.slides[__sc.LP.i];return s[3]&&s[3].lab?__sc.LABS[s[3].lab].tasks.length:0;});
 for(let k=0;k<lab;k++){await pg.evaluate(k=>{const s=__sc.LP.L.slides[__sc.LP.i],lb=__sc.LABS[s[3].lab],ls=__sc.labState();ls.t=k;ls.pick=null;ls.measured=false;ls.k=null;
   for(let j=0;j<=k;j++)if(lb.tasks[j].reset)Object.assign(ls.st,lb.tasks[j].reset);__sc.labRefresh(true);},k);await pg.waitForTimeout(80);
  await (await pg.$('#lpStage')).screenshot({path:`${OUT}/${id}_lab${k+1}.png`});await (await pg.$('#lpLab')).screenshot({path:`${OUT}/${id}_lab${k+1}_panel.png`});}
 if(i<n-1){await pg.evaluate(()=>document.querySelector('[data-act=lpnext]').click());await pg.waitForTimeout(120);}}
console.log('slides',n,'errors',errs.slice(0,5));await b.close();})();
