import fs from 'node:fs'
import {build} from '../node_modules/esbuild/lib/main.js'
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const dir=process.env.HOME+'/paseo-plugins/pill-hub/client/'
const source=fs.readFileSync(dir+'tool-strip.tsx','utf8').replace(/^import .*Icon.*$/m,'const Icon=()=>null;').replace(/^import .*CONTROL_HEIGHT.*$/m,'const CONTROL_HEIGHT=34;').replace('from "./strip"', 'from "'+dir+'strip.ts"')
const fixture=`
import React from 'react';import {createRoot} from 'react-dom/client';
${source}
const entries=['Run','Skip','Files','Status'].map(label=>({label,title:label,toolId:label,disabled:label==='Skip'}))
function App(){
 const [active,set]=useState("Run");
 return <View testID="paseo-pill-hub-content">
  <View style={{flexDirection:'row'}}><ToolStrip compact entries={entries} activeId={active} theme={{colors:{}}} onSelect={set}/></View>
  <View style={{minHeight:464}}><View style={{height:1200,flexShrink:0}}><Text>Long content</Text></View></View>
  <ScrollView horizontal testID="composer-track-scroll"><View style={{width:960,height:50}}><Text>Tools</Text></View></ScrollView>
 </View>
}
createRoot(document.querySelector('#root')).render(<App/>)
`
const js=await build({stdin:{contents:fixture,loader:'tsx',resolveDir:process.cwd()+'/..'},bundle:true,write:false,alias:{'react-native':process.cwd()+'/../node_modules/react-native-web/dist/index.js'},define:{'process.env.NODE_ENV':'"production"',__DEV__:'false'}})
fs.mkdirSync('webkit-test',{recursive:true})
fs.writeFileSync('webkit-test/pills.js',js.outputFiles[0].text)
const browser=await chromium.launch({executablePath:'/usr/bin/chromium'})
try{
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 page.on('pageerror',e=>console.log(e.message))
 await page.setContent('<meta name="viewport" content="width=device-width,initial-scale=1"><div id="root"></div>')
 for(const path of ['ios-interactions.js','pill-gestures.js','webkit-test/pills.js'])await page.addScriptTag({path})
 const session=await page.context().newCDPSession(page)
 async function drag(x,y,dx,dy){
 for(let i=0;i<=10;i++){
 await session.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x:x+dx*i/10,y:y+dy*i/10}]})
 await page.waitForTimeout(18)
 }
 await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await page.waitForTimeout(150)
 }
 const tab=page.getByRole('tab')
 await tab.waitFor({timeout:3000})
 await drag(235,25,-110,0)
 assert.equal(await tab.innerText(),'Files')
 await drag(100,25,100,0)
 assert.equal(await tab.innerText(),'Run')
 await page.getByLabel('Scroll tools right').tap()
 assert.equal(await tab.innerText(),'Files')
 await drag(150,385,0,-190)
 const y=await page.getByTestId('paseo-pill-hub-content').evaluate(el=>el.children[1].scrollTop)
 const track=page.getByTestId('composer-track-scroll')
 const box=await track.boundingBox()
 await drag(260,box.y+15,-150,0)
 const x=await track.evaluate(el=>el.scrollLeft)
 console.log({y,x});assert.ok(y>100 && x>60)
}finally{await browser.close()}
