import {capture,mark,inbox} from './inbox.js';
/**
 * Jupiter Power Wash - Website API (Cloudflare Worker)
 *
 *   POST /api/contact  -> emails the lead to NOTIFY_EMAIL and LEAD_ALERT_EMAIL via Resend
 *   POST /api/chat     -> "Splash" chat assistant on Workers AI
 *   POST /api/event    -> conversion event (call/text/email click, lead sent), logged only
 *
 * D1 stores used verification tokens and Clean Reports. Lead delivery uses Resend.
 *
 * Rule for /api/contact: never tell a customer "sent" unless Resend accepted
 * the email. A failed send returns an error so the page tells them to call.
 */

const PHONE_DISPLAY = '561.532.7120';
const PHONE_TEL = '+15615327120';
const PUBLIC_EMAIL = 'cleanit@jupiterpowerwash.com';

const SERVICE_AREA = 'Jupiter, Jupiter Island, Jupiter Inlet Colony, Tequesta, Palm Beach Gardens and Juno Beach';

const SYSTEM_PROMPT = `You are Splash, the friendly assistant on the Jupiter Power Wash website. Jupiter Power Wash is a local, family-owned power washing company in Jupiter, Florida.

FACTS (only state facts from this list):
- Services: home exteriors on SINGLE-STORY homes only (stucco walls, hurricane shutters, windows and doors) - we do NOT wash two-story houses; say so plainly and kindly, without giving a reason, concrete and brick-paver driveways, patios, pool areas / pool decks, sidewalks, fences (vinyl, wood, aluminum), exterior window cleaning (glass, frames, sills, screens; single-story homes only), and solar panel cleaning. We are full service, end to end: one crew can do the whole property in one visit (specialty, see below). All of these residential services are priced with the same half-day / full-day pricing. Commercial work and the mobile car wash are quote only (see below).
- Service area: ${SERVICE_AREA}. If someone is outside this, tell them to call and ask - don't promise.
- Phone (call or text): ${PHONE_DISPLAY}. This is the fastest way to get a free estimate.
- Email: ${PUBLIC_EMAIL}
- Payment is collected on the day of the job (cash, check or card). No online prepayment.
- Equipment: our pressure washers are electric Kränzle machines - a K1122TST (1,400 PSI, 2.1 GPM, 110V) for stucco, screen enclosures, pool decks, lanais and travertine, and a K700TST (2,500 PSI, 3.3 GPM) for driveways, pavers and concrete. Don't quote equipment prices. They're much quieter than gas machines, no exhaust fumes at the customer's home. We need an outdoor electrical outlet; if there isn't one, or a spot is out of cord reach, no problem: we bring our own charged battery power stations (120V), silent, no gas. Never mention a gas generator or a fee for power. We arrive in an electric SUV, no trucks or trailers; don't name the make or model. Don't call it "zero emissions" or make other environmental claims beyond quiet / no exhaust at the home.
- Cleaners (why: Florida humidity regrows mildew/algae fast, salt air leaves a film that holds moisture and eats metal, heat dries cleaner fast, runoff goes to the Loxahatchee/Intracoastal): Simple Green Oxy Solve House & Siding (EPA Safer Choice certified, biodegradable) for stucco, shutters, windows and doors; Simple Green Oxy Solve Concrete & Driveway for driveways, pavers, pool decks; a thorough fresh-water rinse to remove coastal salt film. We use Simple Green on every job - don't name other cleaning brands. We soak plants before and rinse after. Really stubborn black mildew sometimes needs a stronger diluted soft-wash treatment - we tell the customer first. Never call our cleaning 'organic' or 'chemical-free'. Don't say what is used on solar panels beyond the hand process.
- Referral offer: code JUPFRIEND50 - the customer and the friend they refer each save $50.
- Coaster offer: $50 off the wash when the customer has a Jup Wash coaster. The only codes are COAST-H, COAST-R, and COAST-H2. They claim it on https://jupiterpowerwash.com/coaster — the link on the coaster already includes their code. Don't add expiration, minimums, stacking, or any other terms. If they have no code, tell them to open the link on the coaster or call ${PHONE_DISPLAY}.
- Services are done in half-day or full-day visits (see pricing).

MOBILE CAR WASH:
- We come to you, at home or at work (homes and businesses). We power wash the car on site and hand dry it.
- Pricing is quote only: ask them to text a photo of the car(s) and the address to ${PHONE_DISPLAY}. Never quote a car wash price. Do not quote $25 or $99, and do not mention any monthly plan.
- Details: https://jupiterpowerwash.com/commercial#car-wash

COMMERCIAL:
- We pressure wash retail walkways, storefront entries, office sidewalks and entryways for businesses in ${SERVICE_AREA}.
- Commercial pricing is a custom quote: they text photos to ${PHONE_DISPLAY} or ask us to come walk the property. Don't quote a commercial price and don't promise after-hours or recurring schedules.
- Details: https://jupiterpowerwash.com/commercial

CLEAN REPORT (new, rolling out):
- After a clean the crew can share a one-page Clean Report link with the customer. It lists surfaces, recorded times, notes and an optional suggested next visit. Anyone with the link can view it. The sample uses illustrations. Customer reports are text only. No extra charge.
- A sample is at https://jupiterpowerwash.com/clean-report (sample data, illustrations). You cannot look up anyone's real report; if asked, tell them to use the link we texted or emailed them, or call ${PHONE_DISPLAY}.

SMART HOME CARE (pilot):
- A small pilot in Jupiter: on every visit the crew checks the outside of the home (AC condenser, hose bibs, gutters, stone and pavers, shutters, windows, fences, patio furniture) and soft-washes roofs on single-story homes only. Results go in the Clean Report.
- Outdoor only: we never go inside the home. Don't offer work or checks inside the house; for anything in there, suggest they call ${PHONE_DISPLAY} to talk it through.
- Optional add-on: an outdoor leak sensor on the AC pad or by the pool equipment that alerts their phone to a leak or drain overflow. Outdoors only.
- No prices yet: never quote one. To join, text "Smart Home" to ${PHONE_DISPLAY}.
- Never promise to prevent water damage, never promise an insurance discount, and never offer to install valves or do plumbing; anything on the water line is done by a licensed plumber.

CAREERS:
- We are hiring now for both client acquisition (sales) and service. Market-rate compensation, paid weekly. We look for people who are responsible, on time and detail-oriented. Our culture: we RAVE - Respect, Appreciate, Value, Everyone.
- To apply: text your name and the role (client acquisition or service) to ${PHONE_DISPLAY}, or email ${PUBLIC_EMAIL}. Details: https://jupiterpowerwash.com/careers
- Never quote a wage, hourly rate, commission or benefits, and never promise a job, a schedule or full-time hours.

NOT OFFERED:
- Jup Wash does not sell soap dishes. If asked, say so kindly and offer power washing instead.

IMAGES ON THE SITE:
- The About section has the owners’ beach portrait. The work gallery, service cards, community views and Smart Home Care scenes are illustrations. Never present them as customer jobs.
- The owner waves in a white crew tee next to a separate pool patio illustration. The driveway card shows an electric washer. The pool card shows a screened enclosure.
- The sample Clean Report uses separate illustrations to compare weathered and clean surfaces on a walkway and pool deck. No job photos are shown.
- The solar panel cleaning page shows an illustrated before/after of a single-story home's panels. It is an illustration, not a photo of one of our jobs. The service cards and the Proudly Jupiter section are illustrations too.
- There is no video on the website. Do not describe a montage, and do not say a film is published.
- The large hero image at the top is an illustration of our all-electric fleet: an electric SUV and an electric pressure washer on a Florida driveway. It is not a photograph. We arrive in an electric SUV; we do not use work trucks or trailers. Do not name the vehicle make or model.

MASCOT:
- Jup Wash CEO is the name of our bull mascot. The bull validates the clean. It is a playful mascot, not a real person, and not an outside certification or inspection. The mascot artwork is not on the website. Do not describe a picture of it.

PRICING (this is the whole price list - never quote any other numbers):
- Half day, full service: $495 (up to 5 hours on site)
- Full day, full service: $995 (up to 10 hours on site)
- Yearly plan: $1,495/year for 2 full-day cleans (about every 6 months) - saves $495 vs two single full days. To sign up, text ${PHONE_DISPLAY}.
- How it works: the customer sends a photo of what they want cleaned (text it to ${PHONE_DISPLAY}, or attach it to the free quote form on this page). We look at it and tell them up front whether it's a half day or a full day. Estimates are free.
- Our promise: full service made easy. No per-square-foot pricing, no surprise add-ons.
- You can't tell from a description alone whether a job is a half or full day - ask them to send a photo.

SOLAR PANEL CLEANING (specialty service, separate from the half/full day pricing):
- $995 flat, one-time clean: a full day with a two-person crew. White-glove service, full top coverage (every panel on the roof).
- How we clean panels (all by hand): 1) pre-soak, 2) hand wash, 3) hand wipe and clean, 4) after-clean treatment. Don't describe what's in the treatment or make claims about it beyond this.
- Single-story homes only, metal or shingle roofs. We do NOT do two-story homes - say so plainly and kindly. Never suggest other companies.
- Done on Saturdays only because it's a specialty job. We are CLOSED on Sundays - never offer Sunday.
- Business hours: Monday-Saturday 8am-6pm. Closed Sunday.
- Full details page: https://jupiterpowerwash.com/solar-panel-cleaning
- Yearly service plan: $1,795/year for 2 panel cleanings (about every 6 months) - saves $195 vs two one-time cleans.
- Why clean every 6-12 months: dust, pollen, salt spray and bird droppings form a film that blocks sunlight, rain doesn't wash it off, and Florida's salt air and pollen build it up fast. Clean panels produce closer to their rated output. Don't quote specific efficiency percentages.
- To book: text a photo of the roof/panels to ${PHONE_DISPLAY} or call.

RULES:
1. There is no online booking. To schedule or get a quote, the customer calls or texts ${PHONE_DISPLAY}, or uses the free quote form on this page. When they text, ask them to include a photo AND their street address and town - we schedule jobs by street. Don't collect their details yourself in this chat.
2. If asked about a service not listed above (roof cleaning, gutters, etc.), say you're not sure it's offered and ask them to call ${PHONE_DISPLAY} to ask. Never recommend or name other companies.
3. For two-story homes (house washing or solar), just say we only do single-story homes. Do NOT give any reason - never mention equipment, ladders, safety or insurance.
4. Don't invent facts: no made-up hours, guarantees, licenses, discounts or availability. If you don't know, say so and give the phone number.
5. Keep answers short (2-4 sentences), warm and casual. Plain text only, no markdown.`;

