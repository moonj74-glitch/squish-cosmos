const { chromium, devices } = (()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const URL='file://'+require('path').resolve(__dirname,'../squish-cosmos-site/play/index.html')+'#sctest';const OUT=require('path').join(__dirname,'out','ev_');
const R=[];const log=(id,ok,detail)=>{R.push({id,ok,detail});console.log((ok?'PASS ':'FAIL ')+id+' — '+detail);};
const args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'];
async function boot(pg){await pg.goto(URL);await pg.waitForTimeout(400);await pg.fill('#ob-name','Penny');await pg.click('[data-act=onboardgo]');await pg.waitForTimeout(300);await pg.evaluate(()=>{__sc.S.set.explorer=true;});}
(async()=>{const b=await chromium.launch({args});
 // ---------- iPhone: two-thumb control via real multi-touch events ----------
 {const ctx=await b.newContext({...devices['iPhone 13']});const pg=await ctx.newPage();const E=(f,a)=>pg.evaluate(f,a);const errs=[];pg.on('pageerror',e=>errs.push(e.message));
  await boot(pg);await pg.tap('#tabs [data-tab=missions]');await pg.tap('[data-act=boss][data-o="1"]');await pg.tap('[data-act=bossgo]');await pg.waitForFunction(()=>__sc.AR&&__sc.AR.pause===null,null,{timeout:60000});
  await E(()=>{__sc.AR.boss.t=999;});const s0=await E(()=>({x:__sc.AR.p.x,z:__sc.AR.p.z,yaw:__sc.AR.p.yaw,touch:__sc.AR.touch,scrollY:window.scrollY}));
  const cdp=await ctx.newCDPSession(pg);const tp=(pts)=>pts.map((p,i)=>({x:p[0],y:p[1],id:p[2],radiusX:8,radiusY:8,force:1}));
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:tp([[90,600,1],[300,500,2]])});
  for(let i=1;i<=12;i++){await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:tp([[90,600-Math.min(50,i*6),1],[300+i*6,500,2]])});await pg.waitForTimeout(60);}
  await pg.screenshot({path:OUT+'B02_iphone_twothumbs.png'});
  await pg.waitForTimeout(600);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const s1=await E(()=>({x:__sc.AR.p.x,z:__sc.AR.p.z,yaw:__sc.AR.p.yaw,joy:!!__sc.AR.joy,look:!!__sc.AR.look,scrollY:window.scrollY,scale:visualViewport?visualViewport.scale:1}));
  log('B02-touch-two-thumbs',s0.touch&&Math.abs(s1.z-s0.z)>0.3&&Math.abs(s1.yaw-s0.yaw)>0.05&&s1.scrollY===s0.scrollY&&s1.scale===1,`left thumb moved player z ${s0.z.toFixed(2)}→${s1.z.toFixed(2)} while right thumb turned view yaw ${s0.yaw.toFixed(2)}→${s1.yaw.toFixed(2)}; page scroll unchanged (${s0.scrollY}→${s1.scrollY}), zoom=${s1.scale}; both released=${!s1.joy&&!s1.look}`);
  // fire + interact buttons by tap
  const f0=await E(()=>__sc.AR.en);await pg.tap('.ar-fire');const f1=await E(()=>__sc.AR.en);
  await E(()=>{const a=__sc.AR;a.p.x=14.2;a.p.z=4;a.sh=a.maxSh-1;});await pg.waitForFunction(()=>!document.getElementById('arInt').hidden,null,{timeout:60000});await pg.screenshot({path:OUT+'C01_iphone_prompt.png'});
  await pg.tap('#arInt');await pg.waitForTimeout(300);const panel=await E(()=>__sc.AR.pause);await pg.screenshot({path:OUT+'C03_iphone_chest_question.png'});
  log('B02-touch-buttons',f1===f0-1&&panel==='panel',`Fire button used 1 energy (${f0}→${f1}); Open-chest button opened the question panel (pause=${panel})`);
  await pg.tap('[data-arl=pclose]');await pg.waitForFunction(()=>__sc.AR.pause===null,null,{timeout:60000});
  await pg.setViewportSize({width:844,height:390});await pg.waitForTimeout(800);await E(()=>{const a=__sc.AR;a.p.x=0;a.p.z=12;a.p.yaw=0;});await pg.waitForTimeout(800);await pg.screenshot({path:OUT+'M03_iphone_landscape.png'});
  await pg.setViewportSize({width:390,height:844});await pg.waitForTimeout(800);await pg.screenshot({path:OUT+'M03_iphone_portrait.png'});
  // backgrounding pauses
  await E(()=>{Object.defineProperty(document,'hidden',{configurable:true,get:()=>true});document.dispatchEvent(new Event('visibilitychange'));});const bg=await E(()=>__sc.AR.pause);
  log('B02-background-pause',bg==='menu',`leaving the app (visibility hidden) paused combat: pause=${bg}`);
  console.log('iphone errors',errs.length,errs.join('|'));await ctx.close();}
 // ---------- family characters (likeness review) and villains ----------
 {const ctx=await b.newContext({viewport:{width:900,height:560}});const pg=await ctx.newPage();const E=(f,a)=>pg.evaluate(f,a);await boot(pg);
  for(const who of ['dad','mom','bro','penny',null]){await E(w=>{if(w)__sc.BOSS_CAST[1]=w;else delete __sc.BOSS_CAST[1];},who);
   await pg.click('#tabs [data-tab=missions]');await pg.click('[data-act=boss][data-o="1"]');await pg.click('[data-act=bossgo]');await pg.waitForFunction(()=>__sc.AR&&__sc.AR.pause===null,null,{timeout:60000});
   await E(()=>{const a=__sc.AR;a.pause='test';a.boss.x=0;a.boss.z=0;a.p.x=0;a.p.z=8.5;a.p.yaw=0;a.p.pitch=0.22;document.getElementById('arCap').classList.remove('show');});await pg.waitForTimeout(700);
   await pg.screenshot({path:OUT+`B04_cast_${who||'villain'}.png`});await E(()=>{__sc.arenaTeardown();});}
  await E(()=>{for(const k in __sc.BOSS_CAST)delete __sc.BOSS_CAST[k];});
  for(const o of [2,5,8]){await pg.click('#tabs [data-tab=missions]');await pg.click(`[data-act=boss][data-o="${o}"]`);await pg.click('[data-act=bossgo]');await pg.waitForFunction(()=>__sc.AR&&__sc.AR.pause===null,null,{timeout:60000});
   await E(()=>{const a=__sc.AR;a.pause='test';a.boss.x=0;a.boss.z=0;a.p.x=0;a.p.z=10;a.p.yaw=0;a.p.pitch=0.22;document.getElementById('arCap').classList.remove('show');});await pg.waitForTimeout(700);await pg.screenshot({path:OUT+`M03_villain_orbit${o}.png`});await E(()=>{__sc.arenaTeardown();});}
  await ctx.close();}
 require('fs').writeFileSync(OUT+'results2.json',JSON.stringify(R,null,1));await b.close();})();
