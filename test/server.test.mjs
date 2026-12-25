import {test,before,after,beforeEach} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {sandbox,startServer,raw,sleep} from './helpers.mjs'
import {classify} from '../src/diagnostics.mjs'
let box,app
before(async()=>{box=sandbox();app=await startServer(box)})
after(async()=>{await app.stop();box.remove()})
beforeEach(()=>{box.set({});fs.rmSync(box.plan+'.calls',{force:true})})
const variants=()=>box.calls().map(c=>c.variant).sort().join('')
const images=async id=>Object.fromEntries(await Promise.all(['after','after_b','after_c'].map(async n=>[n,await app.bytes(id+'/assets/'+n+'.png')])))
async function ready(){
 const {id}=await app.create()
 assert.equal((await app.settle(id)).state,'ready')
 fs.rmSync(box.plan+'.calls',{force:true})
 return id
}
async function redo(id,which){
 assert.equal((await app.post(id+'/redo',which)).status,200)
 return app.settle(id)
}

test('one photo: A first, then B and C from a head crop of A',async()=>{
 const {id}=await app.create()
 const s=await app.settle(id)
 assert.equal(s.state,'ready')
 const calls=box.calls()
 assert.deepEqual(calls[0].inputs,['before.png'])
 assert.equal(variants(),'ABC')
 assert.deepEqual(calls.slice(1).map(c=>c.inputs),[['head.png'],['head.png']])
 assert.ok((await app.bytes(id+'/setup.js')).toString().startsWith('window.MASK='))
})
test('five photos are all sent as references for A',async()=>{
 const photo=fs.readFileSync(box.image)
 const {id}=await app.create(Array(5).fill(photo))
 assert.equal((await app.settle(id)).state,'ready')
 assert.deepEqual(box.calls()[0].inputs,['before.png','ref1.png','ref2.png','ref3.png','ref4.png'])
})
test('generation runs read-only with shell and plugins disabled',async()=>{
 await ready().catch(()=>{})
 const {id}=await app.create();await app.settle(id)
 const args=box.calls()[0].args.join(' ')
 for(const part of ['--sandbox read-only','--disable shell_tool','--disable plugins','--ignore-user-config','--ephemeral'])assert.ok(args.includes(part),part)
})
test('upload count and size are limited; bad and multi-face photos are explained in both languages',async()=>{
 const photo=fs.readFileSync(box.image)
 assert.equal((await app.create([])).status,400)
 assert.equal((await app.create(Array(6).fill(photo))).status,400)
 assert.match((await app.create([Buffer.alloc(20*1024*1024+1)])).error,/20 MB/)
 let {id}=await app.create([Buffer.from('BAD not an image')])
 assert.match((await app.settle(id)).note,/无法处理照片/)
 assert.match((await app.settle(id,'?lang=en')).note,/could not be processed/)
 ;({id}=await app.create([Buffer.from('TWO faces')]))
 assert.match((await app.settle(id)).note,/多张脸/)
 assert.equal(box.calls().length,0)
})
test('pupils are chosen by hand when none are detected',async()=>{
 const {id}=await app.create([Buffer.from('NOEYES')])
 box.set({})
 let s=await app.settle(id)
 if(s.state==='eyes'){
  assert.equal((await app.post(id+'/eyes','[[900,700],[500,700]]')).status,400)
  assert.equal((await app.post(id+'/eyes','[[560,700],[940,720]]')).status,200)
  s=await app.settle(id)
 }
 assert.equal(s.state,'ready')
})
test('retry only creates what is missing',async()=>{
 box.set({C:'moderation'})
 const {id}=await app.create()
 let s=await app.settle(id,'?lang=en')
 assert.equal(s.state,'error')
 assert.match(s.note,/Kept A, B\. C failed\..*moderation.*sexual/)
 fs.rmSync(box.plan+'.calls');box.set({})
 await app.post(id+'/retry')
 assert.equal((await app.settle(id)).state,'ready')
 assert.equal(variants(),'C')
})
for(const [mode,message] of [['limit',/额度不足/],['logout',/codex login/],['fail',/未收到图片/]])
 test('A failing with '+mode+' stops before B and C',async()=>{
  box.set({A:mode})
  const {id}=await app.create()
  const s=await app.settle(id)
  assert.equal(s.state,'error')
  assert.match(s.note,message)
  assert.equal(variants(),'A')
 })
