import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium'});
try {
const db=new Map(), calls=[];
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
page.on('pageerror',e=>console.log('error',e.message.slice(0,120)));
await page.exposeFunction('command',async (cmd,args)=>{
 if(cmd==='ios_runs'){
   calls.push(args.action);
   if(args.action==='start'){
     await new Promise(resolve=>setTimeout(resolve,600));
     return 'Widget signing error. The extension identifier does not match the installed application.';
   }
   return args.action==='stop'?'Stopped':'No active session';
 }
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
page.setDefaultTimeout(3500);
await page.getByLabel("Settings",{exact:true}).first().click();
await page.getByText("Notifications",{exact:true}).first().click();
const start=page.getByText("Start",{exact:true}).first();
const stop=page.getByText("Stop",{exact:true}).first();
const check=page.getByText("Check status",{exact:true}).first();
await page.getByText("No active session").waitFor();
await page.waitForTimeout(400);
const positions=()=>Promise.all([start,stop,check].map(b=>b.boundingBox()));
const initial=await positions();
await start.click();
await page.waitForTimeout(100);
assert.ok(await page.getByText("No active session").isVisible());
assert.deepEqual(await positions(),initial);
await page.getByText(/Widget signing error/).waitFor();
assert.deepEqual(await positions(),initial);
await start.click();
await stop.click();
await page.getByText("Stopped",{exact:true}).waitFor();
await page.evaluate(()=>window.dispatchEvent(new CustomEvent('paseo-activity-status',{detail:'unexpected update'})));
await page.waitForTimeout(750);
assert.ok(await page.getByText("Stopped",{exact:true}).isVisible());
assert.deepEqual(await positions(),initial);
await check.click();
await page.getByText("No active session").waitFor();
assert.deepEqual(calls.filter(x=>typeof x==='string'),['status','start','start','stop','status']);
console.log("Stable controls, delayed replies, rapid taps and background event isolation passed");
}finally{await browser.close()}
