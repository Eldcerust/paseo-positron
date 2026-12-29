import fs from 'node:fs';
import assert from 'node:assert/strict';
import {stripTypeScriptTypes} from 'node:module';
function load(path){
 const input=fs.readFileSync(path,'utf8');
 const code=input.slice(input.indexOf('const graphemeSegmenter ='),input.indexOf('export function nextTextRevealFrame')).replaceAll('export ','');
 return new Function(stripTypeScriptTypes(code)+';return clampToSafeRevealBoundary;')();
}
const original=load('baseline.ts'), optimized=load('../packages/app/src/agent-stream/text-reveal.ts');
for (const sample of ['abcdef','hello\r\nthere👨‍👩‍👧‍👦🦀','áक्ष🇮🇩아이']) for(let i=0;i<=sample.length;i++)assert.equal(original(sample,i),optimized(sample,i));
const text='const value = messages[index].text; '.repeat(500);
for(const fn of [original,optimized]){
 let count=0; const ts=[];
 for(let r=0;r<7;r++){
  const t=performance.now();
  for(let i=1;i<text.length;i++)count+=fn(text,i);
  ts.push(performance.now()-t);
 }
 console.log(fn===original?'original':'optimized',ts.sort((a,b)=>a-b)[3],count);
}
