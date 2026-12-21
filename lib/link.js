import {onPages,pairUrl} from './hosting.js'
function secret() {
  return Array.from(crypto.getRandomValues(new Uint8Array(32)), x=>x.toString(16).padStart(2,'0')).join('')
}
const digits = len => String(crypto.getRandomValues(new Uint32Array(1))[0] % (10 ** len)).padStart(len,'0')
const connectionReason = (err,stage) => {
  if (err?.glideReason) return err.glideReason
  if (err?.status===404) return 'expired'
  if (err?.status===429) return 'busy'
  if (err?.status) return 'network'
  if (err?.name==='NotAllowedError'||err?.name==='SecurityError') return 'restricted'
  return stage
}
const problem = glideReason=>Object.assign(new Error(glideReason),{glideReason})
const delay = ms => new Promise(r=>setTimeout(r,ms))
async function call(data, keepalive=false) {
  const response = await fetch(pairUrl, {
    method:'POST', credentials:'omit', redirect:'error', headers:{'Content-Type':onPages?'text/plain':'application/json'}, cache:'no-store', keepalive,
    body:JSON.stringify(data), signal:keepalive ? undefined : AbortSignal.timeout(10000)
  })
  if (!response.ok) throw Object.assign(new Error('Signaling failed'),{status:response.status})
  return response.json()
}
const helperAddress = 'http://127.0.0.1:43473/glide'
async function local(key, list, wait=3500, keepalive=false) {
  const r=await fetch(helperAddress,{method:'POST',credentials:'omit',mode:'cors',redirect:'error',
    headers:{'Content-Type':'application/json','X-Glide-Session':key},
    signal:keepalive?undefined:AbortSignal.timeout(wait), keepalive, body:JSON.stringify(list)})
  if(!r.ok) throw Object.assign(new Error('Control unavailable'),{status:r.status})
}
export class Link {
  constructor(role, update) {
    this.role=role
    this.update=data=>{if(!this.dead)update(data)}
    this.key=secret()
    this.batch=[]
    this.send=packet=>{
      if (this.channel?.readyState==='open' && this.channel.bufferedAmount<100000) this.channel.send(JSON.stringify(packet))
    }
  }
  signal(action,extra={}) {return call({action,code:this.code,key:this.key,...extra})}
  clean(){
    if(this.code) call({action:'cancel',key:this.key,code:this.code},true).catch(()=>{})
  }
  close(reason=''){
    if(this.dead)return
    this.send({t:'end'})
    this.disable()
    this.update({phase:'ended',reason,stream:null,control:false})
    this.dead=true
    clearTimeout(this.connectionTimer)
    clearInterval(this.watch)
    this.stream?.getTracks().forEach(t=>t.stop())
    this.peer?.close()
    this.clean()
  }
  async host(){
    try{
      for(let i=0;i<4;i++){
        this.code=digits(6)
        try{await this.signal('create');break}
        catch(e){if(e.status!==409||i===3)throw e}
      }
      if(this.dead){this.clean();return}
      this.deadline=Date.now()+300000
      this.update({phase:'ready',code:this.code,expires:this.deadline})
      await this.poll()
    }catch(e){this.close(e.status===429?'busy':'network')}
  }
  async join(code){
    this.code=code
    this.verify=digits(4)
    this.update({phase:'joining'})
    try{
      await this.signal('join',{check:this.verify})
      if(this.dead){this.clean();return}
      this.deadline=Date.now()+148000
      this.update({phase:'waiting',verify:this.verify})
      await this.poll()
    }catch(e){this.close(e.status===404?'invalid':e.status===429?'busy':'network')}
  }
  async poll(){
    let errors=0
    while(!this.dead && !this.linked){
      if(Date.now()>this.deadline){this.close('expired');break}
      let data
      try{
        data=await this.signal(this.role)
        errors=0
      }catch(e){
        if(e.status===404){this.close('closed');return}
        if(++errors>=3)throw e
        await delay(1200)
        continue
      }
      if(this.dead || this.linked)return
      if(this.role==='host' && data.verify && !this.verify){
        this.verify=data.verify
        this.deadline=Date.now()+145000
        this.update({phase:'review',verify:this.verify})
      }
      if(this.role==='phone'&&data.offer){
        try{await this.answer(data.offer)}catch(e){this.close(connectionReason(e,'answer'))}
        return
      }
      if(this.role==='host'&&data.answer){
        try{
          await this.peer.setRemoteDescription({type:'answer',sdp:data.answer})
          this.clean()
        }catch(e){this.close(connectionReason(e,'answer'))}
        return
      }
      await delay(this.verify?850:1800)
    }
  }
  startPeer(){
    this.update({phase:'connecting',captureError:false})
    this.connectionTimer=setTimeout(()=>this.close('rtc'),35000)
    if(typeof RTCPeerConnection!=='function')throw problem('unsupported')
    const pc=this.peer=new RTCPeerConnection({iceServers:[]})
    pc.onconnectionstatechange=()=>{if(pc.connectionState==='failed')this.close('rtc')}
    pc.ontrack=({track})=>{
      if(this.role==='phone' && track.kind==='video'){
        this.stream=new MediaStream([track])
        this.update({stream:this.stream})
      }
    }
    return pc
  }
  async describe(description) {
    const pc=this.peer
    await pc.setLocalDescription(description)
    if(pc.iceGatheringState!=='complete'){
      await new Promise(resolve=>{
        const finish=()=>{clearTimeout(timer);pc.onicegatheringstatechange=null;resolve()}
        const timer=setTimeout(finish,8500)
        pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')finish()}
        if(pc.iceGatheringState==='complete')finish()
      })
    }
    if(!pc.localDescription?.sdp.includes('a=candidate:'))throw problem('noRoute')
    return pc.localDescription.sdp
  }
  async approve(capture){
    if(this.dead || !this.verify || this.locked || this.role!=='host')return
    this.locked=true
    if(capture){
      try{
        const stream=await navigator.mediaDevices.getDisplayMedia({video:{frameRate:{ideal:25,max:30},width:{ideal:1920}},audio:false})
        if(this.dead){stream.getTracks().forEach(t=>t.stop());return}
        this.stream=stream
        this.stream.getVideoTracks()[0].onended=()=>this.close('ended')
      }catch{
        this.locked=false
        this.update({captureError:true})
        return
      }
    }
    try{
      const pc=this.startPeer()
      if(this.stream)pc.addTransceiver(this.stream.getVideoTracks()[0],{direction:'sendonly',streams:[this.stream]})
      this.attach(pc.createDataChannel('glide'))
      const sdp=await this.describe(await pc.createOffer())
      if(!this.dead)await this.signal('offer',{sdp}).catch(e=>{throw problem(connectionReason(e,'network'))})
    }catch(e){this.close(connectionReason(e,'offer'))}
  }
  async answer(sdp){
    const pc=this.startPeer()
    pc.ondatachannel=e=>{if(!this.channel && e.channel.label==='glide')this.attach(e.channel)}
    await pc.setRemoteDescription({type:'offer',sdp})
    const reply=await this.describe(await pc.createAnswer())
    if(!this.dead)await this.signal('answer',{sdp:reply}).catch(e=>{throw problem(connectionReason(e,'network'))})
  }
  attach(ch){
    this.channel=ch
    const ready=()=>{
      if(this.linked || this.dead)return
      this.linked=true
      clearTimeout(this.connectionTimer)
      this.update({phase:'active',since:Date.now(),video:!!this.stream})
      this.last=Date.now()
      this.watch=setInterval(()=>{
        if(Date.now()-this.last>16000)return this.close('lost')
        this.send({t:'pulse',control:!!this.enabled})
        if(this.enabled)this.queue({t:'pulse'})
      },2400)
    }
    ch.onopen=ready
    if(ch.readyState==='open')ready()
    ch.onclose=()=>this.close('ended')
    ch.onerror=()=>this.close('lost')
    ch.onmessage=event=>{
      if(this.dead || typeof event.data!=='string' || event.data.length>4000)return
      let pkt
      try{pkt=JSON.parse(event.data)}catch{return}
      if(!pkt || typeof pkt.t!=='string')return
      this.last=Date.now()
      if(pkt.t==='end')this.close('ended')
      else if(this.role==='phone'){
        if(pkt.t==='pulse')this.update({control:pkt.control===true})
      }else if(this.enabled && ['move','click','wheel','drag','text','key','point'].includes(pkt.t))this.queue(pkt)
    }
  }
  async enable(){
    if(!this.linked || this.dead || this.enabled || this.enabling || this.role!=='host')return
    this.enabling=true
    this.update({helper:'asking'})
    const k=this.localKey=secret()
    try{
      await local(k,[{t:'allow',code:this.verify}],47000)
      if(this.dead || this.localKey!==k){local(k,[{t:'stop'}]).catch(()=>{});return}
      this.enabled=true
      this.update({helper:'',control:true})
      this.send({t:'pulse',control:true})
    }catch(e){this.update({helper:e.status===403?'denied':'missing'})}
    finally{ this.enabling=false }
  }
  queue(p){
    if(this.batch.length>=90){this.disable('overflow');return}
    const previous=this.batch.at(-1)
    if(p.t==='move' && previous?.t==='move'){
      previous.x+=Number(p.x)
      previous.y+=Number(p.y)
    }else this.batch.push(p)
    this.flush()
  }
  async flush(){
    if(!this.enabled || this.busy || !this.batch.length)return
    this.busy=true
    const key=this.localKey
    try{ await local(key,this.batch.splice(0,24)) }
    catch{ if(this.localKey===key)this.disable('stopped') }
    finally{this.busy=false;if(this.batch.length)this.flush()}
  }
  disable(why=''){
    if(this.localKey)local(this.localKey,[{t:'stop'}],3500,true).catch(()=>{})
    this.localKey=null
    this.enabled=false
    this.batch=[]
    this.send({t:'pulse',control:false})
    this.update({control:false,helper:why})
  }
}
