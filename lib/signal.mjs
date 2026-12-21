// This is only a one-use signaling mailbox. No stream or input goes through it.
const reply = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });
const fail = (status) => reply({ error: status }, status);
export async function signal(req, db, fromPages=false) {
  const site = req.headers.get("Sec-Fetch-Site");
  const type = req.headers.get('content-type')?.split(';')[0].trim();
  if (fromPages ? !['text/plain','application/json'].includes(type)
      : (site && site !== 'same-origin') || type !== 'application/json') return fail(403);
  if (!db) return fail(503);
  if (Number(req.headers.get("content-length")) > 48000) return fail(413);
  let data;
  try {
    const reader = req.body?.getReader();
    if (!reader) return fail(400);
    const decoder = new TextDecoder();
    let size = 0, raw = '';
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      size += value.length;
      if(size>48000){reader.cancel().catch(()=>{});return fail(413)}
      raw += decoder.decode(value,{stream:true});
    }
    data = JSON.parse(raw+decoder.decode());
  } catch { return fail(400) }
  const {action, code, key, sdp, check} = data || {};
  if (typeof code !== "string" || !/^\d{6}$/.test(code) || typeof key !== "string" || !/^[a-f0-9]{64}$/.test(key)) return fail(400);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
  const secret = Array.from(new Uint8Array(digest), n => n.toString(16).padStart(2,"0")).join("");
  const now = Date.now();
  const command = (sql, ...args) => db.prepare(sql).bind(...args);
  const run = async (sql,...args) => (await command(sql,...args).run()).meta.changes;
  if (action === 'join' || action === 'create') {
    // One-minute attempt budgets. Never persist raw connecting addresses.
    const addr = req.headers.get('cf-connecting-ip');
    const minute = Math.floor(now/60000);
    const nonce = new TextEncoder().encode([minute,action,addr||'shared'].join('/'));
    const bucket = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',nonce)),x=>x.toString(16).padStart(2,'0')).join('');
    const limit=addr?(action==='join'?12:24):240;
    const budget=await run('INSERT INTO quotas (bucket,count,expires) VALUES (?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1 WHERE count<?',bucket,(minute+1)*60000,limit);
    if(!budget)return fail(429);
    await run('DELETE FROM quotas WHERE expires<=?',now);
  }
  if (action === "create") {
    const expires = now + 300000;
    const result = await db.batch([
      command("DELETE FROM links WHERE expires <= ?", now),
      command("INSERT OR IGNORE INTO links (code,secret,offer,expires) VALUES (?,?,'',?)", code, secret, expires)
    ]);
    return result[1].meta.changes ? reply({ ttl: 300 }) : fail(409);
  }
  if (action === "join") {
    if (typeof check !== 'string' || !/^\d{4}$/.test(check)) return fail(400);
    const n = await run("UPDATE links SET guest=?, verify=?, expires=? WHERE code=? AND expires>? AND guest IS NULL", secret,check,now+150000,code,now);
    return n ? reply({ok:true}) : fail(404);
  }
  if (action === "cancel") {
    await run("DELETE FROM links WHERE code=? AND (secret=? OR guest=?)",code,secret,secret);
    return reply({ ok: true });
  }
  if (action === "host") {
    const r = await command("SELECT verify,answer FROM links WHERE code=? AND secret=? AND expires>?",code,secret,now).first();
    return r ? reply(r) : fail(404);
  }
  if (action === "phone") {
    const r = await command("SELECT offer FROM links WHERE code=? AND guest=? AND expires>?",code,secret,now).first();
    return r ? reply(r) : fail(404);
  }
  if ((action !== "offer" && action !== "answer") || typeof sdp !== "string" || sdp.length > 40000 || !sdp.startsWith("v=0")) return fail(400);
  const n = action === "offer"
    ? await run("UPDATE links SET offer=? WHERE code=? AND secret=? AND expires>? AND guest IS NOT NULL AND offer=''",sdp,code,secret,now)
    : await run("UPDATE links SET answer=? WHERE code=? AND guest=? AND expires>? AND offer<>'' AND answer IS NULL",sdp,code,secret,now);
  return n ? reply({ok:true}) : fail(404);
}
