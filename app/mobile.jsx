import {useEffect,useState} from 'react'
import {Download, Share, EllipsisVertical, SquarePlus, Copy, Check, MonitorSmartphone, Smartphone, CircleCheck, LoaderCircle} from 'lucide-react'
import {installPath,requestInstall} from '../lib/mobile'

export function InstallBanner({open,tr}) {
  return <button type="button" className="installBanner" onClick={open}>
    <img src="./glide-192.png" alt="" width="42" height="42" />
    <span><b>{tr('Install Glide','Glide इंस्टॉल करें')}</b>
    <small>{tr('Open from your home screen','होम स्क्रीन से खोलें')}</small></span>
    <Download size={19}/>
  </button>
}
export function InstallPhone({platform,tr,base,Qr,done,installed}) {
  const [tab,select]=useState(platform==='ios'?'ios':'android')
  const [native,promptReady]=useState(false)
  const [state,set]=useState('idle')
  const [copy,copied]=useState('')
  useEffect(()=>{
    const available=()=>promptReady(!!window.glidePrompt||typeof navigator.install==='function')
    available()
    window.addEventListener('glide-install-available',available)
    return ()=>window.removeEventListener('glide-install-available',available)
  },[])
  const ask=async()=>{
    set('pending')
    const result=await requestInstall(window)
    set(result)
    if(result!=='accepted')promptReady(false)
  }
  const url=base+installPath
  const copyUrl=async()=>{
    try{await navigator.clipboard.writeText(url);copied('ok')}
    catch{copied('blocked')}
  }
  if(installed || state==='accepted')return <div className="mobileSuccess">
    <CircleCheck size={44}/><h3>{tr('Open Glide from your home screen','होम स्क्रीन से Glide खोलें')}</h3>
    <p>{tr('On your PC, open Glide and select This PC. Enter the six digits in the phone app, then approve the matching number on the PC.','PC पर Glide खोलकर This PC चुनें। फ़ोन ऐप में छह अंक डालें। फिर दोनों डिवाइस पर नंबर मिलाकर PC से अनुमति दें।')}</p>
    <button className="btn" onClick={done}>{tr('Go to pairing','पेयरिंग खोलें')}</button>
  </div>
  return <>
    {platform==='desktop'?<div className="installQr"><p>{tr('Scan with your phone’s camera to install Glide. This QR opens setup only.','Glide इंस्टॉल करने के लिए फ़ोन के कैमरे से स्कैन करें। यह QR सिर्फ़ सेटअप खोलता है।')}</p><Qr text={url} label={tr('Glide install QR code','Glide इंस्टॉल QR कोड')}/></div>:
    <div className="installHeading"><img alt="" width="58" height="58" src="./glide-192.png"/><div><h3>Glide</h3><span>{tr('PC remote · Web app','PC रिमोट · वेब ऐप')}</span></div></div>}
    <div className="switcher osChoose">
      {['android','ios'].map((name,i)=><button key={name} aria-pressed={tab===name} onClick={()=>select(name)}>{i?'iPhone':'Android'}</button>)}
    </div>
    {tab==='android'&&platform!=='desktop'&&native&&<button className="btn" disabled={state==='pending'} onClick={ask}>{state==='pending'?<LoaderCircle className="spin"/>:<Download/>}{tr('Install Glide','Glide इंस्टॉल करें')}</button>}
    {state==='cancelled'&&<p className="small" role="status">{tr('Installation cancelled. You can still use Glide here.','इंस्टॉलेशन रद्द हुआ। आप यहीं Glide इस्तेमाल कर सकते हैं।')}</p>}
    <div className="stepsMobile">
      {tab==='ios'?<>
        <div><Smartphone/><span>{tr('Open this link in Safari.','लिंक Safari में खोलें।')}</span></div>
        <div><Share/><span>{tr('Tap Share, then Add to Home Screen.','Share दबाएँ, फिर Add to Home Screen चुनें।')}</span></div>
        <div><SquarePlus/><span>{tr('Turn on Open as Web App if shown, then tap Add.','अगर Open as Web App दिखे तो उसे चालू करें। फिर Add दबाएँ।')}</span></div>
      </>:<>
        <div><Smartphone/><span>{tr('Open this link in Chrome on Android.','Android पर यह लिंक Chrome में खोलें।')}</span></div>
        <div><EllipsisVertical/><span>{tr('Open the Chrome menu and tap Install and create shortcut or Add to Home screen.','Chrome के मेन्यू में Install and create shortcut या Add to Home screen चुनें।')}</span></div>
        <div><SquarePlus/><span>{tr('Choose Install. If you see only a shortcut option, tap Add to save the link.','Install चुनें। अगर सिर्फ़ शॉर्टकट का विकल्प दिखे, तो लिंक सेव करने के लिए Add चुनें।')}</span></div>
      </>}
    </div>
    <div className="installHint"><MonitorSmartphone size={19}/><span>{tr('Install the Windows helper on the PC only. Both devices need the same Wi-Fi.','Windows हेल्पर सिर्फ़ PC पर चलाएँ। दोनों डिवाइस एक ही Wi-Fi से जोड़ें।')}</span></div>
    <div className="row between footerInstall">
      <button className="quiet accent" onClick={copyUrl}>{copy==='ok'?<Check size={16}/>:<Copy size={16}/>}{copy==='ok'?tr('Link copied','लिंक कॉपी हुआ'):tr('Copy link','लिंक कॉपी करें')}</button>
      <button className="quiet accent" onClick={done}>{tr('Go to pairing','पेयरिंग खोलें')}</button>
    </div>
    {copy==='blocked'&&<input className="linkCopy" readOnly value={url} onFocus={e=>e.target.select()} aria-label="Glide install link"/>}
  </>
}