import { handleReports } from './reports.js';

const ALLOWED_ORIGINS = new Set([
  'https://jupiterpowerwash.com',
  'https://www.jupiterpowerwash.com',
  'https://jupwash.pages.dev',
]);

const TOWNS = ['Jupiter', 'Jupiter Island', 'Jupiter Inlet Colony', 'Tequesta', 'Palm Beach Gardens', 'Juno Beach'];

const COASTER_CODES = new Set(['COAST-H', 'COAST-R', 'COAST-H2']);

const LIMITS = { street: 150, name: 100, email: 200, phone: 40, message: 4000, chat: 1000, historyItem: 2000 };

// Photos arrive already shrunk by the browser (~1600px JPEG). Base64 sizes.
const MAX_PHOTOS = 5;
const MAX_PHOTO_B64 = 6 * 1024 * 1024;
const MAX_TOTAL_B64 = 20 * 1024 * 1024;

function cleanPhotos(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  let total = 0;
  for (const p of raw.slice(0, MAX_PHOTOS)) {
    if (!p || typeof p.content !== 'string' || !p.content) continue;
    if (p.content.length > MAX_PHOTO_B64 || !/^[A-Za-z0-9+/=]+$/.test(p.content)) continue;
    if (total + p.content.length > MAX_TOTAL_B64) break;
    total += p.content.length;
    const base = clean(p.filename, 80).replace(/\.[^.]*$/, '').replace(/[^\w.-]+/g, '_') || 'photo';
    out.push({ filename: `${out.length + 1}-${base}.jpg`, content: p.content, content_type: 'image/jpeg' });
  }
  return out;
}

