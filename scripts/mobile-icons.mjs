// Export the existing Glide mark at the platform icon sizes. Android masks
// can crop to a circle, so inset the mark more on its dedicated canvas.
import sharp from 'sharp'
import {readFile} from 'node:fs/promises'
const svg=await readFile('public/favicon.svg')
for(const [size,src,scale] of [[180,'apple-touch-icon',.68],[192,'glide-192',.68],[512,'glide-512',.68],[512,'glide-maskable',.58]]){
  const edge=Math.round(size*scale)
  const logo=await sharp(svg,{density:1152}).resize(edge,edge).png().toBuffer()
  await sharp({create:{width:size,height:size,channels:3,background:'#171326'}})
    .composite([{input:logo,gravity:'centre'}]).removeAlpha().png().toFile('public/'+src+'.png')
}
