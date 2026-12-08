// Clean Report API.
//   POST /api/reports        crew only: Authorization: Bearer <CREW_TOKEN>. Stores a sanitized report, returns its id + link.
//   GET  /api/reports/<id>   anyone holding the link. No list or search endpoint exists.
// Ids are 128 random bits; the link uses a #fragment so the id never reaches server logs or referrers.

const ID_RE = /^[A-Za-z0-9_-]{22}$/;
const TIME_RE = /^\d{2}:\d{2}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MONTH_RE = /^\d{4}-\d{2}$/;
const VISITS = ['Half day', 'Full day', 'Solar panel cleaning', 'Commercial', 'Mobile car wash'];
const MAX_BODY = 32 * 1024;

const str = (v, max) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max) : '');
const num = (v, max) => {
  const n = typeof v === 'number' ? v : typeof v === 'string' && v.trim() !== '' ? Number(v) : NaN;
  return Number.isFinite(n) && n >= 0 && n <= max ? Math.round(n * 10) / 10 : undefined;
};
const list = (v, n, max) => (Array.isArray(v) ? v.map((x) => str(x, max)).filter(Boolean).slice(0, n) : []);

export function cleanReport(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const out = {
    date: DATE_RE.test(r.date) ? r.date : new Date().toISOString().slice(0, 10),
    home: str(r.home, 80),
    visit: VISITS.includes(r.visit) ? r.visit : '',
    start: TIME_RE.test(r.start) ? r.start : '',
    end: TIME_RE.test(r.end) ? r.end : '',
    crew: str(r.crew, 60),
    power: r.power === 'outlet' || r.power === 'battery' ? r.power : '',
    surfaces: Array.isArray(r.surfaces)
      ? r.surfaces.slice(0, 12).map((s) => ({ name: str(s && s.name, 60), note: str(s && s.note, 240) })).filter((s) => s.name)
      : [],
    equipment: list(r.equipment, 6, 80),
    cleaners: list(r.cleaners, 6, 120),
    notes: str(r.notes, 1200),
    next_clean: MONTH_RE.test(r.next_clean) ? r.next_clean : '',
  };
  const water = num(r.water_gal, 5000);
  const energy = num(r.energy_kwh, 200);
  if (water !== undefined) out.water_gal = water;
  if (energy !== undefined) out.energy_kwh = energy;
  return out;
}

function newId() {
  const b = crypto.getRandomValues(new Uint8Array(16));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function sameSecret(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || !a || !b) return false;
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([crypto.subtle.digest('SHA-256', enc.encode(a)), crypto.subtle.digest('SHA-256', enc.encode(b))]);
  const ua = new Uint8Array(x), ub = new Uint8Array(y);
  let diff = 0;
  for (let i = 0; i < ua.length; i++) diff |= ua[i] ^ ub[i];
  return diff === 0;
}

const json = (data, status, headers) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers } });

export async function handleReports(request, env, cors, url) {
  if (!env.REPORTS_DB) return json({ error: 'Reports are not set up yet' }, 503, cors);

  if (request.method === 'POST' && url.pathname === '/api/reports') {
    const auth = request.headers.get('Authorization') || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!(await sameSecret(token, env.CREW_TOKEN))) return json({ error: 'Not authorized' }, 401, cors);
    const text = await request.text();
    if (text.length > MAX_BODY) return json({ error: 'Report too large' }, 413, cors);
    let body;
    try { body = JSON.parse(text); } catch { return json({ error: 'Bad JSON' }, 400, cors); }
    const data = cleanReport(body);
    if (!data.home || !data.surfaces.length) return json({ error: 'Home and at least one surface are required' }, 400, cors);
    const id = newId();
    await env.REPORTS_DB.prepare('INSERT INTO reports (id, created_at, data) VALUES (?, ?, ?)')
      .bind(id, new Date().toISOString(), JSON.stringify(data)).run();
    return json({ id, url: `https://jupiterpowerwash.com/report#${id}` }, 201, cors);
  }

  const m = url.pathname.match(/^\/api\/reports\/([^/]+)$/);
  if (request.method === 'GET' && m) {
    if (!ID_RE.test(m[1])) return json({ error: 'Not found' }, 404, cors);
    const row = await env.REPORTS_DB.prepare('SELECT data FROM reports WHERE id = ?').bind(m[1]).first();
    if (!row) return json({ error: 'Not found' }, 404, cors);
    const data = JSON.parse(row.data);
    data.id = 'JPW-' + m[1].slice(0, 6).toUpperCase();
    return json(data, 200, cors);
  }

  return json({ error: 'Not found' }, 404, cors);
}
