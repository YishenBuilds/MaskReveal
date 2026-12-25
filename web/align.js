// Find the visible occlusion in camera coordinates from the source and A.
// A dark neutral mask is found by how much A differs from the source. Pale and
// coloured masks can be as bright as skin, so those are first matched against the
// fabric's own colour. Use the reference outline when neither gives a clear shape.
function traceMask(images,config){
 const [L,R]=config.eyes, D=Math.hypot(R[0]-L[0],R[1]-L[1])
 const centre=[(L[0]+R[0])/2,(L[1]+R[1])/2], [a,b]=config.mouth
 const origin=centre.map((c,k)=>c*.22+(a[k]+b[k])*.39)
 const pixels=name=>{
  const cn=mk(1500,2000),g=cn.getContext('2d',{willReadFrequently:true})
  g.filter='blur('+Math.max(1,D*.016)+'px)';g.drawImage(images[name],0,0)
  return g.getImageData(0,0,1500,2000).data
 }
 const orig=pixels('before'),edited=pixels('after')
 // A dark, neutral mask may cast a shadow onto the neck. Limit the
 // difference region to the fabric side of that colour transition.
 const idx=(x,y)=>4*(Math.floor(y)*1500+Math.floor(x))
 const center=idx(...origin)
 const neutralDark=orig[center]<102&&orig[center]<orig[center+1]*1.25+6&&edited[center]-orig[center]>50
 const diff=(x,y)=>{
  if(x<0||y<0||x>=1500||y>=2000)return 0
  const i=idx(x,y)
  if(neutralDark&&(orig[i]>125||orig[i]>1.32*orig[i+1]+8))return 0
  return change(i)
 }
 function change(i){return (Math.abs(orig[i]-edited[i])+Math.abs(orig[i+1]-edited[i+1])+Math.abs(orig[i+2]-edited[i+2]))/3}
 // Brightness counts for less than hue, so folds and shadows stay part of the mask.
 const tone=i=>{
  const luma=.299*orig[i]+.587*orig[i+1]+.114*orig[i+2]
  return [luma*.4,(orig[i+2]-luma)*1.3,(orig[i]-luma)*1.3]
 }
 const apart=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
 // Colours from the middle of the mask; several of them cover prints and shading.
 const fabric=[]
 for(let v=-.4;v<=.4;v+=.04)for(let u=-.4;u<=.4;u+=.04){
  const x=origin[0]+D*u,y=origin[1]+D*v
  if(u*u+v*v>.16||x<0||y<0||x>=1500||y>=2000||change(idx(x,y))<=14)continue
  const colour=tone(idx(x,y))
  if(!fabric.some(f=>apart(f,colour)<8))fabric.push(colour)
 }
 // Fabric must also have changed: clothes and walls of the same colour have not.
 const covered=(x,y)=>{
  if(x<0||y<0||x>=1500||y>=2000)return false
  const i=idx(x,y)
  if(change(i)<=14)return false
  const colour=tone(i)
  return fabric.some(f=>apart(f,colour)<18)
 }
 const angle=Math.atan2(R[1]-L[1],R[0]-L[0]),co=Math.cos(angle),si=Math.sin(angle)
 const rays=144,start=-2.35
 // Along each ray keep the farthest run of matching samples. A limited `patience`
 // stops at the first wide gap instead of jumping on to something beyond it.
 function measure(match,run,patience){
  const radii=[]
  for(let k=0;k<rays;k++){
   const t=start+2*Math.PI*k/rays,c=Math.cos(t),s=Math.sin(t)
   let radius=0, sequence=0, gap=0
   for(let rr=.1;rr<=1.65;rr+=.015){
    const x=origin[0]+D*rr*c,y=origin[1]+D*rr*s
    const side=((x-centre[0])*co+(y-centre[1])*si)/D,depth=((y-centre[1])*co-(x-centre[0])*si)/D
    if(Math.abs(side)>1.39||depth<.1||depth>2.32)break
    if(match(x,y)){gap=0;if(++sequence>=run)radius=rr}else{sequence=0;if(++gap>=patience)break}
   }
   radii.push(radius)
  }
  if(radii.filter(r=>r>.25).length<rays*.88)return
  const med=radii.map((_,k)=>[-2,-1,0,1,2].map(i=>radii[(k+i+rays)%rays]).sort((a,b)=>a-b)[2])
  if(med.every(r=>r>.18))return med
 }
 const med=(!neutralDark&&measure(covered,1,6))||measure((x,y)=>diff(x,y)>43,4,Infinity)
 if(!med)return
 const outline=med.map((r,k)=>{
  const t=start+2*Math.PI*k/rays
  const radius=(r*.4+.22*(med[(k+1)%rays]+med[(k+rays-1)%rays])+.08*(med[(k+2)%rays]+med[(k+rays-2)%rays]))*D
  return [origin[0]+Math.cos(t)*radius,origin[1]+Math.sin(t)*radius]
 })
 config.outline.splice(0,config.outline.length,...outline)
}
function alignPortraits(images,config){
 traceMask(images,config)
 const mid=pair=>pair[0].map((v,k)=>(v+pair[1][k])/2)
 const length=pair=>Math.hypot(pair[1][0]-pair[0][0],pair[1][1]-pair[0][1])
 const angle=pair=>Math.atan2(pair[1][1]-pair[0][1],pair[1][0]-pair[0][0])
 const d=length(config.eyes),target=mid(config.eyes),theta=angle(config.eyes),mouth=mid(config.mouth)
 const {x,y,w,h}=config.head
 for(const [i,key] of [[1,'after_b'],[2,'after_c']]){
  const pic=mk(1500,2000),g=pic.getContext('2d')
  const eyes=config.variants[i]
  g.save();g.imageSmoothingQuality='high'
  if(eyes.length===2){
   const from=mid(eyes),scale=d/length(eyes),turn=theta-angle(eyes)
   if(scale*1500/w<.66||scale*1500/w>1.45||Math.abs(turn)>.35)throw Error(config.lang==='en'?'The framing of face '+'ABC'[i]+' changed too much to align automatically.':'第 '+'ABC'[i]+' 张脸的构图变化过大，无法自动对齐。')
   g.translate(...target);g.rotate(turn);g.scale(scale,scale);g.translate(-from[0],-from[1])
   g.drawImage(images[key],0,0)
  }else g.drawImage(images[key],x,y,w,h)
  g.restore()
  const mask=mk(1500,2000),m=mask.getContext('2d')
  if(i===1){
   // Preserve the established neutral-expression blend exactly.
   m.translate(...mouth);m.rotate(theta)
   m.beginPath();m.ellipse(0,0,d*.675,d*.32,0,0,Math.PI*2);m.fill()
  }else{
   // Use one continuous region for both eyelids, cheeks and mouth.
   // Coordinates are relative to the eye midpoint in inter-pupil distances.
   const co=Math.cos(theta),si=Math.sin(theta),dx=mouth[0]-target[0],dy=mouth[1]-target[1]
   const mx=Math.max(-.42,Math.min(.42,(dx*co+dy*si)/d))
   const my=Math.max(.78,Math.min(1.55,(dy*co-dx*si)/d))
   m.translate(...target);m.rotate(theta);m.scale(d,d)
   m.beginPath()
   m.moveTo(0,-.63)
   m.bezierCurveTo(.78,-.64,1.13,-.47,1.13,-.02)
   m.bezierCurveTo(1.13,.47,mx+.96,my-.12,mx+.69,my+.22)
   m.bezierCurveTo(mx+.37,my+.62,mx-.37,my+.62,mx-.69,my+.22)
   m.bezierCurveTo(mx-.96,my-.12,-1.13,.47,-1.13,-.02)
   m.bezierCurveTo(-1.13,-.47,-.78,-.64,0,-.63)
   m.closePath();m.fill()
  }
  g.globalCompositeOperation='destination-in'
  g.filter='blur('+Math.max(2,d*(i===1 ? .067 : .089))+'px)';g.drawImage(mask,0,0)
  g.filter='none';g.globalCompositeOperation='destination-over';g.drawImage(images.after,0,0)
  images[key]=pic
 }
}
