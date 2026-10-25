// Focused deterministic tests of the shipped save and service-worker functions.
// No browser is launched; this is not an integrated browser/device test.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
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
` + ['defaultState','LOCS_OK','mergeState','validateSave','decodeSave','encodeSaveFile','loadSaveFile','downloadSaveFile','pinHash','attemptPin','migrate'].map(n=>extract(n)).join('\n') + `
const PIN_ATTEMPTS=new Map(); let S=defaultState();
globalThis.api={defaultState,mergeState,validateSave,decodeSave,encodeSaveFile,loadSaveFile,downloadSaveFile,pinHash,attemptPin,migrate,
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
 response=new Error('offline');let result;handlers.fetch({request:req,respondWith:p=>result=p,waitUntil:()=>{}});assert.equal(await (await result).text(),'saved HTML');assert(opened.every(x=>x==='squish-cosmos-v7-security-2'));checks++;
 puts.length=0;response=new Response('javascript',{headers:{'Content-Type':'application/javascript'}});handlers.fetch({request:{...req,url:'https://game.example/play/three.min.js'},respondWith:p=>result=p,waitUntil:()=>{}});await result;await new Promise(r=>setImmediate(r));assert(puts.every(x=>x[0]!=='./'));checks++;
 result=null;handlers.fetch({request:{...req,url:'https://external.example/'},respondWith:p=>result=p,waitUntil:()=>{}});assert.equal(result,null);checks++;
}
main().catch(e=>{console.error(e);process.exitCode=1;});
