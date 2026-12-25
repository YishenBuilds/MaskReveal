// Stand-in for Codex CLI. Behaviour comes from the JSON file named by FAKE_PLAN:
// {"login":true,"A":"ok","B":"moderation","C":"hang"}. No network, no account.
import fs from 'node:fs'
import path from 'node:path'
import {randomBytes} from 'node:crypto'
const args=process.argv.slice(2)
const plan=JSON.parse(fs.readFileSync(process.env.FAKE_PLAN,'utf8'))
if(args[0]==='--version'){console.log('codex-cli 0.0.0-fake');process.exit(0)}
if(args[0]==='login'&&args[1]==='status'){console.log('Logged in as fake-secret-output');process.exit(plan.login===false?1:0)}
const prompt=args.at(-1)
const variant=!prompt.includes('changing ONLY the expression')?'A':prompt.includes('neutral expression')?'B':'C'
const inputs=args.flatMap((a,i)=>a==='-i'?[path.basename(args[i+1])]:[])
fs.appendFileSync(process.env.FAKE_PLAN+'.calls',JSON.stringify({variant,inputs,args:args.slice(0,-1)})+'\n')
const mode=plan[variant]||'ok'
const say=event=>console.log(JSON.stringify(event))
const id='fake-'+randomBytes(8).toString('hex')
say({type:'thread.started',thread_id:id})
if(mode==='ok'){
 const dir=path.join(process.env.CODEX_HOME,'generated_images',id)
 fs.mkdirSync(dir,{recursive:true})
 // Trailing bytes after the PNG end marker make every result distinct.
 fs.writeFileSync(path.join(dir,'out.png'),Buffer.concat([fs.readFileSync(process.env.FAKE_IMAGE),randomBytes(16)]))
}else if(mode==='moderation'){say({type:'turn.failed',error:{message:'{"error":{"code":"moderation_blocked","moderation_stage":"output","categories":["sexual"]}}'}});process.exit(1)}
else if(mode==='limit'){say({type:'turn.failed',error:{message:'usage_limit_reached'}});process.exit(1)}
else if(mode==='limit-at'){
 const message='You’ve hit your usage limit. Visit https://example.com/private-detail to purchase more credits or try again at 3:49 PM.'
 say({type:'error',message});say({type:'turn.failed',error:{message}});process.exit(1)
}
else if(mode==='logout'){say({type:'error',message:'HTTP 401 unauthorized'});process.exit(1)}
else if(mode==='hang')setInterval(()=>{},1000)
else process.exit(1)
