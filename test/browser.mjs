// Optional end-to-end run in Google Chrome with the fake Codex: both formats, both
// languages, redo, and screenshots. Not part of `npm test` or CI.
//   PLAYWRIGHT_PATH=/path/to/playwright-core node test/browser.mjs [output-folder]
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
import {sandbox,startServer,root} from './helpers.mjs'
if(!process.env.PLAYWRIGHT_PATH){console.log('skipped: set PLAYWRIGHT_PATH to run the browser test');process.exit(0)}
const {chromium}=createRequire(import.meta.url)(path.resolve(process.env.PLAYWRIGHT_PATH))
const out=path.resolve(process.argv[2]||path.join(root,'test-output'));fs.mkdirSync(out,{recursive:true})
const box=sandbox(), app=await startServer(box), errors=[]
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage({viewport:{width:1440,height:1000},locale:'zh-CN'})
 page.on('pageerror',e=>errors.push(e.message))
 const shot=name=>page.screenshot({path:path.join(out,name+'.png'),fullPage:true})
 const ready=()=>page.waitForFunction(()=>!document.getElementById('save').hidden&&document.getElementById('progress').hidden,null,{timeout:600000})
 async function movie(name){
  const [download]=await Promise.all([page.waitForEvent('download'),page.click('#save')])
  const file=path.join(out,name+'.mp4');await download.saveAs(file)
  // Contact sheet of one frame from each scene, to check captions.
  const picks=[1,4,7,9.5,12,15,19,22.5,30].map(t=>'eq(n\\,'+Math.round(t*30)+')').join('+')
  execFileSync('ffmpeg',['-nostdin','-v','error','-y','-i',file,'-vf',`select='${picks}',scale=${name.includes('tall')?360:640}:-1,tile=3x3`,'-frames:v','1',path.join(out,name+'-frames.png')])
  return fs.statSync(file).size
 }
 await page.goto(app.url)
 await page.waitForSelector('#env li',{state:'attached'})
 await shot('ui-empty-zh')
 await page.setInputFiles('#files',box.image)
 await page.click('#make');await ready()
 await shot('ui-done-zh');await movie('wide-zh')
 const calls=()=>box.calls().length
 assert.equal(calls(),3)
 // Redo A shows the two choices; redo B really runs and recomposes.
 await page.click('#results div:nth-child(1) button');await shot('ui-redo-a-zh')
 await page.click('#ask button:last-child')
 await page.click('#results div:nth-child(2) button');await page.click('#ask .go')
 await page.waitForFunction(()=>document.getElementById('save').hidden)
 await ready();assert.equal(calls(),4)
 // Cancelling the automatic composition after a redo keeps the task and images.
 await page.click('#results div:nth-child(2) button');await page.click('#ask .go')
 await page.waitForFunction(()=>document.getElementById('note').textContent.startsWith('合成第'),null,{timeout:120000})
 await page.click('#cancel')
 await page.waitForFunction(()=>!document.getElementById('redo').hidden&&!document.getElementById('make').disabled)
 assert.equal(await page.textContent('#make'),'用已有图片合成横屏')
 assert.equal(await page.locator('#results img').count(),3)
 await shot('ui-compose-cancelled-zh')
 assert.equal(calls(),5)
 await page.click('#make');await ready()
 box.set({C:'limit'})
 await page.click('#results div:nth-child(3) button');await page.click('#ask .go')
 await page.waitForFunction(()=>document.getElementById('error').textContent.includes('保留原图'),null,{timeout:60000})
 await shot('ui-redo-failed-zh');assert.equal(calls(),6)
 await page.click('#language')
 await shot('ui-done-en')
 assert.match(await page.textContent('#make'),/Compose wide/)
 await page.click('#make');await ready();await movie('wide-en')
 await page.click('#formats button[data-type=tall]');await page.click('#make');await ready()
 await shot('ui-tall-en');await movie('tall-en')
 await page.click('#language');await page.click('#make');await ready();await movie('tall-zh')
 assert.equal(calls(),6,'switching format or language must not generate')
 await page.reload();await ready();await shot('ui-resumed')
 await page.setViewportSize({width:390,height:844});await shot('ui-narrow-zh')
 await page.click('#language');await shot('ui-narrow-en')
 assert.deepEqual(errors,[])
 console.log('browser test passed; output in '+out)
}finally{await browser.close();await app.stop();box.remove()}
