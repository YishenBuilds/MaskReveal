// The red outline must follow the mask edge. align.js runs here on a small stand-in
// canvas with drawn pictures whose true mask boundary is known.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import {root} from './helpers.mjs'
import {geometry} from '../src/geometry.mjs'

const W=1500,H=2000
const EYES=[[600,700],[900,712]], MOUTH=[[645,1010],[865,1020]], D=Math.hypot(300,12)
const MASK=[[455,900],[560,872],[660,850],[750,825],[840,852],[940,880],[1045,912],[1030,1030],[985,1130],[890,1220],[750,1265],[610,1215],[515,1125],[470,1025]]

// Box blur, three passes, as an approximation of the canvas blur filter.
function blur(data,r){
 const out=Uint8ClampedArray.from(data)
 if(!r)return out
 const line=(start,step,n)=>{
  const src=new Array(n)
  for(let c=0;c<3;c++){
   for(let i=0;i<n;i++)src[i]=out[start+i*step+c]
   let sum=0
   for(let i=-r;i<=r;i++)sum+=src[Math.max(0,Math.min(n-1,i))]
   for(let i=0;i<n;i++){out[start+i*step+c]=sum/(2*r+1);sum+=src[Math.min(n-1,i+r+1)]-src[Math.max(0,i-r)]}
  }
 }
 for(let pass=0;pass<2;pass++){
  for(let y=0;y<H;y++)line(y*W*4,4,W)
  for(let x=0;x<W;x++)line(x*4,W*4,H)
 }
 return out
}
function load(){
 const mk=()=>{
  let pixels
  const context={filter:'none',drawImage(image){pixels=blur(image.data,Math.round((Number(this.filter.match(/blur\(([\d.]+)px/)?.[1])||0)*.7))},getImageData:()=>({data:pixels})}
  return {getContext:()=>context}
 }
 const sandbox={mk,Math,Error,Float32Array,Uint8Array}
 vm.createContext(sandbox)
 vm.runInContext(fs.readFileSync(path.join(root,'web','align.js'),'utf8'),sandbox)
 return sandbox.traceMask
}
function inside(poly,x,y){
 let hit=false
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const [a,b]=poly[i],[c,d]=poly[j]
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)hit=!hit
 }
 return hit
}
const toEdge=([x,y],poly)=>Math.min(...poly.map(([a,b],i)=>{
 const [c,d]=poly[(i+1)%poly.length],t=Math.max(0,Math.min(1,((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2)))
 return Math.hypot(x-a-t*(c-a),y-b-t*(d-b))
}))

function pictures(fabric){
 let seed=7
 const random=()=>(seed=(seed*48271)%2147483647)/2147483647
 const skin=[214,170,150]
 // Hair, a cream sweater and a wall that both pictures share.
 const scene=(x,y)=>{
  if(((x-750)/430)**2+((y-820)/620)**2<1){
   const k=1-.16*Math.abs(x-750)/430
   return skin.map(v=>v*k)
  }
  if(y>1380)return [226,220,208]
  return x<330||x>1170?[206,204,196]:[58,42,34]
 }
 const before=new Uint8ClampedArray(W*H*4), after=new Uint8ClampedArray(W*H*4)
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=(y*W+x)*4, noise=(random()-.5)*8
  const covered=inside(MASK,x,y)
  const original=covered?fabric(x,y):scene(x,y)
  // The generated picture drifts a little in tone everywhere and has lips.
  let edited=scene(x+1,y-1).map((v,c)=>v+[5,3,2][c])
  if(covered&&((x-755)/100)**2+((y-1015)/28)**2<1)edited=[182,105,105]
  for(let c=0;c<3;c++){before[i+c]=original[c]+noise;after[i+c]=edited[c]+(random()-.5)*8}
  before[i+3]=after[i+3]=255
 }
 return {before:{data:before},after:{data:after}}
}
// Soft shading across the fabric and a centre seam.
const cloth=color=>(x,y)=>{
 const k=(x<750?1.04-.00012*(750-x):.93-.00045*(x-750))*(Math.abs(x-750)<4?.86:1)
 return color.map(v=>v*k)
}
const masks={
 'light grey':cloth([190,192,197]),
 white:cloth([238,237,234]),
 'light blue':cloth([168,204,232]),
 black:cloth([34,33,36]),
 patterned:(x,y)=>cloth(((x%70)-35)**2+((y%70)-35)**2<500?[236,236,240]:[52,82,140])(x,y)
}
for(const [name,fabric] of Object.entries(masks))
 test('the outline follows a '+name+' mask',()=>{
  const config=geometry(EYES,[]);config.mouth=MOUTH
  load()(pictures(fabric),config)
  const outline=config.outline
  const mean=list=>list.reduce((a,b)=>a+b,0)/list.length
  // Both directions: the line lies on the edge, and no part of the edge is skipped.
  const along=[];MASK.forEach((p,i)=>{const q=MASK[(i+1)%MASK.length];for(let t=0;t<1;t+=.1)along.push([p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t])})
  const off=mean(outline.map(p=>toEdge(p,MASK)))/D, missed=mean(along.map(p=>toEdge(p,outline)))/D
  assert.ok(off<.05&&missed<.05,'mean distance '+(off*100).toFixed(1)+'% / '+(missed*100).toFixed(1)+'% of the pupil distance')
 })
test('without a visible mask the reference outline is kept',()=>{
 const config=geometry(EYES,[]);config.mouth=MOUTH
 const reference=JSON.stringify(config.outline)
 const {after}=pictures(masks.black)
 load()({before:after,after},config)
 assert.equal(JSON.stringify(config.outline),reference)
})
