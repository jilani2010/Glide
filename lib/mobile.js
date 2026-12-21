export const installPath='/?install=phone'
export const phonePath='/?phone=1'

export function launchMode(url, ua, touch, standalone) {
  const {hash,searchParams} = new URL(url)
  const code=hash.match(/^#pair=(\d{6})$/)?.[1]
  const wantsInstall=searchParams.get('install')==='phone'
  const apple=/iPhone|iPad|iPod/i.test(ua)||(/Macintosh/i.test(ua)&&touch)
  const platform=apple?'ios':/Android|Mobile/i.test(ua)||touch?'android':'desktop'
  const phone=!!code||searchParams.get('phone')==='1'||platform!=='desktop'||wantsInstall||standalone
  return {platform,code,phone,install:wantsInstall&&!standalone&&!code}
}

// Run directly from a tap. Never store a prompt or a pairing code across sessions.
export async function requestInstall(browser) {
  if (browser.glidePrompt) {
    const prompt=browser.glidePrompt
    browser.glidePrompt=null
    try{
      await prompt.prompt()
      const result=await prompt.userChoice
      return result?.outcome==='accepted'?'accepted':'cancelled'
    }catch{return 'manual'}
  }
  if(typeof browser.navigator.install==='function'){
    try{await browser.navigator.install();return 'accepted'}
    catch(e){return e.name==='AbortError'?'cancelled':'manual'}
  }
  return 'manual'
}
