// Build one offline, double-clickable HTML file. Same approach as perplexity-prototype/build.mjs:
// the repository's bundled Three.js r158 is embedded inline, so the file needs no network.
import {readFileSync,writeFileSync} from 'node:fs';
import {OUT} from './version.mjs';
const base=new URL('.',import.meta.url);
const html=readFileSync(new URL('index.html',base),'utf8');
const three=readFileSync(new URL('../squish-cosmos-site/play/three.min.js',base),'utf8');
const tag='<script src="../squish-cosmos-site/play/three.min.js"></script>';
if(!html.includes(tag))throw Error('Three.js script tag not found in index.html');
writeFileSync(new URL(OUT,base),html.replace(tag,()=>'<script>'+three.replace(/<\/script/gi,'<\\/script')+'</script>'));
console.log('Built offline '+OUT);
