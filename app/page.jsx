'use client'
import {useEffect,useRef,useState,useMemo} from 'react'
import {BookOpen, Settings2, CirclePlay, Monitor, Smartphone, Wifi, ShieldCheck, RefreshCw, Copy, Check, Clock3, Download, X, LoaderCircle, ScanLine, ScreenShare, MousePointer2, CircleAlert, MonitorSmartphone, Radio, Power, Pause} from 'lucide-react'
import QR from '../lib/qr/index.js'
import {Link} from '../lib/link'
import {publicSite,basePath,onPages} from '../lib/hosting'
import Remote from './remote'
import {InstallBanner,InstallPhone} from './mobile'
import {launchMode,phonePath} from '../lib/mobile'
const linkFile='./Glide-Windows.zip'
const readable = n=>String(n).padStart(2,'0')
function clock(n){return readable(Math.floor(n/60))+':'+readable(n%60)}
function Qr({text,label="PC pairing QR code"}){
  const qr=useMemo(()=>{
    if(!text)return null
    const q=new QR(-1,0)
    q.addData(text)
    q.make()
    let d=''
    for(let i=0;i<q.moduleCount;i++)for(let j=0;j<q.moduleCount;j++)if(q.isDark(i,j))d+='M'+j+' '+i+'h1v1h-1z'
    return {d,w:q.moduleCount+8}
  },[text])
  return <div className="qrFrame"><div className="qr">{qr?<svg role="img" aria-label={label} viewBox={[-4,-4,qr.w,qr.w].join(' ')} shapeRendering="crispEdges"><path d={qr.d} fill="#111020"/></svg>:<LoaderCircle className="spin" size={30}/>}</div></div>
}
function Pane({kind,hide,children,title}){
  const dlg=useRef()
  useEffect(()=>{const d=dlg.current;d.showModal();return ()=>d.close()},[])
  return <dialog ref={dlg} className={'popup '+kind} onCancel={hide} onClick={e=>{if(e.target===dlg.current)hide()}} aria-label={title}><div className="popin">
    <div className="row between"><h2>{title}</h2><button className="icon" aria-label="Close" onClick={hide}><X/></button></div>
    {children}
  </div></dialog>
}
const blank={phase:'idle',control:false,code:'',helper:''}
export default function Page(){
  const [role,setRole]=useState('host'), [s,set]=useState(blank),[pin,setPin]=useState(''),[now,tick]=useState(0)
  const [platform,device]=useState('desktop'),[installed,markInstalled]=useState(false)
  const [modal,open]=useState(''),[copied,copy]=useState(false),[base,setBase]=useState('')
  const [pref,prefs]=useState({hindi:false,speed:1.4,tap:true,vibrate:true})
  const [nudge,tip]=useState(''),link=useRef(null),input=useRef()
  const choose=(en,hi)=>pref.hindi?hi:en
  const tr=choose
  const persist=(name,value)=>{
    const p={...pref,[name]:value}
    prefs(p)
    try{localStorage.setItem('glide-prefs',JSON.stringify(p))}catch{}
  }
  const stop=()=>{link.current?.close();link.current=null}
  const reset=(r,code)=>{
    stop()
    setPin(code||'')
    tip('')
    setRole(r)
    set({...blank,phase:r==='host'?'loading':'idle'})
    if(r==='host'||code){
      const l=new Link(r,data=>{if(link.current===l)set(last=>({...last,...data}))})
      link.current=l
      if(r==='host')l.host()
      else l.join(code)
    }
  }
  useEffect(()=>{
    try{const saved=JSON.parse(localStorage.getItem('glide-prefs'));if(saved)prefs(p=>({...p,...saved}))}catch{}
    if(window.top!==window.self) { set({...blank,phase:'framed'}); return }
    const standalone=!!navigator.standalone||matchMedia('(display-mode: standalone)').matches
    const touch=matchMedia('(pointer:coarse) and (max-width: 1024px)').matches || (/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1)
    const mode=launchMode(location.href,navigator.userAgent,touch,standalone)
    const confirmed=()=>markInstalled(true)
    markInstalled(standalone||!!window.glideInstalled)
    device(mode.platform)
    if(mode.code || mode.install || (standalone && location.search.includes('install=phone')))history.replaceState(history.state,'',basePath+phonePath)
    if(mode.install&&!window.glideInstalled)open('mobile')
    window.addEventListener('appinstalled',confirmed)
    if('serviceWorker' in navigator && window.isSecureContext)
      navigator.serviceWorker.register('./glide-sw.js',{scope:'./',updateViaCache:'none'}).catch(()=>{})
    setBase(location.origin+basePath)
    tick(Date.now())
    reset(mode.phone?'phone':'host',mode.code)
    const timer=setInterval(()=>tick(Date.now()),1000)
    const quit=()=>link.current?.close('ended')
    window.addEventListener('pagehide',quit)
    return ()=>{clearInterval(timer);window.removeEventListener('appinstalled',confirmed);window.removeEventListener('pagehide',quit);stop()}
  },[])
  useEffect(()=>{document.documentElement.lang=pref.hindi?'hi':'en'},[pref.hindi])
  const demo=()=>{stop();set({...blank,phase:'demo',control:true})}
  const askCopy=async()=>{
    try{await navigator.clipboard.writeText(s.code);copy(true);setTimeout(()=>copy(false),1800)}
    catch{tip(tr("Select the six digits to copy them.","कॉपी करने के लिए छह अंक चुनें।"))}
  }
  const connect=e=>{
    e.preventDefault()
    if(pin.length!==6){tip(tr('Enter all six digits from the PC.','PC पर दिख रहे सभी छह अंक डालें।'));input.current?.focus();return}
    reset('phone',pin)
  }
  const windows=<svg aria-hidden="true" width="17" height="17" viewBox="0 0 20 20" fill="currentColor"><path d="M0 0h9.3v9.3H0zM10.7 0H20v9.3h-9.3zM0 10.7h9.3V20H0zm10.7 0H20V20h-9.3z"/></svg>
  const installer=<a href={linkFile} download className="btn download" onClick={()=>open('install')}>{windows}{tr('Download for Windows','Windows के लिए डाउनलोड करें')}<Download size={18}/></a>
  const settings=<button className="icon settings" title={tr('Settings','सेटिंग्स')} aria-label={tr('Settings','सेटिंग्स')} onClick={()=>open('settings')}><Settings2 size={21}/></button>
  const guide=<button className="quiet guideBtn" onClick={()=>open('guide')}><BookOpen size={18}/>{tr('Setup guide','सेटअप गाइड')}</button>
  const countdown=clock(Math.max(0,Math.ceil(((s.expires||now)-now)/1000)))
  const host=role==='host'
  const remote=s.phase==='demo'||(!host&&s.phase==='active')
  const loading=['loading','idle','ready'].includes(s.phase)
  const copyTitle=copied?tr('Copied','कॉपी किया'):tr('Copy code','कोड कॉपी करें')
  const status={
    expired:tr('This code expired. Create a new code on your PC.','कोड की अवधि खत्म हो गई। PC पर नया कोड लें।'),
    invalid:tr('That code is incorrect, expired or already in use. Check the PC and try again.','कोड गलत है या इस्तेमाल हो चुका है। PC पर नया कोड देखें।'),
    busy:tr('Too many requests. Wait a minute before pairing again.','बहुत ज़्यादा कोशिशें हुईं। एक मिनट बाद फिर पेयर करें।'),
    network:tr('Can’t reach the pairing service. Check the internet connection on both devices.','दोनों डिवाइस पर इंटरनेट कनेक्शन जाँचें।'),
    closed:tr('The other device cancelled or the code expired.','दूसरे डिवाइस ने रद्द किया या कोड की अवधि खत्म हुई।'),
    unsupported:tr('This browser does not support WebRTC. Open Glide directly in Chrome, Edge or Safari.','इस ब्राउज़र में WebRTC उपलब्ध नहीं है। Glide को सीधे Chrome, Edge या Safari में खोलें।'),
    restricted:tr('This browser blocked the WebRTC session. Try a supported browser on your own device.','इस ब्राउज़र ने WebRTC कनेक्शन रोका। अपने डिवाइस के ब्राउज़र में खोलें।'),
    noRoute:tr('This browser found no local WebRTC address. Open Glide on your own PC and phone using the same home Wi-Fi. Managed browsers may block direct connections.','ब्राउज़र को लोकल WebRTC पता नहीं मिला। अपना PC और फ़ोन एक ही घर के Wi-Fi से जोड़ें और अपने ब्राउज़र में Glide खोलें।'),
    offer:tr('The PC browser could not start WebRTC. Open Glide in a current desktop browser and pair again.','PC पर WebRTC शुरू नहीं हुआ। अपडेटेड डेस्कटॉप ब्राउज़र में फिर पेयर करें।'),
    answer:tr('The devices could not agree on a WebRTC connection. Update both browsers and pair again.','डिवाइस में WebRTC कनेक्शन नहीं बना। दोनों ब्राउज़र अपडेट करके फिर पेयर करें।'),
    rtc:tr('No direct link. Use Chrome or Edge on the PC, join the same Wi-Fi, and check that the network allows devices to talk to each other.','एक ही Wi-Fi पर जुड़ें। PC पर Chrome या Edge में खोलें। गेस्ट नेटवर्क पर डिवाइस अलग हो सकते हैं।'),
    lost:tr('The other device stopped responding. Keep both tabs open.','दूसरे डिवाइस का कनेक्शन टूट गया। दोनों टैब खुले रखें।'),
    ended:tr('Your session is over. Pair again to reconnect.','सेशन खत्म हो गया। दोबारा पेयर करें।')
  }
  const notice=tr('Only approve if this number matches the one on your phone.','तभी अनुमति दें जब फ़ोन पर भी यही नंबर दिख रहा हो।')
  const infoItems=[
    [Wifi,tr('Use the same Wi-Fi','एक ही Wi-Fi से जुड़ें'),tr('Open Glide on both devices. Use Chrome or Edge on Windows. Pairing requires internet access. No account is needed.','दोनों डिवाइस पर Glide खोलें। लॉगिन की ज़रूरत नहीं है। Windows पर Chrome या Edge इस्तेमाल करें। पेयरिंग के लिए इंटरनेट चाहिए।')],
    [Monitor,tr('Start Glide on Windows','Windows पर Glide चलाएँ'),tr('For mouse and keyboard controls, download the ZIP on your PC. Choose Extract All and open Start Glide.cmd. Keep the small Glide window open.','माउस और कीबोर्ड के लिए PC पर ZIP डाउनलोड करके Extract All करें। Start Glide.cmd खोलें और विंडो खुली रखें।')],
    [ScanLine,tr('Pair your phone','फ़ोन पेयर करें'),tr('Scan the QR with your phone camera or select Phone and enter the six digits from the PC. Check the new four-digit number on both devices.','फ़ोन कैमरा से QR स्कैन करें या फ़ोन टैब में PC के छह अंक डालें। फिर दोनों पर चार अंक मिलाएँ।')],
    [ShieldCheck,tr('Choose what to share','तय करें क्या शेयर करना है'),tr('On your PC, share your entire main screen. Click Enable controls, allow local access if asked, then approve the matching number in Glide for Windows. Stop from either device.','PC की मुख्य स्क्रीन शेयर करें। कंट्रोल चालू करें दबाएँ। ज़रूरत पर लोकल एक्सेस दें और Glide विंडो में नंबर मिलाकर अनुमति दें। आप दोनों में से किसी भी डिवाइस से रोक सकते हैं।')]
  ]
  const mobileBanner=!installed&&loading&&<InstallBanner tr={tr} open={()=>open('mobile')}/>
  const dialogs=modal && <Pane kind={modal} hide={()=>open('')} title={({mobile:tr('Install on your phone','फ़ोन पर इंस्टॉल करें'),guide:tr('Setup guide','सेटअप गाइड'),settings:tr('Settings','सेटिंग्स'),install:tr('Set up Glide for Windows','Windows पर Glide सेट करें'),privacy:tr('Privacy & access','गोपनीयता और ऐक्सेस')})[modal]}>
    {modal==='mobile'&&<InstallPhone platform={platform} tr={tr} base={base} Qr={Qr} installed={installed} done={()=>{open('');if(platform==='desktop'&&!host)reset('host');else if(platform!=='desktop'&&host)reset('phone')}}/>}
    {modal==='settings'&&<>
      {mobileBanner}
      <div className="option"><span>{tr('Language','भाषा')}</span><div className="lang">{['English','हिन्दी'].map((v,i)=><button className={pref.hindi===!!i?'selected':''} key={i} onClick={()=>persist('hindi',!!i)}>{v}</button>)}</div></div>
      <div className="option slider"><div className="row between"><label htmlFor="speed">{tr('Pointer speed','पॉइंटर की गति')}</label><b>{pref.speed.toFixed(1)}×</b></div><input id="speed" type="range" min=".5" max="3" step=".1" value={pref.speed} onChange={e=>persist('speed',Number(e.target.value))}/></div>
      {['tap','vibrate'].map((name,i)=><label className="option" key={name}>{i?tr('Haptics when supported','वाइब्रेशन (जहाँ उपलब्ध हो)'):tr('Tap trackpad to click','टैप करके क्लिक करें')}<input type="checkbox" role="switch" checked={pref[name]} onChange={e=>persist(name,e.target.checked)}/></label>)}
      <p className="muted small">{tr('These preferences apply to this device.','ये सेटिंग्स इस डिवाइस के लिए हैं।')}</p>
    </>}
    {modal==='guide'&&<>{mobileBanner}{infoItems.map(([Icon,t,desc])=><div className="step" key={t}><Icon/><div><h3>{t}</h3><p>{desc}</p></div></div>)}{(host||platform==='desktop')&&installer}</>}
    {modal==='install'&&<><p>{tr('On Windows 10 or 11, open your Downloads folder.','Windows 10 या 11 पर Downloads फ़ोल्डर खोलें।')}</p>
    <ol><li>{tr('Right-click Glide-Windows.zip and choose Extract All.','Glide-Windows.zip पर राइट-क्लिक करके Extract All चुनें।')}</li>
    <li>{tr('Open the extracted folder and double-click ','नया फ़ोल्डर खोलें और डबल-क्लिक करें ')}<strong>Start Glide.cmd</strong>. {tr('It builds the Windows helper locally. Keep its window open.','यह PC पर ही हेल्पर बनाता है। विंडो खुली रखें।')}</li>
    <li>{tr('Return here, pair your phone and select Enable controls on the PC. Confirm the matching number in the Windows app.','यहाँ वापस आएँ, फ़ोन पेयर करें और PC पर कंट्रोल चालू करें। Windows ऐप में नंबर मिलाएँ।')}</li></ol><p className="small muted">{tr('The helper is unsigned. Review the included source before running it. No administrator access is needed.','हेल्पर पर डिजिटल साइन नहीं है। चलाने से पहले सोर्स देखें। एडमिन ऐक्सेस की ज़रूरत नहीं है।')}</p>
    <button className="btn" onClick={()=>open('')}>{tr('Got it','ठीक है')}</button></>}
    {modal==='privacy'&&<><p>{tr('Glide uses temporary codes and connection details to set up a direct WebRTC session. The pairing service does not receive your screen or keystrokes. Unused codes expire in five minutes.','Glide अस्थायी कोड से सीधे WebRTC सेशन बनाता है। पेयरिंग सर्वर को स्क्रीन या टाइप किया डेटा नहीं मिलता। कोड पाँच मिनट में खत्म होता है।')}</p><p>{tr('Control applies to the whole Windows desktop, even when sharing only one window. Only approve your own device. Never share your codes.','सिर्फ़ एक विंडो शेयर करने पर भी पूरे डेस्कटॉप का कंट्रोल मिलता है। केवल अपने डिवाइस को अनुमति दें और कोड किसी से शेयर न करें।')}</p><p>{tr('Use Disconnect to end sharing, or close the Windows helper to stop input. No automatic startup or unattended access.','शेयरिंग रोकने के लिए डिस्कनेक्ट करें। इनपुट रोकने के लिए Windows हेल्पर बंद करें। यह अपने आप नहीं चलता।')}</p></>}
  </Pane>
  if(s.phase==='framed')return <main className="shell" style={{justifyContent:'center',maxWidth:440}}><div className="card"><h2>Glide</h2><p>{tr('Open a separate tab to pair your devices.','डिवाइस पेयर करने के लिए नए टैब में खोलें।')}</p><a href="./" className="btn" target="_blank" rel="noopener noreferrer">{tr('Open Glide','Glide खोलें')}</a></div></main>
  if(remote)return <><Remote s={s} link={link.current} tr={tr} pref={pref} settings={settings} end={()=>reset(role)}/>{dialogs}</>
  return <div className="shell">
    <header className="sitebar row between"><div className="brand"><img src="./favicon.svg" alt=""/>Glide</div>
      <nav className="row">{(loading||s.phase==='ended')&&<button className="quiet try" onClick={demo}><CirclePlay size={18}/>{tr('Try demo','डेमो देखें')}</button>}{guide}<span className="vline"/>{settings}</nav>
    </header>
    <main className="main">
      <section className="hero">
        <div className="eyebrow"><i/>{tr('PC REMOTE','पीसी रिमोट')}</div>
        <h1>{tr('Your PC,','आपका PC,')}<br/><span>{tr('in your pocket.','आपकी जेब में।')}</span></h1>
        <p>{tr('Use your phone as a wireless mouse, keyboard, and live screen for your PC.','अपने फ़ोन से PC का माउस और कीबोर्ड चलाएँ और स्क्रीन लाइव देखें।')}</p>
        <div className="art"><img src="./devices.webp" alt="" fetchPriority="high"/></div>
      </section>
      <section className={'card '+s.phase} aria-label="Glide pairing">
        {loading&&<div className="switcher">
          <button aria-pressed={host} onClick={()=>!host&&reset('host')}><Monitor/>{tr('This PC','यह PC')}</button>
          <button aria-pressed={!host} onClick={()=>host&&reset('phone')}><Smartphone/>{tr('Phone','फ़ोन')}</button>
        </div>}
        {loading&&host&&<>
          <h2>{tr('Pair your phone','फ़ोन पेयर करें')}</h2>
          <p>{tr('Scan the QR code with your phone’s camera.','फ़ोन के कैमरे से QR कोड स्कैन करें।')}</p>
          <Qr text={s.code&&base+'/#pair='+s.code}/>
          <div className="divider">{tr('or enter this code','या यह कोड डालें')}</div>
          <div className="row codeRow"><strong>{s.code?s.code.slice(0,3)+' '+s.code.slice(3):'••• •••'}</strong>
          <button className="icon" aria-label={copyTitle} title={copyTitle} disabled={!s.code} onClick={askCopy}>{copied?<Check size={18}/>:<Copy size={18}/>}</button></div>
          <div className="timer row"><Clock3 size={15}/><span>{copied?copyTitle:nudge||(s.code?tr('Expires in ','बाकी समय ')+countdown:tr('Getting your code…','कोड बन रहा है…'))}</span>
          <button className="icon" aria-label={tr('Refresh code','नया कोड लें')} title={tr('Refresh code','नया कोड लें')} onClick={()=>reset('host')}><RefreshCw size={15}/></button></div>
          <div className="helperBlock">{installer}<p>{tr('Required for mouse & keyboard control','माउस और कीबोर्ड कंट्रोल के लिए ज़रूरी')}</p></div>
        </>}
        {loading&&!host&&<>{mobileBanner}<form className="form" onSubmit={connect}>
          {installed&&<div className="badge"><MonitorSmartphone/></div>}<h2>{tr('Connect to your PC','PC से कनेक्ट करें')}</h2>
          <p>{tr('Enter the 6-digit code shown on your PC.','PC पर दिख रहा 6 अंकों का कोड डालें।')}</p>
          <div className="digits">
            {Array.from({length:6},(_,i)=><span className={pin.length===i?'current':''} key={i}>{pin[i]||'·'}</span>)}
            <input ref={input} inputMode="numeric" autoComplete="one-time-code" aria-label={tr('Six-digit pairing code','पेयरिंग कोड')} value={pin} onChange={e=>{setPin(e.target.value.replace(/\D/g,'').slice(0,6));tip('')}}/>
          </div>
          {nudge&&<p role="alert" className="warning">{nudge}</p>}
          <button className="btn">{tr('Connect','कनेक्ट करें')}</button>
          <div className="divider">{tr('or','या')}</div>
          <div className="scanNote"><ScanLine/><p>{tr('Open your phone’s camera and scan the QR code on your PC.','फ़ोन कैमरा से PC पर दिख रहा QR कोड स्कैन करें।')}</p></div>
          <button type="button" className="quiet accent" onClick={()=>open('guide')}>{tr('Need help setting up your PC?','PC सेटअप में मदद चाहिए?')}</button>
        </form></>}
        {!loading&&<div className="session" aria-live="polite">
          {s.phase==='review'&&<>
            <div className="badge"><Smartphone/></div><h2>{tr('Is this your phone?','क्या यह आपका फ़ोन है?')}</h2><p>{notice}</p>
            <strong className="verify">{s.verify}</strong>
            {s.captureError&&<p className="warning">{tr('Screen sharing was cancelled or blocked. Try again in a desktop browser, or pair without video.','स्क्रीन शेयर नहीं हुई। PC के ब्राउज़र से फिर कोशिश करें या बिना वीडियो पेयर करें।')}</p>}
            <button className="btn" onClick={()=>link.current?.approve(true)}><ScreenShare/>{tr('Approve & share screen','अनुमति दें और स्क्रीन शेयर करें')}</button>
            <button className="btn secondary" onClick={()=>link.current?.approve(false)}>{tr('Pair without video','बिना वीडियो पेयर करें')}</button>
            <button className="quiet danger" onClick={()=>reset('host')}>{tr('Decline','मनाकर नया कोड लें')}</button>
          </>}
          {['waiting','joining','connecting'].includes(s.phase)&&<>
            <div className="badge"><LoaderCircle className="spin"/></div>
            <h2>{s.phase==='waiting'?tr('Approve on your PC','PC पर अनुमति दें'):tr('Connecting…','कनेक्ट हो रहा है…')}</h2>
            {s.phase==='waiting'&&<><p>{tr('Match this number on your PC, then approve the connection there.','PC पर यही नंबर जाँचकर कनेक्शन की अनुमति दें।')}</p><strong className="verify">{s.verify}</strong></>}
            <button className="quiet" onClick={()=>reset(role)}>{tr('Cancel','रद्द करें')}</button>
          </>}
          {s.phase==='active'&&<>
            <div className="badge live"><Radio/></div><h2>{tr('Phone connected','फ़ोन कनेक्ट हो गया')}</h2>
            <p>{s.video?tr('Sharing your screen','स्क्रीन शेयर हो रही है'):tr('Paired without video','बिना वीडियो पेयर किया')} · {clock(Math.max(0,Math.floor((now-s.since)/1000)))}</p>
            <div className="sessionBox"><h3>{tr('Mouse & keyboard','माउस और कीबोर्ड')}</h3>
              {s.control?<><p>{tr('Your phone can control this desktop. Keep this tab open.','फ़ोन से यह डेस्कटॉप चल सकता है। टैब खुला रखें।')}</p><button className="btn secondary" onClick={()=>link.current?.disable()}><Pause/>{tr('Pause controls','कंट्रोल रोकें')}</button></>:<>
                <p>{tr('Start Glide for Windows. Allow access only for your phone with number ','Windows हेल्पर खोलें। केवल अपने फ़ोन के लिए अनुमति दें। नंबर ')}<b>{s.verify}</b>.</p>
                {s.helper && <p className="warning">{s.helper==='asking'?tr('Check the Glide window on your PC.','PC पर Glide विंडो देखें।'):s.helper==='missing'?tr('Can’t reach Glide. Run Start Glide.cmd and allow local network access in your browser.','Start Glide.cmd चलाएँ और ब्राउज़र में लोकल नेटवर्क एक्सेस दें।'):tr('Control stopped. Allow it again to resume.','कंट्रोल रोक दिया गया। फिर से अनुमति दें।')}</p>}
                <button className="btn" disabled={s.helper==='asking'} onClick={()=>link.current?.enable()}><MousePointer2/>{tr('Enable controls','कंट्रोल चालू करें')}</button>
                <button className="quiet accent" onClick={()=>open('guide')}>{tr('Get the Windows helper','Windows हेल्पर लें')}</button>
              </>}
            </div><button className="quiet danger" onClick={()=>reset(role)}><Power size={18}/>{tr('Disconnect','डिस्कनेक्ट')}</button>
          </>}
          {s.phase==='ended'&&<>
            <div className="badge"><CircleAlert/></div><h2>{s.reason==='expired'?tr('Code expired','कोड की अवधि खत्म'):s.reason==='ended'?tr('Disconnected','डिस्कनेक्ट हो गया'):tr('Couldn’t connect','कनेक्ट नहीं हुआ')}</h2>
            <p>{status[s.reason]}</p>
            {onPages && s.reason==='network'&&<a className="quiet accent" href={publicSite+(host?'/':phonePath)}>{tr('Open Glide on the pairing server','पेयरिंग सर्वर पर Glide खोलें')}</a>}
            <button className="btn" onClick={()=>reset(role)}><RefreshCw/>{host?tr('Get a new code','नया कोड लें'):tr('Try again','फिर कोशिश करें')}</button>
            <button className="quiet" onClick={()=>reset(host?'phone':'host')}>{host?tr('Use as phone','फ़ोन मोड खोलें'):tr('Use as PC','PC मोड खोलें')}</button>
          </>}
        </div>}
      </section>
    </main>
    <footer className="row between"><a className="quiet" href="https://github.com/jilani2010/Glide" target="_blank" rel="noopener noreferrer">GitHub</a><span className="row"><Wifi size={17}/>{tr('Keep both devices on the same Wi-Fi','दोनों डिवाइस एक ही Wi-Fi पर रखें')}</span><button className="quiet" onClick={()=>open('privacy')}><ShieldCheck size={17}/>{tr('Privacy & access','गोपनीयता')}</button></footer>
    {dialogs}
  </div>
}
