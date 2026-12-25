// Real FFmpeg export in both formats. Frames are synthetic; only the first
// request of a session generates images, so switching format costs nothing.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
import {sandbox,startServer} from './helpers.mjs'

test('wide and tall exports: 960 frames, 32 s, soundtrack, no new generation',{timeout:600000},async()=>{
 const box=sandbox(), app=await startServer(box)
 try{
  const {id}=await app.create()
  assert.equal((await app.settle(id)).state,'ready')
  const made=box.calls().length
  for(const [format,w,h] of [['wide',1920,1080],['tall',1080,1920]]){
   const jpg=path.join(box.dir,format+'.jpg')
   execFileSync('ffmpeg',['-nostdin','-v','error','-f','lavfi','-i',`color=c=0x223344:size=${w}x${h}`,'-frames:v','1',jpg])
   const frame=fs.readFileSync(jpg)
   assert.equal((await app.post(id+'/start',format)).status,200)
   assert.equal((await app.post(id+'/frame/5',frame)).status,400)
   for(let n=0;n<960;n++)assert.equal((await app.post(id+'/frame/'+n,frame)).status,200)
   const s=await app.settle(id)
   assert.equal(s.state,'done',s.note)
   const mp4=path.join(box.dir,format+'.mp4')
   fs.writeFileSync(mp4,await app.bytes(id+'/video.mp4'))
   const {streams:[v,a]}=JSON.parse(execFileSync('ffprobe',['-v','error','-show_streams','-of','json',mp4],{encoding:'utf8'}))
   assert.deepEqual([v.width,v.height,v.nb_frames,+v.duration,v.codec_name],[w,h,'960',32,'h264'])
   assert.equal(a.codec_name,'aac')
   assert.ok(Math.abs(+a.duration-32)<.05)
  }
  // Cancelling while frames upload or while FFmpeg runs keeps the three images.
  const before=await app.bytes(id+'/assets/after_b.png')
  const frame=fs.readFileSync(path.join(box.dir,'wide.jpg'))
  for(const frames of [10,960]){
   await app.post(id+'/start','wide')
   for(let n=0;n<frames;n++)await app.post(id+'/frame/'+n,frame)
   assert.equal((await app.post(id+'/stop')).status,200)
   assert.equal((await app.get(id+'/status')).state,'ready')
   assert.equal((await app.post(id+'/frame/'+frames,frame)).status,400)
   assert.equal((await fetch(app.url+id+'/video.mp4')).status,400)
   assert.ok((await app.bytes(id+'/assets/after_b.png')).equals(before))
  }
  await app.post(id+'/start','wide')
  for(let n=0;n<960;n++)await app.post(id+'/frame/'+n,frame)
  assert.equal((await app.settle(id)).state,'done')
  assert.equal(box.calls().length,made)
 }finally{await app.stop();box.remove()}
})
