import fs from 'node:fs';
const path='web/index.html';
const html=fs.readFileSync(path,'utf8');
if(!html.includes('_expo/')) throw Error('Missing Expo export');
// Adapted from maci0/paseo desktop-bun/src/ui-host.js. Only share identical media queries.
const script=html.includes("cache.size<64") ? "" : `<script>(()=>{const match=window.matchMedia.bind(window), cache=new Map();window.matchMedia=(q)=>{if(cache.has(q))return cache.get(q);const value=match(q);if(cache.size<64)cache.set(q,value);return value}})()</script>`;
fs.writeFileSync(path,html.replace('<head>', '<head>'+script));
