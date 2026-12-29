import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium'});
try {
const db=new Map(), calls=[];
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
page.on('pageerror',e=>console.log('error',e.message.slice(0,120)));
await page.exposeFunction('command',async (cmd,args)=>{
 if(cmd!=='preference')return [];
 const {key,value,writing}=args;
 calls.push([key,writing,value]);
 if(writing || !db.has(key))db.set(key,value);
 return db.get(key);
});
await page.addInitScript(()=>{
 window.__TAURI_INTERNALS__={invoke:window.command};
 window.__PASEO_MOBILE__=true;
 if(!sessionStorage.seeded){
 localStorage.setItem('@paseo:daemon-registry','[]');
 localStorage.setItem('@paseo:client-id-v1','cid_upgrade_test');
 localStorage.setItem('@paseo:app-settings','{}');
 sessionStorage.seeded='1';
 }
});
await page.goto('http://127.0.0.1:17871/');
await page.waitForTimeout(1800);
assert.equal(db.get('@paseo:client-id-v1'),'cid_upgrade_test');
assert.ok(db.has('@paseo:app-settings'));
assert.ok(db.has('@paseo:daemon-registry'));
await page.evaluate(()=>localStorage.clear());
calls.length=0;
await page.reload();
await page.waitForTimeout(1800);
assert.ok(calls.some(([key,w,val])=>key==='@paseo:daemon-registry'&&!w&&val===null));
assert.ok((await page.locator('#root').innerText()).includes('Welcome to Paseo'));
console.log('Migration and clean WebView restart passed with simulated native storage');
}finally{await browser.close()}