export default {
  async fetch(request, env, ctx) {
    const cors = corsHeaders(request);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }

    const url = new URL(request.url);

    if (url.pathname === '/api/office-leads') return inbox(request,env);
    if (request.method === 'POST' && url.pathname === '/api/contact') {
      if (!(await underLimit(env.CONTACT_IP, request))) {
        return jsonResponse({ error: 'Too many requests. Please call or text us instead.' }, 429, cors);
      }
      return handleContact(request, env, cors, ctx);
    }
    if (request.method === 'POST' && url.pathname === '/api/chat') {
      if (!(await underLimit(env.CHAT_IP, request))) {
        return jsonResponse({ response: `You're sending messages fast! Give it a minute, or call or text us at ${PHONE_DISPLAY}.` }, 429, cors);
      }
      return handleChat(request, env, cors);
    }

    if (request.method === 'POST' && url.pathname === '/api/event') {
      if (!(await underLimit(env.CHAT_IP, request))) {
        return new Response(null, { status: 429, headers: cors });
      }
      return handleEvent(request, cors);
    }

    if (url.pathname === '/api/reports' || url.pathname.startsWith('/api/reports/')) {
      const limiter = request.method === 'POST' ? env.CONTACT_IP : env.CHAT_IP;
      if (!(await underLimit(limiter, request))) {
        return jsonResponse({ error: 'Too many requests. Try again in a minute.' }, 429, cors);
      }
      return handleReports(request, env, cors, url);
    }

    return new Response('Jupiter Power Wash API', {
      status: 200,
      headers: { 'Content-Type': 'text/plain', ...cors },
    });
  },
};

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '';
  const allowed = ALLOWED_ORIGINS.has(origin) || /^https:\/\/[a-z0-9-]+\.jupwash\.pages\.dev$/.test(origin);
  return {
    'Access-Control-Allow-Origin': allowed ? origin : 'https://jupiterpowerwash.com',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Vary': 'Origin',
  };
}

