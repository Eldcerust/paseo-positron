import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH || (process.platform==='linux'?'/usr/bin/chromium':undefined)});
try {
 const page=await browser.newPage({hasTouch:true,viewport:{width:390,height:844}});
 await page.setContent('<!doctype html><style>html{height:100%}body{margin:0;height:100vh}</style><a data-paseo-link="true" href="https://github.com/example/mobile-build"><span>Download IPA</span></a>');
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
 for (const [height,top,expectedTop=top] of [[515,329],[515,-243,0],[515,574,329],[515,0],[844,0]]) {
 const rect=await page.evaluate(async ([height,top])=>{
 Object.defineProperties(visualViewport,{height:{value:height,configurable:true},pageTop:{value:top,configurable:true}});
 visualViewport.dispatchEvent(new Event('resize'));
 await new Promise(requestAnimationFrame);
 const r=document.body.getBoundingClientRect();return [r.height,r.top];
 },[height,top]);
 assert.deepEqual(rect,[height,expectedTop]);
 const mutations=await page.evaluate(async ()=>{
   let seen=0;
   const observer=new MutationObserver(records=>{seen+=records.length});
   observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-paseo-keyboard','style']});
   for(let i=0;i<100;i++) visualViewport.dispatchEvent(new Event('resize'));
   await new Promise(requestAnimationFrame);
   const count=seen+observer.takeRecords().length;
   observer.disconnect();
   return count;
 });
 assert.equal(mutations,0,"unchanged keyboard geometry should not mutate the DOM");
 }
 // WKWebView subtracts the focus pan from innerHeight. Inline focus
 // can leave only 66px between innerHeight and the keyboard.
 await page.setViewportSize({width:402,height:874});
 const panned=await page.evaluate(async ()=>{
   const results=[];
   const original=Object.getOwnPropertyDescriptor(window,'innerHeight');
   for(const [inner,top,height] of [[612,262,546],[546,328,546],[874,0,874]]){
     Object.defineProperty(window,'innerHeight',{value:inner,configurable:true});
     Object.defineProperties(visualViewport,{height:{value:height,configurable:true},pageTop:{value:top,configurable:true}});
     visualViewport.dispatchEvent(new Event('resize'));
     await new Promise(requestAnimationFrame);
     const box=document.body.getBoundingClientRect();
     results.push([box.top-top,box.bottom-top,document.documentElement.hasAttribute('data-paseo-keyboard')]);
   }
   if(original) Object.defineProperty(window,'innerHeight',original);
   else delete window.innerHeight;
   return results;
 });
 assert.deepEqual(panned,[[0,546,true],[0,546,true],[0,874,false]]);
 await page.setViewportSize({width:390,height:844});
 const burst=await page.evaluate(async ()=>{
   let reads=0;
   Object.defineProperty(visualViewport,'height',{configurable:true,get(){reads++;return 515}});
   for(let i=0;i<100;i++){
     Object.defineProperty(visualViewport,'pageTop',{configurable:true,value:i===99?0:243});
     visualViewport.dispatchEvent(new Event('resize'));
     window.dispatchEvent(new Event('resize'));
     visualViewport.dispatchEvent(new Event('scroll'));
   }
   await new Promise(requestAnimationFrame);
   const rect=document.body.getBoundingClientRect();
   return [reads,rect.top,rect.height];
 });
 assert.deepEqual(burst,[1,0,515]);
 await page.evaluate(()=>{
   Object.defineProperty(visualViewport,'height',{configurable:true,value:844});
   document.dispatchEvent(new Event('visibilitychange'));
 });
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
 // Android consumes IME insets natively. The sheet can observe the keyboard
 // marker without applying iOS geometry a second time.
 const android=await browser.newPage({viewport:{width:390,height:514}});
 await android.setContent('<!doctype html><style>html,body{height:100%;margin:0}</style><body></body>');
 await android.evaluate(()=>{window.__PASEO_ANDROID__=true});
 await android.addScriptTag({path:'ios-interactions.js'});
 const androidLayout=await android.evaluate(async ()=>{
   document.documentElement.setAttribute('data-paseo-keyboard','android');
   visualViewport.dispatchEvent(new Event('resize'));
   await new Promise(requestAnimationFrame);
   return [document.documentElement.hasAttribute('data-paseo-keyboard'),
     getComputedStyle(document.body).position,document.body.getBoundingClientRect().height];
 });
 assert.deepEqual(androidLayout,[true,'static',514]);
 console.log('Tap, scroll cancellation, long-press URL and viewport simulations passed');
}finally{await browser.close()}
