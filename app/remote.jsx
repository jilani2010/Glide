import { useState,useEffect,useRef } from 'react'
import {Touchpad, Keyboard, MousePointer2, Music2, MoveVertical, MouseLeft, MouseRight, Maximize, Minimize, Power, SkipBack, SkipForward, Play, Pause, VolumeX, Volume2, Volume1, Send, CornerDownLeft, Delete, Hand, X, LockKeyhole, FileText, MoveUp, MoveDown, MoveLeft, MoveRight} from 'lucide-react'
import './remote.css'

function Pad({action,tr,pref}){
  const touch=useRef(new Map()), memo=useRef({}),[drag,hold]=useState(false)
  const scroll=dy=>{
    const m=memo.current
    m.scroll+=dy
    const steps=Math.trunc(m.scroll/23)
    if(steps){m.scroll-=steps*23;action({t:'wheel',y:steps})}
  }
  function start(e){
    e.currentTarget.setPointerCapture(e.pointerId)
    const fingers=touch.current
    fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
    if(fingers.size===1)memo.current={time:Date.now(),scroll:0,distance:0,multi:false,scrollOnly:!!e.target.closest('.scrollStripe'),rx:0,ry:0}
    else memo.current.multi=true
  }
  function move(e){
    const fingers=touch.current,pt=fingers.get(e.pointerId),m=memo.current
    if(!pt)return
    const dx=e.clientX-pt.x,dy=e.clientY-pt.y
    pt.x=e.clientX;pt.y=e.clientY
    m.distance+=Math.hypot(dx,dy)
    if(m.multi||m.scrollOnly){
      if(fingers.size>=2 || m.scrollOnly)scroll(dy/fingers.size)
      return
    }
    m.rx+=dx*pref.speed;m.ry+=dy*pref.speed
    const x=Math.round(m.rx),y=Math.round(m.ry)
    m.rx-=x;m.ry-=y
    if(x||y)action({t:'move',x,y})
  }
  function finish(e){
    const m=memo.current,fingers=touch.current
    if(!fingers.delete(e.pointerId)||fingers.size)return
    if(e.type==='pointerup' && pref.tap && !drag && !m.scrollOnly && Date.now()-m.time<370 && m.distance<10)
      action({t:'click',value:m.multi||e.button===2?'right':'left'})
  }
  const release=useRef(null)
  useEffect(()=>()=>{if(release.current)release.current({t:'drag',value:'up'})},[])
  function toggle(){action({t:'drag',value:drag?'up':'down'});release.current=drag?null:action;hold(!drag)}
  return <div className="padWrap">
    <div className="pad" onContextMenu={e=>e.preventDefault()} onPointerDown={start} onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}>
      <div><Touchpad/><span>{tr('Slide to move','स्लाइड करके चलाएँ')}</span><small>{drag?tr('Drag on · press hand to release','ड्रैग चालू · हाथ दबाकर छोड़ें'):pref.tap?tr('Tap to click · two fingers to scroll','टैप करके क्लिक · दो उँगलियों से स्क्रॉल'):tr('Two fingers to scroll','दो उँगलियों से स्क्रॉल')}</small></div>
      <div className="scrollStripe"><MoveVertical/></div>
    </div>
    <div className="mouseKeys row"><button onClick={()=>action({t:'click',value:'left'})}><MouseLeft/>{tr('Left','बायाँ')}</button><button className={drag?'held':''} aria-label={tr('Drag lock','ड्रैग लॉक')} aria-pressed={drag} onClick={toggle}><Hand/></button><button onClick={()=>action({t:'click',value:'right'})}><MouseRight/>{tr('Right','दायाँ')}</button></div>
  </div>
}
function Keys({action,tr}){
  const [text,change]=useState('')
  const keys=[['Escape','Esc'],['Tab','Tab'],['Backspace',<Delete/>],['Enter',<CornerDownLeft/>],['Home','Home'],['End','End'],['Space',tr('Space','स्पेस')],['Delete','Del'],['Left',<MoveLeft/>],['Up',<MoveUp/>],['Down',<MoveDown/>],['Right',<MoveRight/>]]
  return <form onSubmit={e=>{e.preventDefault();if(text){action({t:'text',value:text});change('')}}}>
    <p>{tr('Select a text field on the PC first.','पहले PC पर टेक्स्ट फ़ील्ड चुनें।')}</p>
    <div className="typeLine"><textarea value={text} autoComplete="off" maxLength={512} aria-label={tr('Type on your PC','PC पर लिखें')} placeholder={tr('Type here…','यहाँ लिखें…')} onChange={e=>change(e.target.value)}/><button className="send" type="submit" disabled={!text} title={tr('Send text','टेक्स्ट भेजें')}><Send/></button></div>
    <div className="keygrid">{keys.map(([name,label])=><button key={name} type="button" aria-label={name} onClick={()=>action({t:'key',value:name})}>{label}</button>)}</div>
  </form>
}
function Media({action,tr}){
  const items=(buttons)=>buttons.map(([value,Icon,title])=><button key={value} title={title} aria-label={title} onClick={()=>action({t:'key',value})}><Icon/></button>)
  return <div className="mediaKeys">
    <p>{tr('Playback','प्लेबैक')}</p><div>{items([['Prev',SkipBack,'Previous'],['Play',Play,'Play / pause'],['Next',SkipForward,'Next']])}</div>
    <p>{tr('Volume','वॉल्यूम')}</p><div>{items([['Quieter',Volume1,'Volume down'],['Mute',VolumeX,'Mute'],['Louder',Volume2,'Volume up']])}</div>
  </div>
}
const bound=(x,max)=>Math.max(0,Math.min(max,x))
function emulate(d,p){
  const next={...d}
  const k=p.value
  if(p.t==='point'){next.x=p.x/100;next.y=p.y/100}
  if(p.t==='move'){next.x=bound(d.x+p.x/8,98);next.y=bound(d.y+p.y/4.5,96)}
  if(p.t==='drag')next.held=k==='down'
  if(p.t==='click'){
    next.held=false
    next.menu=k==='right'
    next.last=next.menu?'Right click':'Left click'
  }
  if(p.t==='wheel'){next.top=bound(d.top-p.y*5,52);next.last='Scroll'}
  if(p.t==='text'){next.text=(d.text+k).slice(-170);next.last='Text sent'}
  if(p.t==='key'){
    next.last=k
    if(k==='Backspace')next.text=Array.from(d.text).slice(0,-1).join('')
    if(k==='Delete')next.text=''
    if(k==='Enter')next.text+='\n'
    if(k==='Space')next.text+=' '
    if(k==='Play')next.playing=!d.playing
    if(k==='Mute')next.muted=!d.muted
    if(k==='Louder'||k==='Quieter'){next.vol=bound(d.vol+(k==='Louder'?5:-5),100);next.muted=false}
    if(k==='Next'||k==='Prev')next.track=(d.track+(k==='Next'?1:2))%3
  }
  if(d.held&&p.t==='move'){next.left=bound(d.left+next.x-d.x,36);next.top=bound(d.top+next.y-d.y,48)}
  return next
}
function Sample({d,tr}){
  return <div className="sample">
    <div className="sampleNote" style={{top:d.top+'%',left:d.left+'%'}}><b><FileText size={13}/>{tr('Notes','नोट्स')}</b><div>{d.text||tr('Try the keyboard…','कीबोर्ड आज़माएँ…')}<i/></div></div>
    {d.menu&&<div className="rightMenu" style={{top:Math.min(d.y,55)+'%',left:Math.min(d.x,65)+'%'}}>{tr('Right click','राइट क्लिक')}<br/>{tr('Tap to close','टैप से बंद करें')}</div>}
    <div className="sampleBar"><span>{d.last||tr('Demo PC','डेमो PC')}</span>{d.playing?<Pause/>:<Play/>}{['Iris','Dusk','Orbit'][d.track]}{d.muted?<VolumeX/>:<Volume2/>}{d.muted?0:d.vol}%</div>
    <MousePointer2 className={'sampleCursor '+(d.held?'held':'')} style={{left:d.x+'%',top:d.y+'%'}}/>
  </div>
}
export default function Remote({s,link,tr,pref,settings,end}){
  const demo=s.phase==='demo'
  const [tab,select]=useState(0), [full,expand]=useState(false),[d,update]=useState({x:48,y:35,top:14,left:16,text:'',vol:70,track:0}),[playNeeded,setNeeded]=useState(false)
  const video=useRef()
  useEffect(()=>{
    const v=video.current
    if(v&&s.stream){v.srcObject=s.stream;v.play().catch(()=>setNeeded(true))}
    return ()=>{if(v)v.srcObject=null}
  },[s.stream])
  const action=p=>{
    if(!s.control)return
    if(pref.vibrate&&['click','key','drag'].includes(p.t))navigator.vibrate?.(12)
    if(demo)update(old=>emulate(old,p))
    else link?.send(p)
  }
  const tap=e=>{
    if(!s.control || e.target.closest('button'))return
    const r=e.currentTarget.getBoundingClientRect()
    const aspect=video.current?.videoWidth/video.current?.videoHeight || 16/9
    const w=Math.min(r.width,r.height*aspect),h=w/aspect
    const x=(e.clientX-r.left-(r.width-w)/2)/w,y=(e.clientY-r.top-(r.height-h)/2)/h
    if(Math.min(x,y)<0||Math.max(x,y)>1)return
    action({t:'point',x:Math.round(10000*x),y:Math.round(10000*y)})
    action({t:'click',value:'left'})
  }
  const title=demo?tr('Remote demo','रिमोट डेमो'):tr('My PC','मेरा PC')
  const tabs=[[Touchpad,tr('Trackpad','ट्रैकपैड')],[Keyboard,tr('Keyboard','कीबोर्ड')],[Music2,tr('Media','मीडिया')]]
  return <main className="remote">
    <header className="row between"><div className="row remoteTitle"><img src="./favicon.svg" alt="Glide"/><div><h2>{title}</h2><small>{demo?tr('Simulation only','सिर्फ़ डेमो'):s.control?tr('Control enabled','कंट्रोल चालू है'):tr('Paired · controls off','पेयर है · कंट्रोल बंद')}</small></div></div>
    <div className="row">{settings}<button className="disconnect" onClick={end} aria-label={demo?'Exit demo':'Disconnect'}>{demo?<X size={18}/>:<Power size={17}/>}{demo?tr('Exit','बंद करें'):tr('End','बंद करें')}</button></div></header>
    <div className="remoteBody">
      {(s.stream||demo)&&<div className={'view '+(full?'big':'')} onClick={tap}>
        {demo?<Sample d={d} tr={tr}/>:<video ref={video} autoPlay muted playsInline onPlaying={()=>setNeeded(false)}/>}
        {playNeeded&&<button className="playScreen" onClick={()=>video.current?.play()}><Play/>{tr('Show screen','स्क्रीन देखें')}</button>}
        <button className="sizeToggle" aria-label={full?'Exit full screen':'Full screen'} onClick={()=>expand(!full)}>{full?<Minimize/>:<Maximize/>}</button>
      </div>}
      {!s.control?<section className="locked"><LockKeyhole/><h3>{tr('Controls are off','कंट्रोल बंद है')}</h3><p>{tr('On the PC, start Glide for Windows, click Enable controls and approve this number.','PC पर Glide for Windows चलाएँ। कंट्रोल चालू करें दबाकर यह नंबर जाँचें।')}</p><strong>{s.verify}</strong></section>:
      <section className="controls">
        <nav className="rTabs">{tabs.map(([Icon,label],i)=><button aria-pressed={tab===i} key={i} onClick={()=>select(i)}><Icon/>{label}</button>)}</nav>
        {tab===0?<Pad action={action} tr={tr} pref={pref}/>:tab===1?<Keys tr={tr} action={action}/>:<Media tr={tr} action={action}/>}
      </section>}
    </div>
    <p className="remoteTip">{demo?tr('Try the controls here without connecting a computer.','बिना PC जोड़े यहाँ कंट्रोल आज़माएँ।'):s.stream?tr('Tap video to click on the main display. For a shared window, use the trackpad instead.','मुख्य स्क्रीन पर क्लिक करने के लिए वीडियो पर टैप करें। अलग विंडो के लिए ट्रैकपैड इस्तेमाल करें।'):tr('Trackpad session without video','बिना वीडियो का ट्रैकपैड सेशन')}</p>
  </main>
}
