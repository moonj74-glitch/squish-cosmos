// Star Nursery hybrid regression suite (SC HYBRIDv1).
// Part A ports every check from Perplexity's perplexity-prototype/qa.mjs to the hybrid file.
// Parts B–K add regression checks for the hybrid. Run from the repository root:
//   node star-nursery-hybrid/build.mjs && node star-nursery-hybrid/qa-hybrid.mjs
// Optional: PERF_COMPARE=1 also measures perplexity-prototype/Squish-Cosmos-Perplexity.html
// (build it first with node perplexity-prototype/build.mjs) in the same browser for comparison.
import {chromium,devices} from 'playwright';
import {mkdirSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {OUT,VERSION} from './version.mjs';

const dir=fileURLToPath(new URL('./qa/',import.meta.url));mkdirSync(dir,{recursive:true});
// GAME_FILE=path tests another copy of the game (for example a deliberately broken one, to prove a check can fail).
const gameURL=pathToFileURL(process.env.GAME_FILE||fileURLToPath(new URL(OUT,import.meta.url))).href;
const pplxPath=fileURLToPath(new URL('../perplexity-prototype/Squish-Cosmos-Perplexity.html',import.meta.url));
const GL=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'];
const results={version:VERSION,file:OUT,date:new Date().toISOString(),delivery:'single-file file://, browser context offline',
 inputMethod:'Playwright keyboard, mouse and CDP touch; deterministic advanceTime for long walks; separate real-time checks',
 sections:{},checks:[],errors:[],externalRequests:[],performance:{},
 limitations:['Headless Chromium with SwiftShader software WebGL: frame rates here are far below a real GPU and do not predict smoothness on Jason\'s hardware.',
  'Audio is checked through the Web Audio graph (context running, notes scheduled, gain levels), not by listening.',
  'Phones and tablets are emulated in Chromium (touch events, coarse pointer, screen sizes). No real iPhone, iPad, Safari, Firefox, gamepad or screen-reader test.']};
let failed=0,section='setup';
const check=(cond,label)=>{const ok=!!cond;results.checks.push({section,label,passed:ok});(results.sections[section]??={passed:0,failed:0})[ok?'passed':'failed']++;console.log(`${ok?'PASS':'FAIL'} [${section}] ${label}`);if(!ok)failed++;return ok;};
const near=(a,b,tol)=>Math.abs(a-b)<=tol;

const browser=await chromium.launch({headless:true,args:GL});
function watch(page,tag){
 page.on('pageerror',e=>results.errors.push(`${tag}: ${e}`));
 page.on('console',m=>{if(m.type()==='error')results.errors.push(`${tag} console: ${m.text()}`);});
 page.on('request',r=>{const u=r.url();if(!/^(file|data|blob):/.test(u))results.externalRequests.push(`${tag}: ${u}`);});
 page.on('requestfailed',r=>results.errors.push(`${tag} request failed: ${r.url()}`));
}
async function openGame(opts={}){const context=await browser.newContext({viewport:{width:1280,height:800},offline:true,...opts});const page=await context.newPage();watch(page,opts.tag||'desktop');await page.goto(gameURL);await page.waitForFunction(()=>typeof render_game_to_text==='function');return {context,page};}
function helpers(page){
 const state=async()=>JSON.parse(await page.evaluate(()=>render_game_to_text()));
 const dbg=()=>page.evaluate(()=>hybrid_debug());
 const adv=ms=>page.evaluate(t=>advanceTime(t),ms);
 const step=async(key,ms)=>{await page.keyboard.down(key);await adv(ms);await page.keyboard.up(key);};
 const go=async(x,z)=>{await page.locator('#world').focus();for(let i=0;i<3;i++){let s=await state(),dx=x-s.player.x;if(Math.abs(dx)>.12)await step(dx>0?'d':'a',Math.min(Math.abs(dx),10)/4.4*1000);s=await state();let dz=z-s.player.z;if(Math.abs(dz)>.12)await step(dz>0?'s':'w',Math.min(Math.abs(dz),10)/4.4*1000);}};
 const shot=name=>page.screenshot({path:dir+name+'.png'});
 return {state,dbg,adv,step,go,shot};
}
const ONLY=process.env.ONLY?process.env.ONLY.split(','):null;
async function run(name,fn){if(ONLY&&!ONLY.some(o=>name.startsWith(o)))return;section=name;try{await fn();}catch(e){check(false,`${name} threw: ${String(e).split('\n')[0]}`);}}
// Full keyboard playthrough used by several sections.
async function playThrough(h,page){
 for(const [x,z]of [[-5,5],[5,5],[-7,-5],[7,-5]]){await h.go(x,z);await page.keyboard.press('e');await h.go(0,2.3);await page.keyboard.press('e');}
 await h.go(-5,0);await page.keyboard.press('e');await h.go(5,0);await page.keyboard.press('e');await h.go(0,2.3);await page.keyboard.press('e');
 await h.adv(7600);for(const p of [[-3,-4],[0,-6],[3,-8]])await h.go(...p);
}

try{
// ---------------- A. Perplexity's original checks, ported ----------------
await run('A perplexity-port',async()=>{
 const {context,page}=await openGame();const h=helpers(page);let s;
 check((await h.state()).mode==='welcome','Offline file opens into welcome');
 await page.click('#start');await page.waitForTimeout(1500);await h.shot('desktop-start');
 check((await h.state()).mode==='explore','Start enters rendered game');
 s=await h.state();await page.keyboard.down('w');
 await page.waitForFunction(z=>JSON.parse(render_game_to_text()).player.z<z-.35,s.player.z,{timeout:20000});
 await page.keyboard.up('w');check((await h.state()).player.z<s.player.z,'Real-time W input moves forward without deterministic stepping');
 for(const [key,axis,sign]of [['s','z',1],['a','x',-1],['d','x',1]]){s=await h.state();await h.step(key,250);check(((await h.state()).player[axis]-s.player[axis])*sign>.5,`${key.toUpperCase()} moves in intended opposite direction`);}
 await h.step('Space',200);check((await h.state()).player.y>0,'Space hop leaves ground');await h.adv(1400);check((await h.state()).player.y===0,'Hop lands safely');
 await h.step('ArrowLeft',250);check((await h.state()).player.cameraYaw>0,'Left arrow rotates camera left');await h.step('ArrowRight',250);check(Math.abs((await h.state()).player.cameraYaw)<.02,'Right arrow reverses turn');
 await page.mouse.move(800,400);await page.mouse.down();await page.mouse.move(940,430,{steps:5});await page.mouse.up();check((await h.state()).player.cameraYaw<-.5,'Mouse drag changes camera yaw');
 await page.mouse.move(940,430);await page.mouse.down();await page.mouse.move(800,400,{steps:5});await page.mouse.up();check(Math.abs((await h.state()).player.cameraYaw)<.02,'Opposite mouse drag restores camera direction');
 await page.mouse.wheel(0,120);await page.mouse.wheel(0,-120);
 await h.go(-5,5);await page.keyboard.press('e');check((await h.state()).carrying===0,'E picks up nearby hydrogen');
 await page.keyboard.press('x');check((await h.state()).carrying===null,'X safely drops hydrogen');await page.keyboard.press('e');check((await h.state()).carrying===0,'Dropped hydrogen is recoverable');
 await h.go(0,2.3);await page.keyboard.press('e');await page.keyboard.press('e');check((await h.state()).loaded===1,'Incomplete chamber trial does not consume hydrogen');
 for(const [x,z]of [[5,5],[-7,-5],[7,-5]]){await h.go(x,z);await page.keyboard.press('e');check((await h.state()).carrying!==null,`Pickup at ${x},${z}`);await h.go(0,2.3);await page.keyboard.press('e');}
 check((await h.state()).loaded===4,'Four hydrogen nuclei loaded by walking and interacting');
 await page.keyboard.press('e');s=await h.state();check(s.attempted&&!s.fused&&s.loaded===4&&s.message.includes('bounce'),'Cold trial teaches repulsion and preserves nuclei');
 await h.go(-5,0);await page.keyboard.press('e');check((await h.state()).heat,'Heat console sets star-hot condition');await page.keyboard.press('e');check(!(await h.state()).heat,'Heat console reverses');await page.keyboard.press('e');
 await h.go(0,2.3);await page.keyboard.press('e');check((await h.state()).message.includes('spread out'),'Hot but loose trial gives density feedback');
 await h.go(5,0);await page.click('#action');check((await h.state()).dense,'Yellow action button sets dense condition');await page.click('#action');check(!(await h.state()).dense,'Density console reverses');await page.click('#action');
 await h.go(0,2.3);await page.keyboard.press('e');check((await h.state()).mode==='fusing','Hot and dense full chamber starts fusion');
 await h.adv(3500);await h.shot('fusion-in-progress');
 await page.click('#help');s=await h.state();await h.adv(1000);check((await h.state()).mode===s.mode&&(await h.state()).paused,'Help pauses fusion progression');
 await page.click('#calmToggle');check(await page.getAttribute('#calmToggle','aria-pressed')==='true','Gentle motion toggle enables');await page.click('#calmToggle');check(await page.getAttribute('#calmToggle','aria-pressed')==='false','Gentle motion toggle disables');await page.keyboard.press('Escape');check(!(await h.state()).paused,'Escape closes help and resumes');
 await h.adv(4000);check((await h.state()).fused,'Fusion ends with helium and energy lights');await h.shot('helium');
 for(const p of [[-3,-4],[0,-6],[3,-8]])await h.go(...p);
 check((await h.state()).energy===3&&(await h.state()).complete,'Walking through three energy lights completes game');
 await h.adv(1200);await h.shot('completed');
 await h.go(0,-18);s=await h.state();check(Math.hypot(s.player.x,s.player.z)<=14.81,'Boundary keeps explorer safely on island');
 // Hybrid change: music and sound start ON (chosen on the welcome screen), so the toggle order is reversed.
 check(await page.getAttribute('#sound','aria-pressed')==='true','Sound starts on (welcome default)');
 await page.click('#sound');check(await page.getAttribute('#sound','aria-pressed')==='false','Sound disables');await page.click('#sound');check(await page.getAttribute('#sound','aria-pressed')==='true','Sound enables');
 await page.click('#keepExploring');
 await page.click('#science');check(await page.locator('#modalTitle').isVisible(),'Science opens with title in view');await h.shot('science');
 check(await page.locator('#modalBody').textContent().then(t=>t.includes('not four hydrogen nuclei colliding at once')),'Science qualifies abbreviated reaction model');
 await page.click('#closeModal');
 await page.setViewportSize({width:375,height:844});await h.adv(300);await h.shot('mobile-375');
 check(await page.evaluate(()=>document.documentElement.scrollWidth===innerWidth),'375px viewport has no horizontal overflow');
 check(await page.evaluate(()=>{const a=document.querySelector('#action').getBoundingClientRect();return [...document.querySelectorAll('#touch button,#joy')].every(e=>{const b=e.getBoundingClientRect();return b.right<=a.left||b.bottom<=a.top||b.top>=a.bottom;});}),'Touch controls (joystick and buttons) do not overlap action button');
 // Hybrid change: the arrow pad became a joystick. The pointer check now drives the joystick.
 await page.locator('#world').focus();s=await h.state();const box=await page.locator('#joy').boundingBox();
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();await page.mouse.move(box.x+box.width/2,box.y+box.height-4,{steps:3});await h.adv(300);await page.mouse.up();
 check((await h.state()).player.z>s.player.z,'On-screen joystick responds to pointer input (pull down walks back)');
 check((await h.dbg()).joy.y===0,'Releasing the joystick recentres it');
 await page.setViewportSize({width:1280,height:540});await h.shot('short-window');
 check(await page.locator('#action').isVisible(),'Action remains present in short desktop window');
 await page.setViewportSize({width:1280,height:800});check(await page.locator('#touch').isHidden(),'Returning to desktop hides touch pad');
 await page.click('#science');await page.click('#reset');await page.waitForFunction(()=>JSON.parse(render_game_to_text()).mode==='welcome');check((await h.state()).loaded===0,'New experiment resets all lesson progress');
 await page.click('#start');await page.waitForTimeout(2500);results.performance.endOfPortFps=await page.locator('#perf').textContent();
 await h.shot('final-start');
 await context.close();
});

// ---------------- B. Movement and smooth camera ----------------
await run('B movement-camera',async()=>{
 const {context,page}=await openGame();const h=helpers(page);await page.click('#start');await h.adv(600);await page.locator('#world').focus();
 // Distance covered in exactly one second of game time, measured inside one step so no real frame can sneak in.
 const moved=async(...held)=>{for(const k of held)await page.keyboard.down(k);const d=await page.evaluate(()=>{const a=JSON.parse(render_game_to_text()).player;advanceTime(1000);const b=JSON.parse(render_game_to_text()).player;return Math.hypot(b.x-a.x,b.z-a.z);});for(const k of held.reverse())await page.keyboard.up(k);return d;};
 let s,t;let d=await moved('w');check(near(d,4.4,.08),`Walk speed is 4.4 units/s (measured ${d.toFixed(2)})`);
 await h.go(0,8);d=await moved('Shift','w');check(near(d,7,.1),`Shift speed is 7 units/s (measured ${d.toFixed(2)})`);
 await h.go(0,4);const diag=await moved('w','d');check(near(diag,4.4,.08),`Diagonal walking is not faster (measured ${diag.toFixed(2)})`);
 // Camera settles behind the player at the zoom distance and moves smoothly frame to frame.
 await h.adv(1500);s=await h.state();const camDist=Math.hypot(s.camera.x-s.player.x,s.camera.y-1.1,s.camera.z-s.player.z);check(near(camDist,13,.15),`Camera rests 13 units from Pip (measured ${camDist.toFixed(2)})`);
 const frames=n=>page.evaluate(n=>{const out=[];for(let i=0;i<n;i++){advanceTime(16.667);out.push(JSON.parse(render_game_to_text()).camera);}return out;},n);
 const jump=(list,first)=>{let m=0,p=first;for(const c of list){m=Math.max(m,Math.hypot(c.x-p.x,c.y-p.y,c.z-p.z));p=c;}return m;};
 let maxJump,samples=[];await page.keyboard.down('ArrowLeft');let cams=await frames(30);await page.keyboard.up('ArrowLeft');maxJump=jump(cams,s.camera);
 check(maxJump<.5,`Camera never jumps more than 0.5 units in one frame while turning (max ${maxJump.toFixed(3)})`);
 await frames(20);
 const settle=await h.state();const goal={x:settle.player.x+Math.sin(settle.player.cameraYaw)*13*Math.cos(.58),z:settle.player.z+Math.cos(settle.player.cameraYaw)*13*Math.cos(.58)};
 check(Math.hypot(settle.camera.x-goal.x,settle.camera.z-goal.z)<.25,'Camera eases onto its new angle within about a third of a second after turning stops');
 // Walking straight: camera follows without lag spikes.
 const c0=(await frames(1))[0];await page.keyboard.down('w');cams=await frames(30);await page.keyboard.up('w');maxJump=jump(cams,c0);
 check(maxJump<.12,`Camera follows walking smoothly (max per-frame move ${maxJump.toFixed(3)} at 60 fps)`);
 await page.mouse.wheel(0,600);await h.adv(800);s=await h.state();check(Math.hypot(s.camera.x-s.player.x,s.camera.y-1.1,s.camera.z-s.player.z)>17,'Scroll zooms the camera out');await page.mouse.wheel(0,-600);
 // Friends never block the player.
 const f=(await h.state()).friends;check(f.length===3,'Three meadow friends are present');
 await context.close();
});

// ---------------- C. Desktop click-to-use ----------------
await run('C desktop-click',async()=>{
 const {context,page}=await openGame();const h=helpers(page);await page.click('#start');await h.adv(400);
 await h.go(-5,6.6);await h.adv(800);const p=await page.evaluate(()=>hybrid_project(-5,.6,5));
 await page.mouse.click(p.x,p.y);check((await h.state()).carrying===0,'Clicking a nearby hydrogen picks it up');
 const far=await page.evaluate(()=>hybrid_project(5,.6,5));await page.mouse.click(far.x,far.y);check((await h.state()).message.includes('Walk closer'),'Clicking a distant object asks you to walk closer');
 await context.close();
});

// ---------------- D. Mobile touch controls (emulated iPhone 13 and iPad Mini) ----------------
for(const devName of ['iPhone 13','iPad Mini','iPhone 13 landscape']){
 await run(`D touch ${devName}`,async()=>{
  const dev=devices[devName];const {context,page}=await openGame({...dev,offline:true,tag:devName});const h=helpers(page);const cdp=await context.newCDPSession(page);
  const touch=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts});
  await page.tap('#start');await h.adv(500);
  check(await page.evaluate(()=>document.body.classList.contains('coarse')),'Touch screen detected (coarse pointer)');
  check(await page.locator('#joy').isVisible(),'Joystick is visible');
  check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No horizontal overflow');
  const overlaps=await page.evaluate(()=>{const hit=(a,b)=>!(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top);const out=[];for(const t of document.querySelectorAll('#joy,#touch button'))for(const o of ['#action','#message','.quest','.map','header'])if(hit(t.getBoundingClientRect(),document.querySelector(o).getBoundingClientRect()))out.push((t.id||t.textContent)+'/'+o);return out;});
  check(overlaps.length===0,`Joystick and touch buttons overlap nothing else in the HUD (${overlaps.join(', ')||'none'})`);
  const small=await page.evaluate(()=>[...document.querySelectorAll('#hud button')].filter(b=>b.offsetParent).filter(b=>{const r=b.getBoundingClientRect();return r.height<43.5||r.width<43.5;}).map(b=>b.id||b.textContent));
  check(small.length===0,`All visible buttons are at least 44 px (${small.join(',')||'none smaller'})`);
  const j=await page.locator('#joy').boundingBox(),cx=j.x+j.width/2,cy=j.y+j.height/2;
  let s=await h.state();await touch('touchStart',[{x:cx,y:cy,id:1}]);await touch('touchMove',[{x:cx,y:cy-j.height/2,id:1}]);await h.adv(1000);
  let t=await h.state();check(s.player.z-t.player.z>3.5,`Joystick up walks forward (moved ${(s.player.z-t.player.z).toFixed(2)})`);
  // Second finger drags the view while the first keeps walking.
  const vx=dev.viewport.width*.5,vy=dev.viewport.height*.55;await touch('touchStart',[{x:cx,y:cy-j.height/2,id:1},{x:vx,y:vy,id:2}]);for(let k=1;k<=4;k++)await touch('touchMove',[{x:cx,y:cy-j.height/2,id:1},{x:vx+k*25,y:vy,id:2}]);await h.adv(200);
  t=await h.state();check(t.player.cameraYaw<-.3,'A second finger turns the view while the joystick is held');
  await touch('touchMove',[{x:cx,y:cy-j.height/2,id:1}]);await touch('touchEnd',[]);await h.adv(100);
  check((await h.dbg()).joy.x===0&&(await h.dbg()).joy.y===0,'Lifting the finger recentres the joystick');
  s=await h.state();await h.adv(500);t=await h.state();check(Math.hypot(t.player.x-s.player.x,t.player.z-s.player.z)<.01,'Pip stops when the joystick is released');
  // Half tilt walks at about half speed (analog control).
  s=await h.state();await touch('touchStart',[{x:cx,y:cy,id:3}]);await touch('touchMove',[{x:cx+j.width*.28,y:cy,id:3}]);await h.adv(1000);await touch('touchEnd',[]);t=await h.state();
  const half=Math.hypot(t.player.x-s.player.x,t.player.z-s.player.z);check(half>1&&half<3.2,`Partial tilt walks slower (moved ${half.toFixed(2)} in 1 s, full speed 4.4)`);
  const turn=await page.locator('[data-key="ArrowLeft"]').boundingBox();s=await h.state();await touch('touchStart',[{x:turn.x+20,y:turn.y+20,id:4}]);await h.adv(300);await touch('touchEnd',[]);check((await h.state()).player.cameraYaw>s.player.cameraYaw+.3,'Turn button turns the camera');
  const hop=await page.locator('[data-key="Space"]').boundingBox();await touch('touchStart',[{x:hop.x+20,y:hop.y+20,id:5}]);await h.adv(150);await touch('touchEnd',[]);check((await h.state()).player.y>0,'Hop button hops');await h.adv(1200);
  await h.go(-5,5);await page.tap('#action');check((await h.state()).carrying===0,'Tapping the action button picks up hydrogen');
  await h.shot(`touch-${devName.replace(/\s+/g,'-')}`);
  await context.close();
 });
}

