import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {checkEnv} from '../src/env.mjs'
import {sandbox,startServer,fakes} from './helpers.mjs'
const which=cmd=>execFileSync('/usr/bin/which',[cmd],{encoding:'utf8'}).trim()
const state=items=>Object.fromEntries(items.map(i=>[i.id,i.ok]))

// Run a check with PATH limited to the named real tools and, optionally, the fake codex.
async function check(box,{tools=[],codex=true,login=true,...options}={}){
 const bin=fs.mkdtempSync(path.join(box.dir,'bin-'))
 for(const t of tools)fs.symlinkSync(which(t),path.join(bin,t))
 const saved={...process.env}
 box.set({login})
 Object.assign(process.env,box.env,{PATH:(codex?fakes+path.delimiter:'')+bin+path.delimiter+'/bin'})
 try{return await checkEnv({portrait:box.image,...options})}
 finally{for(const k of Object.keys(process.env))if(!(k in saved))delete process.env[k];Object.assign(process.env,saved)}
}
test('every missing requirement is reported on its own',async()=>{
 const box=sandbox(), tools=['ffmpeg','ffprobe']
 try{
  assert.deepEqual(state(await check(box,{tools})),{node:true,ffmpeg:true,codex:true,login:true,helper:true})
  assert.equal(state(await check(box,{tools,node:'18.0.0'})).node,false)
  assert.equal(state(await check(box,{tools:['ffmpeg']})).ffmpeg,false)
  assert.equal(state(await check(box,{})).ffmpeg,false)
  const none=state(await check(box,{tools,codex:false}))
  assert.equal(none.codex,false);assert.equal(none.login,false)
  const out=await check(box,{tools,login:false})
  assert.equal(state(out).login,false);assert.equal(state(out).codex,true)
  assert.ok(!JSON.stringify(out).includes('secret'))
  assert.equal(state(await check(box,{tools,portrait:path.join(box.dir,'missing')})).helper,false)
 }finally{box.remove()}
})
test('the page still opens when Codex is signed out',async()=>{
 const box=sandbox(), app=await startServer(box)
 try{
  box.set({login:false})
  assert.equal((await fetch(app.url)).status,200)
  assert.equal(state((await app.get('env')).items).login,false)
 }finally{await app.stop();box.remove()}
})
