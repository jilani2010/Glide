import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import {mkdir,cp,readFile,writeFile} from 'node:fs/promises'
import {renderToStaticMarkup} from 'react-dom/server'
import {createElement} from 'react'

const pages=process.argv[2]==='pages'
const out=pages?'docs':'dist'
const prefix=pages?'/Glide/':'/'
const read=path=>readFile(path,'utf8')
const emit=(path,data)=>writeFile(out+'/'+path,data)
await mkdir(out,{recursive:true})
await cp('public',out,{recursive:true})
const opts={bundle:true,jsx:'automatic',write:false,format:'esm',legalComments:'inline'}
const bundle=await build({...opts,entryPoints:['app/main.jsx'],define:{'process.env.NODE_ENV':'"production"'},
  outfile:'glide.js',minify:true,external:['/DMSans_*.ttf'],target:'es2022'})
for(const file of bundle.outputFiles){
  if(file.path.endsWith('.css'))await emit('glide.css',file.text.replaceAll('/DMSans_','./DMSans_'))
  else await emit('glide.js',file.contents)
}
const built=await build({...opts,platform:'node',packages:'external',entryPoints:['app/layout.tsx'],loader:{'.css':'empty'}})
const shellSource=built.outputFiles[0].text.replace('from "react/jsx-runtime"','from "'+import.meta.resolve('react/jsx-runtime')+'"')
const {default:Layout,metadata}=await import('data:text/javascript;base64,'+Buffer.from(shellSource).toString('base64'))
const shell=renderToStaticMarkup(createElement(Layout,null,createElement('div',{id:'glide'})))
const versioned=async name=>{
  const bytes=await readFile(out+'/'+name)
  return './'+name+'?v='+createHash('sha256').update(bytes).digest('hex').slice(0,12)
}
const header=[
  '<meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">',
  '<meta name="theme-color" content="#090910">',
  '<meta name="referrer" content="no-referrer">',
  '<meta name="mobile-web-app-capable" content="yes">',
  '<meta name="apple-mobile-web-app-title" content="Glide">',
  '<title>'+metadata.title+'</title>',
  '<meta name="description" content="'+metadata.description+'">',
  '<link rel="icon" href="./favicon.svg">',
  '<link rel="apple-touch-icon" href="./apple-touch-icon.png">',
  '<link rel="stylesheet" href="'+await versioned('glide.css')+'">',
  '<script type="module" src="'+await versioned('glide.js')+'"></script>'
].join('\n')
await emit('index.html','<!doctype html>\n'+shell.replaceAll('href="/','href="./').replaceAll('src="/','src="./')
  .replace('<head>','<head>\n'+header+'\n').replace('</body>','<noscript>Enable JavaScript to connect your devices.</noscript></body>')+'\n')
const manifest=JSON.parse(await read('public/glide.webmanifest'))
manifest.id=manifest.scope=prefix
manifest.start_url=prefix+'?phone=1'
for(const icon of manifest.icons)icon.src=prefix+icon.src.slice(1)
await emit('glide.webmanifest',JSON.stringify(manifest,null,2)+'\n')
const sw=(await read('public/glide-sw.js')).replace("url.pathname!=='/'","url.pathname!=='"+prefix+"'").replace('href="/?phone','href="'+prefix+'?phone')
await emit('glide-sw.js',sw)
if(pages)await emit('.nojekyll','\n')
console.log('Built '+out+' for '+prefix)