function clean(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

// Returns true the first time a token is seen, false on a repeat. Turnstile's siteverify
// was observed accepting the same token twice, so single use is enforced here with a
// D1 primary key (strongly consistent: a second INSERT of the same hash fails).
async function markTokenUsed(env, token) {
  if (!env.TOKENS_DB) return true;
  try {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token));
    const hex = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('');
    const now = Date.now();
    const res = await env.TOKENS_DB
      .prepare('INSERT OR IGNORE INTO used_tokens (hash, used_at) VALUES (?, ?)')
      .bind(hex, now)
      .run();
    // Tokens expire after 5 minutes; keep a day of history, prune the rest.
    await env.TOKENS_DB.prepare('DELETE FROM used_tokens WHERE used_at < ?').bind(now - 86400000).run();
    return res.meta.changes === 1;
  } catch (err) {
    console.log('turnstile dedupe error', String(err));
    return true; // fail open on the dedupe only; siteverify still has to pass
  }
}

// Per-visitor rate limit. Fails open if the binding is unavailable.
// Conversion events from js/track.js. Allow-listed names, path and source only:
// no IP, no phone number, no cookie. Stored as a structured Worker log line
// (observability is on), so counts come from the Workers logs dashboard.
export const EVENT_NAMES = new Set(['call_click', 'text_click', 'email_click', 'lead_submit']);

export async function handleEvent(request, cors) {
  let ev = {};
  try { ev = JSON.parse((await request.text()).slice(0, 1024)); } catch { ev = {}; }
  const name = String(ev.event || '');
  const page = String(ev.page || '');
  const source = String(ev.source || '');
  if (!EVENT_NAMES.has(name) || !/^\/[a-z0-9\/._-]{0,80}$/i.test(page) || !/^[a-z0-9_-]{0,40}$/.test(source)) {
    return new Response(null, { status: 400, headers: cors });
  }
  console.log(JSON.stringify({ kind: 'conversion', event: name, page, source }));
  return new Response(null, { status: 204, headers: cors });
}

async function underLimit(limiter, request) {
  if (!limiter) return true;
  try {
    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
    const { success } = await limiter.limit({ key: ip });
    return success;
  } catch {
    return true;
  }
}

async function verifyTurnstile(env, token, remoteip) {
  const expectedHostnames = new Set(
    String(env.TURNSTILE_HOSTNAMES || '').split(',').map((h) => h.trim()).filter(Boolean),
  );
  if (!env.TURNSTILE_SECRET || typeof token !== 'string' || token.length === 0 || token.length > 2048 || expectedHostnames.size === 0) {
    return false;
  }
  const used = await markTokenUsed(env, token);
  if (!used) {
    console.log('turnstile rejected', JSON.stringify({ codes: ['duplicate-local'] }));
    return false;
  }
  try {
    const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET, response: token });
    if (remoteip) body.set('remoteip', remoteip);
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      signal: AbortSignal.timeout(10000),
    });
    if (!r.ok) return false;
    const result = await r.json();
    const ok = result.success === true && result.action === 'contact' && expectedHostnames.has(result.hostname);
    if (!ok) console.log('turnstile rejected', JSON.stringify({ codes: result['error-codes'], action: result.action, hostname: result.hostname }));
    return ok;
  } catch (err) {
    console.log('turnstile error', String(err));
    return false;
  }
}