// ---------------- E. Collection rules ----------------
await run('E collection',async()=>{
 const {context,page}=await openGame();const h=helpers(page);await page.click('#start');await h.adv(300);
 await h.go(-5,5);await page.keyboard.press('e');let s=await h.state();check(s.carrying===0,'Pick up first H');
 check(await page.locator('#mapTokens circle').count()===3,'Map shows the three H still waiting');
 await h.go(5,5);await page.keyboard.press('e');s=await h.state();check(s.carrying===0&&s.nuclei[1].state==='free','Only one H can be carried at a time');
 await h.go(0,2.3);await page.keyboard.press('e');s=await h.state();check(s.loaded===1&&s.nuclei[0].state==='loaded','Placing H fills a chamber slot');
 check((await page.locator('#inventory').textContent()).includes('1 / 4'),'Inventory shows 1 / 4');
 await h.adv(50);s=await h.state();check(s.particles>0,'Placing H gives a sparkle reaction');
 await context.close();
});

// ---------------- F. Fusion science and chamber interaction ----------------
await run('F fusion-science',async()=>{
 const {context,page}=await openGame();const h=helpers(page);await page.click('#start');await h.adv(300);
 for(const [x,z]of [[-5,5],[5,5],[-7,-5],[7,-5]]){await h.go(x,z);await page.keyboard.press('e');await h.go(0,2.3);await page.keyboard.press('e');}
 const slotR=async()=>page.evaluate(()=>{const s=JSON.parse(render_game_to_text());return s;});
 check((await h.state()).loaded===4,'Four H loaded');
 await page.keyboard.press('e');let s=await h.state();check(s.trial==='cold'&&s.message.includes('Positive protons repel'),'Cold try shows the nuclei bouncing apart, with the repulsion explanation');
 check(s.mode!=='fusing'&&!s.fused,'Cold try never fuses');await h.adv(1500);check((await h.state()).trial===null,'Bounce animation ends');
 await h.go(5,0);await page.keyboard.press('e');await h.go(0,2.3);await page.keyboard.press('e');s=await h.state();check(s.message.includes('raising the heat')&&!s.fused,'Dense but cool still bounces, pointing to heat');await h.adv(1500);
 await h.go(5,0);await page.keyboard.press('e');await h.go(-5,0);await page.keyboard.press('e');await h.go(0,2.3);await page.keyboard.press('e');s=await h.state();check(s.trial==='loose'&&s.message.includes('spread out'),'Hot but loose shows a smaller bounce, pointing to squeeze');await h.adv(1500);
 await h.go(5,0);await page.keyboard.press('e');await h.go(0,2.3);await page.keyboard.press('e');s=await h.state();check(s.mode==='fusing'&&s.message.includes('not one four-way collision'),'Hot + dense + four H starts fusion with the chain qualification');
 check(await page.locator('#action').isDisabled(),'Action is disabled while fusion runs');
 await page.keyboard.press('e');check((await h.state()).mode==='fusing','Pressing E during fusion changes nothing');
 await h.adv(4000);s=await h.state();check(s.message.includes('protons become neutrons'),'Mid-fusion message names the proton-to-neutron step');
 await h.adv(3600);s=await h.state();check(s.fused&&s.message.includes('Some mass became energy'),'Fusion finishes: helium, mass to energy');
 check(s.friends.every(f=>f.cheering),'Friends cheer for the discovery');check(s.particles>40,'Fusion bursts into sparkles');
 await page.click('#science');const sci=await page.locator('#modalBody').textContent();
 for(const phrase of ['proton–proton chain','neutrinos','Quantum tunneling','no magic on/off threshold','not four hydrogen nuclei colliding at once','storybook scenery','electric push between positive charges','less total rest mass'])check(sci.includes(phrase),`Science explains: “${phrase}”`);
 await page.click('#closeModal');
 // No contradicting shortcut claims anywhere in the visible game text.
 const all=await page.evaluate(()=>document.body.innerText);check(!/4 protons (fuse|collide)|one-step version|ignite the star/i.test(all),'No “four protons collide at once” or “ignite” shortcut wording');
 await context.close();
});

