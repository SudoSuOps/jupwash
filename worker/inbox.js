// Verification key only. The corresponding signing key lives in the private office.
const officeKey = 'MFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEWhcOpi2Pi6VeOEvDS9KP5TFSjjxjuYqpZSvCnHeqxRccAc/5vu1cHUR8XxrMu754OY23r+4gIuhVySERScQGeg==';
const decode = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const headers = {'cache-control':'private, no-store','x-content-type-options':'nosniff'};

export async function verified(req, key = officeKey) {
  try {
    const now = req.headers.get('x-jpw-time');
    const sig = req.headers.get('x-jpw-signature');
    if (!/^\d{13}$/.test(now) || Math.abs(Date.now()-Number(now)) > 60000 || sig?.length !== 88) return false;
    const url = new URL(req.url);
    const k = await crypto.subtle.importKey('spki',decode(key),{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
    return crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'}, k, decode(sig),
      new TextEncoder().encode([req.method,url.pathname+url.search,now].join('\n')));
  } catch { return false; }
}

async function init(db) {
  await db.prepare(`CREATE TABLE IF NOT EXISTS jpw_inbox (
    seq INTEGER PRIMARY KEY AUTOINCREMENT, ref TEXT UNIQUE NOT NULL,
    payload TEXT NOT NULL, alert TEXT NOT NULL, receipt TEXT NOT NULL,
    provider TEXT, checked INTEGER DEFAULT 0)`).run();
}

// A storage outage must never suppress the existing email fallback.
export async function capture(db, lead) {
  if (!db) return;
  try {
    await init(db);
    await db.prepare('INSERT INTO jpw_inbox(ref,payload,alert,receipt) VALUES(?,?,?,?)')
      .bind(lead.ref, JSON.stringify(lead), 'pending', lead.email?'pending':'no email').run();
  } catch { console.error('Office capture failed',lead.ref); }
}
export async function mark(db, ref, alert, receipt, provider = null) {
  if (!db) return;
  try {
    await db.prepare('UPDATE jpw_inbox SET alert=?,receipt=?,provider=? WHERE ref=?')
      .bind(alert,receipt,provider,ref).run();
  } catch { console.error('Office status update failed',ref); }
}

// Read at most one outstanding confirmation per sync. A send-only Resend key
// can prove acceptance but cannot prove delivery. Never assume delivery.
async function track(db, key) {
  const item = await db.prepare("SELECT ref,provider FROM jpw_inbox WHERE provider IS NOT NULL AND checked<? AND receipt IN ('accepted','sent','queued','delivery_delayed','delivered') ORDER BY checked,seq LIMIT 1")
    .bind(Date.now()-120000).first();
  if (!item) return;
  const r = await fetch('https://api.resend.com/emails/'+encodeURIComponent(item.provider),
    {headers:{Authorization:'Bearer '+key},signal:AbortSignal.timeout(3000)});
  const event = r.ok ? (await r.json()).last_event : '';
  const status = ['delivered','bounced','failed','complained','suppressed','delivery_delayed','sent','queued','opened','clicked'].includes(event) ? event : null;
  const done = ['delivered','opened','clicked','bounced','failed','complained','suppressed'].includes(status) || [401,403,404].includes(r.status);
  await db.prepare('UPDATE jpw_inbox SET checked=?,receipt=COALESCE(?,receipt),provider=? WHERE ref=?')
    .bind(Date.now(),status,done?null:item.provider,item.ref).run();
}
export async function inbox(req,env) {
  if(req.method!=='GET'||!await verified(req)) return Response.json({error:'Private office only'},{status:401,headers});
  try {
    const db=env.TOKENS_DB;
    await init(db);
    const before=Number(new URL(req.url).searchParams.get('before'))||Number.MAX_SAFE_INTEGER;
    if(before===Number.MAX_SAFE_INTEGER) await track(db,env.RESEND_API_KEY).catch(()=>console.error('Receipt lookup unavailable'));
    const {results}=await db.prepare('SELECT seq,payload,alert,receipt FROM jpw_inbox WHERE seq<? ORDER BY seq DESC LIMIT 51').bind(before).all();
    const items=results.slice(0,50).map(x=>({...JSON.parse(x.payload),alert:x.alert,receipt:x.receipt}));
    return Response.json({items,next:results.length>50?results[49].seq:null},{headers});
  } catch {return Response.json({error:'Inbox unavailable'},{status:503,headers});}
}
