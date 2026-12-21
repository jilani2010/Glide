// Pairing and control must use live connections. Never cache authenticated
// pages, codes, sign-in redirects, screenshots, inputs or API responses.
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()))
self.addEventListener('fetch', event => {
  const req=event.request
  if(req.method!=='GET'||req.mode!=='navigate')return
  const url=new URL(req.url)
  if(url.origin!==self.location.origin || url.pathname!=='/Glide/')return
  event.respondWith(fetch(req).catch(()=>new Response(`<!doctype html>
    <html lang="en"><head><meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="theme-color" content="#090910"><meta charset="utf-8"><title>Glide · Offline</title>
    <style>body{margin:0;min-height:100svh;display:grid;place-items:center;background:#09090f;color:#faf9ff;font:17px/1.5 system-ui;text-align:center}main{max-width:330px;padding:25px}h1{font-size:26px;margin:12px 0}p{color:#bbb9ca}a{display:block;padding:13px 25px;background:#b096ff;color:#190d35;border-radius:12px;text-decoration:none;font-weight:700}b{color:#cbb8ff;font-size:20px}</style>
    </head><body><main><b>Glide</b><h1>Reconnect to Wi-Fi</h1><p>Connect your phone and PC to the same Wi-Fi network with internet access, then try again.</p><p lang="hi">फ़ोन और PC को एक ही Wi-Fi से जोड़ें और इंटरनेट कनेक्शन जाँचें।</p>
    <a href="/Glide/?phone=1">Try again · फिर कोशिश करें</a></main></body></html>`,{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}})))
})