// ---------------- G. Music and mute ----------------
await run('G audio',async()=>{
 // Fresh browser: headless Chromium's shared audio output can stall after many earlier pages.
 const audioBrowser=await chromium.launch({headless:true,args:GL});const openA=async(o={})=>{const context=await audioBrowser.newContext({viewport:{width:1280,height:800},offline:true});const page=await context.newPage();watch(page,o.tag||'audio');await page.goto(gameURL);await page.waitForFunction(()=>typeof render_game_to_text==='function');return {context,page};};
 const {context,page}=await openA();const h=helpers(page);
 check(await page.getAttribute('#welcomeSound','aria-pressed')==='true','Welcome screen offers music and sounds (on by default)');
 await page.click('#start');await page.waitForTimeout(400);let a=(await h.dbg()).audio;check(a&&a.state==='running','Audio starts from the Start tap (no autoplay before a gesture)');
 const n0=a.notes;await page.waitForTimeout(4000);a=(await h.dbg()).audio;check(a.notes>=n0+9,`Ambient music plays (${a.notes-n0} notes in 4 s; audio clock ${a.time}s)`);
 await page.click('#music');check(await page.getAttribute('#music','aria-pressed')==='false','Music button turns music off');await page.waitForTimeout(1200);let n1=(await h.dbg()).audio.notes;await page.waitForTimeout(2000);a=(await h.dbg()).audio;
 check(a.notes===n1&&a.music<.05,'With music off no new notes play and the music level fades to zero');check(a.master>.5,'Sound effects stay on while only music is off');
 await page.click('#music');await page.waitForTimeout(4000);check((await h.dbg()).audio.notes>n1,'Music button turns music back on');
 await page.locator('#world').focus();await page.keyboard.press('m');await page.waitForTimeout(700);a=(await h.dbg()).audio;check(a.master<.02&&await page.getAttribute('#sound','aria-pressed')==='false','M key mutes everything');
 n1=a.notes;await page.waitForTimeout(1500);check((await h.dbg()).audio.notes===n1,'Muted: the music stops scheduling notes');
 await page.keyboard.press('m');await page.waitForTimeout(700);check((await h.dbg()).audio.master>.5,'M key unmutes');
 check((await page.getAttribute('#sound','aria-label'))==='Sound on'&&(await page.getAttribute('#music','aria-label'))==='Music on','Buttons announce their state to screen readers');
 await context.close();
 const g=await openA({tag:'silent-start'});await g.page.click('#welcomeSound');check(await g.page.getAttribute('#welcomeSound','aria-pressed')==='false','Welcome toggle can start the game silent');await g.page.click('#start');await g.page.waitForTimeout(800);
 a=await g.page.evaluate(()=>hybrid_debug().audio);check(a===null,'Silent start creates no audio at all');
 check(await g.page.getAttribute('#sound','aria-pressed')==='false'&&await g.page.getAttribute('#music','aria-pressed')==='false','Top buttons show sound and music off');
 await g.page.click('#music');await g.page.waitForTimeout(1500);a=await g.page.evaluate(()=>hybrid_debug().audio);check(a&&a.state==='running'&&a.notes>0,'Turning music on later starts it');
 await g.context.close();await audioBrowser.close();
});

