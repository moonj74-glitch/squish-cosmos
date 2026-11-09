// Produce one offline, double-clickable HTML file using only baseline Three.js.
import {readFileSync,writeFileSync} from 'node:fs';
const base=new URL('.',import.meta.url);
const html=readFileSync(new URL('index.html',base),'utf8');
const three=readFileSync(new URL('../squish-cosmos-site/play/three.min.js',base),'utf8');
writeFileSync(new URL('Squish-Cosmos-Perplexity.html',base),html.replace('<script src="../squish-cosmos-site/play/three.min.js"></script>',()=>'<script>'+three.replace(/<\/script/gi,'<\\/script')+'</script>'));
console.log('Built offline Squish-Cosmos-Perplexity.html');
