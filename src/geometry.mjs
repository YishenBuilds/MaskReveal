import fs from 'node:fs'
const ref=JSON.parse(fs.readFileSync(new URL('../assets/outline.json',import.meta.url)))
export function valid(pts){
 if(!Array.isArray(pts)||pts.length!==2||pts.some(p=>!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite)||p[0]<0||p[0]>1500||p[1]<0||p[1]>2000))return false
 const dx=pts[1][0]-pts[0][0],dy=pts[1][1]-pts[0][1]
 return dx>45&&Math.abs(dy)<dx&&dx<1020
}
export function geometry(eyes,variants,sample){
 const [[x,y],[r,s]]=eyes
 const a=((r-x)*319+(s-y)*74)/(319**2+74**2),b=((s-y)*319-(r-x)*74)/(319**2+74**2)
 function fit([i,j]){return [x+a*(i-505)-b*(j-311.5),y+b*(i-505)+a*(j-311.5)]}
 return {eyes,variants,sample,mouth:[[497,649],[725,686]].map(fit),outline:ref.outline.map(fit)}
}
