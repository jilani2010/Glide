import assert from 'node:assert/strict'
import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {launchMode,requestInstall,installPath,phonePath} from '../lib/mobile.js'
import sharp from 'sharp'
const root='https://glide-pc-remote-v84.victoriouspine128.chatgpt.site'
const manifest=JSON.parse(readFileSync('public/glide.webmanifest'))
test('Installed app starts on phone with no ephemeral code or setup overlay',()=>{
  assert.equal(manifest.display,'standalone')
  assert.equal(manifest.start_url,phonePath)
  const app=launchMode(root+manifest.start_url,'Chrome',false,true)
  assert.equal(app.phone,true)
  assert.equal(app.install,false)
  assert.equal(app.code,undefined)
  assert.equal(launchMode(root+installPath,'iPhone',true,true).install,false)
  assert.equal(launchMode(root,'Windows',false,false).phone,false)
})
test('Install link switches to correct platform, preserving a fresh QR pairing',()=>{
  for(const [ua,touch,expected] of [['iPhone',true,'ios'],['Macintosh',true,'ios'],['Android',true,'android'],['Windows',false,'desktop']]){
    const launch=launchMode(root+installPath,ua,touch,false)
    assert.equal(launch.install,true)
    assert.equal(launch.platform,expected)
    const qr=launchMode(root+installPath+'#pair=043562',ua,touch,false)
    assert.equal(qr.install,false)
    assert.equal(qr.code,'043562')
  }
})
test('Glide icons are valid PNGs with correctly declared dimensions',async()=>{
  for(const i of [...manifest.icons,{src:'/apple-touch-icon.png',sizes:'180x180'}]){
    const meta=await sharp('public'+i.src).metadata()
    assert.equal(meta.format,'png')
    assert.equal(meta.width+'x'+meta.height,i.sizes)
  }
  assert.ok(manifest.icons.some(i=>i.purpose==='maskable'))
})
test('Install prompt runs once on request, with native, manual and cancelled paths',async()=>{
  const window=new EventTarget()
  window.navigator={}
  runInNewContext(readFileSync('public/install-events.js','utf8'),{window,Event})
  const e=new Event('beforeinstallprompt',{cancelable:true})
  let asked=0
  e.prompt=async()=>{asked++}
  e.userChoice=Promise.resolve({outcome:'accepted'})
  window.dispatchEvent(e)
  assert.equal(e.defaultPrevented,true)
  assert.equal(asked,0)
  assert.equal(await requestInstall(window),'accepted')
  assert.equal(await requestInstall(window),'manual')
  assert.equal(asked,1)
  window.navigator.install=async()=>{throw new DOMException('Dismissed','AbortError')}
  assert.equal(await requestInstall(window),'cancelled')
  window.navigator.install=async()=>({})
  assert.equal(await requestInstall(window),'accepted')
  window.dispatchEvent(new Event('appinstalled'))
  assert.equal(window.glideInstalled,true)
})
test('Network fallback cannot intercept control, pairing or sign-in requests',async()=>{
  const handlers={}
  const self={location:{origin:root},addEventListener:(n,f)=>handlers[n]=f}
  runInNewContext(readFileSync('public/glide-sw.js','utf8'),{self,URL,Response,fetch:async()=>{throw new Error('offline')}})
  const send=(path,mode,method)=>{
    let result
    handlers.fetch({request:{url:root+path,method,mode},respondWith:r=>{result=r}})
    return result
  }
  assert.equal(send('/api/pair','cors','POST'),undefined)
  assert.equal(send('/signin-with-chatgpt','navigate','GET'),undefined)
  assert.equal(send('/','cors','GET'),undefined)
  const offline=await send('/?phone=1','navigate','GET')
  assert.equal(offline.status,503)
  assert.equal(offline.headers.get('Cache-Control'),'no-store')
  assert.match(await offline.text(),/Reconnect to Wi-Fi/)
})
