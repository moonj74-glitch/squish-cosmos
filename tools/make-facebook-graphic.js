const { chromium } = (()=>{try{return require('playwright')}catch(e){return require('/opt/npm-tools/node_modules/playwright')}})();
const URL='file://'+require('path').resolve(__dirname,'../squish-cosmos-site/play/index.html')+'#sctest';const OUT=process.argv[2];
(async()=>{const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 // 1. fresh arena shot
 let pg=await (await b.newContext({viewport:{width:960,height:600},deviceScaleFactor:1.5})).newPage();
 await pg.goto(URL);await pg.waitForTimeout(500);await pg.fill('#ob-name','Captain');await pg.click('[data-act=onboardgo]');await pg.waitForTimeout(300);await pg.evaluate(()=>{__sc.S.set.explorer=true;});
 await pg.click('#tabs [data-tab=missions]');await pg.click('[data-act=boss][data-o="8"]');await pg.click('[data-act=bossgo]');await pg.waitForFunction(()=>__sc.AR&&__sc.AR.pause===null,null,{timeout:60000});
 await pg.evaluate(()=>{const a=__sc.AR;a.pause='test';a.boss.x=-2;a.boss.z=-6;a.boss.st='tele';a.boss.tx=1.5;a.boss.tz=9;a.p.x=2.5;a.p.z=12;a.p.yaw=0.28;a.p.pitch=0.2;
   ['arCap','arObj'].forEach(i=>document.getElementById(i).classList.remove('show'));document.querySelector('.ar-help').style.display='none';
   const T=a.T;for(let i=0;i<3;i++){const m=new T.Mesh(new T.SphereGeometry(.26,10,8),new T.MeshBasicMaterial({color:0xffd76a}));m.position.set(1.4-i*.9,2.2+i*.35,6-i*3.2);a.scene.add(m);}});
 await pg.waitForTimeout(900);const shot=(await pg.screenshot()).toString('base64');await pg.close();
 // 2. compose the poster with the game's own art
 pg=await (await b.newContext({viewport:{width:1080,height:1080},deviceScaleFactor:2})).newPage();await pg.goto(URL);await pg.waitForTimeout(600);
 await pg.evaluate((shot)=>{const s=__sc.squish,C=__sc.ALLC;const pet=(id,sz,cls)=>`<div class="pet ${cls||''}">${s(C[id],{size:sz})}</div>`;
  const host=document.createElement('div');host.innerHTML=`<div id="P">
   <div class="glow g1"></div><div class="glow g2"></div>
   <header><div class="kick">FREE SPACE GAME · PLAYS IN YOUR BROWSER</div><h1>Squish <span>Cosmos</span></h1>
   <p class="tag">Hatch cosmic pets. Learn real astrophysics.<br>Beat the bosses in 3D.</p></header>
   <div class="shot"><img src="data:image/png;base64,${shot}"><div class="badge">NEW · 3D boss battles</div></div>
   ${pet('cuddlefox',190,'p1')}${pet('blackhole',150,'p2')}${pet('bigbangbaby',150,'p3')}${pet('emc2',130,'p4')}${pet('rainbow',112,'p5')}
   <ul class="feat"><li><b>99</b> squishy space pets</li><li><b>24</b> animated lessons</li><li>Real scientists' cards</li></ul>
   <div class="cta"><div class="ctab">Play free → squishcosmos.netlify.app</div></div>
   <footer>Made by Jason Moon for his favorite future astrophysicist · Ages 12+</footer></div>`;document.body.appendChild(host.firstElementChild);document.getElementById('overlay').hidden=true;
  const st=document.createElement('style');st.textContent=`html,body{margin:0;background:#0d0826}#stars{display:none}
  #P{position:fixed;left:0;top:0;z-index:9999;width:1080px;height:1080px;overflow:hidden;background:radial-gradient(120% 90% at 50% 0%,#3a2380 0%,#1b1150 45%,#0d0826 100%);font-family:var(--f-display);color:#f7f2ff}
  #P::before{content:"";position:absolute;inset:0;background-image:radial-gradient(2px 2px at 8% 12%,#fff,transparent),radial-gradient(1.5px 1.5px at 22% 30%,#ffd6f0,transparent),radial-gradient(2px 2px at 85% 10%,#fff,transparent),radial-gradient(1.5px 1.5px at 92% 38%,#cfe8ff,transparent),radial-gradient(1.5px 1.5px at 60% 6%,#fff,transparent),radial-gradient(2px 2px at 4% 62%,#fff,transparent),radial-gradient(1.5px 1.5px at 96% 70%,#fff,transparent),radial-gradient(1.5px 1.5px at 40% 96%,#fff,transparent),radial-gradient(2px 2px at 75% 92%,#ffd6f0,transparent);opacity:.9}
  .glow{position:absolute;border-radius:50%;filter:blur(60px);opacity:.55}.g1{width:420px;height:420px;background:#ff8fc8;left:-120px;top:520px}.g2{width:380px;height:380px;background:#82c9ff;right:-110px;top:180px}
  header{position:absolute;top:56px;left:0;right:0;text-align:center}
  .kick{font:800 22px/1 var(--f-display);letter-spacing:.18em;color:#78f0c6}
  #P h1{margin:12px 0 0;font:800 118px/1 var(--f-display);letter-spacing:-.01em;text-shadow:0 6px 0 #2a1866,0 0 40px rgba(255,143,200,.35)}#P h1 span{color:#ff8fc8}
  #P .tag{margin:14px 0 0;font:700 34px/1.25 var(--f-display);color:#fff6c8}
  .shot{position:absolute;left:150px;top:392px;width:780px;height:470px;border-radius:30px;overflow:hidden;border:5px solid #ffd76a;box-shadow:0 18px 50px rgba(0,0,0,.55),0 0 0 10px rgba(255,215,106,.15);transform:rotate(-2deg)}
  .shot img{width:100%;height:100%;object-fit:cover;object-position:50% 35%}
  .badge{position:absolute;left:22px;top:20px;background:#ff8fc8;color:#2b0a2b;font:800 24px/1 var(--f-display);padding:12px 18px;border-radius:999px;box-shadow:0 4px 0 #c9508f}
  .pet{position:absolute;filter:drop-shadow(0 10px 16px rgba(0,0,0,.45))}
  .p1{right:40px;top:700px}.p2{left:26px;top:360px}.p3{right:30px;top:330px}.p4{left:56px;top:740px}.p5{left:34px;top:36px}
  .feat{position:absolute;left:0;right:0;top:886px;margin:0;padding:0;list-style:none;display:flex;justify-content:center;gap:16px}
  .feat li{background:rgba(19,12,48,.85);border:3px solid #5b4bb0;border-radius:999px;padding:10px 20px;font:700 26px/1 var(--f-display);color:#f7f2ff}.feat b{color:#ffd76a}
  .cta{position:absolute;left:0;right:0;top:952px;text-align:center}.ctab{display:inline-block;background:#78f0c6;color:#06291f;font:800 36px/1 var(--f-display);padding:18px 34px;border-radius:22px;box-shadow:0 7px 0 #2fa881}
  footer{position:absolute;left:0;right:0;bottom:14px;text-align:center;font:700 20px/1 var(--f-display);color:#bfb3e8}`;document.head.appendChild(st);},shot);
 await pg.evaluate(()=>document.fonts.ready);await pg.waitForTimeout(800);
 await pg.locator('#P').screenshot({path:OUT});await b.close();console.log('saved');})();
