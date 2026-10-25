'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const safeJSON=require('./safe-inline-json'),{publicIPv4,approvedTarget,probeURL}=require('./public-source-probe');
let checks=0;const check=f=>{f();checks++;};
const payload='</ScRiPt><script>globalThis.injected=1</script>&>\u2028\u2029';
check(()=>{const s=safeJSON({a:payload,b:[payload]});assert(!/[<>&\u2028\u2029]/.test(s));assert.deepEqual(JSON.parse(s),{a:payload,b:[payload]});});
const game=fs.readFileSync(path.join(__dirname,'../squish-cosmos-site/play/index.html'),'utf8');
const fixture=JSON.parse(fs.readFileSync(path.join(__dirname,'v7-content.json'),'utf8'));
function poisoned(v){if(typeof v==='string')return v+payload;if(Array.isArray(v))return v.map(poisoned);if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,poisoned(x)]));return v;}
let built='';
const fakeFs={readFileSync(p){return String(p).endsWith('v7-content.json')?JSON.stringify(poisoned(fixture)):game;},writeFileSync(_p,s){built=s;}};
const buildContext=vm.createContext({__dirname,require:n=>n==='fs'?fakeFs:n==='./safe-inline-json'?safeJSON:require(n),process:{argv:[]},console:{log(){},error(){}}});
vm.runInContext(fs.readFileSync(path.join(__dirname,'build-v7-data.js'),'utf8')+'\nglobalThis.generated=data;',buildContext);
check(()=>assert.equal((built.match(/<script\b/gi)||[]).length,(game.match(/<script\b/gi)||[]).length));
const embedded=built.match(/const V7DATA=(.*);\n\/\* V7DATA:END \*\//)[1];
check(()=>assert(!/<\/script/i.test(embedded)));
check(()=>assert.deepEqual(JSON.parse(embedded),JSON.parse(JSON.stringify(buildContext.generated))));
check(()=>{for(const m of built.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))new vm.Script(m[1]);});
for(const address of ['0.0.0.0','10.0.0.1','127.0.0.1','100.64.0.1','100.127.255.254','169.254.169.254','172.16.0.1','172.31.255.255','192.0.0.8','192.0.2.4','192.168.1.1','192.88.99.1','198.18.0.1','198.51.100.1','203.0.113.5','224.0.0.1','255.255.255.255','::1','fc00::1','fe80::1','::ffff:127.0.0.1','2001:4860:4860::8888'])check(()=>assert.equal(publicIPv4(address),false,address));
check(()=>assert(publicIPv4('8.8.8.8')));
function extract(html,name,kind='function'){
 const hit=(kind==='const'?new RegExp('const '+name+'\\s*='):new RegExp('function '+name+'\\(')).exec(html);assert(hit,name);
 const end=kind==='const'?';':'}';for(let i=html.indexOf(end,hit.index);i>=0;i=html.indexOf(end,i+1)){const s=html.slice(hit.index,i+1);try{new vm.Script(s);return s;}catch(_){}}
 throw new Error('Cannot extract '+name);
}
for(const version of ['v6.1','v6.2']){
 const html=fs.readFileSync(path.join(__dirname,'fixtures',version+'-play-index.html'),'utf8');
 check(()=>{for(const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))new vm.Script(m[1]);});
 let code=['EGGS','CR','ELEMENTS','MODS','LOCS','NEEDS','MUSIC_TRACKS','FITS','LUMS'].map(n=>extract(html,n,'const')).join('\n');
 for(const hit of html.matchAll(/^(?:Object\.assign\((?:EGGS|LOCS)|(?:CR|ELEMENTS|MODS|FITS)\.push)\s*[,\(]/gm))for(let end=html.indexOf(';',hit.index);end>=0;end=html.indexOf(';',end+1)){const p=html.slice(hit.index,end+1);try{new vm.Script(p);code+='\n'+p;break;}catch(_){}}
 code+=`\nconst ALLC=Object.fromEntries([...CR,...ELEMENTS].map(x=>[x.id,x])),ELK=Object.fromEntries(ELEMENTS.map(x=>[x.k,x])),MODK=Object.fromEntries(MODS.map(x=>[x.id,x])),FITK=Object.fromEntries(FITS.map(x=>[x.id,x])),LUMK=Object.fromEntries(LUMS.map(x=>[x.id,x]));const SAVE_MAX_CHARS=2000000,SAVE_MAX_PETS=2000;`;
 code+=['defaultState','LOCS_OK','validateSave','decodeSave'].map(n=>extract(html,n)).join('\n');
 code+='\nglobalThis.api={defaultState,decodeSave};';const ctx=vm.createContext({atob,escape});vm.runInContext(code,ctx);
 const raw=s=>Buffer.from(JSON.stringify(s)).toString('base64'),fresh=ctx.api.defaultState();
 check(()=>assert.deepEqual(JSON.parse(JSON.stringify(ctx.api.decodeSave(raw(fresh)))),JSON.parse(JSON.stringify(fresh))));
 for(const bad of ['0" oninput="globalThis.injected=1','"><img src=x onerror=1>',{},-1,11])check(()=>{const p=JSON.parse(JSON.stringify(fresh));p.set.vol=bad;assert.equal(ctx.api.decodeSave(raw(p)),null);});
 check(()=>assert.match(html,/\$\{esc\(S\.set\.vol==null\?5:S\.set\.vol\)\}/));
}
async function main(){
 for(const u of ['http://public.example/','https://127.0.0.1/','https://[::1]/','https://user:pass@public.example/','https://public.example:8443/','https://localhost/','file:///etc/passwd']){await assert.rejects(approvedTarget(u,async()=>['8.8.8.8']));checks++;}
 for(const ips of [[],['10.0.0.1'],['8.8.8.8','127.0.0.1'],['169.254.169.254'],['::1']]){await assert.rejects(approvedTarget('https://public.example/',async()=>ips));checks++;}
 let calls=0;const result=await probeURL('https://public.example/source',{resolve4:async()=>['8.8.8.8'],request:(url,options,callback)=>{
   calls++;assert.equal(url.hostname,'public.example');assert.equal(options.method,'HEAD');assert.equal(options.agent,false);
   options.lookup('public.example',{},(err,address,family)=>{assert.equal(err,null);assert.equal(address,'8.8.8.8');assert.equal(family,4);});
   return {on(){},destroy(){},end(){setImmediate(()=>callback({statusCode:302,headers:{location:'http://169.254.169.254/latest/'},resume(){}}));}};
 }});
 assert.equal(calls,1);assert.equal(result.result,'redirect not followed');checks++;
 console.log(checks+' build and historical-save security checks passed; no network requests or browser tests performed.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
