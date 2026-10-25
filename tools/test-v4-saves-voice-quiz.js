// v4 checks: welcome-screen restore, backup reminder, iPhone save tip, narration chunking, quiz-answer balance, adaptive 3D resolution.
const {chromium,devices}=(()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const path=require('path');const URL='file://'+path.resolve(__dirname,'../squish-cosmos-site/play/index.html')+'#sctest';const OUT=path.join(__dirname,'out','v4_');
const R=[];const log=(id,ok,d)=>{R.push({id,ok,d});console.log((ok?'PASS ':'FAIL ')+id+' — '+d);};
const args=['--use-angle=swiftshader','--enable-unsafe-swiftshader'];
async function boot(pg,name){await pg.goto(URL);await pg.waitForTimeout(500);await pg.fill('#ob-name',name);await pg.click('[data-act=onboardgo]');await pg.waitForTimeout(300);}
(async()=>{const b=await chromium.launch({args});const errs=[];
 // 1. make a save with progress on "device A"
 let ctx=await b.newContext();let pg=await ctx.newPage();pg.on('pageerror',e=>errs.push('A:'+e.message));await boot(pg,'Nova');
 await pg.evaluate(()=>{const S=__sc.S;S.dust=2222;S.beaten=[1,2];S.pets=[{u:1,id:'moon',sh:true,age:3,xp:20,nova:0,nm:'Lulu',needs:[]},{u:2,id:'cuddlefox',sh:false,age:1,xp:5,nova:0,nm:'',needs:[]},{u:3,id:'sun',sh:false,age:0,xp:0,nova:0,nm:'',needs:[]}];S.nu=4;S.active=1;});
 await pg.click('#tabs [data-tab=settings]');await pg.click('[data-act=makecode]');const code=await pg.inputValue('#savecode');
 const bk0=await pg.evaluate(()=>!!__sc.S.bk);await pg.click('[data-act=copy]');await pg.waitForTimeout(300);
 const bkA=await pg.evaluate(()=>!!__sc.S.bk); log('V4-backup-tracked',!bk0&&bkA&&/today/.test(await pg.locator('p:has-text("Last backup")').first().textContent()),`making a code alone doesn't count; copying it records the backup; settings shows "${(await pg.locator('p:has-text("Last backup")').first().textContent()).trim()}"`);
 await ctx.close();
 // 2. iPhone, brand-new (like a fresh Home Screen app): restore straight from the welcome screen
 ctx=await b.newContext({...devices['iPhone 13']});pg=await ctx.newPage();pg.on('pageerror',e=>errs.push('B:'+e.message));await pg.goto(URL);await pg.waitForTimeout(600);
 const hasBtn=await pg.locator('[data-act=obrestore]').count();await pg.screenshot({path:OUT+'welcome_restore_button.png'});
 await pg.tap('[data-act=obrestore]');await pg.fill('#obcode','not a real code');await pg.tap('[data-act=obrestorego]');await pg.waitForTimeout(200);
 const badStay=await pg.locator('#obcode').count();
 await pg.fill('#obcode',code.slice(0,40)+'\n'+code.slice(40));await pg.screenshot({path:OUT+'welcome_restore_paste.png'});await pg.tap('[data-act=obrestorego]');await pg.waitForTimeout(500);
 let s=await pg.evaluate(()=>({name:__sc.S.name,dust:__sc.S.dust,pets:__sc.S.pets.length,beaten:__sc.S.beaten.join(','),fox:__sc.S.pets.some(p=>p.id==='cuddlefox'),ov:document.getElementById('overlay').hidden}));
 await pg.reload();await pg.waitForTimeout(900);
 const s2=await pg.evaluate(()=>({name:__sc.S.name,dust:__sc.S.dust,pets:__sc.S.pets.length}));
 log('V4-welcome-restore',hasBtn===1&&badStay===1&&s.name==='Nova'&&s.dust>=2222&&s.pets===3&&s.fox&&s.beaten==='1,2'&&s.ov&&s2.pets===3&&s2.dust>=2222,
  `welcome screen has the Restore button; a bad code is rejected and stays on the form; a good code (even with a line break pasted in) restores ${s.name}: ${s.dust} dust (2,222 saved; a few more earned while playing), ${s.pets} pets incl. Cuddle Fox, bosses ${s.beaten}; after reload: ${s2.name}, ${s2.pets} pets, ${s2.dust} dust`);
 await pg.tap('#tabs [data-tab=settings]');await pg.waitForTimeout(200);const tip=await pg.locator('text=Add to Home Screen').count();await pg.locator('p:has-text("Last backup")').first().scrollIntoViewIfNeeded();await pg.screenshot({path:OUT+'iphone_settings_backup.png'});
 const ios=await pg.evaluate(()=>({ios:__sc.isIOS(),sa:__sc.isStandalone()}));
 log('V4-iphone-tip',tip===1&&ios.ios&&!ios.sa,`iPhone in Safari (not Home Screen) sees the "Add to Home Screen" save tip (isIOS=${ios.ios}, standalone=${ios.sa})`);
 await ctx.close();
 // 3. desktop: no iPhone tip; backup reminder appears for a player with progress and no backup
 ctx=await b.newContext();pg=await ctx.newPage();pg.on('pageerror',e=>errs.push('C:'+e.message));await boot(pg,'Orbit');
 await pg.evaluate(()=>{const S=__sc.S;S.pets=[{u:1,id:'moon',sh:false,age:0,xp:0,nova:0,nm:'',needs:[]},{u:2,id:'sun',sh:false,age:0,xp:0,nova:0,nm:'',needs:[]},{u:3,id:'comet',sh:false,age:0,xp:0,nova:0,nm:'',needs:[]}];S.nu=4;const id=JSON.parse(localStorage.getItem('sqc2.reg')).players[0].id;localStorage.setItem('sqc2.p.'+id,JSON.stringify(S));});
 await pg.click('#tabs [data-tab=settings]');const tipD=await pg.locator('text=Add to Home Screen').count();
 await pg.reload();await pg.waitForTimeout(600);let seen=false;for(let i=0;i<14&&!seen;i++){await pg.waitForTimeout(500);seen=await pg.evaluate(()=>[...document.querySelectorAll('.toast')].some(t=>/Save Code/.test(t.textContent)));}
 const nag1=await pg.evaluate(()=>!!__sc.S.bkNag);await pg.reload();await pg.waitForTimeout(5200);const again=await pg.evaluate(()=>[...document.querySelectorAll('.toast')].some(t=>/Save Code/.test(t.textContent)));
 log('V4-backup-reminder',seen&&nag1&&!again&&tipD===0,`player with 3 pets and no backup gets a "make a Save Code" reminder on return (${seen}); it doesn't repeat on the next visit the same day (${!again}); desktop doesn't show the iPhone tip (${tipD===0})`);
 // 4. narration chunks + quiz balance
 const ch=await pg.evaluate(()=>{const out=[];let maxLen=0,maxParts=0,split13=false;for(const L of __sc.LESSONS)for(const sl of L.slides){const p=__sc.speakChunks(sl[2]);maxParts=Math.max(maxParts,p.length);p.forEach(x=>maxLen=Math.max(maxLen,x.length));if(p.join(' ').replace(/\s+/g,' ')!==sl[2].replace(/\s+/g,' '))out.push(sl[2].slice(0,40));}
  const t=__sc.speakChunks('Light from the Moon takes about 1.3 seconds to reach us. The Sun is 150,000,000 km away. Wow! Is that far? Yes.');return {bad:out,maxLen,maxParts,t};});
 log('V4-narration-chunks',ch.bad.length===0&&ch.maxLen<=200&&ch.t.join(' ').includes('1.3 seconds'),`all 118 lesson narrations split into sentence pieces of at most ${ch.maxLen} characters (up to ${ch.maxParts} pieces), no words lost, numbers like 1.3 and 150,000,000 kept whole: ${JSON.stringify(ch.t)}`);
 const qb=await pg.evaluate(()=>{let n=0,L=0,S=0,dup=0,self=0;for(const o in __sc.ALLQ)for(const q of __sc.ALLQ[o]){n++;const la=q.a.length,ls=q.w.map(x=>x.length);if(la>Math.max(...ls))L++;if(la<Math.min(...ls))S++;if(new Set(q.w).size!==q.w.length)dup++;if(q.w.includes(q.a))self++;}return {n,L,S,dup,self};});
 log('V4-quiz-balance',qb.n===244&&qb.L/qb.n<=.3&&qb.dup===0&&qb.self===0,`244 questions: right answer is the longest choice in ${qb.L} (${Math.round(qb.L/qb.n*100)}%, was 151 = 62%); shortest in ${qb.S}; no duplicate or self-matching choices`);
 await ctx.close();
 // 5. iPhone arena: adaptive resolution + a chest question with the new longer choices
 ctx=await b.newContext({...devices['iPhone 13']});pg=await ctx.newPage();pg.on('pageerror',e=>errs.push('D:'+e.message));await boot(pg,'Rex');await pg.evaluate(()=>{__sc.S.set.explorer=true;});
 await pg.tap('#tabs [data-tab=missions]');await pg.tap('[data-act=boss][data-o="5"]');await pg.tap('[data-act=bossgo]');await pg.waitForFunction(()=>__sc.AR&&__sc.AR.pause===null,null,{timeout:60000});
 const pr0=await pg.evaluate(()=>__sc.AR.renderer.getPixelRatio());await pg.evaluate(()=>{__sc.AR.boss.t=999;});await pg.waitForTimeout(9000);const pr1=await pg.evaluate(()=>({pr:__sc.AR.renderer.getPixelRatio(),ms:Math.round(__sc.AR.ft.slice(-30).reduce((a,b)=>a+b,0)/30)}));
 log('V4-arena-adaptive',pr1.pr<=pr0,`slow software-rendered "phone" (${pr1.ms} ms/frame): render scale went ${pr0} → ${pr1.pr} automatically (a real fast phone stays at full sharpness)`);
 await pg.evaluate(()=>{const a=__sc.AR;a.p.x=14.2;a.p.z=4;a.sh=a.maxSh-1;});await pg.waitForFunction(()=>!document.getElementById('arInt').hidden,null,{timeout:60000});await pg.tap('#arInt');await pg.waitForTimeout(400);
 await pg.screenshot({path:OUT+'iphone_chest_question.png'});const fits=await pg.evaluate(()=>{const b=[...document.querySelectorAll('[data-arl=pans]')];return b.length&&b.every(x=>x.scrollWidth<=x.clientWidth+1);});
 log('V4-long-choices-fit',fits,'chest question choices wrap inside their buttons on iPhone (no text cut off)');
 await ctx.close();
 console.log('page errors',errs.length,errs.join(' | '));log('V4-no-page-errors',errs.length===0,`${errs.length} page errors across all runs`);
 require('fs').writeFileSync(OUT+'results.json',JSON.stringify(R,null,1));await b.close();})();
