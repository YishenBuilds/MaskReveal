// The video composer needs canvas filters, so prefer a Chromium-based browser and
// fall back to the default one. Keep the list in step with macos/Launcher.swift.
import {execFile} from 'node:child_process'
export const BROWSERS=['com.google.Chrome','com.microsoft.edgemac','com.brave.Browser','org.chromium.Chromium']
export function openWorkspace(url,exec=execFile){
 const attempt=i=>{
  if(i===BROWSERS.length)return exec('/usr/bin/open',[url],()=>{})
  // open exits with an error when no application has this bundle id.
  exec('/usr/bin/open',['-b',BROWSERS[i],url],error=>{if(error)attempt(i+1)})
 }
 attempt(0)
}
