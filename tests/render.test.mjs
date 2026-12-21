import {test} from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
import {renderToStaticMarkup} from 'react-dom/server'
import {createElement} from 'react'
import {writeFile, unlink} from 'node:fs/promises'
import QR from '../lib/qr/index.js'
const load=async entry=>{
  const output=await build({entryPoints:[entry],bundle:true,platform:'node',format:'esm',packages:'external',write:false,jsx:'automatic',loader:{'.css':'empty'}})
  const tmp=new URL('./.'+entry.split('/').pop()+'.mjs',import.meta.url)
  await writeFile(tmp,output.outputFiles[0].text)
  try{return (await import(tmp)).default}finally{await unlink(tmp)}
}
test('Renders initial pairing and discoverable setup',async()=>{
  const Page=await load('app/page.jsx')
  const html=renderToStaticMarkup(createElement(Page))
  for(const text of ['Pair your phone','Glide-Windows.zip','Try demo','Settings','Setup guide','devices.webp'])assert.ok(html.includes(text))
})
test('Remote preview and real view-only session have separate controls',async()=>{
  const Remote=await load('app/remote.jsx')
  const html=s=>renderToStaticMarkup(createElement(Remote,{s,tr:a=>a,pref:{tap:true}}))
  const a=html({phase:'demo',control:true})
  for(const text of ['Trackpad','Keyboard','Media','Simulation only','Drag lock'])assert.ok(a.includes(text))
  const b=html({phase:'active',control:false,verify:'0103'})
  assert.ok(b.includes('0103') && b.includes('Controls are off') && !b.includes('Drag lock'))
})
test('QR can represent the hosted URL and a leading zero in a PIN',()=>{
  const q=new QR(-1,0)
  q.addData('https://glide-pc-remote-v84.victoriouspine128.chatgpt.site/#pair=012345')
  q.make()
  assert.ok(q.moduleCount>21 && q.moduleCount<55 && q.isDark(0,0))
})
test('Manifest link sends same-origin credentials and installation hooks load',async()=>{
  const Layout=await load('app/layout.tsx')
  const html=renderToStaticMarkup(createElement(Layout))
  assert.match(html,/<link[^>]+rel="manifest"[^>]*>/)
  assert.match(html,/href="\/glide.webmanifest"/)
  assert.match(html,/crossorigin="use-credentials"/i)
  assert.match(html,/\/install-events.js/)
})