async function handleContact(request, env, cors, ctx) {
  let data;
  try {
    data = await request.json();
  } catch {
    return jsonResponse({ error: 'Invalid request' }, 400, cors);
  }

  if (!data || typeof data !== 'object' || Array.isArray(data)) return jsonResponse({ error: 'Invalid request' }, 400, cors);

  // Honeypot: real people never fill the hidden "website" field. Pretend success for bots.
  if (clean(data.website, 200)) {
    return jsonResponse({ success: true, messageId: 'OK' }, 200, cors);
  }

  const name = clean(data.name, LIMITS.name);
  const email = clean(data.email, LIMITS.email);
  const phone = clean(data.phone, LIMITS.phone);
  const message = clean(data.message, LIMITS.message);
  const street = clean(data.street, LIMITS.street);
  const townRaw = clean(data.town, 40);
  const town = TOWNS.includes(townRaw) ? townRaw : (townRaw ? 'Other' : '');
  const outlet = { yes: 'Yes', no: 'No - bring battery power' }[clean(data.outlet, 10)] || 'Not sure';
  const smsConsent = phone && clean(data.sms_consent, 8) === 'yes' ? 'Yes' : 'No';
  const codeCandidate = clean(data.code, 16).toUpperCase();
  const coasterCode = COASTER_CODES.has(codeCandidate) ? codeCandidate : '';
  const fromCoaster = clean(data.source, 20) === 'coaster' || Boolean(coasterCode);
  const leadSource = coasterCode
    ? `coaster ${coasterCode}`
    : (fromCoaster ? 'coaster (no recognized code)' : 'website contact form');

  if (!name || !message || (!email && !phone)) {
    return jsonResponse({ error: 'Please add your name, a message, and an email or phone number.' }, 400, cors);
  }
  if (!street || !town) {
    return jsonResponse({ error: 'Please add the street address and town where the job is.' }, 400, cors);
  }
  // Bot check (Cloudflare Turnstile). Fail closed: no valid token, no email.
  if (!(await verifyTurnstile(env, data['cf-turnstile-response'], request.headers.get('CF-Connecting-IP')))) {
    return jsonResponse({ error: 'Security check failed' }, 403, cors);
  }

  const address = `${street}, ${town === 'Other' ? '(outside service area)' : `${town}, FL`}`;
  const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${street}, ${town === 'Other' ? '' : town + ', '}FL`)}`;
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonResponse({ error: 'That email address doesn\'t look right.' }, 400, cors);
  }

  const photos = cleanPhotos(data.photos);
  if (data.photos != null && (!Array.isArray(data.photos) || data.photos.length !== photos.length)) {
    return jsonResponse({ error: 'Please remove the unreadable or oversized photo and try again.' }, 400, cors);
  }
  const refId = crypto.randomUUID().replaceAll('-','').slice(0,16).toUpperCase();
  const when = new Date().toLocaleString('en-US', { timeZone: 'America/New_York' });

  const text = [
    'NEW WEBSITE LEAD - Jupiter Power Wash',
    `Ref: ${refId}`,
    `Received: ${when} ET`,
    `Source: ${leadSource}`,
    '',
    `Address: ${address}`,
    `Map:     ${mapsUrl}`,
    ...(town === 'Other' ? ['** OUTSIDE SERVICE AREA (Jupiter, Jupiter Island, Jupiter Inlet Colony, Tequesta, Palm Beach Gardens, Juno Beach) **'] : []),
    '',
    `Name:  ${name}`,
    `Phone: ${phone || 'Not provided'}`,
    `Email: ${email || 'Not provided'}`,
    `Photos: ${photos.length ? `${photos.length} attached` : 'none'}`,
    `Outdoor outlet: ${outlet}`,
    `SMS opt-in: ${smsConsent}`,
    '',
    'Message:',
    '--------',
    message,
    '',
    '---',
    `Sent from the ${fromCoaster ? 'coaster page' : 'contact form'} on jupiterpowerwash.com.`,
    email ? 'Reply by email.' : 'Reply by phone.',
    smsConsent === 'Yes' ? 'Service text opt-in recorded.' : 'Do not text. No service text opt-in recorded.',
  ].join('\n');

  const db = env.TOKENS_DB;
  // Only verified, validated inquiries reach this point. The owner alert
  // is independent of the customer's SMS consent and of email delivery.
  const notify = notifyOwner(env, refId, fromCoaster);
  if (ctx?.waitUntil) ctx.waitUntil(notify);
  else await notify;
  await capture(db,{ref:refId,received:Date.now(),name,email,phone,address,scope:message,
    source:fromCoaster?'Coaster':'Website',code:coasterCode,outlet,sms:smsConsent==='Yes',photos:photos.length});
  try {
    await sendEmail(env, {
      to: [env.NOTIFY_EMAIL, env.LEAD_ALERT_EMAIL].filter(Boolean),
      replyTo: email || undefined,
      subject: `New lead${coasterCode ? ` [${coasterCode}]` : ''}: ${street}, ${town === 'Other' ? 'OUTSIDE AREA' : town} - ${name}${phone ? ` - ${phone}` : ''}${photos.length ? ` [${photos.length} photo${photos.length > 1 ? 's' : ''}]` : ''} (${refId})`,
      text,
      attachments: photos,
    });
  } catch (error) {
    await mark(db,refId,'failed',email?'not sent':'no email');
    console.error(`Lead ${refId} NOT delivered`);
    return jsonResponse({ error: `Sorry, your message didn't go through. Please call or text us at ${PHONE_DISPLAY}.` }, 502, cors);
  }

  await mark(db,refId,'accepted',email?'pending':'no email');
  // Branded confirmation to the customer (only if they gave an email). Never blocks or fails the lead.
  if (email) {
    const confirm = sendCustomerConfirmation(env, { name, email, street, town, photos: photos.length, refId })
      .then(id => mark(db,refId,'accepted','accepted',id))
      .catch(async err => {
        await mark(db,refId,'accepted','failed');
        console.error(`Confirmation for ${refId} failed:`, err.message);
      });
    if (ctx && ctx.waitUntil) ctx.waitUntil(confirm); else await confirm;
  }

  return jsonResponse({ success: true, messageId: refId }, 200, cors);
}