// ---------------- H. Complete playthrough, celebration and restart ----------------
await run('H playthrough-restart',async()=>{
 const {context,page}=await openGame();const h=helpers(page);
 for(let round=1;round<=2;round++){
  await page.click('#start');await h.adv(300);await playThrough(h,page);
  let s=await h.state();check(s.complete&&s.energy===3&&s.loaded===4,`Round ${round}: full keyboard playthrough completes`);
  check(!s.celebrating,`Round ${round}: banner waits while the sun wakes`);await h.adv(2600);s=await h.state();check(s.celebrating&&await page.locator('#celebrate').isVisible(),`Round ${round}: celebration banner appears`);
  check((await page.locator('#questTitle').textContent())==='A star is born!',`Round ${round}: quest title celebrates`);
  await h.adv(1000);if(round===1){await page.waitForFunction(()=>getComputedStyle(document.getElementById('celebrate')).opacity==='1',null,{timeout:30000}).catch(()=>{});await h.shot('celebration');}
  check(+(await page.evaluate(()=>document.getElementById('flash').style.opacity||'0'))<.05,`Round ${round}: the discovery flash has faded after a few seconds of game time`);
  check((await h.dbg()).audio.mood===2,`Round ${round}: music brightens after the sun wakes`);
  // The banner never blocks movement keys.
  const before=await h.state();await h.step('s',300);check((await h.state()).player.z>before.player.z,`Round ${round}: you can still walk while the banner shows`);
  if(round===1){await page.click('#keepExploring');check(!(await h.state()).celebrating,'Keep exploring closes the banner');await page.click('#science');await page.click('#reset');}
  else{await page.click('#playAgain');}
  await page.waitForFunction(()=>JSON.parse(render_game_to_text()).mode==='welcome');s=await h.state();
  check(s.loaded===0&&!s.fused&&!s.complete&&s.energy===0&&s.nuclei.every(n=>n.state==='free'),`Round ${round}: restart returns a clean experiment`);
 }
 await context.close();
});

