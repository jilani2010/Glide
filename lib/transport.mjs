import { signal } from './signal.mjs'
import { pagesOrigin, publicSite } from './hosting.js'

// CORS is a browser boundary. Both clients still have to prove possession
// of different, random, single-session keys on every signaling request.
export async function pairingRequest(req,db) {
  const origin=req.headers.get('origin')
  const own=new URL(req.url).origin
  const github=origin===pagesOrigin
  const local=origin===own || origin===publicSite
  if(!github && !local) return new Response(null,{status:403})
  const headers=new Headers({'Cache-Control':'no-store','Vary':'Origin','X-Content-Type-Options':'nosniff'})
  if(github){
    headers.set('Access-Control-Allow-Origin',pagesOrigin)
    headers.set('Access-Control-Allow-Headers','Content-Type')
    headers.set('Access-Control-Allow-Methods','POST, OPTIONS')
    headers.set('Access-Control-Max-Age','300')
  }
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers})
  if(req.method!=='POST')return new Response(null,{status:405,headers})
  const response=await signal(req,db,github)
  headers.set('Content-Type','application/json')
  return new Response(response.body,{status:response.status,headers})
}
