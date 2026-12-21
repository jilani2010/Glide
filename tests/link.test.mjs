import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from 'node:fs';
import { signal } from '../lib/signal.mjs';
import { Link } from '../lib/link.js';
const sql=new DatabaseSync(':memory:');
sql.exec(readFileSync('drizzle/0000_minor_boomerang.sql','utf8'));
sql.exec(readFileSync('drizzle/0001_mighty_the_stranger.sql','utf8'));
const db={
  prepare(text){return {bind(...args){
    const stmt=sql.prepare(text)
    return {run(){return {meta:stmt.run(...args)}},first(){return stmt.get(...args)}}
  }}},
  batch(stmts){return Promise.all(stmts.map(s=>s.run()))}
};
const url='https://glide.test/api/pair';
const query=(data,site='same-origin')=>signal(new Request(url,{method:'POST',headers:{'content-type':'application/json','sec-fetch-site':site},body:JSON.stringify(data)}),db)
const code='042010', host='a'.repeat(64), phone='b'.repeat(64), third='c'.repeat(64), check='1234';
const run=(action,key,extra)=>query({action,key,code,check,...extra})
const offer='v=0\r\na=candidate:abc',answer='v=0\r\na=candidate:def'
test('Reject requests from another site and malformed input',async()=>{
  assert.equal((await query({action:'create',key:host,code},'cross-site')).status,403)
  assert.equal((await query({action:'create',key:host,code:'1 or 1'})).status,400)
  assert.equal((await run('host','x')).status,400)
  assert.equal((await run('answer',phone,{sdp:'not an SDP'})).status,400)
})
test('One-time pairing, role isolation and single-use offers',async()=>{
  assert.equal((await run('create',host)).status,200)
  assert.equal((await run('create',third)).status,409)
  assert.equal((await run('host',third)).status,404)
  assert.equal((await run('offer',host,{sdp:offer})).status,404)
  assert.equal((await run('join',phone)).status,200)
  assert.equal((await run('join',third)).status,404)
  assert.equal((await run('host',phone)).status,404)
  assert.deepEqual(await (await run('host',host)).json(),{verify:check,answer:null})
  assert.equal((await run('offer',phone,{sdp:offer})).status,404)
  assert.equal((await run('offer',host,{sdp:offer})).status,200)
  assert.equal((await run('offer',host,{sdp:offer})).status,404)
  assert.equal((await run('phone',third)).status,404)
  assert.deepEqual(await (await run('phone',phone)).json(),{offer})
  assert.equal((await run('answer',third,{sdp:answer})).status,404)
  assert.equal((await run('answer',phone,{sdp:answer})).status,200)
  assert.equal((await run('answer',phone,{sdp:answer})).status,404)
  assert.deepEqual(await (await run('host',host)).json(),{verify:check,answer})
  await run('cancel',host)
  assert.equal((await run('join',third)).status,404)
})
test('Cancellation, expired codes and cleanup',async()=>{
  await run('create',host)
  await run('cancel',third)
  assert.equal((await run('join',phone)).status,200)
  await run('cancel',phone)
  assert.equal((await run('host',host)).status,404)
  await run('create',host)
  sql.exec('UPDATE links SET expires=0')
  assert.equal((await run('join',phone)).status,404)
  assert.equal((await run('create',host)).status,200)
  await run('cancel',host)
})
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function until(ok){
  let i=0
  while(!ok()){if(i++>420)assert.fail('transition timed out');await sleep(20)}
}
test('Simulated RTC peers require approval. Controls stop on pause and disconnect',async()=>{
  const sent=[]
  const peers=[]
  const before=globalThis.fetch
  globalThis.fetch=async(url,opts)=>{
    const data=JSON.parse(opts.body)
    if(url==='/api/pair')return query(data)
    assert.equal(url,'http://127.0.0.1:43473/glide')
    sent.push(...data)
    return new Response('')
  }
  globalThis.RTCPeerConnection=class {
    constructor({iceServers}){assert.equal(iceServers.length,0);this.iceGatheringState='complete';peers.push(this)}
    createDataChannel(label){this.channel={label,readyState:'connecting'};return this.channel}
    async createOffer(){return {sdp:offer}}
    async createAnswer(){return {sdp:answer}}
    async setLocalDescription(x){this.localDescription=x}
    async setRemoteDescription(x){
      if(x.type==='answer'){
        const [a,b]=peers
        const peer=b.channel={label:'glide'}
        for(const [l,r] of [[peer,a.channel],[a.channel,peer]]){
          l.readyState='open';l.bufferedAmount=0;l.send=data=>queueMicrotask(()=>r.onmessage({data}))
        }
        b.ondatachannel({channel:peer})
        a.channel.onopen()
      }
    }
    close(){}
  }
  let a={},b={}
  const h=new Link('host',x=>Object.assign(a,x)),p=new Link('phone',x=>Object.assign(b,x))
  try{
    h.host()
    await until(()=>a.code)
    p.join(a.code)
    await until(()=>a.phase==='review')
    assert.equal(a.verify,b.verify)
    assert.equal(peers.length,0)
    await h.approve(false)
    await until(()=>a.phase==='active'&&b.phase==='active')
    p.send({t:'text',value:'denied'})
    await sleep(20)
    assert.equal(sent.length,0)
    await h.enable()
    await until(()=>b.control)
    p.send({t:'key',value:'Enter'})
    await until(()=>sent.length===2)
    assert.equal(sent[0].t,'allow')
    assert.equal(sent[1].value,'Enter')
    h.disable()
    await until(()=>!b.control)
    p.send({t:'key',value:'Escape'})
    await sleep(20)
    assert.equal(sent.length,3)
    assert.equal(sent[2].t,'stop')
    p.close()
    await until(()=>a.phase==='ended')
    assert.equal(sql.prepare('select count(*) as n from links').get().n,0)
  }finally{h.close();p.close();globalThis.fetch=before;delete globalThis.RTCPeerConnection}
})

