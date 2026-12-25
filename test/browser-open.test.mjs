import {test} from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {openWorkspace,BROWSERS} from '../src/browser.mjs'
import {root} from './helpers.mjs'

const tried=installed=>{
 const calls=[]
 openWorkspace('http://127.0.0.1:1/x/',(cmd,args,done)=>{
  const id=args[0]==='-b'?args[1]:'default';calls.push(id)
  done(id==='default'||installed.includes(id)?null:Error('not installed'))
 })
 return calls
}
test('the first installed browser with canvas filters is used',()=>{
 assert.deepEqual(tried(BROWSERS),[BROWSERS[0]])
 assert.deepEqual(tried([BROWSERS[2]]),BROWSERS.slice(0,3))
 assert.deepEqual(tried([]),[...BROWSERS,'default'])
})
test('the launcher looks for the same browsers in the same order',()=>{
 const swift=fs.readFileSync(path.join(root,'macos','Launcher.swift'),'utf8')
 const list=swift.match(/let browsers = \[(.*)\]/)[1]
 assert.deepEqual([...list.matchAll(/"([^"]+)"/g)].map(m=>m[1]),BROWSERS)
})
