const { chromium } = (()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const URL='file://'+require('path').resolve(__dirname,'../squish-cosmos-site/play/index.html')+'#sctest';const OUT=require('path').join(__dirname,'out','ev_');
const R=[];const log=(id,ok,detail)=>{R.push({id,ok,detail});console.log((ok?'PASS ':'FAIL ')+id+' — '+detail);};
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});const ctx=await b.newContext({viewport:{width:560,height:360}});const pg=await ctx.newPage();const errs=[];
 pg.on('pageerror',e=>errs.push('PAGEERR '+e.message));pg.on('console',m=>{if(m.type()==='error')errs.push('console: '+m.text());});
 const E=(f,a)=>pg.evaluate(f,a);
 await pg.goto(URL);await pg.waitForTimeout(400);await pg.fill('#ob-name','Tester');await pg.click('[data-act=onboardgo]');await pg.waitForTimeout(300);
 await E(()=>{__sc.S.set.explorer=true;});
 const startBoss=async(o)=>{await pg.click('#tabs [data-tab=missions]');await pg.click(`[data-act=boss][data-o="${o}"]`);await pg.click('[data-act=bossgo]');await pg.waitForFunction(()=>__sc.AR&&__sc.AR.pause===null,null,{timeout:30000});await E(()=>{__sc.AR.boss.t=999;});};
 const face=async()=>E(()=>{const a=__sc.AR,p=a.p,bb=a.boss;p.yaw=Math.atan2(-(bb.x-p.x),-(bb.z-p.z));p.pitch=0.05;});
 const visible=()=>E(()=>{const a=__sc.AR,T=a.T,rc=new T.Raycaster(),c=a.cam;c.position.set(a.p.x,1.6,a.p.z);c.updateMatrixWorld();const tgt=new T.Vector3(a.boss.x,2.6,a.boss.z),dir=tgt.clone().sub(c.position).normalize();rc.set(c.position,dir);rc.camera=c;
   const hits=rc.intersectObjects(a.scene.children,true).filter(h=>h.object.type==='Mesh'&&h.object.visible&&h.distance>0.3);if(!hits.length)return 'none';let o=hits[0].object;while(o){if(o===a.boss.m)return 'boss';o=o.parent;}return 'blocked';});
 // ---------- B01: walk, collide, occlusion ----------
 await startBoss(1);
 await E(()=>{const a=__sc.AR;a.boss.x=0;a.boss.z=-12;a.boss.wp=1;a.pause='test';a.p.x=6.4;a.p.z=5.2;});await face();await pg.waitForTimeout(300);
 const v1=await visible();await pg.screenshot({path:OUT+'B01_hidden.png'});
 await E(()=>{__sc.AR.p.x=9.6;});await face();await pg.waitForTimeout(300);const v2=await visible();await pg.screenshot({path:OUT+'B01_revealed.png'});
 log('B01-occlusion',v1==='blocked'&&v2==='boss',`ray from eye to boss: behind pillar = ${v1}; after stepping 3.2 m sideways = ${v2}`);
 // other side of pillar
 await E(()=>{const a=__sc.AR;a.p.x=3.2;a.p.z=-9;a.p.yaw=Math.PI;a.p.pitch=0;});await pg.waitForTimeout(300);await pg.screenshot({path:OUT+'B01_pillar_backside.png'});
 // collision: walk straight into a pillar
 await E(()=>{const a=__sc.AR;a.pause=null;a.p.x=6;a.p.z=6;a.p.yaw=0;a.p.pitch=0;});await pg.keyboard.down('w');await pg.waitForTimeout(2000);await pg.keyboard.up('w');
 const col=await E(()=>{const a=__sc.AR;return {x:a.p.x,z:a.p.z,d:Math.hypot(a.p.x-6,a.p.z-2)};});log('B01-collision',col.d>=1.3+0.6-0.01,`walked forward into pillar at (6,2) r=1.3: stopped at distance ${col.d.toFixed(2)} (min allowed 1.90)`);
 // strafe + look independently (keyboard move while mouse-drag look)
 await E(()=>{const a=__sc.AR;a.p.x=0;a.p.z=12;a.p.yaw=0;});const y0=await E(()=>__sc.AR.p.yaw);await pg.keyboard.down('d');await pg.mouse.move(280,180);await pg.mouse.down();await pg.mouse.move(350,170,{steps:8});await pg.mouse.up();await pg.waitForTimeout(500);await pg.keyboard.up('d');await E(()=>{try{document.exitPointerLock();}catch(e){}});await pg.waitForTimeout(300);await E(()=>{if(__sc.AR.pause==='menu')__sc.arResume();});await pg.waitForFunction(()=>__sc.AR.pause===null,null,{timeout:60000});await E(()=>{__sc.AR.boss.t=999;});await E(()=>{try{document.exitPointerLock();}catch(e){}});await pg.waitForTimeout(300);await E(()=>{if(__sc.AR.pause==='menu')__sc.arResume();});await pg.waitForFunction(()=>__sc.AR.pause===null,null,{timeout:60000});
 const mv=await E(()=>({x:__sc.AR.p.x,yaw:__sc.AR.p.yaw,pitch:__sc.AR.p.pitch}));log('B02-desktop-move+look',Math.abs(mv.x)>0.5&&Math.abs(mv.yaw-y0)>0.05,`strafed to x=${mv.x.toFixed(2)} while looking: yaw ${y0.toFixed(2)}→${mv.yaw.toFixed(2)}, pitch ${mv.pitch.toFixed(2)}`);
 // ---------- B03: telegraphed attack avoided by movement ----------
 await E(()=>{const a=__sc.AR,bb=a.boss;a.p.x=0;a.p.z=12.5;bb.x=0;bb.z=-12;bb.st='tele';bb.t=1.2;bb.tx=a.p.x;bb.tz=a.p.z;a.inv=0;a.sh=a.maxSh;});await face();
 await pg.waitForTimeout(150);await pg.screenshot({path:OUT+'B03_telegraph.png'});await pg.waitForFunction(()=>__sc.AR.sh<__sc.AR.maxSh||(__sc.AR.boss.st==='idle'&&__sc.AR.proj.length===0),null,{timeout:120000});await E(()=>{__sc.AR.boss.t=999;});const hitStill=await E(()=>__sc.AR.maxSh-__sc.AR.sh);
 await E(()=>{const a=__sc.AR,bb=a.boss;a.p.x=0;a.p.z=12.5;bb.st='tele';bb.t=1.2;bb.tx=a.p.x;bb.tz=a.p.z;a.inv=0;a.sh=a.maxSh;bb.t2=999;});await pg.keyboard.down('a');await pg.waitForFunction(()=>__sc.AR.p.x<-2.5,null,{timeout:20000});await pg.keyboard.up('a');await pg.waitForFunction(()=>__sc.AR.boss.st==='idle'&&__sc.AR.proj.length===0,null,{timeout:120000});
 const hitMoved=await E(()=>__sc.AR.maxSh-__sc.AR.sh);await E(()=>{__sc.AR.boss.t=999;});
 log('B03-avoid-by-moving',hitStill===1&&hitMoved===0,`standing still on the target ring: lost ${hitStill} shield; stepping sideways after the telegraph: lost ${hitMoved}`);
 // cover vs shockwave
 await E(()=>{const a=__sc.AR,bb=a.boss;bb.hold=true;a.proj.forEach(q=>a.scene.remove(q.m));a.proj=[];bb.t=999;bb.st='idle';bb.x=0;bb.z=-12;a.inv=0;a.sh=a.maxSh;a.p.x=6.4;a.p.z=5.2;a.wave={r:2.4,hit:false};});await pg.waitForFunction(()=>!__sc.AR.wave,null,{timeout:120000});const w1=await E(()=>__sc.AR.maxSh-__sc.AR.sh);await E(()=>{const a=__sc.AR;a.inv=0;a.sh=a.maxSh;a.p.x=9.6;a.wave={r:2.4,hit:false};});await pg.waitForFunction(()=>!__sc.AR.wave,null,{timeout:120000});const wave=[w1,await E(()=>__sc.AR.maxSh-__sc.AR.sh)];await E(()=>{__sc.AR.boss.hold=false;});
 log('B03-cover',wave[0]===0&&wave[1]===1,`shockwave with a pillar between you and the boss: lost ${wave[0]}; out in the open: lost ${wave[1]}`);
 // ---------- C01-C04: chest ----------
 await E(()=>{const a=__sc.AR;a.p.x=0;a.p.z=12;a.sh=a.maxSh-1;});await E(()=>__sc.arInteract());const farOpen=await E(()=>!!__sc.AR.panel);
 await E(()=>{const a=__sc.AR;a.p.x=14.2;a.p.z=4;a.p.yaw=-Math.PI/2;a.p.pitch=-0.2;a.sh=a.maxSh;});await pg.waitForFunction(()=>/full shields/.test(document.getElementById('arPrompt').textContent),null,{timeout:60000});
 const fullTxt=await pg.textContent('#arPrompt');await E(()=>__sc.arInteract());const fullOpen=await E(()=>!!__sc.AR.panel);await pg.screenshot({path:OUT+'C01_chest_full.png'});
 log('C01-range+full-health',!farOpen&&!fullOpen&&/full shields/.test(fullTxt),`far away: opened=${farOpen}; at full shields: opened=${fullOpen}, prompt="${fullTxt}"`);
 await E(()=>{const a=__sc.AR;a.sh=a.maxSh-1;});await pg.waitForFunction(()=>/3 questions/.test(document.getElementById('arPrompt').textContent),null,{timeout:60000});const pr=await pg.textContent('#arPrompt');await pg.screenshot({path:OUT+'C01_chest_prompt.png'});
 // queue an attack, then open
 await E(()=>{const a=__sc.AR,bb=a.boss;bb.st='tele';bb.t=.6;bb.tx=a.p.x;bb.tz=a.p.z;a.inv=0;});await pg.keyboard.press('e');
 const st0=await E(()=>({pause:__sc.AR.pause,t:__sc.AR.boss.t,sh:__sc.AR.sh,proj:__sc.AR.proj.length}));await pg.waitForTimeout(6000);
 const st1=await E(()=>({pause:__sc.AR.pause,t:__sc.AR.boss.t,sh:__sc.AR.sh,proj:__sc.AR.proj.length}));
 log('C02-freeze',st0.pause==='panel'&&st1.t===st0.t&&st1.sh===st0.sh,`chest open 6 s with an attack 0.6 s from firing: boss timer ${st0.t.toFixed(2)}→${st1.t.toFixed(2)}, shields ${st0.sh}→${st1.sh}`);
 await pg.screenshot({path:OUT+'C03_question.png'});
 const ansIdx=(right)=>E(r=>{const P=__sc.AR.panel;const i=P.opts.indexOf(P.q.a);return r?i:(i+1)%4;},right);
 const prog=()=>E(()=>__sc.AR.chest.correct);const seq=[];
 let i=await ansIdx(true);await pg.click(`[data-arl=pans][data-i="${i}"]`);await pg.click(`[data-arl=pans][data-i="${i}"]`,{force:true}).catch(()=>{});await E(i=>__sc.arPanelAnswer(i),i);seq.push(await prog());
 await pg.click('[data-arl=pnext]');i=await ansIdx(false);await pg.click(`[data-arl=pans][data-i="${i}"]`);seq.push(await prog());await pg.screenshot({path:OUT+'C03_wrong_feedback.png'});
 // cancel and reopen keeps progress
 await pg.click('[data-arl=pclose]');await pg.waitForTimeout(100);const afterCancel=await E(()=>({p:__sc.AR.pause,proj:__sc.AR.proj.length,st:__sc.AR.boss.st,t:__sc.AR.boss.t,c:__sc.AR.chest.correct,state:__sc.AR.chest.state}));
 await pg.waitForFunction(()=>__sc.AR.pause===null,null,{timeout:60000});await E(()=>{__sc.AR.boss.t=999;});
 log('C02-safe-resume',afterCancel.p==='resume'&&afterCancel.proj===0&&afterCancel.st==='idle'&&afterCancel.t>=2.2,`after closing: resume countdown, queued shots cleared (${afterCancel.proj}), boss idle with ${afterCancel.t.toFixed(1)} s before next attack`);
 await pg.keyboard.press('e');seq.push(await prog());
 i=await ansIdx(true);await pg.click(`[data-arl=pans][data-i="${i}"]`);seq.push(await prog());await pg.click('[data-arl=pnext]');
 const shB=await E(()=>__sc.AR.sh);i=await ansIdx(true);await pg.click(`[data-arl=pans][data-i="${i}"]`);await E(i=>__sc.arPanelAnswer(i),i);seq.push(await prog());const shA=await E(()=>__sc.AR.sh);
 await pg.screenshot({path:OUT+'C04_reward.png'});
 const distinct=await E(()=>{const a=__sc.AR.chest.asked;return a.length===new Set(a).size;});
 log('C03-sequence',JSON.stringify(seq)===JSON.stringify([1,1,1,2,3])&&distinct,`progress after right, wrong, (close+reopen), right, right: ${JSON.stringify(seq)}; all questions distinct: ${distinct}`);
 log('C04-reward-once',shA===shB+1&&shA<=await E(()=>__sc.AR.maxSh),`shields ${shB}→${shA} (max ${await E(()=>__sc.AR.maxSh)}), double answer call ignored`);
 await pg.click('[data-arl=pclose]');await pg.waitForFunction(()=>__sc.AR.pause===null,null,{timeout:60000});await E(()=>{__sc.AR.boss.t=999;__sc.AR.sh=1;});await E(()=>__sc.arInteract());
 const reopen=await E(()=>({panel:!!__sc.AR.panel,state:__sc.AR.chest.state,sh:__sc.AR.sh}));log('C04-no-regenerate',!reopen.panel&&reopen.state==='claimed',`claimed chest can't be reopened for more (opened=${reopen.panel}, state=${reopen.state})`);
 // ---------- node supercharge ----------
 await E(()=>{const a=__sc.AR;a.p.x=-14.4;a.p.z=2;});await E(()=>__sc.arInteract());i=await ansIdx(true);await pg.click(`[data-arl=pans][data-i="${i}"]`);const sup=await E(()=>__sc.AR.sup);await pg.click('[data-arl=pclose]');
 log('node-tool',sup===6,`one right answer at a knowledge node gave ${sup} supercharged shots`);await pg.waitForFunction(()=>__sc.AR.pause===null,null,{timeout:60000});await E(()=>{__sc.AR.boss.t=999;});
 // ---------- victory by shooting ----------
 await E(()=>{const a=__sc.AR;a.boss.hold=true;a.boss.t=999;a.boss.st='idle';a.p.x=0;a.p.z=6;a.boss.x=0;a.boss.z=-12;a.hp=3;a.en=3;});await face();
 for(let k=0;k<4;k++){if(await E(()=>!__sc.AR||!!__sc.AR.over))break;await E(()=>{const a=__sc.AR;if(!a)return;a.boss.x=0;a.boss.z=-12;const p=a.p,bb=a.boss;p.yaw=Math.atan2(-(bb.x-p.x),-(bb.z-p.z));p.pitch=Math.atan2(3-1.6,Math.hypot(bb.x-p.x,bb.z-p.z));});await pg.keyboard.press('Space');await pg.waitForTimeout(150);await pg.waitForFunction(()=>!__sc.AR||__sc.AR.bolts.length===0||__sc.AR.pause,null,{timeout:60000});}
 await pg.waitForFunction(()=>__sc.AR&&__sc.AR.over,null,{timeout:60000});const win=await E(()=>__sc.AR&&__sc.AR.over);await pg.screenshot({path:OUT+'B03_victory.png'});
 log('B03-win',win==='win',`photon shots (supercharged = double damage) brought the boss from 3 HP to 0: result=${win}`);
 const before=await E(()=>({dust:__sc.S.dust,beaten:__sc.S.beaten.slice(),dad:(__sc.S.cr.dad||{}).n||0}));await pg.click('[data-arl=results]');await pg.waitForTimeout(400);
 const after=await E(()=>({dust:__sc.S.dust,beaten:__sc.S.beaten.slice(),dad:(__sc.S.cr.dad||{}).n||0,arena:!!document.getElementById('arena'),inArena:document.body.classList.contains('in-arena')}));await pg.screenshot({path:OUT+'R_results_firstwin.png'});
 // rematch
 await startBoss(1);await E(()=>{__sc.AR.boss.hold=true;__sc.AR.hp=1;__sc.AR.en=3;__sc.AR.p.x=0;__sc.AR.p.z=6;__sc.AR.boss.x=0;__sc.AR.boss.z=-12;});
 for(let k=0;k<3;k++){if(await E(()=>!__sc.AR||!!__sc.AR.over))break;await E(()=>{const a=__sc.AR;if(!a)return;a.boss.x=0;a.boss.z=-12;const p=a.p,bb=a.boss;p.yaw=Math.atan2(-(bb.x-p.x),-(bb.z-p.z));p.pitch=Math.atan2(3-1.6,Math.hypot(bb.x-p.x,bb.z-p.z));});await pg.keyboard.press('Space');await pg.waitForFunction(()=>!__sc.AR||__sc.AR.bolts.length===0||__sc.AR.pause,null,{timeout:60000});}
 await pg.waitForFunction(()=>__sc.AR&&__sc.AR.over==='win',null,{timeout:60000});await pg.click('[data-arl=results]');await pg.waitForTimeout(300);
 const after2=await E(()=>({dust:__sc.S.dust,beaten:__sc.S.beaten.slice(),dad:(__sc.S.cr.dad||{}).n||0}));
 log('F02-first-win-once',after.beaten.includes(1)&&after.dad===1&&after.dust-before.dust===300&&after2.dad===1&&after2.dust-after.dust===150&&after2.beaten.filter(x=>x===1).length===1,`first win: +${after.dust-before.dust} dust, Dad crew count ${after.dad}; rematch win: +${after2.dust-after.dust} dust, Dad count ${after2.dad}, orbit 1 listed ${after2.beaten.filter(x=>x===1).length}×`);
 log('F04-exit-clean',!after.arena&&!after.inArena,`arena removed=${!after.arena}, page scroll restored=${!after.inArena}`);
 // ---------- defeat + retry ----------
 await startBoss(2);await E(()=>{const a=__sc.AR,bb=a.boss;a.sh=1;a.inv=0;a.p.x=0;a.p.z=10;bb.x=0;bb.z=-12;bb.st='tele';bb.t=.3;bb.tx=0;bb.tz=10;});await pg.waitForFunction(()=>__sc.AR&&__sc.AR.over==='lose',null,{timeout:120000});await pg.screenshot({path:OUT+'B03_defeat.png'});
 const att1=await E(()=>__sc.AR.attempt);await pg.click('[data-arl=retry]');await pg.waitForFunction(()=>__sc.AR&&__sc.AR.pause===null,null,{timeout:30000});
 const re=await E(()=>({att:__sc.AR.attempt,sh:__sc.AR.sh,max:__sc.AR.maxSh,chest:__sc.AR.chest.correct+'/'+__sc.AR.chest.state,hp:__sc.AR.hp,maxHp:__sc.AR.maxHp}));
 log('B03-lose-retry',re.att===att1+1&&re.sh===re.max&&re.chest==='0/ready'&&re.hp===re.maxHp,`defeat → Try again: new attempt #${re.att}, shields ${re.sh}/${re.max}, fresh chest ${re.chest}, boss HP full`);
 // ---------- pause + leave without rewards ----------
 const dust0=await E(()=>__sc.S.dust);await pg.keyboard.press('p');await pg.waitForTimeout(200);await pg.screenshot({path:OUT+'B05_pause_menu.png'});const pz=await E(()=>__sc.AR.pause);
 await pg.click('[data-arl=leave]');await pg.waitForTimeout(300);await pg.keyboard.down('w');await pg.waitForTimeout(200);await pg.keyboard.up('w');
 const lv=await E(()=>({ar:!!__sc.AR,dust:__sc.S.dust,beaten2:__sc.S.beaten.includes(2),view:document.querySelector('#view h1')&&document.querySelector('#view h1').textContent}));
 log('F04-pause-leave',pz==='menu'&&!lv.ar&&lv.dust===dust0&&!lv.beaten2,`pause menu shown; Leave → back to "${lv.view}", no reward (dust ${dust0}→${lv.dust}, orbit 2 beaten=${lv.beaten2}), keys ignored after exit`);
 // ---------- Orbit 4 launch pad gate ----------
 await startBoss(4);const g0=await E(()=>__sc.AR.chest.gate);await E(()=>{const a=__sc.AR;a.p.x=14.2;a.p.z=4;a.sh=a.maxSh-1;});await E(()=>__sc.arInteract());const sealedPanel=await E(()=>!!__sc.AR.panel);
 await E(()=>{const a=__sc.AR;a.p.x=13;a.p.z=12.2;a.p.yaw=0;});await E(()=>__sc.arInteract());await pg.waitForTimeout(200);
 await pg.click('[data-arl=gpred][data-p=orbit]');await pg.$eval('#gateRange',el=>{el.value=.79;el.dispatchEvent(new Event('input',{bubbles:true}));});await pg.click('[data-arl=glaunch]');
 await pg.waitForFunction(()=>__sc.AR&&__sc.AR.chest.gate==='open',null,{timeout:20000});await pg.screenshot({path:OUT+'L03_launchpad_orbit.png'});const msg=await pg.textContent('#gateMsg');
 log('L03-arena-payoff',g0==='locked'&&!sealedPanel,`orbit-4 chest starts sealed (opened=${sealedPanel}); predicted "orbit" at speed 0.79 → "${msg.slice(0,90)}…" → gate=open`);
 await pg.click('[data-arl=pclose]');await pg.waitForTimeout(200);await pg.keyboard.press('p');await pg.click('[data-arl=leave]');
 // ---------- Pilot lesson ----------
 await pg.click('#tabs [data-tab=learn]');await pg.waitForTimeout(200);await pg.screenshot({path:OUT+'L01_learn_orbit4.png',fullPage:true});
 await E(()=>{__sc.S.set.voice=false;});// headless Chromium has no voices; keep slide timing deterministic
 await pg.click('[data-act=lesson][data-c="o4-falling"]');await pg.waitForTimeout(300);await pg.click('details.lp-prereq summary');await pg.screenshot({path:OUT+'L02_objective_prereq.png'});
 for(let k=0;k<8&&(await E(()=>__sc.LP.i))<4;k++){await pg.click('[data-act=lpnext]');await pg.waitForTimeout(150);if(k<3)await pg.screenshot({path:OUT+`L02_slide${k+2}.png`});}
 await pg.click('[data-act=psetv][data-v="0.5"]');await pg.click('[data-act=ppred][data-p=orbit]');await pg.click('[data-act=plaunch]');await pg.waitForFunction(()=>/crashed/.test(document.getElementById('lpProbeRes').textContent),null,{timeout:20000});
 await pg.screenshot({path:OUT+'L03_probe_crash.png'});
 await pg.click('[data-act=psetv][data-v="0.79"]');await pg.click('[data-act=ppred][data-p=orbit]');await pg.click('[data-act=plaunch]');await pg.waitForFunction(()=>/prediction was right/.test(document.getElementById('lpProbeRes').textContent),null,{timeout:30000});
 await pg.waitForTimeout(1500);await pg.screenshot({path:OUT+'L03_probe_orbit.png'});
 await pg.click('[data-act=psetv][data-v="1.25"]');await pg.click('[data-act=ppred][data-p=escape]');await pg.click('[data-act=plaunch]');await pg.waitForFunction(()=>/prediction was right/.test(document.getElementById('lpProbeRes').textContent),null,{timeout:30000});await pg.waitForTimeout(1200);await pg.screenshot({path:OUT+'L03_probe_escape.png'});
 await pg.click('[data-act=lpnext]');await pg.waitForTimeout(150);await pg.click('[data-act=lpnext]');await pg.waitForTimeout(200);await pg.screenshot({path:OUT+'L02_finish.png'});
 await pg.click('[data-act=lcheck]');const order=[];
 for(let k=0;k<3;k++){const r=await E(k=>{const L=__sc.LQ;const q=L.qs[L.i].q,i=L.opts.indexOf(q.a);return {id:q.id,i:k===0?(i+1)%4:i};},k);order.push(r.id);await pg.waitForTimeout(420); await pg.click(`[data-act=lqans][data-i="${r.i}"]`);if(k===0)await pg.screenshot({path:OUT+'L02_misconception_feedback.png'});await pg.click('[data-act=lqnext]');}
 await pg.waitForTimeout(300);await pg.screenshot({path:OUT+'L02_check_result.png'});const ls=await E(()=>({s:(__sc.S.learn['o4-falling']||{}).s,x:__sc.S.xq,bank:Object.keys(__sc.S.q).filter(k=>k.startsWith('x-')).length}));
 log('L03-pilot-complete',ls.s==='learned'&&ls.bank===0,`check used ${order.join(', ')} (provisional IDs, kept out of the 244-question bank: ${ls.bank} leaked); 2/3 right → status "${ls.s}"`);
 // test-out uses bank questions, not the just-seen variants
 const tq=await E(()=>{const L=__sc.LESSONS.find(x=>x.id==='o4-falling');return L.qs.map(q=>q.id);});log('L05-testout-pool',JSON.stringify(tq)===JSON.stringify(['4-7','4-8','4-9','4-17']),`test-out draws 2 of ${tq.join(', ')} (different items from the lesson check)`);
 console.log('frame ms (software renderer)',await E(()=>{const f=(__sc.AR||{}).ft||[];return f.length?(f.reduce((a,b)=>a+b,0)/f.length).toFixed(0):'n/a';}));console.log('PAGE ERRORS',errs.length,errs.slice(0,8).join(' | '));
 require('fs').writeFileSync(OUT+'results.json',JSON.stringify({results:R,errors:errs},null,1));await b.close();})();