// ---------------- I. HUD readability and accessibility ----------------
for(const vp of [{width:1280,height:800,tag:'desktop'},{width:375,height:667,tag:'phone-small'},{width:844,height:390,tag:'phone-landscape'}]){
 await run(`I hud ${vp.tag}`,async()=>{
  const {context,page}=await openGame({viewport:{width:vp.width,height:vp.height},tag:vp.tag});const h=helpers(page);await page.click('#start');await h.adv(500);
  const report=await page.evaluate(()=>{
   const lum=c=>{const [r,g,b]=c.map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);});return .2126*r+.7152*g+.0722*b;};
   const parse=s=>{const m=s.match(/[\d.]+/g)?.map(Number)||[0,0,0,0];return {rgb:m.slice(0,3),a:m.length>3?m[3]:1};};
   const bgOf=el=>{let layers=[];for(let e=el;e;e=e.parentElement){const c=parse(getComputedStyle(e).backgroundColor);if(c.a>0)layers.push(c);if(c.a>=.99)break;}let rgb=[255,210,168];for(const l of layers.reverse())rgb=rgb.map((v,i)=>v*(1-l.a)+l.rgb[i]*l.a);return rgb;};
   const out=[];for(const sel of ['.brand','#questTitle','#objective','#inventory','#message','#action','#hint','#help','#science','#sound','#music','.map small','#perf']){const el=document.querySelector(sel);if(!el||!el.offsetParent)continue;const st=getComputedStyle(el);const fg=parse(st.color).rgb,bg=bgOf(el);const L1=lum(fg),L2=lum(bg);const ratio=(Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05);out.push({sel,ratio:+ratio.toFixed(2),size:parseFloat(st.fontSize)});}
   return out;});
  for(const r of report)check(r.ratio>=4.5&&r.size>=12,`${r.sel}: contrast ${r.ratio}:1, ${r.size}px`);
  check(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'No horizontal overflow');
  const clipped=await page.evaluate(()=>['header','.quest','.map','#bottom'].filter(s=>{const e=document.querySelector(s);if(!e||!e.offsetParent)return false;const r=e.getBoundingClientRect();return r.left<0||r.top<0||r.right>innerWidth+.5||r.bottom>innerHeight+.5;}));
  check(clipped.length===0,`HUD panels stay on screen (${clipped.join(',')||'all inside'})`);
  const hudOverlap=await page.evaluate(()=>{const R=s=>document.querySelector(s).getBoundingClientRect();const hit=(a,b)=>!(a.right<=b.left||b.right<=a.left||a.bottom<=b.top||b.bottom<=a.top);return [['.quest','.map'],['.quest','#bottom'],['header','.quest'],['.map','#bottom']].filter(([a,b])=>hit(R(a),R(b))).map(p=>p.join('/'));});
  check(hudOverlap.length===0,`HUD panels do not overlap (${hudOverlap.join(', ')||'none'})`);
  await h.shot(`hud-${vp.tag}`);
  if(vp.tag==='desktop'){
   check(await page.getAttribute('#message','aria-live')==='polite','Messages are announced politely (aria-live)');
   check(!!await page.getAttribute('#world','aria-label'),'3D view has a spoken description');
   const unnamed=await page.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>!(b.getAttribute('aria-label')||b.textContent.trim())).length);check(unnamed===0,'Every button has a name');
   await page.click('#help');const order=[];for(let i=0;i<6;i++){await page.keyboard.press('Tab');order.push(await page.evaluate(()=>document.activeElement.id||document.activeElement.tagName));}
   check(order.every(id=>['calmToggle','closeModal','A'].includes(id)),`Tab stays inside the open help dialog (${order.join(' → ')})`);
   await page.click('#calmToggle');await page.keyboard.press('Escape');let s=await h.state();check(s.calm,'Gentle motion can be turned on');
   await h.go(-5,5);await h.adv(1500);await page.keyboard.press('e');await h.adv(50);s=await h.state();check(s.particles>0&&s.particles<=10,`Gentle motion keeps reactions small (${s.particles} sparkles)`);
   await page.locator('#world').focus();await page.keyboard.press('Escape');check(await page.locator('#modal').isVisible(),'Escape opens help from the game');await page.keyboard.press('Escape');check(await page.locator('#modal').isHidden(),'Escape closes help again');
  }
  await context.close();
 });
}

