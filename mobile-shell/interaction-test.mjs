import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || (process.platform==='linux'?'/usr/bin/chromium':undefined)});
try {
 const page=await browser.newPage({hasTouch:true,viewport:{width:390,height:844}});
 await page.setContent('<style>body{margin:0;height:100vh}</style><a data-paseo-link="true" href="https://github.com/example/mobile-build"><span>Download IPA</span></a>');
 await page.evaluate(()=>{window.links=[];window.__TAURI_INTERNALS__={invoke:async (cmd,args)=>links.push([cmd,args.url,args.menu])};
 document.addEventListener('contextmenu',e=>{e.preventDefault(); links.push(e.target.href)});
 });
 await page.addScriptTag({path:'ios-interactions.js'});
 const touch=(type,x)=>page.evaluate(([type,x])=>{
 const el=document.querySelector('strong');
 const t=new Touch({identifier:1,target:el,clientX:x,clientY:6});
 el.dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:true,touches:type==='touchend'?[]:[t]}));
 },[type,x]);
 const url='https://github.com/example/mobile-build/releases/download/v0.1.2/test.ipa?x=1&y=2';
 for (const attr of ['href','data-rchref','data-bclinkhref']) {
   await page.evaluate(([attr,url])=>{
    links.length=0;
    const el=document.createElement(attr==='href'?'a':'span');
    el.setAttribute(attr,url);el.setAttribute('role','link');
    el.innerHTML='<strong>Download paseo-rust-ios</strong>';
    document.body.replaceChildren(el);
   },[attr,url]);
   assert.equal(await page.locator('strong').evaluate(el=>getComputedStyle(el).userSelect),'none');
   await page.locator('strong').tap();
   assert.deepEqual(await page.evaluate(()=>links),[['copy_link_url',url,true]]);
   await touch('touchstart',6);await touch('touchmove',40);await page.waitForTimeout(510);await touch('touchend',40);
   assert.equal(await page.evaluate(()=>links.length),1);
   await touch('touchstart',6);await page.waitForTimeout(510);await touch('touchend',6);
   assert.deepEqual(await page.evaluate(()=>links),Array(2).fill(['copy_link_url',url,true]));
 }
 for (const [height,top] of [[515,329],[515,0],[844,0]]) {
 const rect=await page.evaluate(([height,top])=>{
 Object.defineProperties(visualViewport,{height:{value:height,configurable:true},pageTop:{value:top,configurable:true}});
 visualViewport.dispatchEvent(new Event('resize'));
 const r=document.body.getBoundingClientRect();return [r.height,r.top];
 },[height,top]);
 assert.deepEqual(rect,[height,top]);
 const mutations=await page.evaluate(()=>{
   const observer=new MutationObserver(()=>{});
   observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-paseo-keyboard','style']});
   for(let i=0;i<100;i++) visualViewport.dispatchEvent(new Event('resize'));
   const count=observer.takeRecords().length;
   observer.disconnect();
   return count;
 });
 assert.equal(mutations,0,"unchanged keyboard geometry should not mutate the DOM");
 }
 const hiddenLayout=await page.evaluate(()=>{
   Object.defineProperty(document,'hidden',{value:true,configurable:true});
   document.dispatchEvent(new Event('visibilitychange'));
   Object.defineProperty(visualViewport,'height',{value:510,configurable:true});
   visualViewport.dispatchEvent(new Event('resize'));
   const hidden=document.documentElement.hasAttribute('data-paseo-keyboard');
   delete document.hidden;
   document.dispatchEvent(new Event('visibilitychange'));
   return [hidden,document.body.getBoundingClientRect().height];
 });
 assert.deepEqual(hiddenLayout,[false,510]);
 console.log('Tap, scroll cancellation, long-press URL and viewport simulations passed');
}finally{await browser.close()}