test('a usage limit says when to try again, without the rest of the message',async()=>{
 box.set({A:'limit-at'})
 const {id}=await app.create()
 const zh=(await app.settle(id)).note, en=(await app.settle(id,'?lang=en')).note
 assert.match(zh,/生图额度已用完，3:49 PM 后可重试/)
 assert.match(en,/Try again after 3:49 PM\./)
 for(const note of [zh,en])assert.ok(!/credits|http|hit your/i.test(note),note)
})
test('only a short, plain reset time is taken from a limit message',()=>{
 const until=tail=>classify('','You’ve hit your usage limit. Please try again at '+tail).until
 assert.equal(until('3:49 PM.'),'3:49 PM')
 assert.equal(until('Dec 30th, 2026 3:49 PM.'),'Dec 30th, 2026 3:49 PM')
 for(const tail of ['<img src=x> 3:49.','the usual time.','3:49 '+'x'.repeat(60)+'.','https://example.com/3:49'])
  assert.equal(until(tail),undefined,tail)
 assert.equal(classify('','usage limit reached').message,'生图额度不足或请求受限，请稍后重试。')
})
test('redo one expression leaves the other two untouched',async()=>{
 const id=await ready(), old=await images(id)
 assert.equal((await redo(id,'B')).state,'ready')
 assert.equal(variants(),'B')
 const next=await images(id)
 assert.ok(!next.after_b.equals(old.after_b))
 assert.ok(next.after.equals(old.after)&&next.after_c.equals(old.after_c))
})
test('redo A alone keeps B and C; redo all regenerates from the new A',async()=>{
 const id=await ready(), old=await images(id)
 await redo(id,'A')
 assert.equal(variants(),'A')
 assert.deepEqual(box.calls()[0].inputs,['before.png'])
 let next=await images(id)
 assert.ok(!next.after.equals(old.after)&&next.after_b.equals(old.after_b)&&next.after_c.equals(old.after_c))
 fs.rmSync(box.plan+'.calls')
 await redo(id,'ABC')
 assert.equal(variants(),'ABC')
 const all=await images(id)
 for(const k in all)assert.ok(!all[k].equals(next[k]),k)
})
test('a failed redo keeps the old image and reports why',async()=>{
 const id=await ready(), old=await images(id)
 box.set({C:'limit'})
 let s=await redo(id,'C')
 assert.equal(s.state,'ready')
 assert.match(s.redoError,/C 重做失败，保留原图.*额度/)
 assert.ok((await images(id)).after_c.equals(old.after_c))
 fs.rmSync(box.plan+'.calls');box.set({A:'moderation'})
 s=await redo(id,'ABC')
 assert.equal(variants(),'A')
 assert.ok((await images(id)).after.equals(old.after))
 assert.equal((await app.post(id+'/redo','D')).status,400)
})
test('cancelling a redo keeps the finished set',async()=>{
 const id=await ready(), old=await images(id)
 box.set({B:'hang'})
 await app.post(id+'/redo','B')
 await sleep(400)
 assert.equal((await app.get(id+'/status')).redo,'B')
 assert.equal((await app.post(id+'/redo','C')).status,400)
 await app.post(id+'/stop')
 const s=await app.settle(id)
 assert.equal(s.state,'ready');assert.equal(s.redoError,null)
 assert.ok((await images(id)).after_b.equals(old.after_b))
})
test('a hung generation times out',async()=>{
 const slow=await startServer(box,{MASKREVEAL_TIMEOUT_MS:'600'})
 try{
  box.set({A:'hang'})
  const {id}=await slow.create()
  assert.match((await slow.settle(id)).note,/超时/)
 }finally{await slow.stop()}
})
test('cancel and clear remove the task',async()=>{
 box.set({A:'hang'})
 const {id}=await app.create()
 await sleep(200)
 assert.match((await app.create()).error,/还在生成/)
 await app.post(id+'/remove')
 assert.equal((await fetch(app.url+id+'/status')).status,400)
})
test('other origins, hosts, sessions and paths are refused',async()=>{
 const base=new URL(app.url).pathname, host=new URL(app.url).host
 assert.equal((await raw(app.url,{path:base+'create',method:'POST'})).status,403)
 assert.equal((await raw(app.url,{path:base+'create',method:'POST',headers:{origin:'https://example.com'}})).status,403)
 assert.equal((await raw(app.url,{path:base+'studio.html',headers:{host:'example.com'}})).status,404)
 assert.equal((await raw(app.url,{path:'/'+'0'.repeat(40)+'/studio.html'})).status,404)
 assert.equal((await raw(app.url,{path:'/studio.html',headers:{host}})).status,404)
 const id=await ready()
 for(const route of ['../src/server.mjs','example/../../src/server.mjs','%2e%2e/LICENSE','src/server.mjs',id+'/assets/../setup.js',id+'/assets/0.input','/etc/passwd']){
  const r=await raw(app.url,{path:base+route})
  assert.notEqual(r.status,200,route)
  assert.ok(!r.body.includes('import '),route)
 }
 const page=await raw(app.url,{path:base})
 assert.equal(page.status,200)
 assert.match(page.headers['content-security-policy'],/default-src 'self'/)
})
test('without an example the page works and the demo is unavailable',async()=>{
 assert.deepEqual(await app.get('example'),{input:false,preview:false})
 assert.match((await app.create([],{demo:'yes'})).error,/没有内置示例/)
})
test('the example demo never calls Codex',async()=>{
 const dir=path.join(box.dir,'example');fs.mkdirSync(dir)
 for(const n of ['photo.jpg','gen0.jpg','gen1.jpg','gen2.jpg'])fs.copyFileSync(box.image,path.join(dir,n))
 try{
  assert.equal((await app.get('example')).input,true)
  const {id}=await app.create([],{demo:'yes'})
  const s=await app.settle(id)
  assert.equal(s.state,'ready');assert.equal(s.demo,true)
  assert.equal(box.calls().length,0)
  assert.equal((await app.post(id+'/redo','A')).status,400)
 }finally{fs.rmSync(dir,{recursive:true})}
})
