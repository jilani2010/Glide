// Only the GitHub Pages build uses the separate HTTPS signaling endpoint.
export const publicSite='https://glide-pc-remote-v84.victoriouspine128.chatgpt.site'
export const pagesOrigin='https://jilani2010.github.io'
export const onPages=typeof location!=='undefined' && location.origin===pagesOrigin
export const basePath=onPages?'/Glide':''
export const pairUrl=(onPages?publicSite:'')+'/api/pair'