import {pairingRequest} from '../lib/transport.mjs'
import {publicSite,pagesOrigin} from '../lib/hosting.js'
const api=(origin,body,ip='192.0.2.17',method='POST')=>pairingRequest(new Request(publicSite+'/api/pair',{
  method,headers:{origin,'content-type':origin===pagesOrigin?'text/plain':'application/json',
    'cf-connecting-ip':ip,'sec-fetch-site':origin===publicSite?'same-origin':'cross-site'},
  body:method==='POST'?JSON.stringify(body):undefined
}),db)
test('GitHub Pages and the same-origin site can pair, third parties cannot',async()=>{
  const payload={action:'create',code,key:host}
  assert.equal((await api('https://example.org',payload)).status,403)
  const preflight=await api(pagesOrigin,null,undefined,'OPTIONS')
  assert.equal(preflight.status,204)
  const created=await api(pagesOrigin,payload)
  assert.equal(created.status,200)
  assert.equal(created.headers.get('Access-Control-Allow-Origin'),pagesOrigin)
  assert.equal((await api(publicSite,{action:'join',code,key:phone,check})).status,200)
  assert.equal((await (await api(pagesOrigin,{action:'host',code,key:host})).json()).verify,check)
  await api(publicSite,{action:'cancel',code,key:host})
  assert.equal((await api(publicSite,{...payload,other:'x'.repeat(50000)})).status,413)
})
test('Repeated public code attempts are limited without affecting another source',async()=>{
  const p={action:'join',code,key:phone,check}
  for(let i=0;i<12;i++)assert.equal((await api(pagesOrigin,p,'192.0.2.22')).status,404)
  assert.equal((await api(pagesOrigin,p,'192.0.2.22')).status,429)
  assert.equal((await api(pagesOrigin,p,'192.0.2.23')).status,404)
})

test('A browser with no local WebRTC address cannot start a control session',async()=>{
  const before=globalThis.RTCPeerConnection
  const result={}
  const h=new Link('host',x=>Object.assign(result,x))
  try{
    globalThis.RTCPeerConnection=class {
      iceGatheringState='complete'
      createDataChannel(){return {readyState:'connecting'}}
      async createOffer(){return {type:'offer',sdp:'v=0'}}
      async setLocalDescription(sdp){this.localDescription=sdp}
      close(){}
    }
    h.verify='1234'
    await h.approve(false)
    assert.equal(result.phase,'ended')
    assert.equal(result.reason,'noRoute')
    assert.equal(result.control,false)
  }finally{h.close();globalThis.RTCPeerConnection=before}
})
