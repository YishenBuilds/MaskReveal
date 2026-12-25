// What this computer needs before it can generate and export. Only exit codes and
// version strings are used; Codex login output is discarded unread.
import {execFile,spawn} from 'node:child_process'
import fs from 'node:fs'
import {promisify} from 'node:util'
const run=promisify(execFile)
export const MIN_NODE=22
async function output(cmd,args){
 try{return (await run(cmd,args,{timeout:15000})).stdout}catch{return null}
}
function succeeds(cmd,args){
 return new Promise(resolve=>{
  const child=spawn(cmd,args,{stdio:'ignore',timeout:15000})
  child.on('error',()=>resolve(false))
  child.on('close',code=>resolve(code===0))
 })
}
export async function checkEnv({portrait,node=process.versions.node}={}){
 const [ffmpeg,ffprobe,encoders,codex]=await Promise.all([
  output('ffmpeg',['-version']),output('ffprobe',['-version']),output('ffmpeg',['-hide_banner','-encoders']),output('codex',['--version'])])
 const login=codex!==null&&await succeeds('codex',['login','status'])
 const version=text=>text?.match(/\d+\.\d+(\.\d+)?/)?.[0]||''
 return [
  {id:'node',ok:Number(node.split('.')[0])>=MIN_NODE,version:node},
  {id:'ffmpeg',ok:ffmpeg!==null&&ffprobe!==null&&!!encoders?.includes('libx264'),version:version(ffmpeg)},
  {id:'codex',ok:codex!==null,version:version(codex)},
  {id:'login',ok:login},
  {id:'helper',ok:!!portrait&&fs.existsSync(portrait)}
 ]
}
