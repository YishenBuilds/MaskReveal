import {t,lang,setLang,applyText} from './i18n.js'
const $=s=>document.getElementById(s), video=$('video'), make=$('make')
const spots=[3,7,13,19,29]
let files=[],urls=[],format='wide',job='',busy=false,finished='',demo=false,fail=false,run=0,frames=[],thumbs=[],result=false,redoing=false,composing=false,composed=false,revision=0,videoLang='zh',example={input:false,preview:false},envItems=null
// A finished video matches one format and one caption language.
const wanted=()=>format+':'+lang
const send=async(route,body)=>{
 const response=await fetch(route+'?lang='+lang,body==null?{}:{method:'POST',body})
 const obj=await response.json()
 if(!response.ok)throw Error(obj.error||t('connect'))
 return obj
}
function progress(note,value){$('progress').hidden=false;$('note').textContent=note;$('progress').querySelector('progress').value=value}
function controls(){
 $('drop').disabled=busy||files.length>=5;$('reset').disabled=busy
 document.querySelectorAll('#formats button,#thumbs button').forEach(b=>b.disabled=busy)
 $('demo').hidden=!example.input||busy||files.length>0||!!job
 make.disabled=busy; $('make').hidden=finished===wanted()&&!busy
 make.textContent=busy?t('making'):fail?t('retry'):finished===wanted()?t('saveVideo'):job?t(format==='tall'?'composeTall':'composeWide'):t('make')
 $('redo').hidden=!job||demo||busy||fail||!composed
 if($('redo').hidden)$('ask').hidden=true
 $('save').hidden=!result
 $('chosen').hidden=!files.length&&!job
 $('hint').textContent=demo?t('demoHint'):finished?t('switchFormat'):files.length>1?t('pickHint'):t('firstHint')
}
function preview(path,shots){
 result=!!path;$('calibrate').hidden=true
 const shown=result||example.preview
 video.hidden=!shown;$('empty').hidden=shown
 $('heading').textContent=t(result?'result':'original')
 $('spec').textContent=(format==='wide'?'1920 × 1080':'1080 × 1920')+'　/　00:32'
 if(shown){video.poster=path?shots[0]||'':'example/'+format+'.jpg';video.src=path||'example/'+format+'.mp4'}
 else{video.removeAttribute('src');video.removeAttribute('poster');video.load()}
 $('scenes').replaceChildren()
 if(shown)spots.forEach((at,i)=>{
  const b=document.createElement('button'),img=new Image(),desc=document.createElement('div')
  img.alt='';img.src=shots?.[i]||'example/'+format+at+'.jpg'
  desc.innerHTML='<span>00:'+String(at).padStart(2,'0')+'</span>'+t('spots')[i]
  b.append(img,desc);b.onclick=()=>{video.currentTime=at;video.play().catch(()=>{})}
  $('scenes').append(b)
 })
 if(result){$('save').href=path;$('save').download=t('fileName',{tall:format==='tall'})}
 controls()
}
video.ontimeupdate=()=>[...$('scenes').children].forEach((b,i)=>b.classList.toggle('on',video.currentTime>=[2.6,5,10.8,17,26.6][i]&&video.currentTime<[5,10.8,17,26.6,33][i]))
function drawResults(){
 $('results').replaceChildren(...['A','B','C'].map((letter,i)=>{
  const item=document.createElement('div'),img=new Image(),name=document.createElement('span'),button=document.createElement('button')
  img.alt=letter;img.src=job+'/assets/'+['after','after_b','after_c'][i]+'.png?v='+revision
  name.textContent=letter+' '+t('names')[letter]
  button.textContent=t('redo');button.onclick=()=>ask(letter)
  item.append(img,name,button)
  return item
 }))
}
function ask(letter){
 const box=$('ask'),choices=letter==='A'?[['A',t('onlyA')],['ABC',t('allThree')]]:[[letter,t('start')]]
 box.querySelector('p').textContent=letter==='A'?t('askA'):t('askOne',{letter})
 box.querySelector('div').replaceChildren(...[...choices,['',t('cancel')]].map(([which,label])=>{
  const b=document.createElement('button')
  b.textContent=label;if(which)b.className='go'
  b.onclick=()=>{box.hidden=true;if(which)redo(which)}
  return b
 }))
 box.hidden=false
}
// Follow one redo: afterwards compose again if any image changed, otherwise keep the old video.
async function redo(which,resume=false){
 if(busy)return
 const n=++run
 busy=true;redoing=true;$('error').textContent='';video.pause();controls()
 try{
  if(!resume)await send(job+'/redo',which)
  let s
  while(true){
   s=await send(job+'/status');check(n)
   if(s.state!=='generating')break
   progress(s.note,52)
   await new Promise(r=>setTimeout(r,1200))
  }
  busy=false;redoing=false;$('progress').hidden=true
  if(s.state==='ready'){
   revision++;finished='';drawResults()
   await start(demo)
  }else if(resume){finished='';await start(demo,true)}
  else controls()
  if(s.redoError)$('error').textContent=s.redoError
 }catch(e){
  if(run!==n)return
  busy=false;redoing=false;$('progress').hidden=true;$('error').textContent=e.message;controls()
 }
}
function drawFiles(){
 urls.forEach(u=>URL.revokeObjectURL(u));urls=[];$('thumbs').replaceChildren()
 files.forEach((file,i)=>{
  const b=document.createElement('button'),img=new Image(),tag=document.createElement('i')
  img.alt=t('photo')+' '+(i+1);img.src=URL.createObjectURL(file);urls.push(img.src)
  img.onerror=()=>img.style.display='none'
  tag.textContent=i?t('ref')+' '+i:t('main')
  b.append(img,tag);b.onclick=()=>{if(!i)return;forget();files.unshift(...files.splice(i,1));drawFiles()}
  $('thumbs').append(b)
 })
 $('drop').classList.toggle('compact',files.length>0)
 $('drop').querySelector('strong').textContent=t(files.length===5?'full':files.length?'addRef':'drop')
 controls()
}
function forget(){
 ++run
 if(job)send(job+'/remove','').catch(()=>{})
 job='';busy=demo=fail=redoing=composing=composed=false;finished='';frames=[];thumbs=[]
 $('progress').hidden=true;$('error').textContent=''
 sessionStorage.removeItem('job');preview()
}
function add(list){
 if(!list.length||busy)return
 if(list.length+files.length>5){$('error').textContent=t('maxFive');return}
 if([...list].some(f=>!(/\.(jpg|jpeg|png|heic|heif|webp)$/i.test(f.name))||f.size>20971520)){ $('error').textContent=t('badFile');return }
 forget();files.push(...list);drawFiles()
}
$('drop').onclick=()=>$('files').click()
$('files').onchange=e=>{add(e.target.files);e.target.value=''}
for(const t of ['dragover','dragleave','drop'])document.addEventListener(t,e=>{e.preventDefault();$('drop').classList.toggle('over',t==='dragover');if(t==='drop')add(e.dataTransfer.files)})
$('reset').onclick=()=>{forget();files=[];drawFiles()}
// Once the images exist, cancelling only stops the current redo or composition.
async function stopComposing(){
 const n=++run
 composing=false;busy=true;finished='';$('progress').hidden=true;controls()
 await send(job+'/stop','').catch(e=>{$('error').textContent=e.message})
 if(run!==n)return
 busy=fail=false;composed=true;drawResults();preview()
}
$('cancel').onclick=()=>{
 if(redoing)return send(job+'/stop','').catch(()=>{})
 if(composing)return stopComposing()
 forget();drawFiles()
}
$('info').onclick=()=>$('help').showModal()
$('close').onclick=()=>$('help').close()
function select(type){
 format=type
 document.querySelectorAll('#formats button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.type===type)))
 if(finished.startsWith(format+':'))preview(job+'/video.mp4?t='+Date.now(),thumbs)
 else preview()
}
document.querySelectorAll('#formats button').forEach(b=>b.onclick=()=>select(b.dataset.type))
function check(n){if(run!==n)throw Error(t('cancelled'))}
async function manual(n){
 const img=new Image();img.src=job+'/assets/before.png';await img.decode();check(n)
 video.hidden=true;$('calibrate').hidden=false
 const canvas=$('eyes'),ctx=canvas.getContext('2d')
 let points=[]
 const reset=()=>{ctx.drawImage(img,0,0);points=[]}
 $('undo').onclick=reset;reset()
 return new Promise(resolve=>{
  canvas.onclick=async e=>{
   if(points.length===2)return
   let r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*1500,y=(e.clientY-r.top)/r.height*2000
   points.push([x,y]);ctx.beginPath();ctx.arc(x,y,28,0,Math.PI*2);ctx.strokeStyle='#ff7752';ctx.lineWidth=10;ctx.stroke()
   if(points.length===2)try{await send(job+'/eyes',JSON.stringify(points));$('error').textContent='';$('calibrate').hidden=true;video.hidden=false;resolve()}catch(e){$('error').textContent=e.message;reset()}
  }
 })
}
async function render(n){
 progress(t('animating'),53);video.pause()
 const captions=lang
 await send(job+'/start',format);check(n)
 finished='';result=false;composed=true;drawResults();controls()
 const iframe=document.createElement('iframe')
 iframe.setAttribute('aria-hidden','true')
 try{
  const loaded=new Promise((res,rej)=>{iframe.onload=res;iframe.onerror=rej})
  iframe.src=job+'/view?lang='+captions;document.body.append(iframe);await loaded
  const w=iframe.contentWindow;await w.ready
  if(!w.seek)throw Error(t('animationFailed'))
  const c=w.document.getElementById('c'),mini=document.createElement('canvas')
  mini.width=256;mini.height=144
  const context=mini.getContext('2d')
  frames=[]
  for(let f=0;f<960;f++){
   check(n);w.seek(f/30)
   if(spots.includes(f/30)){
    let width=144*c.width/c.height
    context.fillStyle='#0d0e0c';context.fillRect(0,0,256,144);context.drawImage(c,(256-width)/2,0,width,144)
    frames.push(mini.toDataURL('image/jpeg',.92))
   }
   const b64=c.toDataURL('image/jpeg',.97).split(',')[1]
   const blob=Uint8Array.fromBase64?Uint8Array.fromBase64(b64):Uint8Array.from(atob(b64),s=>s.charCodeAt(0));check(n)
   if(!blob)throw Error(t('memory'))
   await send(job+'/frame/'+f,blob)
   if(f%8===0)progress(t('frame',{n:f+1}),54+f/960*38)
  }
  thumbs=frames;videoLang=captions
 }finally{iframe.remove()}
}
function done(){
 busy=false;fail=composing=false;composed=true;finished=format+':'+videoLang;$('progress').hidden=true
 drawResults()
 preview(job+'/video.mp4?t='+Date.now(),thumbs)
}
async function start(useSample=false,resume=false){
 if(busy)return
 const n=++run,started=Date.now()
 busy=true;composing=false;$('error').textContent='';video.pause();controls()
 try{
  progress(t('preparing'),2)
  if(!job){
   demo=useSample
   const form=new FormData()
   if(demo)form.set('demo','yes')
   else files.forEach(f=>form.append('photo',f))
   const o=await send('create',form)
   if(run!==n){send(o.id+'/remove','').catch(()=>{});return}
   job=o.id;sessionStorage.setItem('job',JSON.stringify({job,demo}))
  }else if(fail&&!resume){
   const s=await send(job+'/status')
   if(s.state==='error')await send(job+'/retry','')
  }
  fail=false
  let rendered=resume
  while(true){
   check(n);const s=await send(job+'/status');check(n)
   if(s.state==='error')throw Error(s.note)
   if(s.state==='eyes'){progress(s.note,52);await manual(n);continue}
   if(s.state==='done'&&rendered){
    videoLang=s.videoLang||videoLang
    if(!thumbs.length){
     const v=document.createElement('video');v.muted=true;v.preload='auto'
     await new Promise((r,e)=>{v.onloadeddata=r;v.onerror=e;v.src=job+'/video.mp4'})
     const mini=document.createElement('canvas');mini.width=256;mini.height=144
     const ctx=mini.getContext('2d')
     for(let t of spots){await new Promise(r=>{v.onseeked=r;v.currentTime=t});const width=144*v.videoWidth/v.videoHeight;ctx.drawImage(v,(256-width)/2,0,width,144);thumbs.push(mini.toDataURL())}
    }
    check(n);done();break
   }
   if(['ready','render','done'].includes(s.state)){composing=true;await render(n);rendered=true;continue}
   if(s.state==='encoding')rendered=composing=true
   const seconds=Math.floor((Date.now()-started)/1000)
   const elapsed=String(Math.floor(seconds/60)).padStart(2,'0')+'∶'+String(seconds%60).padStart(2,'0')
   progress(s.note+(s.state==='generating'?'　'+elapsed:''),s.state==='encoding'?95:s.progress)
   await new Promise(r=>setTimeout(r,1200))
  }
 }catch(e){
  if(run!==n)return
  busy=false;fail=!!job;$('progress').hidden=true;$('error').textContent=e.message||t('failed');controls()
 }
}
make.onclick=()=>{if(finished===wanted())return $('save').click();if(job||files.length)return start();$('files').click()}
$('demo').onclick=()=>start(true)
function drawEnv(){
 const box=$('env'),list=box.querySelector('ul'),missing=envItems?.filter(i=>!i.ok)||[]
 box.hidden=false
 box.querySelector('summary').textContent=!envItems?t('envChecking'):missing.length?t('envMissing',{n:missing.length}):t('envReady')
 box.classList.toggle('bad',missing.length>0)
 list.replaceChildren(...(envItems||[]).map(item=>{
  const li=document.createElement('li'),[name,fix]=t('env')[item.id]
  li.className=item.ok?'ok':'bad'
  li.textContent=name+(item.version?' · '+item.version:'')
  if(!item.ok){const help=document.createElement('small');help.textContent=fix;li.append(help)}
  return li
 }))
}
async function checkComputer(){
 envItems=null;drawEnv()
 // The soft edges in the video need canvas filters, which Safari does not offer.
 try{envItems=[...(await send('env')).items,{id:'browser',ok:'filter' in CanvasRenderingContext2D.prototype}]}catch(e){$('error').textContent=e.message;$('env').hidden=true;return}
 drawEnv()
 $('env').open=envItems.some(i=>!i.ok)
}
$('recheck').onclick=checkComputer
$('language').onclick=async()=>{
 setLang(lang==='zh'?'en':'zh')
 applyText();drawFiles()
 if(envItems)drawEnv()
 if(!$('calibrate').hidden)return
 if(job&&composed)drawResults()
 $('ask').hidden=true
 if(finished.startsWith(format+':')){
  const at=video.currentTime
  preview(job+'/video.mp4?t='+Date.now(),thumbs);video.currentTime=at
 }else if(!busy)preview()
 if(job&&!busy){
  const s=await send(job+'/status').catch(()=>null)
  if(s?.state==='error')$('error').textContent=s.note
  else $('error').textContent=''
 }else $('error').textContent=''
}
applyText()
example=await send('example').catch(()=>example)
preview()
checkComputer()
let saved=JSON.parse(sessionStorage.getItem('job')||'null')
if(!saved){
 const current=await send('resumable').catch(()=>({}))
 if(current.id){
  const s=await send(current.id+'/status')
  if(s.state==='done')saved={job:current.id,demo:false}
  else if(s.state==='ready'||s.state==='error'){
   job=current.id;fail=s.state==='error';controls()
   $('hint').textContent=t('restored')
   if(fail)$('error').textContent=s.note
   sessionStorage.setItem('job',JSON.stringify({job,demo:false}))
  }
 }
}
if(saved)try{
 const s=await send(saved.job+'/status');job=saved.job;demo=saved.demo;select(s.format||'wide')
 if(s.redo)redo(s.redo,true)
 else start(demo,true)
}catch{sessionStorage.removeItem('job')}
// If another tab is rendering the recovered task, only observe it.
setInterval(async()=>{
 if(!job||busy||finished||files.length)return
 const id=job
 try{
  const s=await send(id+'/status')
  if(job!==id||busy||finished)return
  if(s.state==='done'){select(s.format||'wide');start(demo,true)}
  else if(s.state==='render'||s.state==='encoding'){
   make.disabled=true;make.textContent=t('elsewhere')
  }
 }catch{}
},4000)
setInterval(()=>send('ping').catch(()=>{$('error').textContent=t('offline')}),90000)
