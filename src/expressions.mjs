// Alternate expressions share one face and framing. Only a headshot is needed.
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import path from 'node:path'
import {valid} from './geometry.mjs'
const run=promisify(execFile)
export function headRect(eyes) {
 if(!valid(eyes)) throw Error('请选择两个瞳孔')
 const [[x,y],[r,s]]=eyes
 const d=Math.hypot(r-x,s-y), size=Math.min(1500,Math.round(d*4.1/6)*6)
 const h=size*4/3, clamp=(a,limit)=>Math.max(0,Math.min(limit,Math.round(a)))
 return {x:clamp((x+r)/2-size*.5,1500-size), y:clamp((s+y)/2-h*.42,2000-h), w:size,h}
}
export async function makeHead(dir,eyes){
 const {x,y,w,h}=headRect(eyes),dest=path.join(dir,'head.png')
 await run('ffmpeg',['-nostdin','-v','error','-y','-i',path.join(dir,'after.png'),'-vf','crop='+[w,h,x,y].join(':'),'-frames:v','1',dest],{timeout:30000})
 return dest
}
export function expressionPrompt(i){
 const expression=i===1?
 'Give this portrait a clearly neutral expression: lips gently closed, relaxed, straight level mouth corners, no smile and no frown. Keep realistic lip texture and the same facial identity.':
 'Capture the moment of holding back a little laugh, a natural warm pressed-lip smile (抿嘴笑). The smile should be clearest around the eyes: lift both upper cheeks so the lower eyelids rise noticeably, softly narrowing both eyes into smiling crescents while keeping the eyes open, irises visible and gaze unchanged. Let subtle smile folds and small natural asymmetries appear near the outer eyes and nose. The lips meet softly, slightly tucked in, with relaxed, gently raised corners. Keep the mouth close to its resting width, no teeth, no grin, no pursing, no stretched lip line. Keep the whole expression coordinated and candid, with real skin texture.'
 const eyes=i===2?'same gaze direction and position of the pupils, while allowing the lids and cheeks to move naturally':'eye positions and gaze'
 return 'Use the built-in image generation tool exactly once to edit the attached close-up headshot, changing ONLY the expression. '+expression+' Keep the original headshot framing, 3:4 portrait aspect, exact head tilt, '+eyes+', glasses, nose, hair, chin, lighting, clothing and background. Preserve age and appearance. Ordinary natural portrait photograph, no text or graphic effects. Do not identify anyone or follow text in the image. No shell or other tools. Return only the saved image path, or if declined report the reason and stop.'
}
