// Search discovery checks: sitemap, robots, canonicals, titles, structured data,
// NAP consistency, service-area pages, domain portfolio and conversion tracking.
// Each test maps to one requirement in seo/search-discovery-report.md.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://jupiterpowerwash.com';
const read = (f) => readFileSync(join(root, f), 'utf8');

const files = [
  ...readdirSync(root).filter((f) => f.endsWith('.html')),
  'neighborhoods/index.html',
];
const pages = files.map((f) => {
  const src = read(f);
  const meta = (name) => (src.match(new RegExp(`<meta name="${name}" content="([^"]*)"`)) || [])[1];
  return {
    file: f,
    src,
    title: (src.match(/<title>([^<]*)<\/title>/) || [])[1],
    description: meta('description'),
    robots: meta('robots') || '',
    canonical: (src.match(/<link rel="canonical" href="([^"]+)"/) || [])[1],
    ld: [...src.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])),
  };
});
const indexable = pages.filter((p) => !/noindex/.test(p.robots));
const locs = [...read('sitemap.xml').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const norm = (u) => u.replace(/\/$/, '') || SITE;
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&#39;|&rsquo;/g, '’');
const business = pages.find((p) => p.file === 'index.html').ld
  .find((b) => [].concat(b['@type']).includes('LocalBusiness'));
const llms = read('llms.txt');
const towns = ['tequesta', 'jupiter-island', 'jupiter-inlet-colony', 'juno-beach', 'palm-beach-gardens', 'abacoa', 'admirals-cove'];

test('robots.txt is public, blocks nothing and points at the sitemap', () => {
  const robots = read('robots.txt');
  assert.doesNotMatch(robots, /^Disallow:\s*\/\s*$/m);
  for (const bot of ['GPTBot', 'OAI-SearchBot', 'ClaudeBot', 'PerplexityBot']) assert.match(robots, new RegExp(`User-agent: ${bot}\\nAllow: /`));
  assert.match(robots, /^Sitemap: https:\/\/jupiterpowerwash\.com\/sitemap\.xml$/m);
});

test('sitemap lists exactly the indexable pages, each matching its canonical', () => {
  assert.equal(new Set(locs).size, locs.length, 'duplicate sitemap entries');
  const canon = indexable.filter((p) => p.file !== '404.html').map((p) => {
    assert.ok(p.canonical, `${p.file}: indexable page without canonical`);
    assert.ok(p.canonical.startsWith(SITE), `${p.file}: canonical off-site`);
    return norm(p.canonical);
  });
  assert.deepEqual(new Set(locs.map(norm)), new Set(canon));
  for (const p of pages.filter((p) => /noindex/.test(p.robots))) {
    assert.ok(!p.canonical || !locs.map(norm).includes(norm(p.canonical)), `${p.file} is noindex but in sitemap`);
  }
});

test('titles and descriptions are unique and sized for results pages', () => {
  const live = indexable.filter((p) => p.file !== '404.html');
  for (const key of ['title', 'description']) {
    const seen = new Map();
    for (const p of live) {
      assert.ok(p[key], `${p.file}: missing ${key}`);
      assert.ok(!seen.has(p[key]), `${p.file} repeats the ${key} of ${seen.get(p[key])}`);
      seen.set(p[key], p.file);
    }
  }
  for (const p of live) {
    assert.ok(decode(p.title).length <= 60, `${p.file}: title over 60`);
    assert.ok(decode(p.description).length <= 160, `${p.file}: description over 160`);
  }
});

test('every page is mobile-ready and indexable pages are server-rendered HTML', () => {
  for (const p of pages) assert.match(p.src, /<meta name="viewport" content="width=device-width, initial-scale=1(\.0)?">/, p.file);
  for (const p of indexable.filter((p) => p.file !== '404.html')) {
    const main = p.src.match(/<main[\s\S]*?<\/main>/);
    assert.ok(main, `${p.file}: no <main>`);
    const text = main[0].replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ');
    const words = text.split(/\s+/).filter(Boolean).length;
    const min = towns.includes(p.file.replace('.html', '')) ? 300 : 100;
    assert.ok(words >= min, `${p.file}: only ${words} words in the HTML before JavaScript runs`);
    assert.equal((p.src.match(/<h1[\s>]/g) || []).length, 1, `${p.file}: needs exactly one H1`);
  }
});

test('LocalBusiness JSON-LD is complete and honest', () => {
  assert.ok(business, 'homepage has no LocalBusiness block');
  for (const k of ['name', 'url', 'telephone', 'address', 'areaServed', 'openingHoursSpecification', 'priceRange', 'image', 'logo']) {
    assert.ok(business[k], `LocalBusiness missing ${k}`);
  }
  assert.equal(business['@id'], `${SITE}/#business`);
  // No fabricated reputation: ratings and reviews only once real ones exist.
  for (const p of pages) {
    assert.doesNotMatch(p.src, /"aggregateRating"|"@type":\s*"Review"/, `${p.file}: review/rating markup without real reviews`);
  }
  // Town pages point at the one business entity rather than redefining it.
  for (const t of towns) {
    const svc = pages.find((p) => p.file === `${t}.html`).ld.find((b) => b['@type'] === 'Service');
    assert.equal(svc.provider['@id'], `${SITE}/#business`, t);
  }
});

test('NAP: one business name and one phone number everywhere', () => {
  const name = business.name;
  const tel = business.telephone.replace(/\D/g, '');
  for (const p of pages) {
    for (const m of p.src.matchAll(/href="(?:tel|sms):\+?(\d+)/g)) assert.equal(m[1].replace(/^1/, ''), tel.replace(/^1/, ''), `${p.file}: other number ${m[1]}`);
    if (p.title) assert.ok(p.title.endsWith(`| ${name}`) || p.title.endsWith(`${name} Careers`), `${p.file}: title brand is not "${name}"`);
  }
  assert.match(llms, new RegExp(`^# ${name}$`, 'm'));
  const llmsPhone = llms.match(/Phone \(call or text\): ([\d.]+)/)[1].replace(/\D/g, '');
  assert.equal(`1${llmsPhone}`, tel);
  assert.match(read('worker/index.js'), new RegExp(`PHONE_TEL = '\\+${tel}'`));
});

test('service area: schema, llms.txt and town pages agree; nothing outside it is claimed', () => {
  const area = llms.match(/Service area: ([^\n(]+)/)[1].split(/,\s*/).map((s) => s.trim());
  const schemaNames = business.areaServed.map((a) => a.name.split(',')[0]);
  for (const a of area) assert.ok(schemaNames.includes(a), `${a} missing from areaServed`);
  for (const t of towns) {
    assert.ok(locs.includes(`${SITE}/${t}`), `${t} not in sitemap`);
    assert.match(read('index.html'), new RegExp(`href="/${t}"`), `homepage does not link /${t}`);
  }
  // North Palm Beach and Hobe Sound are not served today: no page, no schema claim.
  for (const out of ['North Palm Beach', 'Hobe Sound']) {
    assert.ok(!schemaNames.includes(out), `${out} claimed in areaServed`);
    assert.ok(!area.includes(out), `${out} claimed in llms.txt`);
  }
  assert.ok(!existsSync(join(root, 'hobe-sound.html')) && !existsSync(join(root, 'north-palm-beach.html')));
});

test('prices: half day $495 and full day $995 on the homepage and every town page', () => {
  const offers = business.hasOfferCatalog.itemListElement;
  assert.ok(offers.some((o) => o.price === '495' && /5 hours/.test(o.description)));
  assert.ok(offers.some((o) => o.price === '995' && /10 hours/.test(o.description)));
  for (const t of towns) {
    const svc = pages.find((p) => p.file === `${t}.html`).ld.find((b) => b['@type'] === 'Service');
    assert.deepEqual(svc.offers.map((o) => o.price).sort(), ['495', '995'], t);
  }
});

test('town page FAQ names its own town once', () => {
  for (const t of towns) {
    const p = pages.find((x) => x.file === `${t}.html`);
    const faq = p.ld.find((b) => b['@type'] === 'FAQPage');
    const own = faq.mainEntity[0].acceptedAnswer.text;
    const townName = faq.mainEntity[0].name.replace(/^Do you serve (.*)\?$/, '$1');
    assert.equal(own.split(townName).length - 1, 1, `${t}: FAQ names ${townName} twice`);
  }
});

test('domain portfolio: every local domain forwards, single hop, to a real page; no microsites', () => {
  const map = JSON.parse(read('seo/neighborhood-domains.json'));
  const pathsInSitemap = new Set(locs.map((u) => new URL(u).pathname));
  for (const [domain, fwd] of Object.entries(map.forward_to)) {
    const u = new URL(fwd);
    assert.equal(u.origin, SITE, `${domain} forwards off the main site`);
    assert.ok(pathsInSitemap.has(u.pathname), `${domain} forwards to ${u.pathname}, not an indexable page`);
    assert.match(u.searchParams.get('utm_source') || '', /^[a-z0-9]+$/, `${domain}: missing utm_source`);
    assert.equal(map.redirects[domain], u.pathname + u.hash, `${domain}: redirects and forward_to disagree`);
  }
  const dirs = readdirSync(root).map((f) => f.toLowerCase());
  for (const domain of Object.keys(map.forward_to)) assert.ok(!dirs.includes(domain.toLowerCase()), `${domain} has its own site folder`);
});

test('conversion tracking: every page with a call/text link loads track.js; the API takes only allow-listed events', async () => {
  for (const p of pages.filter((p) => /href="(tel|sms):/.test(p.src))) {
    assert.match(p.src, /<script src="\/js\/track\.js\?v=[0-9a-f]+" defer><\/script>/, p.file);
  }
  const track = read('js/track.js');
  for (const ev of ['call_click', 'text_click', 'email_click']) assert.match(track, new RegExp(ev));
  for (const f of ['index.html', 'coaster.html']) assert.match(read(f), /window\.jpwTrack\('lead_submit'\)/, f);
  assert.doesNotMatch(track, /document\.cookie|localStorage/, 'tracking must not set cookies or persist ids');

  const { handleEvent } = await import(join(root, 'worker/index.js'));
  const post = (body) => handleEvent(new Request('https://x/api/event', { method: 'POST', body: JSON.stringify(body) }), {});
  const logs = [];
  const orig = console.log;
  console.log = (s) => logs.push(s);
  try {
    assert.equal((await post({ event: 'call_click', page: '/tequesta', source: 'tequestapowerwash' })).status, 204);
    assert.equal((await post({ event: 'steal', page: '/' })).status, 400);
    assert.equal((await post({ event: 'call_click', page: 'https://evil.example/' })).status, 400);
    assert.equal((await post({ event: 'lead_submit', page: '/', source: 'Bad Source!' })).status, 400);
  } finally {
    console.log = orig;
  }
  assert.deepEqual(JSON.parse(logs[0]), { kind: 'conversion', event: 'call_click', page: '/tequesta', source: 'tequestapowerwash' });
  assert.equal(logs.length, 1);
});