// ---------------- L. Trees and bushes fade when they block Pip (desktop and phones) ----------------
for(const [tag,opts] of [['desktop',{viewport:{width:1280,height:800}}],['iPhone 13',devices['iPhone 13']],['iPhone 13 landscape',devices['iPhone 13 landscape']]]){
 await run(`L tree-fade ${tag}`,async()=>{
  const {context,page}=await openGame({...opts,offline:true,tag:`fade ${tag}`});const h=helpers(page);await page.click('#start');await h.adv(300);
  const trees=await page.evaluate(()=>hybrid_test.trees());check(trees.length>=4,`Rounded trees are on the island (${trees.length})`);
  // Stand just inside a rim tree with the camera looking in from outside, so the tree sits between camera and Pip.
  const t=trees[0],r=Math.hypot(t.x,t.z),ux=t.x/r,uz=t.z/r;
  await page.evaluate(([x,z,yaw])=>{hybrid_test.teleport(x,z,yaw,.58);advanceTime(1500);},[ux*(r-1.6),uz*(r-1.6),Math.atan2(ux,uz)]);
  const grab=on=>page.evaluate(on=>{hybrid_test.occlusion(on);advanceTime(16.667);const s=JSON.parse(render_game_to_text()).player;const c=document.getElementById('world');const gl=c.getContext('webgl2')||c.getContext('webgl');
   const k=gl.drawingBufferWidth/innerWidth,pt=hybrid_project(s.x,.7,s.z),px=Math.round(pt.x*k),py=Math.round(gl.drawingBufferHeight-pt.y*k),R=Math.round(18*k);
   const box=new Uint8Array(4*(2*R)*(2*R));gl.readPixels(px-R,py-R,2*R,2*R,gl.RGBA,gl.UNSIGNED_BYTE,box);const corner=new Uint8Array(4*400);gl.readPixels(4,4,20,20,gl.RGBA,gl.UNSIGNED_BYTE,corner);
   return {box:[...box],corner:[...corner]};},on);
  const off=await grab(false),on=await grab(true);
  const frac=(a,b)=>{let n=0,d=0;for(let i=0;i<a.length;i+=4){n++;if(Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2])>30)d++;}return d/n;};
  const pipDiff=frac(off.box,on.box),cornerDiff=frac(off.corner,on.corner);
  check(pipDiff>.15,`The tree in front of Pip dissolves (${(pipDiff*100).toFixed(0)}% of the pixels over Pip change)`);
  check(cornerDiff===0,'Scenery away from Pip is untouched by the fade');
  await context.close();
 });
}

