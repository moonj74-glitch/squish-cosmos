'use strict';
// Materialize the retained, reviewed v6.2 baseline without executing HTML.
// Usage: node extract-baseline.js [approved v6.2 fixture] [new output.json]
// Default invocation only verifies retained files; it does not overwrite them.
// Original extraction date and source hash stay unchanged. This verifies/copies
// retained data and never claims a fresh extraction. New revisions need review.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const SOURCE=path.join(__dirname,'fixtures/v6.2-play-index.html');
const BASELINE=path.join(__dirname,'fixtures/v6.2-baseline.json');
const SOURCE_SHA='e0aeed032328310aa351153a58100442baece84e896da6f141a3d5eeea2500d5';
const BASELINE_SHA='99967eeb2324a5a116c777cbb886afec978e33f444bc5aa92bb9e9b7a986ebcd';
const digest=b=>crypto.createHash('sha256').update(b).digest('hex');
function readBaseline(source=SOURCE){
 if(path.resolve(source)!==path.resolve(SOURCE))throw Error('Only the approved v6.2 fixture is supported; HTML execution is disabled.');
 const src=fs.readFileSync(SOURCE),raw=fs.readFileSync(BASELINE);
 if(src.length>2000000||raw.length>2000000||digest(src)!==SOURCE_SHA||digest(raw)!==BASELINE_SHA)throw Error('Retained baseline or fixture digest mismatch. No output written.');
 const data=JSON.parse(raw.toString('utf8'));
 if(!Array.isArray(data.lessons)||data.lessons.length!==29||!Array.isArray(data.bank)||data.bank.length!==244)throw Error('Invalid retained baseline counts.');
 for(const rows of [data.lessons,data.bank]){
  const ids=new Set();for(const row of rows){if(!row||typeof row.id!=='string'||ids.has(row.id))throw Error('Invalid baseline identifiers.');ids.add(row.id);}
 }
 return {data,raw};
}
function materialize(source=SOURCE,output=BASELINE){
 const {data,raw}=readBaseline(source),out=path.resolve(output);
 if(out!==path.resolve(BASELINE)){
  if(path.extname(out).toLowerCase()!=='.json')throw Error('Output must be a new JSON file.');
  fs.writeFileSync(out,raw,{flag:'wx'});
 }
 return data;
}
if(require.main===module){
 try{const d=materialize(process.argv[2]||SOURCE,process.argv[3]||BASELINE);console.log(`Verified retained baseline: ${d.lessons.length} lessons, ${d.bank.length} mission questions. No HTML executed or network used.`);}
 catch(e){console.error(e.message);process.exitCode=1;}
}
module.exports={readBaseline,materialize};
