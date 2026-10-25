// iPhone: tapping "Open" at the chest must not also answer the first question (stray "ghost" tap).
const {chromium,devices}=(()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const path=require('path');const FILE=process.argv[2]||path.resolve(__dirname,'../squish-cosmos-site/play/index.html');const URL='file://'+FILE+'#sctest';
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const ctx=await b.newContext({...devices['iPhone 13']});const pg=await ctx.newPage();
 await pg.goto(URL);await pg.waitForTimeout(500);await pg.fill('#ob-name','Rex');await pg.tap('[data-act=onboardgo]');await pg.waitForTimeout(300);await pg.evaluate(()=>{__sc.S.set.explorer=true;});
 const res=[];for(const o of [5,8,2,6]){await pg.tap('#tabs [data-tab=missions]');await pg.tap(`[data-act=boss][data-o="${o}"]`);await pg.tap('[data-act=bossgo]');await pg.waitForFunction(()=>__sc.AR&&__sc.AR.pause===null,null,{timeout:60000});
  for(let t=0;t<3;t++){await pg.evaluate(()=>{const a=__sc.AR;a.boss.t=999;a.p.x=14.2;a.p.z=4;a.sh=a.maxSh-1;if(a.chest){a.chest.asked=[];a.chest.prog=0;a.chest.state='ready';}});
   await pg.waitForFunction(()=>!document.getElementById('arInt').hidden,null,{timeout:60000});await pg.tap('#arInt');await pg.waitForTimeout(350);
   res.push(await pg.evaluate(()=>{const P=__sc.AR.panel;return P?(P.pick==null?'clean':'AUTO-ANSWERED'):'no-panel';}));
   await pg.tap('[data-arl=pclose]').catch(()=>{});await pg.waitForFunction(()=>__sc.AR.pause===null,null,{timeout:30000}).catch(()=>{});}
  await pg.evaluate(()=>__sc.arenaTeardown());}
 console.log(path.basename(path.dirname(path.dirname(path.dirname(FILE)))),res.join(' '));await b.close();})();
