import fs from 'node:fs'
import path from 'node:path'
import {execFileSync} from 'node:child_process'
const root=path.resolve(process.argv[2]||path.join(import.meta.dirname,'..'))
const rules=[
 ['absolute home path',/(\/Users\/|\/home\/)(?!Shared\b|runner\b)[A-Za-z0-9._-]+|[A-Z]:\\Users\\[A-Za-z0-9._-]+/],
 ['email address',/[A-Za-z0-9._%+-]+@(?!example\.(com|org)\b|users\.noreply\.github\.com\b)[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/],
 ['API key or token',/\bsk-[A-Za-z0-9_-]{20,}|\bgh[pousr]_[A-Za-z0-9]{30,}|\bgithub_pat_[A-Za-z0-9_]{30,}|\beyJ[A-Za-z0-9_-]{15,}\.eyJ|\bAKIA[0-9A-Z]{16}\b|\bxox[baprs]-[A-Za-z0-9-]{10,}|Bearer [A-Za-z0-9._-]{25,}|-----BEGIN [A-Z ]*PRIVATE KEY/],
 ['session or thread id',/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b|127\.0\.0\.1:\d+\/[0-9a-f]{40}/i]
]
function files(){
 try{
  return execFileSync('git',['-C',root,'ls-files','-co','--exclude-standard','-z'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).split('\0').filter(Boolean)
 }catch{
  return fs.readdirSync(root,{recursive:true}).filter(f=>!/(^|\/)(\.git|dist|build|node_modules)(\/|$)/.test(f)&&fs.statSync(path.join(root,f)).isFile())
 }
}
function pngMetadata(b){
 const found=[]
 for(let at=8;at+8<=b.length;at+=12+b.readUInt32BE(at)){
  const type=b.toString('latin1',at+4,at+8)
  if(['tEXt','zTXt','iTXt','eXIf','caBX','tIME'].includes(type))found.push(type)
 }
 return found
}
function jpegMetadata(b){
 const found=[]
 for(let at=2;at+4<=b.length&&b[at]===0xff&&b[at+1]!==0xda;at+=2+b.readUInt16BE(at+2)){
  const marker=b[at+1]
  if([0xe1,0xeb,0xed,0xfe].includes(marker))found.push('segment '+marker.toString(16))
 }
 return found
}
function containerTags(file){
 const out=execFileSync('ffprobe',['-v','error','-show_entries','format_tags:stream_tags','-of','json',file],{encoding:'utf8'})
 const {format,streams=[]}=JSON.parse(out)
 const allowed=['major_brand','minor_version','compatible_brands','encoder','language','handler_name','vendor_id']
 return [format,...streams].flatMap(x=>Object.keys(x?.tags||{})).filter(k=>!allowed.includes(k))
}
const problems=[]
let count=0
for(const name of files()){
 const file=path.join(root,name)
 if(!fs.existsSync(file))continue
 const b=fs.readFileSync(file);count++
 const magic=b.subarray(0,4).toString('hex')
 if(['cffaedfe','cafebabe'].includes(magic))problems.push(name+': compiled binary')
 if(/(^|\/)\.env|\.(log|jsonl|pem|p12|key)$/i.test(name))problems.push(name+': log or secret file')
 const text=b.toString('latin1')
 for(const [label,rule] of rules){
  const hit=rule.exec(name)||rule.exec(text)
  if(hit)problems.push(name+': '+label+' ('+hit[0].slice(0,12)+'…)')
 }
 const tags=magic==='89504e47'?pngMetadata(b):magic.startsWith('ffd8')?jpegMetadata(b):/\.(mp4|mov|wav|mp3|m4a|gif|webp|heic)$/i.test(name)?containerTags(file):[]
 if(tags.length)problems.push(name+': media metadata ('+[...new Set(tags)].join(', ')+')')
}
for(const p of problems)console.error(p)
console.log('checked '+count+' files, '+problems.length+' problem(s)')
process.exit(problems.length?1:0)
