// Focused deterministic tests of the shipped save and service-worker functions.
// No browser is launched; this is not an integrated browser/device test.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
// the cache name the deployed offline helper uses (read from sw.js, so a version bump needs no test edit)
const SW_CACHE = /const CACHE = '([^']+)'/.exec(fs.readFileSync(path.join(__dirname,'../squish-cosmos-site/play/sw.js'),'utf8'))[1];
const html = fs.readFileSync(path.join(__dirname, '../squish-cosmos-site/play/index.html'), 'utf8');
const sw = fs.readFileSync(path.join(__dirname, '../squish-cosmos-site/play/sw.js'), 'utf8');
let checks = 0;
function check(name, fn) { fn(); checks++; }
function extract(name, kind = 'function') {
  const re = kind === 'const' ? new RegExp('const ' + name + '\\s*=') : new RegExp('(?:async )?function ' + name + '\\(');
  const hit = re.exec(html); assert(hit, name + ' exists');
  const end = kind === 'const' ? ';' : '}';
  for (let i = html.indexOf(end, hit.index); i !== -1; i = html.indexOf(end, i + 1)) {
    const source = html.slice(hit.index, i + 1);
    try { new vm.Script(source); return source; } catch (_) {}
  }
  throw new Error('Cannot extract ' + name);
}
function dataExtensions(){
 let code='';
 for(const hit of html.matchAll(/^(?:Object\.assign\((?:EGGS|LOCS)|(?:CR|ELEMENTS|MODS|FITS)\.push)\s*[,\(]/gm)){
  for(let end=html.indexOf(';',hit.index);end>=0;end=html.indexOf(';',end+1)){
   const part=html.slice(hit.index,end+1);try{new vm.Script(part);code+=part+'\n';break;}catch(_){}
  }
 }
 return code;
}
const constants = ['EGGS','CR','ELEMENTS','MODS','LOCS','NEEDS','MUSIC_TRACKS','FITS','LUMS'].map(n => extract(n, 'const')).join('\n')+'\n'+dataExtensions();
const declarations = constants + `
const ALLC=Object.fromEntries([...CR,...ELEMENTS].map(x=>[x.id,x]));
const ELK=Object.fromEntries(ELEMENTS.map(x=>[x.k,x]));
const MODK=Object.fromEntries(MODS.map(x=>[x.id,x]));
const FITK=Object.fromEntries(FITS.map(x=>[x.id,x]));
const LUMK=Object.fromEntries(LUMS.map(x=>[x.id,x]));
const SAVE_MAX_CHARS=2000000,SAVE_MAX_PETS=2000;
` + ['defaultState','LOCS_OK','mergeState','validateSave','decodeSave','restoreState','encodeSaveFile','loadSaveFile','downloadSaveFile','pinHash','attemptPin','migrate'].map(n=>extract(n)).join('\n') + `
const PIN_ATTEMPTS=new Map(); let S=defaultState();
globalThis.api={defaultState,mergeState,validateSave,decodeSave,restoreState,encodeSaveFile,loadSaveFile,downloadSaveFile,pinHash,attemptPin,migrate,
 get S(){return S},set S(v){S=v},ALLC,EGGS,FITS,MODS,LUMS,MUSIC_TRACKS};`;
const raw = x => Buffer.from(JSON.stringify(x),'utf8').toString('base64');
const clone = x => JSON.parse(JSON.stringify(x));
let now = 1700000000000, saves=0, marked=0, clicked=0, selected='', blob;
const store = new Map(), notices=[];
const date = class extends Date { static now(){return now;} };
const input = { value:'' };
const context = vm.createContext({
  btoa, atob, escape, unescape, Blob, Date:date, navigator:{},
  URL:{createObjectURL:b=>{blob=b;return 'blob:test';},revokeObjectURL:()=>{}},
  localStorage:{getItem:k=>store.get(k)||null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
  document:{getElementById:()=>input,createElement:()=>({click(){clicked++;selected=this.download;},remove(){}}),body:{appendChild(){}}},
  setTimeout:()=>0, toast:x=>notices.push(x), bkMark:()=>marked++, save:()=>saves++, gateMigrate:()=>{},activePet:()=>null,
  readRec:()=>({pin:context.api.pinHash('1234')})
});
vm.runInContext(declarations, context);
const a = context.api;
check('All inline game scripts parse',()=>{for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))new vm.Script(m[1]);new vm.Script(sw);});
check('Default state round trip',()=>assert.deepEqual(clone(a.decodeSave(a.encodeSaveFile(a.defaultState()))),clone(a.defaultState())));
const full=clone(a.defaultState());
const petId=Object.values(a.ALLC).find(x=>x.egg).id,fit=a.FITS[0];
Object.assign(full,{onboarded:true,name:'Zoë 🌙 <Captain>',crew:{dad:'José',mom:'Māma',bro:'弟'},pets:[{u:1,id:petId,age:5,xp:200,nova:2,sh:true,nm:'友達 <3',needs:['hungry'],fit:{[fit.slot]:fit.id}}],active:1,nu:2,
 cr:{[petId]:{n:1,s:1,showShiny:true}},learn:{'lesson-1':{s:'learned',at:now,w:2,lab:1,last:'pass',first:'n'}},lum:{[a.LUMS[0].id]:now},fits:{[fit.id]:1},
 mods:[a.MODS[0].id,null,null,null,null,null,null,null,null],bossKeep:{'1':true},q:{'q-1':{b:5,r:2,w:1}},xq:{'x-1':{r:1,w:0}},att:['attempt-1'],pendEgg:{egg:Object.keys(a.EGGS)[0],free:true,score:5},rev:1,gen:0,w:'window:1',bk:now,bkNag:now,pin:a.pinHash('1234'),lastDaily:'2026-10-25'});
full.set.track=Object.keys(a.MUSIC_TRACKS)[0];full.set.lpAuto=false;
check('Populated progress and Unicode labels round trip exactly',()=>assert.deepEqual(clone(a.decodeSave(a.encodeSaveFile(full))),full));
for(const pin of ['x','hnot-a-real-pin',a.pinHash('1234'),''])check('Imported lock metadata is never applied: '+pin,()=>{
 const original={...clone(full),pin},before=JSON.stringify(original),restored=a.restoreState(original);
 assert.equal(restored.pin,'');assert.equal(JSON.stringify(original),before);assert.deepEqual(clone(restored.pets),original.pets);
});
check('Settings and onboarding both use the canonical unlocked restore',()=>{for(const action of ['import','obrestorego']){
 const start=html.indexOf("case '"+action+"':"),body=html.slice(start,html.indexOf('\n  case ',start+1));assert.match(body,/S=restoreState\(p\)/);
}});
// Run the actual renderer with counted graphics calls: a full collection must
// never expand to one SVG subtree per stored pet. Also verify every pet remains reachable.
const renderContext=vm.createContext({S:clone(full),ALLC:a.ALLC,RAR:Object.fromEntries(Object.values(a.ALLC).map(c=>[c.rar,{col:'#fff'}])),AGES:['0','1','2','3','4','5'],
 activePet:()=>null,petSq:()=>{renderContext.petCalls++;return '<svg></svg>';},squish:()=>{renderContext.novaCalls++;return '<svg></svg>';},esc:String,petName:p=>p.id,cName:c=>c.name,petCalls:0,novaCalls:0});
vm.runInContext('let petPage=0,novaPage=0;const PET_PAGE_SIZE=24,NOVA_PAGE_SIZE=8;\n'+['collectionPage','collectionPager','vPets'].map(n=>extract(n)).join('\n')+'\nglobalThis.render=vPets;globalThis.page=collectionPage;globalThis.setPages=(p,n)=>{petPage=p;novaPage=n;};',renderContext);
const many=Array.from({length:2000},(_,i)=>({...clone(full.pets[0]),u:i+1}));
check('Maximum collection is accepted and stays intact',()=>{const s={...clone(full),pets:many,nu:2001,active:1,migrated:true};assert.equal(a.restoreState(s).pets.length,2000);renderContext.S=s;});
check('Maximum collection renders only 24 pet cards',()=>{renderContext.petCalls=0;const markup=renderContext.render();assert.equal(renderContext.petCalls,24);assert.equal((markup.match(/data-act="petinfo"/g)||[]).length,24);assert.match(markup,/Page 1 of 84/);});
check('Pagination exposes all 2000 pets exactly once',()=>{const ids=[];for(let p=0;p<84;p++)ids.push(...renderContext.page(many,p,24).items.map(x=>x.u));assert.equal(ids.length,2000);assert.equal(new Set(ids).size,2000);});
for(const n of [-5,Infinity,NaN,99999])check('Page bounds '+n,()=>{const p=renderContext.page(many,n,24);assert(p.page>=0&&p.page<84);assert(p.items.length<=24);});
check('Last page retains its final eight pets',()=>{renderContext.setPages(83,0);renderContext.petCalls=0;const markup=renderContext.render();assert.equal(renderContext.petCalls,8);assert.match(markup,/Page 84 of 84/);});
check('Nova lab renders at most eight groups without removing pets',()=>{const ids=Object.values(a.ALLC).filter(c=>c.egg).map(c=>c.id);renderContext.S.pets=many.map((p,i)=>({...p,id:ids[i%ids.length],nova:0}));renderContext.setPages(0,0);renderContext.novaCalls=0;renderContext.render();assert.equal(renderContext.novaCalls,8);assert.equal(renderContext.S.pets.length,2000);});
for(const [label,change] of [
 ['pet XP HTML',s=>s.pets[0].xp='<img src=x onerror=alert(1)>'],['pet ID HTML',s=>s.pets[0].id='"><svg onload=alert(1)>'],
 ['volume HTML',s=>s.set.vol='0" oninput="alert(1)'],['sound HTML',s=>s.set.sound='<svg>'],['explorer HTML',s=>s.set.explorer='<svg>'],['sensitivity HTML',s=>s.set.ar.sens='1" oninput="alert(1)'],
 ['element HTML',s=>s.el.H='<img>'],['creature count HTML',s=>s.cr[petId].n='<img>'],['stats HTML',s=>s.stats.rounds='<img>'],
 ['negative count',s=>s.cr[petId].n=-1],['fractional count',s=>s.cr[petId].n=1.5],['string count',s=>s.cr[petId].n='10'],
 ['unknown top-level',s=>s.unexpected=1],['unknown nested field',s=>s.set.unexpected=true],['prototype key',s=>s.cr=JSON.parse('{"__proto__":{"n":1}}')],
 ['constructor key',s=>s.learn=JSON.parse('{"constructor":{}}')],['array instead of settings',s=>s.set=[]],['bad version',s=>s.v=2],
 ['duplicate pet identity',s=>s.pets.push(clone(s.pets[0]))],['missing pet identity',s=>delete s.pets[0].u],['unknown active pet',s=>s.active=99],['invalid next identity',s=>s.nu=1],
 ['unknown creature',s=>s.pets[0].id='not-a-creature'],['invalid need',s=>s.pets[0].needs=['not-a-need']],['invalid date',s=>s.lastDaily='<img>'],
 ['too many pets',s=>s.pets=Array(2001).fill(s.pets[0])],['deep unrecognized tree',s=>s.set.ar.extra={nested:{data:1}}]
])check('Reject '+label,()=>{const s=clone(full);change(s);assert.equal(a.decodeSave(raw(s)),null);});
check('Malformed and oversized portable input rejected',()=>{for(const x of ['%%%',raw({}),raw(null),'A'.repeat(2000001)])assert.equal(a.decodeSave(x),null);});
for(const count of [1000000000,-1,0.1,'5'])check('Migration rejects unsafe legacy count '+count,()=>{
  const s=clone(a.defaultState());s.migrated=false;s.cr[petId]={n:count,s:0};a.S=s;const before=JSON.stringify(s);saves=0;a.migrate();assert.equal(JSON.stringify(a.S),before);assert.equal(saves,0);assert.equal(a.decodeSave(raw(s)),null);
});
check('Legacy aggregate budget enforced before mutation',()=>{const s=clone(a.defaultState());s.migrated=false;s.cr[petId]={n:2001,s:0};a.S=s;saves=0;a.migrate();assert.equal(a.S.pets.length,0);assert.equal(saves,0);assert.equal(a.decodeSave(raw(s)),null);});
check('Valid legacy collection migrates with shiny count',()=>{const s=clone(a.defaultState());s.migrated=false;s.cr[petId]={n:3,s:1};assert(a.decodeSave(raw(s)));a.S=s;a.migrate();assert.equal(a.S.pets.length,3);assert.equal(a.S.pets.filter(x=>x.sh).length,1);assert.equal(a.S.migrated,true);});
async function main(){
  a.S=clone(full);a.downloadSaveFile();assert.equal(clicked,1);assert.equal(marked,1);assert.match(selected,/^Squish-Cosmos-save-\d{4}-\d{2}-\d{2}\.txt$/);assert.deepEqual(clone(a.decodeSave(await blob.text())),full);checks++;
  const prior=JSON.stringify(a.S);saves=0;input.value='';await a.loadSaveFile(blob,'loadcode');assert(a.decodeSave(input.value));assert.equal(saves,0);assert.equal(JSON.stringify(a.S),prior);checks++;
  input.value='unchanged';await a.loadSaveFile({size:3,text:async()=>'bad'},'loadcode');assert.equal(input.value,'unchanged');checks++;
  let reads=0;await a.loadSaveFile({size:2000001,text:async()=>{reads++;return'';}},'loadcode');assert.equal(reads,0);checks++;
  for(const action of ['import','obrestorego']){const start=html.indexOf("case '"+action+"':");const body=html.slice(start,html.indexOf('\n  case ',start+1));assert(body.indexOf('decodeSave(raw)')<body.indexOf('PID=newPid()'));assert.match(body,/PID=newPid\(\)/);assert.match(body,/save\('create'\)/);checks++;}
  for(const delay of [1,2,4,8,60,120,240,300]){const r=await a.attemptPin('playerA','0000');assert.equal(r.ok,false);assert.equal(r.wait,delay);const blocked=await a.attemptPin('playerA','1234');assert.equal(blocked.ok,false);now+=delay*1000;checks++;}
  assert.equal((await a.attemptPin('playerA','1234')).ok,true);assert.equal(store.has('sqc2.pinThrottle.playerA'),false);checks++;
  await a.attemptPin('playerA','0000');vm.runInContext('PIN_ATTEMPTS.clear()',context);assert.equal((await a.attemptPin('playerA','1234')).ok,false);assert.equal((await a.attemptPin('playerB','1234')).ok,true);now+=1000;assert.equal((await a.attemptPin('playerA','1234')).ok,true);checks++;
  await serviceWorkerTests();
  await recoveryTests();
  console.log(JSON.stringify({status:'PASS',checks,scope:'Actual save/PIN/migration/service-worker functions in Node VM; no browser or device testing'}));
}
async function serviceWorkerTests(){
 const handlers={},puts=[],opened=[];let response;
 const cache={put:async(k,v)=>puts.push([k,v]),match:async()=>new Response('saved HTML',{headers:{'Content-Type':'text/html'}})};
 const ctx=vm.createContext({URL,Response,Headers,location:{origin:'https://game.example'},self:{registration:{scope:'https://game.example/play/'},addEventListener:(n,f)=>handlers[n]=f},
 caches:{open:async n=>{opened.push(n);return cache;},match:async()=>undefined},fetch:async()=>{if(response instanceof Error)throw response;return response;},setTimeout:()=>0,clearTimeout:()=>{}});
 vm.runInContext(sw,ctx);
 const req={method:'GET',mode:'navigate',url:'https://game.example/play/'};
 response=new Response('complete HTML',{headers:{'Content-Type':'text/html; charset=utf-8','Content-Security-Policy':"default-src 'self'",'Content-Encoding':'gzip','Content-Length':'999'}});
 ctx.req=req;const good=await vm.runInContext('fetchWholePage(req)',ctx);assert.equal(await good.text(),'complete HTML');assert.equal(puts[0][0],'./');assert.equal(good.headers.get('Content-Security-Policy'),"default-src 'self'");assert.equal(good.headers.has('Content-Encoding'),false);assert.equal(good.headers.has('Content-Length'),false);checks++;
 for(const mime of ['application/javascript','image/png','text/plain']){puts.length=0;response=new Response('wrong',{headers:{'Content-Type':mime}});await assert.rejects(vm.runInContext('fetchWholePage(req)',ctx));assert.equal(puts.length,0);checks++;}
 puts.length=0;response=new Response('redirected',{headers:{'Content-Type':'text/html'}});Object.defineProperty(response,'url',{value:'https://other.example/page'});await assert.rejects(vm.runInContext('fetchWholePage(req)',ctx));assert.equal(puts.length,0);checks++;
 response=new Error('offline');let result;handlers.fetch({request:req,respondWith:p=>result=p,waitUntil:()=>{}});assert.equal(await (await result).text(),'saved HTML');assert(opened.every(x=>x===SW_CACHE));checks++;
 puts.length=0;response=new Response('javascript',{headers:{'Content-Type':'application/javascript'}});handlers.fetch({request:{...req,url:'https://game.example/play/three.min.js'},respondWith:p=>result=p,waitUntil:()=>{}});await result;await new Promise(r=>setImmediate(r));assert(puts.every(x=>x[0]!=='./'));checks++;
 result=null;handlers.fetch({request:{...req,url:'https://external.example/'},respondWith:p=>result=p,waitUntil:()=>{}});assert.equal(result,null);checks++;
 await installTests();
}
async function installTests(){
 const root='https://game.example/play/',handlers={},saved=new Map(),calls=[];let bad='',fault='',skips=0;
 const types={'./':'text/html','./three.min.js':'application/javascript','./manifest.webmanifest':'application/manifest+json','./icon-180.png':'image/png','./icon-192.png':'image/png','./icon-512.png':'image/png'};
 const cache={put:async(k,v)=>saved.set(k,v),match:async k=>saved.get(k)?.clone()};
 const ctx=vm.createContext({URL,Response,Headers,setTimeout,clearTimeout,self:{registration:{scope:root},addEventListener:(n,f)=>handlers[n]=f,skipWaiting:()=>{skips++;}},
 caches:{open:async n=>{assert.equal(n,SW_CACHE);return cache;},match:()=>{throw Error('Global cache access');}},
 fetch:async(req,options)=>{const url=typeof req==='string'?req:req.url,key='./'+url.slice(root.length);calls.push([url,options]);assert.equal(options.redirect,'error');
  const res=new Response('complete '+key,{headers:{'Content-Type':key===bad&&fault==='mime'?'text/plain':types[key]}});
  Object.defineProperty(res,'url',{value:key===bad&&fault==='origin'?'https://attacker.example/asset':key===bad&&fault==='path'?root+'unrelated.html':url});
  if(key===bad&&fault==='redirect')Object.defineProperty(res,'redirected',{value:true});
  if(key===bad&&fault==='body')res.arrayBuffer=async()=>{throw Error('Truncated body');};
  return res;
 }});vm.runInContext(sw,ctx);
 const install=()=>{let p;handlers.install({waitUntil:v=>p=v});return p;};
 await install();assert.equal(saved.size,6);assert.equal(skips,1);assert.equal(calls.length,6);checks++;
 for(const key of ['./','./three.min.js'])for(const issue of ['origin','path','redirect','mime','body']){
  saved.clear();bad=key;fault=issue;await assert.rejects(install());assert.equal(saved.size,0);assert.equal(skips,1);checks++;
 }
 bad='';fault='';saved.clear();let result;
 const req={method:'GET',url:root+'three.min.js'};handlers.fetch({request:req,respondWith:p=>result=p});assert.equal(await(await result).text(),'complete ./three.min.js');assert.equal(saved.size,1);checks++;
 const before=calls.length;handlers.fetch({request:req,respondWith:p=>result=p});await result;assert.equal(calls.length,before);checks++;
 for(const url of [root+'unrelated.js',root+'three.min.js?new=1','https://external.example/three.min.js']){result=null;handlers.fetch({request:{method:'GET',url},respondWith:p=>result=p});assert.equal(result,null);checks++;}
 saved.clear();bad='./three.min.js';fault='origin';handlers.fetch({request:req,respondWith:p=>result=p});await assert.rejects(result);assert.equal(saved.size,0);checks++;
}
async function recoveryTests(){
 const disk=new Map(),messages=[];let overlay='',serial=0,delay=null;
 const ctx=vm.createContext({btoa,atob,escape,unescape,Date,navigator:{},
  localStorage:{getItem:k=>disk.get(k)||null,setItem:(k,v)=>disk.set(k,String(v)),removeItem:k=>disk.delete(k)},
  readRec:id=>JSON.parse(disk.get('sqc2.p.'+id)||'null'),newPid:()=> 'clone'+(++serial),pinPrompt:id=>{overlay='PIN required: '+id;},
  atomic:async fn=>{if(delay)await delay;return fn();},render:()=>{},toast:m=>messages.push(m),closeOv:()=>{overlay='';},openOv:s=>{overlay=s;},esc:s=>String(s).replaceAll('<','&lt;')});
 vm.runInContext(declarations+`\nlet PID=null,RECMEM=null,REC_DELETE=null;const RKEY='sqc2.reg',TAB='test',LEGACY_PKEY='squishCosmos.players';const reck=id=>'sqc2.rec.'+id,pk2=id=>'sqc2.p.'+id,legacyKey=id=>'squishCosmos.player.'+id;\n`+
  ['reg','recoveryOwner','recList','findRecovery','recCode','showRecCode','cloneRecovery','requestRecoveryDelete','confirmRecoveryDelete','legacyNewer','legacyResolve','selectPlayer','loadStored'].map(n=>extract(n)).join('\n')+
  `\nObject.assign(api,{reg,recoveryOwner,recList,findRecovery,showRecCode,cloneRecovery,requestRecoveryDelete,confirmRecoveryDelete,legacyNewer,legacyResolve,selectPlayer,loadStored,setPID:id=>PID=id,setMem:c=>RECMEM=c,getMem:()=>RECMEM});`,ctx);
 const x=ctx.api,A={...clone(full),name:'A',pin:a.pinHash('1234')},B={...clone(full),name:'B',pin:a.pinHash('5678')};
 const ca={id:'A',name:'A',t:1,json:JSON.stringify(A)},cb={id:'B',name:'B',t:2,json:JSON.stringify(B)};
 const reset=()=>{disk.clear();disk.set('sqc2.reg',JSON.stringify({v:2,players:[{id:'A',name:'A',lock:true},{id:'B',name:'B',lock:true}],dead:{},legacy:{seen:{A:0,B:0}}}));disk.set('sqc2.p.A',JSON.stringify(A));disk.set('sqc2.p.B',JSON.stringify(B));disk.set('sqc2.rec.A',JSON.stringify([ca]));disk.set('sqc2.rec.B',JSON.stringify([cb]));disk.set('squishCosmos.player.A',JSON.stringify(A));disk.set('squishCosmos.player.B',JSON.stringify(B));x.setPID('A');x.S=clone(A);x.setMem(cb);overlay='';};reset();
 assert.deepEqual(clone(x.recList()).map(c=>c.id),['A']);checks++;
 for(const [key,n] of [['sqc2.rec.B',0],['sqc2.reg',0],['',0],['sqc2.rec.A',-1],['sqc2.rec.A',0.5]]){assert.equal(x.findRecovery(key,n),null);const before=JSON.stringify([...disk]);await x.cloneRecovery(key,n);x.requestRecoveryDelete(key,n);await x.confirmRecoveryDelete();assert.equal(JSON.stringify([...disk]),before);checks++;}
 x.showRecCode({...cb,key:'sqc2.rec.B',n:0},false);assert.equal(overlay,'');checks++;
 x.showRecCode(x.recList()[0],false);assert.match(overlay,/Save Code of A/);checks++;
 x.setPID('B');x.S=clone(B);assert.equal(x.recList().length,2);assert(x.recList().every(c=>c.id==='B'));checks++;
 x.setPID(null);assert.equal(x.recList().length,0);assert.equal(x.legacyNewer().length,0);checks++;
 reset();x.S.pin='different';assert.equal(x.recList().length,0);assert.equal(x.legacyNewer().length,0);checks++;
 reset();await x.cloneRecovery('sqc2.rec.A',0);assert.equal(x.reg().players.length,3);assert.equal(JSON.parse(disk.get('sqc2.p.clone1')).pin,A.pin);assert.equal(disk.get('sqc2.rec.B'),JSON.stringify([cb]));checks++;
 reset();x.requestRecoveryDelete('sqc2.rec.A',0);assert(disk.has('sqc2.rec.A'));assert.match(overlay,/Delete this unsaved copy/);await x.confirmRecoveryDelete();assert(!disk.has('sqc2.rec.A'));assert(disk.has('sqc2.rec.B'));checks++;
 reset();x.requestRecoveryDelete('sqc2.rec.A',0);disk.set('sqc2.rec.A',JSON.stringify([{...ca,t:99}]));await x.confirmRecoveryDelete();assert(disk.has('sqc2.rec.A'));checks++;
 reset();x.requestRecoveryDelete('sqc2.rec.A',0);x.setPID('B');x.S=clone(B);await x.confirmRecoveryDelete();assert(disk.has('sqc2.rec.A'));checks++;
 reset();x.setMem(ca);x.requestRecoveryDelete('',0);await x.confirmRecoveryDelete();assert.equal(x.getMem(),null);assert(disk.has('sqc2.rec.A'));checks++;
 reset();assert.deepEqual(clone(x.legacyNewer()).map(c=>c.id),['A']);await x.legacyResolve(false);assert.equal(x.reg().legacy.seen.A,A.rev);assert.equal(x.reg().legacy.seen.B,0);checks++;
 reset();await x.legacyResolve(true);assert.equal(x.reg().players.length,3);assert.equal(x.reg().legacy.seen.B,0);checks++;
 reset();disk.set('squishCosmos.player.A',JSON.stringify({...A,pin:B.pin}));assert.equal(x.legacyNewer().length,0);checks++;
 reset();let release;delay=new Promise(r=>release=r);const before=JSON.stringify([...disk]);const cloning=x.cloneRecovery('sqc2.rec.A',0),legacy=x.legacyResolve(false);x.setPID('B');x.S=clone(B);release();await Promise.all([cloning,legacy]);delay=null;assert.equal(JSON.stringify([...disk]),before);checks++;
 reset();disk.set('sqc2.rec.A',JSON.stringify([{...ca,key:'sqc2.rec.B',n:99},cb]));assert.equal(x.recList().length,1);assert.equal(x.recList()[0].key,'sqc2.rec.A');assert.equal(x.recList()[0].n,0);checks++;
 reset();x.setPID('B');x.S=clone(B);x.selectPlayer('A');assert.equal(overlay,'PIN required: A');assert.equal(x.S.name,'B');checks++;
 overlay='';x.selectPlayer('A',B.pin);assert.equal(overlay,'PIN required: A');assert.equal(x.S.name,'B');checks++;
 reset();disk.set('sqc2.p.A',JSON.stringify({...A,pin:B.pin}));x.loadStored(true);assert.equal(overlay,'PIN required: A');assert.equal(x.S.pin,A.pin);checks++;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
