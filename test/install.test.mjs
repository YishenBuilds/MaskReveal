// install.sh with fake brew and codex on PATH; nothing is installed or built.
// expect provides the terminal that the script's questions require.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {spawnSync} from 'node:child_process'
import {root} from './helpers.mjs'
const skip=process.platform!=='darwin'

function sandbox({codex}){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'maskreveal-install-'))
 const bin=path.join(dir,'bin'), log=path.join(dir,'calls.log'), dest=path.join(dir,'Apps')
 fs.mkdirSync(bin);fs.mkdirSync(path.join(dir,'scripts'))
 fs.copyFileSync(path.join(root,'scripts','install.sh'),path.join(dir,'scripts','install.sh'))
 const script=(file,body)=>fs.writeFileSync(file,'#!/bin/sh\n'+body+'\n',{mode:0o755})
 // Stands in for the real build so the repository's dist/ is left alone.
 script(path.join(dir,'scripts','build.sh'),'mkdir -p "${0%/*}/../dist/MaskReveal.app/Contents"')
 fs.symlinkSync(process.execPath,path.join(bin,'node'))
 for(const name of ['ffmpeg','ffprobe'])script(path.join(bin,name),'exit 0')
 script(path.join(bin,'brew'),`echo "brew $*" >> "${log}"`)
 if(codex)script(path.join(bin,'codex'),`echo "codex $*" >> "${log}"\n[ "$*" = "login status" ] && exit 1\nexit 0`)
 // Terminal's usual locale. In it, macOS's bash 3.2 reads non-ASCII bytes after $NAME as part of the name.
 const env={...process.env,LC_ALL:'en_US.UTF-8',PATH:bin+':/usr/bin:/bin:/usr/sbin:/sbin'}
 const args=[path.join(dir,'scripts','install.sh'),'--dest',dest,'--no-open']
 return {dir,dest,
  calls:()=>fs.existsSync(log)?fs.readFileSync(log,'utf8').trim().split('\n'):[],
  // Without a terminal every question counts as "no".
  plain:()=>spawnSync('/bin/bash',args,{env,encoding:'utf8',input:'',timeout:60000}),
  answer:reply=>spawnSync('/usr/bin/expect',['-c',`
   set timeout 30
   spawn /bin/bash ${args.map(a=>'{'+a+'}').join(' ')}
   expect {
    "y/N" { send "${reply}\\r" }
    timeout { exit 98 }
    eof { exit 99 }
   }
   expect eof
   exit [lindex [wait] 3]
  `],{env,encoding:'utf8',timeout:60000}),
  remove:()=>fs.rmSync(dir,{recursive:true,force:true})
 }
}
for(const [name,run] of [['answering no',box=>box.answer('n')],['no terminal',box=>box.plain()]]){
 test('install.sh stops cleanly on a missing tool: '+name,{skip},()=>{
  const box=sandbox({codex:false})
  try{
   const r=run(box)
   assert.equal(r.status,1,r.stdout+r.stderr)
   assert.match(r.stdout,/Codex CLI/)
   assert.match(r.stdout,/Stopped|已停止/)
   assert.deepEqual(box.calls(),[])
   assert.ok(!fs.existsSync(box.dest))
  }finally{box.remove()}
 })
 test('install.sh does not sign in without consent: '+name,{skip},()=>{
  const box=sandbox({codex:true})
  try{
   const r=run(box)
   assert.equal(r.status,0,r.stdout+r.stderr)
   assert.match(r.stdout,/codex login/)
   assert.deepEqual(box.calls(),['codex login status'])
   assert.ok(fs.existsSync(path.join(box.dest,'MaskReveal.app')))
  }finally{box.remove()}
 })
}
test('shell scripts put braces around variables followed by non-ASCII text',()=>{
 const files=['Install.command',...fs.readdirSync(path.join(root,'scripts')).filter(f=>f.endsWith('.sh')).map(f=>path.join('scripts',f))]
 for(const f of files)assert.doesNotMatch(fs.readFileSync(path.join(root,f),'utf8'),/\$[A-Za-z_]\w*[^\x00-\x7F]/,f)
})