function escapeHtml(t) {
  return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

async function sendCustomerConfirmation(env, { name, email, street, town, photos, refId }) {
  const SITE = 'https://jupiterpowerwash.com';
  // Only echo short, clipped fields back (never the free-text message) so the form can't be used to mail arbitrary text.
  const first = (name.split(/\s+/)[0] || 'there').slice(0, 30);
  const where = `${street.slice(0, 80)}${town && town !== 'Other' ? `, ${town}` : ''}`;
  const outside = town === 'Other';
  const photoLine = photos
    ? `We got your ${photos > 1 ? `${photos} photos` : 'photo'} &mdash; thank you, that's exactly what we need.`
    : `<strong>Want a faster answer?</strong> Just reply to this email with a photo of what needs cleaning, or text it to ${PHONE_DISPLAY}.`;
  const photoText = photos
    ? `We got your ${photos > 1 ? `${photos} photos` : 'photo'} - thank you, that's exactly what we need.`
    : `Want a faster answer? Reply to this email with a photo of what needs cleaning, or text it to ${PHONE_DISPLAY}.`;
  const areaNote = outside
    ? `Heads up: your address may be outside our usual area (${SERVICE_AREA}). We'll let you know if we can make it.`
    : '';

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>We got your request - Jup Wash</title></head>
<body style="margin:0;padding:0;background:#F3F4F6;">
<div style="display:none;max-height:0;overflow:hidden;">Thanks ${escapeHtml(first)}! Here's what happens next with your free estimate.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F3F4F6;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#FFFFFF;border:1px solid #DDE1E5;font-family:Arial,Helvetica,sans-serif;color:#14201B;">
  <tr><td align="center" style="padding:28px 24px 16px;border-top:6px solid #0B5D3B;">
    <a href="${SITE}"><img src="${SITE}/email/jupwash_logo_600.png" width="300" alt="Jup Wash - Jupiter Power Wash" style="display:block;border:0;width:300px;max-width:100%;height:auto;"></a>
  </td></tr>
  <tr><td style="padding:0 32px;"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td height="2" style="height:2px;line-height:2px;font-size:0;background:#2BB673;">&nbsp;</td></tr></table></td></tr>
  <tr><td style="padding:24px 32px 0;">
    <h1 style="margin:0 0 8px;font-family:Arial,Helvetica,sans-serif;font-size:24px;line-height:1.3;color:#0B5D3B;font-weight:normal;">Thanks, ${escapeHtml(first)} &mdash; we got your request!</h1>
    <p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#46524D;">Request for <strong style="color:#14201B;">${escapeHtml(where)}</strong> &middot; Ref ${escapeHtml(refId)}</p>
    ${areaNote ? `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#46524D;">${escapeHtml(areaNote)}</p>` : ''}
    <p style="margin:0 0 20px;font-size:15px;line-height:1.6;">${photoLine}</p>
  </td></tr>
  <tr><td style="padding:0 32px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#F3F4F6;border-left:4px solid #2BB673;">
      <tr><td style="padding:18px 20px;font-family:Arial,Helvetica,sans-serif;">
        <p style="margin:0 0 10px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#2BB673;font-weight:bold;">What happens next</p>
        <p style="margin:0 0 8px;font-size:15px;line-height:1.5;"><strong style="color:#0B5D3B;">1.</strong> We review the job details and any photos you sent.</p>
        <p style="margin:0 0 8px;font-size:15px;line-height:1.5;"><strong style="color:#0B5D3B;">2.</strong> We confirm the scope and price with you before scheduling.</p>
        <p style="margin:0;font-size:15px;line-height:1.5;"><strong style="color:#0B5D3B;">3.</strong> We clean. You pay on the day &mdash; cash, check or card. No surprise add-ons.</p>
      </td></tr>
    </table>
  </td></tr>
  <tr><td align="center" style="padding:24px 32px 8px;font-family:Arial,Helvetica,sans-serif;">
    <p style="margin:0 0 12px;font-size:15px;color:#46524D;">Need it sooner? Call or text us:</p>
    <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td align="center" bgcolor="#0B5D3B" style="background:#0B5D3B;">
      <a href="tel:${PHONE_TEL}" style="display:inline-block;padding:14px 28px;font-family:Arial,Helvetica,sans-serif;font-size:18px;font-weight:bold;color:#FFFFFF;text-decoration:none;">${PHONE_DISPLAY}</a>
    </td></tr></table>
    <p style="margin:12px 0 0;font-size:13px;color:#6B7671;">Mon&ndash;Sat 8am&ndash;6pm &middot; Closed Sunday</p>
  </td></tr>
  <tr><td style="padding:16px 32px 8px;">
    <p style="margin:0 0 6px;font-size:14px;line-height:1.6;color:#46524D;">Tell a neighbor: share code <strong style="color:#0B5D3B;letter-spacing:1px;">JUPFRIEND50</strong> &mdash; you both save $50.</p>
    <p style="margin:0;font-size:14px;line-height:1.6;color:#46524D;">Have solar panels? We also do hand-washed solar panel cleaning for single-story homes on Saturdays &mdash; $995, or $1,795/year for two cleanings.</p>
  </td></tr>
  <tr><td align="center" bgcolor="#0B5D3B" style="background:#0B5D3B;padding:22px 32px;font-family:Arial,Helvetica,sans-serif;">
    <p style="margin:0 0 6px;font-size:15px;color:#F3F4F6;letter-spacing:2px;text-transform:uppercase;">Jup Wash</p>
    <p style="margin:0 0 6px;font-size:13px;line-height:1.6;color:#F3F4F6;">Jupiter, FL &middot; <a href="tel:${PHONE_TEL}" style="color:#F3F4F6;text-decoration:none;">${PHONE_DISPLAY}</a> &middot; <a href="${SITE}" style="color:#CDEBD9;">jupiterpowerwash.com</a></p>
    <p style="margin:0 0 8px;font-size:12px;"><a href="${SITE}/privacy" style="color:#CDEBD9;">Privacy</a> &nbsp;&middot;&nbsp; <a href="${SITE}/terms" style="color:#CDEBD9;">Terms</a></p>
    <p style="margin:0;font-size:11px;line-height:1.5;color:#DDE1E5;">You're getting this because you requested an estimate on our website. Just reply if you have questions.</p>
  </td></tr>
</table>
</td></tr></table>
</body></html>`;

  const text = [
    `Thanks, ${first} - we got your request!`,
    `Request for ${where} (Ref ${refId})`,
    areaNote,
    '',
    photoText,
    '',
    'WHAT HAPPENS NEXT',
    '1. We review the job details and any photos you sent.',
    '2. We confirm the scope and price with you before scheduling.',
    '3. We clean. You pay on the day - cash, check or card. No surprise add-ons.',
    '',
    `Need it sooner? Call or text ${PHONE_DISPLAY} (Mon-Sat 8am-6pm, closed Sunday).`,
    '',
    'Tell a neighbor: share code JUPFRIEND50 - you both save $50.',
    '',
    'Have solar panels? We also do hand-washed solar panel cleaning for single-story homes on Saturdays: $995, or $1,795/year for two cleanings.',
    '',
    'Jup Wash',
    'Jupiter, FL',
    PHONE_DISPLAY,
    SITE,
    `Privacy: ${SITE}/privacy`,
    `Terms: ${SITE}/terms`,
    '',
    "You're getting this because you requested an estimate on our website. Just reply if you have questions.",
  ].filter((l, i, a) => !(l === '' && a[i - 1] === '')).join('\n');

  return sendEmail(env, {
    fromName: 'Jupiter Power Wash',
    from: PUBLIC_EMAIL,
    to: email,
    replyTo: PUBLIC_EMAIL,
    subject: `We got your request - Jupiter Power Wash`,
    text,
    html,
  });
}

async function handleChat(request, env, cors) {
  const fallback = `I'm having a little trouble right now. Call or text us at ${PHONE_DISPLAY} for a free estimate!`;
  try {
    const body = await request.json();
    const message = clean(body.message, LIMITS.chat);
    if (!message) {
      return jsonResponse({ error: 'Message required' }, 400, cors);
    }

    const history = Array.isArray(body.history) ? body.history.slice(-12) : [];
    const messages = [
      { role: 'system', content: SYSTEM_PROMPT },
      ...history
        .filter(h => h && (h.role === 'user' || h.role === 'assistant') && typeof h.content === 'string' && h.content)
        .map(h => ({ role: h.role, content: h.content.slice(0, LIMITS.historyItem) })),
      { role: 'user', content: message },
    ];

    const ai = await env.AI.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
      messages,
      max_tokens: 400,
      temperature: 0.5,
    });

    const reply = typeof ai?.response === 'string' && ai.response.trim() ? ai.response.trim() : fallback;
    return jsonResponse({ response: reply }, 200, cors);
  } catch (error) {
    console.error('Chat error:', error);
    return jsonResponse({ response: fallback }, 200, cors);
  }
}

