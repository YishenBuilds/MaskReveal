// Turn one photo and its three results into the bundled example (assets/example)
// and the demo pictures of the READMEs (docs/).
// It never calls Codex: generate the images once in the app, then copy gen0.png,
// gen1.png and gen2.png from the app's temporary task folder while it is running
// ($TMPDIR/maskstudio-*/<task>/). Only publish photos you have the right to publish.
//
//   PLAYWRIGHT_PATH=/path/to/playwright-core node scripts/make-samples.mjs <folder>
//
// <folder> holds photo.png (or .jpg), gen0.png, gen1.png and gen2.png.
// Needs macOS, FFmpeg, Google Chrome and playwright-core (not a repository dependency).
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync,spawn} from 'node:child_process'
import {createRequire} from 'node:module'
const root=path.dirname(import.meta.dirname), out=path.join(root,'assets','example')
const source=process.argv[2]&&path.resolve(process.argv[2])
if(!source||!process.env.PLAYWRIGHT_PATH){console.error('Usage: PLAYWRIGHT_PATH=<playwright-core> node scripts/make-samples.mjs <folder>');process.exit(2)}
const {chromium}=createRequire(import.meta.url)(path.resolve(process.env.PLAYWRIGHT_PATH))
const ffmpeg=(...args)=>execFileSync('ffmpeg',['-nostdin','-v','error','-y',...args])
const pick=name=>{
 const file=['.png','.jpg','.jpeg'].map(e=>path.join(source,name+e)).find(f=>fs.existsSync(f))
 if(!file)throw Error('missing '+name+' in the source folder')
 return file
}
fs.mkdirSync(out,{recursive:true})
// Re-encode so no metadata from the originals survives.
for(const name of ['photo','gen0','gen1','gen2'])
 ffmpeg('-i',pick(name),'-map_metadata','-1','-fflags','+bitexact','-flags:v','+bitexact','-frames:v','1','-q:v','3',path.join(out,name+'.jpg'))
execFileSync(path.join(root,'scripts','build.sh'),['--helper-only'],{stdio:'inherit'})
const still=(movie,at,filter,file)=>ffmpeg('-ss',String(at),'-i',movie,'-frames:v','1','-vf',filter,'-map_metadata','-1','-fflags','+bitexact','-flags:v','+bitexact','-q:v','4',file)
const server=spawn(process.execPath,[path.join(root,'src','server.mjs'),'--no-open'],{env:{...process.env,MASKREVEAL_PORTRAIT:path.join(root,'build','bin','portrait')},stdio:['ignore','pipe','inherit']})
let browser
try{
 const url=await new Promise((resolve,reject)=>{server.stdout.once('data',d=>resolve(String(d).trim()));server.once('exit',()=>reject(Error('server stopped')))})
 // The example demo only needs the inputs; the media are what we are about to make.
 browser=await chromium.launch({channel:'chrome'})
 const docs=path.join(root,'docs')
 // Chinese pass fills assets/example; both passes make the pictures used in the READMEs.
 for(const lang of ['zh','en']){
  const page=await browser.newPage({viewport:{width:1280,height:900}})
  await page.goto(url)
  await page.evaluate(lang=>{document.cookie='lang='+lang+'; path=/'},lang)
  await page.reload()
  await page.click('#demo')
  for(const format of lang==='zh'?['wide','tall']:['wide']){
   if(format==='tall'){await page.click('#formats button[data-type=tall]');await page.click('#make')}
   await page.waitForFunction(()=>!document.getElementById('calibrate').hidden||!document.getElementById('save').hidden&&document.getElementById('progress').hidden,null,{timeout:600000})
   if(await page.isVisible('#calibrate'))throw Error('No pupils were detected in gen0; it must show the unmasked face clearly.')
   const data=await page.evaluate(async()=>{
    const bytes=new Uint8Array(await (await fetch(document.getElementById('save').href)).arrayBuffer())
    let s='';for(let i=0;i<bytes.length;i+=32768)s+=String.fromCharCode(...bytes.subarray(i,i+32768))
    return btoa(s)
   })
   const full=path.join(out,format+'.full.mp4')
   fs.writeFileSync(full,Buffer.from(data,'base64'))
   const movie=lang==='zh'?path.join(out,format+'.mp4'):path.join(docs,'demo-en.mp4')
   ffmpeg('-i',full,'-map_metadata','-1','-vf',lang==='zh'?'null':'scale=1280:-2','-c:v','libx264','-crf','27','-preset','slow','-c:a','aac','-b:a','128k','-movflags','+faststart',movie)
   if(format==='wide'){
    // A, B and C side by side, and the part from the reveal to the choice.
    still(full,30,'scale=1280:-2',path.join(docs,'abc-'+lang+'.jpg'))
    ffmpeg('-ss','17','-t','14.5','-i',full,'-filter_complex','fps=8,hqdn3d=6:6:10:10,scale=560:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=128:stats_mode=diff[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle','-map_metadata','-1','-fflags','+bitexact','-loop','0',path.join(docs,'demo-'+lang+'.gif'))
    await page.evaluate(()=>new Promise(done=>{const v=document.getElementById('video');v.onseeked=()=>setTimeout(done,500);v.currentTime=29}))
    await page.screenshot({path:path.join(docs,'screenshot-'+lang+'.png'),fullPage:true})
   }
   fs.rmSync(full)
   if(lang!=='zh')continue
   still(movie,28,'scale='+(format==='wide'?'960:-2':'540:-2'),path.join(out,format+'.jpg'))
   for(const t of [3,7,13,19,29])
    still(movie,t,'scale=256:144:force_original_aspect_ratio=decrease,pad=256:144:(ow-iw)/2:(oh-ih)/2:0x0d0e0c',path.join(out,format+t+'.jpg'))
  }
  await page.close()
 }
 console.log('Example written to assets/example and docs. Run scripts/check-private.sh before committing.')
}finally{
 await browser?.close()
 server.kill()
}
