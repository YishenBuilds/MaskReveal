import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {execFileSync,spawnSync} from 'node:child_process'
import {root} from './helpers.mjs'
import {msg,languages} from '../src/messages.mjs'

test('privacy scan passes on the repository',()=>{
 const r=spawnSync(path.join(root,'scripts','check-private.sh'),{encoding:'utf8'})
 assert.equal(r.status,0,r.stderr)
})
test('privacy scan catches paths, addresses, tokens, sessions and metadata',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'maskreveal-private-'))
 try{
  fs.writeFileSync(path.join(dir,'path.txt'),'/Us'+'ers/someone/file')
  fs.writeFileSync(path.join(dir,'mail.txt'),'someone'+'@'+'mail.invalid-domain.io')
  fs.writeFileSync(path.join(dir,'key.txt'),'sk-'+'a'.repeat(40))
  fs.writeFileSync(path.join(dir,'id.txt'),['1234abcd','1234','1234','1234','1234abcd5678'].join('-'))
  // A PNG signature followed by one text chunk.
  fs.writeFileSync(path.join(dir,'tagged.png'),Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),Buffer.from([0,0,0,3]),Buffer.from('tEXtk\0v'),Buffer.alloc(4)]))
  const r=spawnSync(path.join(root,'scripts','check-private.sh'),[dir],{encoding:'utf8'})
  assert.equal(r.status,1)
  for(const name of ['path.txt','mail.txt','key.txt','id.txt','tagged.png'])assert.ok(r.stderr.includes(name),name)
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})
test('server messages exist in every language',()=>{
 const sample={made:['A'],errors:[{letter:'B',reason:'x'}],done:['A'],which:'A'}
 const source=fs.readFileSync(path.join(root,'src','messages.mjs'),'utf8')
 const keys=new Set([...source.matchAll(/^  (\w+):/gm)].map(m=>m[1]))
 for(const key of keys)for(const lang of languages)
  assert.ok(lang==='zh'||msg(lang,key,sample)!==msg('zh',key,sample),key+' '+lang)
})
test('the Vision helper compiles and returns a 1500x2000 image',{skip:process.platform!=='darwin',timeout:300000},()=>{
 execFileSync(path.join(root,'scripts','build.sh'),['--helper-only'])
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'maskreveal-helper-'))
 try{
  const src=path.join(dir,'in.png'), out=path.join(dir,'out.png')
  execFileSync('ffmpeg',['-nostdin','-v','error','-f','lavfi','-i','color=c=gray:size=900x1200','-frames:v','1',src])
  const result=JSON.parse(execFileSync(path.join(root,'build','bin','portrait'),[src,out],{encoding:'utf8'}))
  assert.equal(result.count,0)
  const png=fs.readFileSync(out)
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[1500,2000])
 }finally{fs.rmSync(dir,{recursive:true,force:true})}
})
