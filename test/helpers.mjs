import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import {spawn,execFileSync} from 'node:child_process'
export const root=path.dirname(import.meta.dirname)
export const fakes=path.join(import.meta.dirname,'fakes')
export const sleep=ms=>new Promise(r=>setTimeout(r,ms))
// A scratch folder holding the fake account, the fake plan and the image fixture.
export function sandbox(){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'maskreveal-test-'))
 const image=path.join(dir,'fixture.png'), plan=path.join(dir,'plan.json')
 execFileSync('ffmpeg',['-nostdin','-v','error','-f','lavfi','-i','testsrc2=size=1500x2000','-frames:v','1',image])
 fs.mkdirSync(path.join(dir,'tmp'))
 const box={dir,image,plan,
  set(next){fs.writeFileSync(plan,JSON.stringify(next))},
  calls(){return fs.existsSync(plan+'.calls')?fs.readFileSync(plan+'.calls','utf8').trim().split('\n').map(JSON.parse):[]},
  env:{...process.env,PATH:fakes+path.delimiter+process.env.PATH,FAKE_NODE:process.execPath,FAKE_PLAN:plan,FAKE_IMAGE:image,CODEX_HOME:path.join(dir,'codex'),TMPDIR:path.join(dir,'tmp'),
   MASKREVEAL_PORTRAIT:path.join(fakes,'portrait'),MASKREVEAL_EXAMPLE:path.join(dir,'example')},
  remove(){fs.rmSync(dir,{recursive:true,force:true})}
 }
 box.set({})
 return box
}
export async function startServer(box,extra={}){
 const child=spawn(process.execPath,[path.join(root,'src','server.mjs'),'--no-open'],{env:{...box.env,...extra},stdio:['ignore','pipe','inherit']})
 const url=await new Promise((resolve,reject)=>{child.stdout.once('data',d=>resolve(String(d).trim()));child.once('exit',c=>reject(Error('server exited '+c)))})
 const origin=new URL(url).origin
 const api={url,origin,child,
  async get(route){const r=await fetch(url+route);return r.json()},
  async post(route,body='',headers={}){const r=await fetch(url+route,{method:'POST',body,headers:{origin,...headers}});return {status:r.status,...await r.json().catch(()=>({}))}},
  async bytes(route){const r=await fetch(url+route);if(!r.ok)throw Error(route+' '+r.status);return Buffer.from(await r.arrayBuffer())},
  async create(files=[fs.readFileSync(box.image)],fields={}){
   const form=new FormData()
   files.forEach((b,i)=>form.append('photo',new Blob([b]),'photo'+i+'.png'))
   for(const [k,v] of Object.entries(fields))form.set(k,v)
   return api.post('create',form)
  },
  async settle(id,query=''){
   for(let i=0;i<600;i++){
    const s=await api.get(id+'/status'+query)
    if(!['generating','encoding'].includes(s.state))return s
    await sleep(50)
   }
   throw Error('task did not settle')
  },
  async stop(){if(child.exitCode!==null)return;const done=new Promise(r=>child.once('exit',r));child.kill('SIGTERM');await done}
 }
 return api
}
// fetch() normalises paths; this sends them exactly as written.
export function raw(url,{path:target,method='GET',headers={}}){
 const {hostname,port}=new URL(url)
 return new Promise((resolve,reject)=>{
  const req=http.request({hostname,port,path:target,method,headers},res=>{
   let body='';res.on('data',d=>body+=d);res.on('end',()=>resolve({status:res.statusCode,body,headers:res.headers}))
  })
  req.on('error',reject);req.end()
 })
}
