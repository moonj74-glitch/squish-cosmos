'use strict';
const dns=require('node:dns').promises, https=require('node:https'), net=require('node:net');
function publicIPv4(address){
  if(net.isIP(address)!==4)return false;
  const [a,b,c]=address.split('.').map(Number);
  return !(a===0||a===10||a===127||a>=224||(a===100&&b>=64&&b<=127)||(a===169&&b===254)||
    (a===172&&b>=16&&b<=31)||(a===192&&(b===0||b===168||(b===88&&c===99)))||
    (a===198&&(b===18||b===19||(b===51&&c===100)))||(a===203&&b===0&&c===113));
}
async function approvedTarget(raw,resolve4=host=>dns.resolve4(host)){
  if(typeof raw!=='string'||raw.length>4096)throw new Error('Invalid source URL');
  const url=new URL(raw);
  if(url.protocol!=='https:'||url.username||url.password||(url.port&&url.port!=='443'))throw new Error('Only public HTTPS on port 443 is allowed');
  if(net.isIP(url.hostname)||url.hostname.startsWith('[')||!url.hostname.includes('.'))throw new Error('A public DNS name is required');
  let timer;
  try{
    const addresses=await Promise.race([resolve4(url.hostname),new Promise((_,reject)=>{timer=setTimeout(()=>reject(new Error('DNS timeout')),5000);})]);
    // Conservatively use public IPv4 only. Mixed/private answers fail closed.
    if(!Array.isArray(addresses)||!addresses.length||!addresses.every(publicIPv4))throw new Error('Non-public source destination');
    return {url,address:addresses[0]};
  }finally{clearTimeout(timer);}
}
async function probeURL(raw,{resolve4,request=https.request}={}){
  const {url,address}=await approvedTarget(raw,resolve4);
  return new Promise(resolve=>{
    let done=false,timer,req;
    const finish=x=>{if(!done){done=true;clearTimeout(timer);resolve(x);}};
    try{
      req=request(url,{method:'HEAD',agent:false,lookup:(_host,options,callback)=>{
        // Pin the checked address while TLS/SNI still verify the original hostname.
        callback(null,options&&options.all?[{address,family:4}]:address,4);
      },headers:{'User-Agent':'Squish Cosmos citation status check','Accept':'text/html'}},res=>{
        const code=res.statusCode||0;res.resume();
        finish({code,size:0,result:code>=200&&code<300?'reachable (HEAD only)':code>=300&&code<400?'redirect not followed':`HTTP ${code}`});
      });
      req.on('error',()=>finish({code:0,size:0,result:'request failed'}));
      timer=setTimeout(()=>{req.destroy();finish({code:0,size:0,result:'request timed out'});},25000);
      req.end();
    }catch(e){if(req)req.destroy();finish({code:0,size:0,result:'request failed'});}
  });
}
module.exports={publicIPv4,approvedTarget,probeURL};