// ---------------- J. Offline and errors (collected across every section) ----------------
section='J offline-errors';
check(results.externalRequests.length===0,`No network requests outside the file (${results.externalRequests.length})`);
check(results.errors.length===0,`No browser JavaScript, console or resource errors (${results.errors.length})`);

// ---------------- K. Performance ----------------
await run('K performance',async()=>{
 const measure=async(url,tag,start)=>{const context=await browser.newContext({viewport:{width:1280,height:800},offline:true});const page=await context.newPage();watch(page,tag);await page.goto(url);await page.waitForFunction(()=>typeof render_game_to_text==='function');await page.click(start);await page.waitForTimeout(2500);
  const fps=await page.evaluate(()=>new Promise(r=>{let n=0;const t0=performance.now();const f=()=>{n++;if(performance.now()-t0<5000)requestAnimationFrame(f);else r(n*1000/(performance.now()-t0));};requestAnimationFrame(f);}));
  const perfText=await page.locator('#perf').textContent();
  // Game-logic cost per frame, without rendering: 600 update steps then one render.
  const cpu=await page.evaluate(()=>{const t0=performance.now();advanceTime(10000);return (performance.now()-t0)/600;});
  const extra=await page.evaluate(()=>typeof hybrid_debug==='function'?hybrid_debug():null);
  await context.close();return {fps:+fps.toFixed(1),perfText,updateMsPerFrame:+cpu.toFixed(3),draws:extra?.draws??+(perfText.match(/(\d+) draws/)||[])[1],triangles:extra?.triangles??null};};
 const hy=await measure(gameURL,'perf-hybrid','#start');results.performance.hybrid=hy;
 if(process.env.PERF_COMPARE&&existsSync(pplxPath)){const pp=await measure(pathToFileURL(pplxPath).href,'perf-perplexity','#start');results.performance.perplexity=pp;results.performance.fpsRatioHybridToPerplexity=+(hy.fps/pp.fps).toFixed(2);console.log('Perplexity',pp);}
 console.log('Hybrid',hy);
 check(hy.updateMsPerFrame<4,`Game logic costs ${hy.updateMsPerFrame} ms per frame (budget 4 ms; a 109 fps frame is 9.2 ms)`);
 check(hy.draws<=80,`Draw calls stay at or below 80 (${hy.draws}; Perplexity's original uses 76)`);
});
}catch(error){results.failure=String(error);console.error(error);failed++;}
finally{
 results.summary={passed:results.checks.filter(c=>c.passed).length,failed:results.checks.filter(c=>!c.passed).length,total:results.checks.length};
 writeFileSync(dir+'results.json',JSON.stringify(results,null,2));await browser.close();
 console.log(`\n${results.summary.passed}/${results.summary.total} checks passed`);if(failed)process.exitCode=1;
}
