import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {createServer} from 'node:http'
import {randomBytes} from 'node:crypto'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {makeHead,headRect} from './expressions.mjs'
import {generate} from './generate.mjs'
import {geometry,valid} from './geometry.mjs'
import {checkEnv} from './env.mjs'
import {openWorkspace} from './browser.mjs'
import {Fail,languages,msg,reason} from './messages.mjs'
const run=promisify(execFile), home=path.dirname(import.meta.dirname)
const web=path.join(home,'web'), soundtrack=path.join(home,'assets','soundtrack.wav')
const helper=path.resolve(process.env.MASKREVEAL_PORTRAIT||path.join(home,'bin','portrait'))
const example=path.resolve(process.env.MASKREVEAL_EXAMPLE||path.join(home,'assets','example'))
process.umask(0o077)
// The launcher may supply a private, one-use recovery manifest during a local update.
const recoveryPath=process.env.MASKSTUDIO_RESTORE
delete process.env.MASKSTUDIO_RESTORE
const recover=recoveryPath?JSON.parse(fs.readFileSync(recoveryPath,'utf8')):null
if(recover&&(!/^[0-9a-f]{40}$/.test(recover.session)||!/^[0-9a-f]{24}$/.test(recover.id)||!Number.isInteger(recover.port)||recover.port<0||recover.port>65535))throw Error('恢复信息无效')
const session=recover?.session||randomBytes(20).toString('hex'),base='/'+session+'/'
const root=fs.mkdtempSync(path.join(os.tmpdir(),'maskstudio-'))
const jobs=new Map(), labels=['after','after_b','after_c'], spots=[3,7,13,19,29]
const exampleInputs=['photo.jpg','gen0.jpg','gen1.jpg','gen2.jpg']
const exampleMedia=['wide','tall'].flatMap(f=>[f+'.mp4',f+'.jpg',...spots.map(t=>f+t+'.jpg')])
const hasExample=names=>names.every(n=>fs.existsSync(path.join(example,n)))
const getFile=(j,f)=>path.join(j.dir,f)
let last=Date.now(),origin
const clear=()=>{for(const j of jobs.values()){j.ctrl.abort();j.redoCtrl?.abort()};fs.rmSync(root,{recursive:true,force:true})}
process.once('exit',clear)
for(const name of ['SIGTERM','SIGINT','SIGHUP'])process.on(name,()=>process.exit(0))
setInterval(()=>{if(Date.now()-last>3600000)process.exit(0)},60000).unref()
const check=(ok,key)=>{if(!ok)throw new Fail(key)}
const say=(key,params)=>lang=>msg(lang,key,params)
async function portrait(src,dest,isResult=false){
 try{return JSON.parse((await run(helper,[src,dest,...(isResult?['edited']:[])],{timeout:45000})).stdout)}
 catch{throw new Fail('badPhoto')}
}
function setup(j,manual){
 let eyes=manual||j.eyes
 if(!valid(eyes)){
  const choices=j.variants.filter(valid)
  if(!choices.length){j.state='eyes';j.note=say('eyes');return}
  eyes=[0,1].map(n=>[0,1].map(k=>choices.map(p=>p[n][k]).sort((a,b)=>a-b)[Math.floor(choices.length/2)]))
 }
 const config=geometry(eyes,j.variants)
 config.head=headRect(j.anchor)
 config.lips=j.lips
 if(j.lips[0]?.length===2)config.mouth=j.lips[0]
 fs.writeFileSync(getFile(j,'setup.js'),'window.MASK='+JSON.stringify(config)+';\n'+fs.readFileSync(path.join(web,'align.js'),'utf8'))
 j.state='ready';j.note=say('ready')
}
async function prepare(j,manual){
 try{
  j.state='generating';j.note=say('checking')
  if(!j.eyes){
   for(let i=0;i<j.count;i++){
    const dest=getFile(j,i?'ref'+i+'.png':'before.png')
    const m=await portrait(getFile(j,i+'.input'),dest)
    if(!i){check(m.count<2,'manyFaces');j.eyes=m.points}
    j.files.push(dest)
   }
  }
  // Cache normalized results independently. A is always the full-frame master.
  j.lips??=[]
  const made=()=>j.variants.flatMap((v,i)=>v?['ABC'[i]]:[])
  async function obtain(i,inputs){
   if(j.variants[i])return
   j.ctrl.signal.throwIfAborted()
   const raw=getFile(j,'gen'+i+'.png')
   if(!fs.existsSync(raw)){
    check(!j.restoring&&!j.demo,'noImageLocal')
    await generate(inputs,i,raw,j.ctrl.signal)
   }
   const dest=getFile(j,labels[i]+'.png')
   let m
   try{m=await portrait(raw,dest,true)}catch(e){
    if(fs.existsSync(raw))fs.renameSync(raw,raw+'.invalid')
    throw e
   }
   j.lips[i]=m.lips||[]
   j.variants[i]=valid(m.points)?m.points:[]
   j.progress=6+made().length*15
   j.note=say('made',{made:made()})
  }
  j.note=say('makingA')
  try{await obtain(0,j.files)}catch(e){throw {note:l=>msg(l,'failedA',{reason:reason(e,l)})}}
  j.anchor=manual||j.anchor||(valid(j.variants[0])?j.variants[0]:j.eyes)
  if(!valid(j.anchor)){j.state='eyes';j.note=say('eyesShort');return}
  const head=await makeHead(j.dir,j.anchor)
  j.note=say('makingRest',{made:made()})
  const results=await Promise.allSettled([1,2].map(i=>obtain(i,[head])))
  j.ctrl.signal.throwIfAborted()
  const errors=results.flatMap((r,i)=>r.status==='rejected'?[{letter:'BC'[i],error:r.reason}]:[])
  const kept=made()
  if(errors.length)throw {note:l=>msg(l,'failedRest',{made:kept,errors:errors.map(x=>({letter:x.letter,reason:reason(x.error,l)}))})}
  setup(j,j.anchor)
 }catch(e){j.state='error';j.note=e.note||(l=>reason(e,l))}
}
// Regenerate chosen expressions of a finished set. Each image is replaced only after
// its new version has been generated and processed; otherwise the old one stays.
async function redo(j,which){
 const before={state:j.state,note:j.note}, done=[], errors=[]
 const {signal}=j.redoCtrl=new AbortController()
 j.state='generating';j.redo=which;j.redoError=null;j.note=say('redoing',{which})
 async function replace(i,inputs){
  const letter='ABC'[i], raw=getFile(j,'gen'+i+'.next.png'), dest=getFile(j,labels[i]+'.next.png')
  try{
   await generate(inputs,i,raw,signal)
   const m=await portrait(raw,dest,true)
   signal.throwIfAborted()
   fs.renameSync(raw,getFile(j,'gen'+i+'.png'));fs.renameSync(dest,getFile(j,labels[i]+'.png'))
   j.lips[i]=m.lips||[]
   j.variants[i]=valid(m.points)?m.points:[]
   done.push(letter)
  }catch(error){errors.push({letter,error})}
  finally{for(const f of [raw,dest,raw+'.part'])fs.rmSync(f,{force:true})}
 }
 try{
  if(which.includes('A'))await replace(0,j.files)
  const rest=[1,2].filter(i=>which.includes('ABC'[i]))
  // A failed A stops a full redo before it spends two more generations.
  if(rest.length&&!errors.length&&!signal.aborted){
   const head=await makeHead(j.dir,j.anchor)
   await Promise.all(rest.map(i=>replace(i,[head])))
  }
 }catch(error){errors.push({letter:which[0],error})}
 if(done.length)setup(j,j.anchor)
 else{j.state=before.state;j.note=before.note}
 if(errors.length&&!signal.aborted)j.redoError=l=>msg(l,'redoFailed',{done,errors:errors.map(x=>({letter:x.letter,reason:reason(x.error,l)}))})
 j.redo=null
}
async function checkVideo(dest,format){
 const {stdout}=await run('ffprobe',['-v','error','-show_streams','-of','json',dest])
 const [v,a]=JSON.parse(stdout).streams
 const [w,h]=format==='wide'?[1920,1080]:[1080,1920]
 check(v.codec_name==='h264'&&+v.nb_frames===960&&+v.duration===32&&a?.codec_name==='aac'&&Math.abs(+a.duration-32)<.05&&v.width===w&&v.height===h,'videoCheck')
}
async function encode(j){
 j.state='encoding';j.note=say('encoding')
 const {signal}=j.encodeCtrl=new AbortController()
 const dest=getFile(j,'video.mp4')
 try{
  await run('ffmpeg',['-nostdin','-v','error','-y','-framerate','30','-i',getFile(j,'frames/%04d.jpg'),'-i',soundtrack,'-map','0:v','-map','1:a','-vf','scale=in_range=full:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709,format=yuv420p,hqdn3d=1.5:1.5:4:4','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-c:v','libx264','-threads','6','-preset','fast','-crf','19','-maxrate','6M','-bufsize','12M','-c:a','aac','-b:a','256k','-ar','48000','-t','32','-movflags','+faststart',dest],{timeout:300000,signal:AbortSignal.any([j.ctrl.signal,signal])})
  await checkVideo(dest,j.format)
  j.state='done';j.note=say('done');j.progress=100
 }catch(e){
  // A cancelled export leaves the images ready to compose again.
  if(signal.aborted){j.state='ready';j.note=say('ready');fs.rmSync(dest,{force:true})}
  else{j.state='error';j.note=say('exportFailed')}
 }
 finally{fs.rmSync(getFile(j,'frames'),{recursive:true,force:true})}
}
async function body(req,max){
 const data=[];let size=0
 for await(const b of req){size+=b.length;check(size<=max,'tooLarge');data.push(b)}
 return Buffer.concat(data)
}
function serve(req,res,f){
 const size=fs.statSync(f).size,range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
 const type={'.png':'image/png','.jpg':'image/jpeg','.js':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8','.mp4':'video/mp4','.css':'text/css'}[path.extname(f)]
 res.setHeader('Content-Type',type);res.setHeader('Accept-Ranges','bytes')
 let start=0,end=size-1
 if(range){
  start=+range[1];if(range[2])end=Math.min(end,+range[2])
  if(start>end){res.writeHead(416);return res.end()}
  res.statusCode=206;res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+size)
 }
 res.setHeader('Content-Length',end-start+1)
 if(req.method==='HEAD')return res.end()
 const stream=fs.createReadStream(f,{start,end});stream.on('error',()=>res.destroy());stream.pipe(res)
}
const server=createServer(async(req,res)=>{
 const json=data=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(data))}
 res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Content-Security-Policy',"default-src 'self'; frame-ancestors 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; media-src 'self' blob:; object-src 'none'")
 const [url,query]=req.url.split('?'), asked=new URLSearchParams(query).get('lang'), lang=languages.includes(asked)?asked:'zh'
 try{
  if('http://'+req.headers.host!==origin||!req.url.startsWith(base)){res.writeHead(404);res.end();return}
  const post=req.method==='POST'
  if(post&&req.headers.origin!==origin){res.writeHead(403);res.end();return}
  last=Date.now()
  const route=url.slice(base.length)||'studio.html'
  if(!post&&['studio.html','studio.js','studio.css','i18n.js','logo.png'].includes(route))return serve(req,res,path.join(web,route))
  if(!post&&route.startsWith('example/')&&exampleMedia.includes(route.slice(8))&&fs.existsSync(path.join(example,route.slice(8))))return serve(req,res,path.join(example,route.slice(8)))
  if(route==='example'&&!post)return json({input:hasExample(exampleInputs),preview:hasExample(exampleMedia)})
  if(route==='env'&&!post)return json({items:await checkEnv({portrait:helper})})
  if(route==='resumable'&&!post)return json({id:recover&&jobs.has(recover.id)?recover.id:null})
  if(route==='ping')return json({ok:true})
  if(route==='create'&&post){
   check(![...jobs.values()].some(j=>j.state==='generating'),'busy')
   const form=await new Response(await body(req,102*1024*1024),{headers:{'content-type':req.headers['content-type']}}).formData()
   const files=form.getAll('photo'),demo=form.get('demo')==='yes'
   check(demo||files.length>=1&&files.length<=5,'count')
   check(!demo||hasExample(exampleInputs),'noExample')
   check(files.every(f=>f.size>0&&f.size<=20*1024*1024),'fileSize')
   const id=randomBytes(12).toString('hex'),dir=path.join(root,id)
   fs.mkdirSync(dir)
   const j={dir,id,demo,count:demo?1:files.length,ctrl:new AbortController(),variants:[],files:[],progress:3}
   if(demo)exampleInputs.forEach((n,i)=>fs.copyFileSync(path.join(example,n),getFile(j,i?'gen'+(i-1)+'.png':'0.input')))
   else for(const [i,f] of files.entries())fs.writeFileSync(getFile(j,i+'.input'),Buffer.from(await f.arrayBuffer()))
   jobs.set(id,j);prepare(j);return json({id})
  }
  const [id,action,file]=route.split('/'),j=jobs.get(id)
  check(j,'noJob')
  if(!post){
   if(action==='status')return json({state:j.state,note:j.note?.(lang),progress:j.progress,format:j.format,videoLang:j.videoLang,redo:j.redo||null,redoError:j.redoError?.(lang)||null,demo:j.demo})
   if(action==='view')return serve(req,res,path.join(web,'templates',(j.format==='tall'?'index_vertical':'index')+'.html'))
   if(action==='setup.js')return serve(req,res,getFile(j,action))
   if(action==='assets'&&['before.png','after.png','after_b.png','after_c.png'].includes(file))return serve(req,res,getFile(j,file))
   if(action==='video.mp4'&&(j.state==='done'||j.redo&&fs.existsSync(getFile(j,'video.mp4'))))return serve(req,res,getFile(j,'video.mp4'))
  }else{
   if(action==='remove'){j.ctrl.abort();j.redoCtrl?.abort();jobs.delete(id);fs.rmSync(j.dir,{recursive:true,force:true});return json({ok:true})}
   if(action==='retry'&&j.state==='error'&&!j.restoring){if(j.files.length<j.count){j.files=[];j.eyes=null}prepare(j);return json({ok:true})}
   if(action==='eyes'&&j.state==='eyes'){let pts=JSON.parse(await body(req,512));check(valid(pts),'eyesBad');prepare(j,pts);return json({ok:true})}
   if(action==='start'&&['ready','render','done'].includes(j.state)){
    const format=String(await body(req,20));check(['wide','tall'].includes(format),'format')
    j.state='render';j.format=format;j.videoLang=lang;j.next=0
    fs.mkdirSync(getFile(j,'frames'),{recursive:true});return json({ok:true})
   }
   if(action==='redo'){
    const which=String(await body(req,8))
    check(['A','B','C','ABC'].includes(which)&&['ready','done'].includes(j.state)&&!j.demo&&![...jobs.values()].some(o=>o.state==='generating'),'redoInvalid')
    redo(j,which);return json({ok:true})
   }
   if(action==='stop'){
    // Stops a redo or a composition; the finished images are always kept.
    j.redoCtrl?.abort()
    if(j.state==='encoding'){j.encodeCtrl.abort();await j.encoded}
    else if(j.state==='render'){fs.rmSync(getFile(j,'frames'),{recursive:true,force:true});j.state='ready';j.note=say('ready')}
    return json({ok:true})
   }
   if(action==='frame'&&j.state==='render'){
    const n=Number(file);check(Number.isInteger(n)&&n===j.next&&n<960,'frameOrder')
    const bytes=await body(req,6*1024*1024);check(j.state==='render','stale');check(bytes[0]===255&&bytes[1]===216,'frameData')
    fs.writeFileSync(getFile(j,'frames/'+String(n).padStart(4,'0')+'.jpg'),bytes)
    if(++j.next===960)j.encoded=encode(j)
    return json({ok:true})
   }
  }
  throw new Fail('stale')
 }catch(e){res.statusCode=400;json({error:reason(e,lang)})}
})
if(recover){
 const id=recover.id,dir=path.join(root,id)
 fs.mkdirSync(dir)
 for(const name of ['0.input','gen0.png','gen1.png','gen2.png']){
  const original=path.join(path.dirname(recoveryPath),name)
  if(fs.existsSync(original))fs.copyFileSync(original,path.join(dir,name))
 }
 const job={id,dir,ctrl:new AbortController(),demo:false,restoring:true,count:1,files:[],variants:[],progress:3}
 jobs.set(id,job)
 await prepare(job)
 job.restoring=false
 const savedMovie=path.join(path.dirname(recoveryPath),'video.mp4')
 if(job.state==='ready'&&recover.format&&fs.existsSync(savedMovie)){
  await checkVideo(savedMovie,recover.format)
  fs.copyFileSync(savedMovie,path.join(dir,'video.mp4'))
  job.state='done';job.note=say('done');job.progress=100;job.format=recover.format
 }
}
server.listen(recover?.port||0,'127.0.0.1',()=>{
 origin='http://127.0.0.1:'+server.address().port
 console.log(origin+base)
 if(!process.argv.includes('--no-open'))openWorkspace(origin+base)
})
