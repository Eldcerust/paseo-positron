import { chromium } from 'playwright-core';
const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--disable-dev-shm-usage']});
try{
const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
page.on('pageerror',e=>console.log('ERROR',e.message.slice(0,180)));
page.on('response',r=>{if(r.status()>=400) console.log(r.status(),r.url().slice(0,100))});
await page.goto('http://127.0.0.1:17871/');
await page.waitForTimeout(3500);
console.log((await page.locator('body').innerText()).slice(0,400));
await page.screenshot({path:'smoke.png'});
if(!(await page.locator('#root').innerText()).trim())process.exitCode=1;
}finally{await browser.close()}
