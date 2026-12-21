// When self-hosting, serve the static bundle on the same HTTPS domain as this Worker.
import {pairingRequest} from '../lib/transport.mjs'
export default {
  async fetch(request, env) {
    const url=new URL(request.url)
    if(url.pathname==='/api/pair')return pairingRequest(request,env.DB)
    return env.ASSETS.fetch(request)
  }
}
