// Stand-in for the Vision helper: copies the image and reports fixed landmarks.
import fs from 'node:fs'
const [src,dest]=process.argv.slice(2)
const head=fs.readFileSync(src).subarray(0,8).toString()
if(head.startsWith('BAD'))process.exit(1)
fs.copyFileSync(head.startsWith('TWO')||head.startsWith('NOEYES')?process.env.FAKE_IMAGE:src,dest)
console.log(JSON.stringify({points:head.startsWith('NOEYES')?[]:[[560,700],[940,720]],count:head.startsWith('TWO')?2:1,lips:head.startsWith('NOEYES')?[]:[[600,1050],[900,1060]]}))
