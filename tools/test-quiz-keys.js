// Dec 6, 2026: the 2D game's keyboard shortcuts leave Ctrl/Cmd/Alt combinations and typing in a text box alone.
// Quiz: A-D answer and Enter/Space move on only as plain keys; Escape in a dialog's text box only leaves the box. Runs in jsdom (no browser needed; checks keys, not looks).
//   node tools/test-quiz-keys.js            (needs jsdom: npm install jsdom, or JSDOM_PATH=...)
// The first part is a small jsdom harness for squish-cosmos-site/play/index.html.
const JSDOM_LIB = (() => { for (const t of [process.env.JSDOM_PATH, 'jsdom', '/tmp/sctools/node_modules/jsdom'].filter(Boolean)) { try { return require(t); } catch (e) {} } throw new Error('jsdom is not installed (npm install jsdom)'); })();
const {JSDOM,VirtualConsole}=JSDOM_LIB;
const fs=require('fs'),path=require('path');
async function open(file,{hash='#sctest',storage=null,locks=true,beforeRun=null}={}){
  const html=fs.readFileSync(file,'utf8');
  const errors=[];const vc=new VirtualConsole();
  vc.on('jsdomError',e=>errors.push(String(e&&e.message||e)));
  vc.on('error',e=>errors.push('console.error '+String(e)));
  const dom=new JSDOM(html,{url:'https://squish.test/play/'+hash,runScripts:'dangerously',pretendToBeVisual:true,virtualConsole:vc,
    beforeParse(w){
      w.matchMedia=w.matchMedia||(q=>({matches:false,media:q,addListener(){},removeListener(){},addEventListener(){},removeEventListener(){}}));
      w.HTMLCanvasElement.prototype.getContext=function(){return new Proxy({},{get:(t,k)=>k==='measureText'?(()=>({width:10})):k==='createLinearGradient'||k==='createRadialGradient'?(()=>({addColorStop(){}})):k==='getImageData'?(()=>({data:new Uint8ClampedArray(4)})):(typeof k==='string'?(t[k]!==undefined?t[k]:()=>{}):undefined),set:(t,k,v)=>{t[k]=v;return true;}});};
      w.HTMLCanvasElement.prototype.toDataURL=()=> 'data:,';
      if(locks){const q=new Map();w.navigator.locks={request(name,a,b){const fn=typeof a==='function'?a:b;const prev=q.get(name)||Promise.resolve();
        if(fn.length===0&&/tab\./.test(name))return new Promise(()=>{});
        const p=prev.then(()=>fn({name}));q.set(name,p.catch(()=>{}));return p;},query:async()=>({held:[],pending:[]})};}
      w.speechSynthesis={speak(){},cancel(){},getVoices:()=>[],pause(){},resume(){},addEventListener(){}};
      w.SpeechSynthesisUtterance=function(t){this.text=t;};
      w.AudioContext=undefined;w.webkitAudioContext=undefined;
      w.scrollTo=()=>{};w.Element.prototype.scrollIntoView=function(){};
      w.HTMLElement.prototype.getClientRects=function(){return this.isConnected&&!this.closest('[hidden]')?[{}]:[];};
      w.IntersectionObserver=class{observe(){}unobserve(){}disconnect(){}};w.ResizeObserver=class{observe(){}unobserve(){}disconnect(){}};
      if(storage==='throw'){Object.defineProperty(w,'localStorage',{get(){throw new w.DOMException('denied','SecurityError');}});}
      if(storage==='quota'){const ls=w.localStorage;const orig=ls.setItem.bind(ls);w.__quota=false;w.Storage.prototype.setItem=function(k,v){if(w.__quota)throw new w.DOMException('full','QuotaExceededError');return orig(k,v);};}
      if(beforeRun)beforeRun(w);
    }});
  const w=dom.window;
  await new Promise(r=>setTimeout(r,300));
  return {dom,w,errors,$:s=>w.document.querySelector(s),key:(key,target,opts={})=>{const t=target||w.document.activeElement||w.document.body;const e=new w.KeyboardEvent('keydown',Object.assign({key,bubbles:true,cancelable:true},opts));t.dispatchEvent(e);return e;},
    click:s=>{const el=typeof s==='string'?w.document.querySelector(s):s;if(!el)throw new Error('no element '+s);el.click();},wait:ms=>new Promise(r=>setTimeout(r,ms))};
}
const FILE=process.argv[2]||path.resolve(__dirname,'../squish-cosmos-site/play/index.html');
(async()=>{const g=await open(FILE);const w=g.w;const res=[];
 // a new player, then Orbit 1's mission (the same click the Missions tab sends)
 const np=w.document.querySelector('[data-act=newp]');if(np)np.click();await new Promise(r=>setTimeout(r,300));
 w.document.querySelector('#overlay').hidden=true;
 const R=()=>w.__sc.R;
 const b=w.document.createElement('button');b.dataset.act='mission';b.dataset.o='1';w.document.body.appendChild(b);b.click();b.remove();
 const key=(k,o={},t=w.document.body)=>t.dispatchEvent(new w.KeyboardEvent('keydown',Object.assign({key:k,bubbles:true,cancelable:true},o)));
 await new Promise(r=>setTimeout(r,500));
 res.push(['quiz started',!!R()&&!R().answered&&R().opts.length>=2]);
 key('c',{ctrlKey:true});key('a',{metaKey:true});key('b',{altKey:true});
 res.push(['Ctrl+C, Cmd+A, Alt+B do not answer',!R().answered]);
 const inp=w.document.createElement('input');w.document.body.appendChild(inp);inp.focus();key('a',{},inp);
 res.push(['typing "a" in a text box does not answer',!R().answered]);inp.remove();
 key('a');res.push(['plain A still answers',R().answered===true]);
 await new Promise(r=>setTimeout(r,50));const i0=R().i;key('Enter',{ctrlKey:true});res.push(['Ctrl+Enter after answering does not move on',R().i===i0&&R().answered]);
 key('Enter');await new Promise(r=>setTimeout(r,100));res.push(['plain Enter moves to the next question',R().i===i0+1]);
 // a box inside a dialog: Escape leaves the box first; a second Escape closes the dialog as before
 const ov=w.document.querySelector('#overlay');ov.innerHTML='<textarea class="t" id="kt-box"></textarea><button data-act="close">Close</button>';ov.hidden=false;
 const box=w.document.querySelector('#kt-box');box.focus();box.value='SQC2:half';key('Escape',{},box);
 res.push(['Escape in a dialog text box only leaves the box (dialog and text stay)',!ov.hidden&&w.document.activeElement!==box&&box.value==='SQC2:half']);
 key('Escape');res.push(['a second Escape still closes the dialog',ov.hidden===true]);
 res.push(['no page errors',g.errors.length===0]);
 for(const [n,ok] of res)console.log((ok?'PASS ':'FAIL ')+n);if(g.errors.length)console.log(g.errors.slice(0,3));
 w.close();process.exit(res.every(r=>r[1])?0:1);})();
