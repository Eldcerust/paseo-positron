import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const code=execFileSync('../node_modules/.bin/esbuild',['../packages/app/src/mobile-panels/ios-sidebar.ts','--format=iife','--global-name=sidebar']).toString()
const browser=await chromium.launch({executablePath:'/usr/bin/chromium'});
try {
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
await page.setContent('<meta name="viewport" content="width=device-width"><div data-testid="compact-shell"><div data-testid="composer-track-scroll" style="height:80px"></div><div style="height:2000px"></div></div>');
await page.addScriptTag({content:code});
await page.evaluate(()=>{
 window.results=[];
 window.closes=[];
 sidebar.bindSidebar({begin:()=>2,move(){},cancel(){closes.push("cancel")},finish(_,close){closes.push(close)}},-1);
 sidebar.bindSidebar({begin:()=>1,move(){},cancel(){results.push("cancel")},finish(_,open){results.push(open)}})
});
const session=await page.context().newCDPSession(page);
async function swipe(y,points,end='touchEnd'){
 for (const [i,[x,dy]] of points.entries()) {
 await session.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y:y+dy}]});
 await page.waitForTimeout(25);
 }
 await session.send('Input.dispatchTouchEvent',{type:end,touchPoints:[]});
}
await swipe(330,[[100,0],[121,2],[146,5]],'touchCancel');
await swipe(330,[[160,0],[184,2],[201,5]]);
await swipe(330,[[40,0],[100,1],[43,2]]);
await swipe(45,[[30,0],[140,3]]);
for(const sign of [-1,1]) {
 await swipe(350,[[65,0],[85,sign*25],[126,sign*130]]);
}
await page.evaluate(()=>document.querySelector('[data-testid="compact-shell"]').dataset.testid="agent-list-overlay");
for(const sign of [-1,1]) {
 await swipe(350,[[290,0],[270,sign*25],[226,sign*135]]);
}
await swipe(350,[[290,0],[247,26],[288,34]]);
await swipe(500,[[60,0],[61,-42],[62,-157]]);
await page.waitForTimeout(160);
assert.deepEqual(await page.evaluate(()=>results),[true,true,false,true,true]);
assert.deepEqual(await page.evaluate(()=>closes),[true,true,false]);
assert.ok(await page.evaluate(()=>scrollY>30));
console.log("Diagonal opening and closing, cancel, open, reverse, Pill Hub exclusion and vertical scroll passed");
} finally {await browser.close()}