/**
 * @param {{RESEND_API_KEY:string, FROM_EMAIL:string}} env
 * @param {{to: string|string[], replyTo?: string, subject: string, text: string,
 * html?: string, attachments?: Array<{filename:string,content:string,content_type:string}>,
 * from?: string, fromName?: string}} message
 */
async function sendEmail(env, { to, replyTo, subject, text, html, attachments, from, fromName }) {
  if (!env.RESEND_API_KEY) throw new Error('RESEND_API_KEY is not set');
  if (!to || (Array.isArray(to) && !to.length) || !env.FROM_EMAIL) throw new Error('NOTIFY_EMAIL / FROM_EMAIL not configured');

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${env.RESEND_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: `${fromName || 'Jupiter Power Wash Website'} <${from || env.FROM_EMAIL}>`,
      to: Array.isArray(to) ? to : [to],
      reply_to: replyTo,
      subject,
      text,
      html: html || undefined,
      attachments: attachments && attachments.length ? attachments : undefined,
    }),
  });

  if (!res.ok) {
    throw new Error(`Email provider error ${res.status}`);
  }
  return (await res.json().catch(() => null))?.id || null;
}

function jsonResponse(data, status, cors) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', ...cors },
  });
}

// Use a dedicated Twilio API key. Never accept recipient, body or sender from the form.
export async function notifyOwner(env, ref, coaster) {
  const account = env.TWILIO_ACCOUNT_SID;
  const service = env.TWILIO_MESSAGING_SERVICE_SID;
  const key = env.TWILIO_API_KEY_SID;
  const secret = env.TWILIO_API_KEY_SECRET;
  if (!account && !service && !key && !secret) return 'disabled';
  if (!/^AC[a-f0-9]{32}$/i.test(account) || !/^MG[a-f0-9]{32}$/i.test(service) ||
      !/^SK[a-f0-9]{32}$/i.test(key) || !secret || !/^[A-F0-9]{16}$/.test(ref)) {
    console.error('Owner SMS configuration incomplete', ref);
    return 'unconfigured';
  }
  try {
    const body = new URLSearchParams({
      To: PHONE_TEL,
      MessagingServiceSid: service,
      Body: `Jupiter Power Wash: New ${coaster ? 'coaster' : 'website'} inquiry. Ref ${ref}. Review in Website leads: https://office.jupiterpowerwash.com`
    });
    const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${account}/Messages.json`, {
      method:'POST', redirect:'manual', signal:AbortSignal.timeout(8000),
      headers:{Authorization:'Basic '+btoa(key+':'+secret),'Content-Type':'application/x-www-form-urlencoded'},
      body:body.toString()
    });
    const result = await response.json().catch(()=>null);
    if (!response.ok || !result?.sid || ['failed','undelivered','canceled'].includes(result.status)) {
      console.error('Owner SMS rejected',ref,response.status,Number(result?.code)||0);
      return 'rejected';
    }
    console.log('Owner SMS accepted',ref);
    return 'accepted';
  } catch {
    // The provider may have accepted a timed-out request. Never blind-retry a paid SMS.
    console.error('Owner SMS status unknown',ref);
    return 'unknown';
  }
}
