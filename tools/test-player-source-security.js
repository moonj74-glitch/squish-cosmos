'use strict';
// Execute the shipped functions with in-memory storage/DOM boundaries. Real focus
// behavior is checked separately in a browser; these are not device tests.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {safeSourceURL,validateSourceURLs}=require('./source-url');
const html=fs.readFileSync(path.join(__dirname,'../squish-cosmos-site/play/index.html'),'utf8');
const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'v7-content.json'),'utf8'));
let checks=0;const check=fn=>{fn();checks++;};
function extract(name){const hit=new RegExp('(?:async )?function '+name+'\\(').exec(html);assert(hit,name);for(let i=html.indexOf('}',hit.index);i>=0;i=html.indexOf('}',i+1)){const s=html.slice(hit.index,i+1);try{new vm.Script(s);return s;}catch(_){}}throw Error(name);}
check(()=>assert.equal(extract('safeSourceURL'),safeSourceURL.toString()));
const runtime=vm.createContext({URL,esc:s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),SRCTAG:{}});
vm.runInContext(extract('safeSourceURL')+'\n'+extract('srcHTML')+'\nglobalThis.api={safeSourceURL,srcHTML};',runtime);
const bad=['javascript:alert(1)','JaVaScRiPt:alert(1)','data:text/html,<script>1</script>','vbscript:1','file:///C:/secret','http://example.org','//example.org','https://user:secret@example.org','https://user@example.org',' https://example.org','https://example.org/\nfoo','https://example.org/\tfoo','https://example.org/\u0000foo','https://example.org/\u007ffoo','https://example.org\\evil','https://','https:///evil',{},123];
const good=['https://science.nasa.gov/','https://example.org/path?q=a&b=c#part','HTTPS://example.org/source','https://example.org/%20word','https://example.org:443/path'];
for(const u of bad)check(()=>{assert.equal(safeSourceURL(u),null,String(u));assert.equal(runtime.api.safeSourceURL(u),null);assert.throws(()=>validateSourceURLs([{id:'lesson',sources:[{u}]}]));const out=runtime.api.srcHTML({sources:[{t:'Reference',u}]});assert(!out.includes('<a '));assert(!out.includes('<script>'));});
for(const u of good)check(()=>{assert.equal(safeSourceURL(u),u);assert.equal(runtime.api.safeSourceURL(u),u);validateSourceURLs([{id:'lesson',sources:[{u}]}]);assert(runtime.api.srcHTML({sources:[{t:'Reference',u}]}).includes('rel="noopener"'));});
check(()=>validateSourceURLs(fixture.lessons));
check(()=>validateSourceURLs([{id:'no-url',sources:['Text source',{t:'Text source'},{t:'No link',u:null},{t:'No link',u:''}]}]));
// The actual builder must reject each malformed source before a single write.
const builder=fs.readFileSync(path.join(__dirname,'build-v7-data.js'),'utf8');
for(const u of bad)check(()=>{let writes=0;const f=JSON.parse(JSON.stringify(fixture));f.lessons[0].sources=[{t:'Untrusted source',u}];const context=vm.createContext({__dirname,require:n=>n==='fs'?{readFileSync:p=>String(p).endsWith('v7-content.json')?JSON.stringify(f):html,writeFileSync:()=>writes++}:require(n),process:{argv:[]},console:{log(){}}});assert.throws(()=>vm.runInContext(builder,context));assert.equal(writes,0);});
const sourceNames=['suspendPlayer','switchPlayer','showPicker','allowedPlayerAction','selectPlayer','newPlayer'];
function session(){
 let resolve,saveCount=0,resetCount=0,notice='',safe=true,dirty=false,prompted=0,closed=0;
 const overlay={hidden:true,contains:t=>t===inside},inside={},outside={},pending=new Promise(r=>resolve=r);
 const c=vm.createContext({defaultState:()=>({name:'Captain',color:'lavender',onboarded:false}),resetRuntime:()=>resetCount++,render(){},save:()=>saveCount++,flushSaves:()=>pending,SAFE:()=>safe,isDirty:()=>dirty,toast:s=>notice=s,plist:()=>[],CAPTAIN_COLORS:{},ALLC:{},squish:()=>'',esc:String,openOv:()=>overlay.hidden=false,$:()=>overlay,readRec:()=>({name:'Locked',pin:'hverified',onboarded:true}),pinPrompt:()=>{prompted++;c.api.suspendPlayer();},mergeState:s=>({...s}),markClean(){},migrate(){},lumSync(){},closeOv:()=>closed++,refundEgg(){},dailyCheck(){},go(){},musicKick(){},bkNudge(){},onboard(){}});
 vm.runInContext('let PID="prior",PLAYER_GATE=false,SWITCHING=false,S={name:"Prior",dust:1076,pets:[1,2],pin:"hverified"};const PAUSED={},LISTED=new Set();\n'+sourceNames.map(extract).join('\n')+'\nglobalThis.api={suspendPlayer,switchPlayer,showPicker,allowedPlayerAction,selectPlayer,newPlayer,get PID(){return PID},get S(){return S},get gate(){return PLAYER_GATE},get switching(){return SWITCHING},PAUSED,changeID(){PID="changed"}};',c);
 return {a:c.api,inside,outside,overlay,resolve,setSafe:v=>safe=v,setDirty:v=>dirty=v,get saveCount(){return saveCount},get resetCount(){return resetCount},get notice(){return notice},get prompted(){return prompted},get closed(){return closed}};
}
(async()=>{
 const s=session(),before=JSON.stringify(s.a.S),p=s.a.switchPlayer();
 check(()=>{assert.equal(s.a.PID,'prior');assert.equal(JSON.stringify(s.a.S),before);assert(s.a.switching);assert.equal(s.saveCount,1);assert(!s.a.allowedPlayerAction('downloadsave',s.outside));});
 await s.a.switchPlayer();check(()=>assert.equal(s.saveCount,1));
 s.resolve();await p;
 check(()=>{assert.equal(s.a.PID,null);assert.equal(s.a.S.name,'Captain');assert(!s.a.S.pin);assert(s.a.gate);assert.equal(s.resetCount,1);assert.equal(s.overlay.hidden,false);});
 const protectedActions=['downloadsave','makecode','copy','copyta','setpin','rmpin','delp','delyes','reset','resetyes','reccode','recplayer','recdel','recdeleteconfirm','close','tab'];
 for(const act of protectedActions)check(()=>{assert(!s.a.allowedPlayerAction(act,s.inside));assert(!s.a.allowedPlayerAction(act,s.outside));});
 for(const act of ['pickp','pinok','pickerback','newp'])check(()=>assert(s.a.allowedPlayerAction(act,s.inside)));
 check(()=>{s.a.selectPlayer('locked');assert.equal(s.a.PID,null);assert.equal(s.prompted,1);assert(s.a.gate);assert.equal(s.closed,0);});
 check(()=>{s.a.selectPlayer('locked','wrong');assert.equal(s.a.PID,null);assert.equal(s.closed,0);});
 check(()=>{s.a.selectPlayer('locked','hverified');assert.equal(s.a.PID,'locked');assert(!s.a.gate);assert.equal(s.a.S.name,'Locked');assert.equal(s.closed,1);});
 for(const failure of ['dirty','unsafe','conflict']){
  const f=session(),original=f.a.S;if(failure==='dirty')f.setDirty(true);if(failure==='unsafe')f.setSafe(false);if(failure==='conflict')f.a.PAUSED.prior=true;
  const p=f.a.switchPlayer();f.resolve();await p;
  check(()=>{assert.equal(f.a.PID,'prior');assert.equal(f.a.S,original);assert.equal(f.resetCount,0);assert(!f.a.gate);assert(!f.a.switching);assert.match(f.notice,/not saved/);});
 }
 const race=session(),r=race.a.switchPlayer();race.a.changeID();race.resolve();await r;check(()=>{assert.equal(race.a.PID,'changed');assert.equal(race.resetCount,0);});
 for(const dirty of [false,true]){const f=session(),original=f.a.S;f.setDirty(dirty);const pending=f.a.newPlayer();check(()=>assert.equal(f.a.S,original));f.resolve();await pending;check(()=>{assert.equal(f.a.PID,dirty?'prior':null);assert.equal(f.a.S===original,dirty);assert(!f.a.gate);});}
 const modal=session();modal.overlay.hidden=false;check(()=>{assert(!modal.a.allowedPlayerAction('downloadsave',modal.outside));assert(modal.a.allowedPlayerAction('downloadsave',modal.inside));});
 console.log('PASS '+checks+' player-boundary and source-URL checks (in memory; browser focus tested separately)');
})().catch(e=>{console.error(e);process.exitCode=1;});
