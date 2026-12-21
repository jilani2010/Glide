import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, existsSync} from 'node:fs'
import {pagesOrigin,publicSite} from '../lib/hosting.js'

test('Pages assets and installed app resolve inside /Glide/',()=>{
  const root=pagesOrigin+'/Glide/'
  const text=readFileSync('docs/index.html','utf8')
  for(const match of text.matchAll(/(?:href|src)="([^"]+)"/g)){
    const target=new URL(match[1],root)
    assert.ok(target.href.startsWith(root))
    if(/glide\.(js|css)$/.test(target.pathname))assert.match(target.search,/^\?v=[a-f0-9]{12}$/)
    target.search=''
    assert.ok(existsSync('docs/'+target.href.slice(root.length)))
  }
  const manifest=JSON.parse(readFileSync('docs/glide.webmanifest'))
  assert.equal(manifest.scope,'/Glide/')
  assert.equal(manifest.start_url,'/Glide/?phone=1')
  assert.ok(manifest.icons.every(icon=>icon.src.startsWith('/Glide/')))
  assert.ok(readFileSync('docs/glide-sw.js','utf8').includes('/Glide/?phone=1'))
  assert.ok(readFileSync('docs/glide.js','utf8').includes(publicSite))
})
test('Published helper package corresponds to the two supported origins',()=>{
  assert.deepEqual(readFileSync('docs/Glide-Windows.zip'),readFileSync('public/Glide-Windows.zip'))
  const source=readFileSync('companion/Glide.cs','utf8')
  for(const origin of [pagesOrigin,publicSite])assert.ok(source.includes('"'+origin+'"'))
})
