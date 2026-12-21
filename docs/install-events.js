// Listen before the app hydrates. A browser may issue this one-shot prompt early.
window.addEventListener('beforeinstallprompt', function (e) {
  e.preventDefault()
  window.glidePrompt = e
  window.dispatchEvent(new Event('glide-install-available'))
})
window.addEventListener('appinstalled', function () {
  window.glidePrompt = null
  window.glideInstalled = true
})
