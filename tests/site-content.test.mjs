import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const worker = readFileSync(join(root, 'worker/index.js'), 'utf8');
const llms = readFileSync(join(root, 'llms.txt'), 'utf8');
const css = readFileSync(join(root, 'css/site.css'), 'utf8');
const splash = readFileSync(join(root, 'js/splash.js'), 'utf8');

function section(id) {
  const match = html.match(new RegExp(`<section id="${id}"[\\s\\S]*?</section>`));
  assert.ok(match, `missing section #${id}`);
  return match[0];
}

const pages = ['index.html', 'coaster.html', 'privacy.html', 'terms.html'].map((f) => [f, readFileSync(join(root, f), 'utf8')]);

test('power-wash prices, contacts and hero credit are current', () => {
  const pricing = section('pricing');
  assert.match(pricing, /\$495/);
  assert.match(pricing, /\$995/);
  assert.match(section('solar'), /\$995/);
  assert.match(section('solar'), /\$1,795/);
  for (const [name, text] of [...pages, ['worker', worker], ['llms', llms]]) {
    assert.doesNotMatch(text, /\$300|\$550|561-600-9274|561-600-WASH|5616009274|wash@jupiterpowerwash\.com/, name);
  }
  for (const text of [html, worker, llms]) {
    assert.match(text, /561\.532\.7120/);
    assert.match(text, /cleanit@jupiterpowerwash\.com/);
  }
  assert.match(html, /tel:\+15615327120/);
  assert.match(html, /sms:\+15615327120/);
  assert.match(worker, /Half day, full service: \$495/);
  assert.match(worker, /Full day, full service: \$995/);
});

test('the site uses the green JPW roundel brand, not the lighthouse kit', () => {
  assert.match(html, /images\/brand\/jpw-lockup-horizontal\.svg/);
  assert.match(html, /images\/brand\/jpw-roundel\.svg/);
  assert.match(html, /<meta name="theme-color" content="#0B5D3B">/);
  const manifest = JSON.parse(readFileSync(join(root, 'site.webmanifest'), 'utf8'));
  assert.equal(manifest.theme_color, '#0B5D3B');
  for (const icon of manifest.icons) assert.equal(existsSync(join(root, icon.src)), true, icon.src);
  for (const [name, text] of pages) {
    assert.doesNotMatch(text, /#3F5F56|#C9A876|#FAF5EA|Space Grotesk|jupwash-logo|logo-solar|lighthouse-logo/i, name);
  }
  assert.doesNotMatch(worker, /#3F5F56|#C9A876|#FAF5EA/);
  const brand = readdirSync(join(root, 'images/brand'));
  assert.equal(brand.some((f) => f.startsWith('jupwash-')), false);
  // R1 "Homage" (quartered roundel) is never used.
  assert.doesNotMatch(html, /homage|quartered/i);
});

test('hero is the all-electric fleet illustration (no truck, no trailer), with Palmetto Yellow accents and the Proudly Jupiter strip', () => {
  const hero = html.match(/<section class="hero">[\s\S]*?<\/section>/)[0];
  assert.match(hero, /<h1>Jupiter power washing\. <span class="highlight">All electric\.<\/span><\/h1>/);
  assert.match(hero, /<img [^>]*alt="Illustration of the Jupiter Power Wash electric fleet/);
  assert.match(hero, /<figcaption>Fleet illustration<\/figcaption>/);
  assert.match(hero, /jpw-electric-fleet-720\.webp/);
  assert.match(hero, /class="fleet-specs"/);
  assert.match(hero, /\$495/);
  assert.match(hero, /\$995/);
  assert.doesNotMatch(hero, /owner-truck-hero|<img[^>]*truck/i);
  assert.doesNotMatch(hero, /BMW|iX|xDrive|zero emissions/);
  assert.match(llms, /hero image is an illustration of the electric fleet/);
  assert.match(worker, /hero image at the top is an illustration of our all-electric fleet/);
  assert.doesNotMatch(html, /hero-pavers|Cvcuk|jupiter-inlet-lighthouse-dusk|jupiter-lighthouse-sunset/);
  assert.equal(existsSync(join(root, 'images/hero-pavers.jpg')), false);
  assert.match(css, /--palmetto: #F2C94C/);
  const town = section('jupiter');
  const alts = [...town.matchAll(/alt="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(alts.length, 4);
  for (const alt of alts) assert.match(alt, /^Illustration of /);
});

test('service illustrations are labelled as illustrations, not job photos', () => {
  const services = section('services');
  const alts = [...services.matchAll(/<img [^>]*src="\/images\/coastal\/[^"]+"[^>]*alt="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(alts.length, 10);
  assert.match(services, /Illustrations of the services we offer/);
  for (const alt of alts) assert.match(alt, /^Illustration of /);
  for (const m of section('work').matchAll(/<img [^>]*alt="([^"]+)"/g)) assert.match(m[1], /^Illustration/, m[1]);
  assert.match(section('booking'), /class="booking-scene"><img src="\/images\/coastal\/pool-\d+\.webp"[^>]+alt="" loading="lazy"/);
  assert.doesNotMatch(services, /service-art-draw|service-icon/);
});

test('SEO: real 404 page, pages.dev noindex, fresh sitemap, pressure-washing title and FAQ', () => {
  const notFound = readFileSync(join(root, '404.html'), 'utf8');
  assert.match(notFound, /<meta name="robots" content="noindex, follow">/);
  assert.doesNotMatch(notFound, /rel="canonical"/);
  assert.match(notFound, /href="\/"/);
  const headers = readFileSync(join(root, '_headers'), 'utf8');
  assert.match(headers, /https:\/\/:project\.pages\.dev\/\*\n\s+X-Robots-Tag: noindex/);
  const sitemap = readFileSync(join(root, 'sitemap.xml'), 'utf8');
  for (const loc of ['/', '/privacy', '/terms', '/coaster']) assert.match(sitemap, new RegExp(`<loc>https://jupiterpowerwash\\.com${loc}</loc>`));
  assert.match(html, /<title>Pressure &amp; Power Washing in Jupiter, FL/);
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const faq = ld.find((b) => b['@type'] === 'FAQPage');
  assert.equal(faq.mainEntity.length, (html.match(/class="faq-item"/g) || []).length);
  assert.ok(faq.mainEntity.some((q) => /pressure washing the same as power washing/i.test(q.name)));
  assert.match(llms, /top hero image is an illustration of the electric fleet/);
});

test('solar and commercial pages: canonical, H1, contacts, structured data, nav, sitemap', () => {
  const sitemap = readFileSync(join(root, 'sitemap.xml'), 'utf8');
  for (const [file, path] of [['solar-panel-cleaning.html', '/solar-panel-cleaning'], ['commercial.html', '/commercial'], ['careers.html', '/careers'], ['clean-report.html', '/clean-report']]) {
    const page = readFileSync(join(root, file), 'utf8');
    assert.match(page, new RegExp(`<link rel="canonical" href="https://jupiterpowerwash\\.com${path}">`), file);
    assert.equal((page.match(/<h1>/g) || []).length, 1, file);
    assert.match(page, /tel:\+15615327120/);
    assert.match(page, /cleanit@jupiterpowerwash\.com/);
    assert.match(page, /href="\/css\/site\.css(\?v=[0-9a-f]+)?"/);
    assert.doesNotMatch(page, /\$300|\$550|561-600-9274|wash@jupiterpowerwash/);
    const ld = [...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    const faq = ld.find((b) => b['@type'] === 'FAQPage');
    assert.equal(faq.mainEntity.length, (page.match(/class="faq-item"/g) || []).length, file);
    assert.ok(ld.some((b) => b['@type'] === 'BreadcrumbList'), file);
    assert.match(sitemap, new RegExp(`<loc>https://jupiterpowerwash\\.com${path}</loc>`));
    assert.match(html, new RegExp(`href="${path}"`));
    for (const m of page.matchAll(/(?:src|srcset)="([^"]+)"/g)) {
      for (const part of m[1].split(',')) {
        const url = part.trim().split(/\s+/)[0];
        if (/^\//.test(url)) assert.equal(existsSync(join(root, url.split("?")[0])), true, `${file}: ${url}`);
      }
    }
  }
  const solar = readFileSync(join(root, 'solar-panel-cleaning.html'), 'utf8');
  assert.match(solar, /single-story homes only/i);
  assert.match(solar, /\$995/);
  assert.match(solar, /\$1,795/);
  const alts = [...solar.matchAll(/src="\/images\/coastal\/solar-(?:before|after)[^"]+"[^>]*alt="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(alts.length, 2);
  for (const alt of alts) assert.match(alt, /^Illustration of /);
  for (const m of solar.matchAll(/<img [^>]*alt="([^"]+)"/g)) {
    if (!/JPW roundel|Jupiter Power Wash$/.test(m[1])) assert.match(m[1], /^Illustration/, m[1]);
  }
  assert.match(solar, /<figcaption>Illustrated comparison/);
  assert.match(solar, /solar-care-.*?alt="Illustration of a gloved hand/);
  const commercial = readFileSync(join(root, 'commercial.html'), 'utf8');
  assert.match(commercial, /commercial-.*?alt="Illustration of clean paving/);
  assert.match(commercial, /car-.*?alt="Illustration of a freshly washed white electric SUV/);
  assert.doesNotMatch(commercial, /truck.trailer|pickup truck|wash trailer/i);
});

test('every page footer carries the operator and D-U-N-S; schema lists the parent org', () => {
  for (const f of ['index.html', 'solar-panel-cleaning.html', 'commercial.html', 'careers.html', 'clean-report.html', 'privacy.html', 'terms.html', 'coaster.html', '404.html']) {
    const page = readFileSync(join(root, f), 'utf8');
    const footer = page.match(/<footer[\s\S]*?<\/footer>/)[0];
    assert.match(footer, /Caballerz Network LLC \(d\/b\/a Swarm and Bee\) &middot; D-U-N-S 138652395/, f);
  }
  const lb = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(lb.parentOrganization.duns, '138652395');
  assert.equal(lb.parentOrganization.name, 'Caballerz Network LLC');
  assert.match(llms, /D-U-N-S 138652395/);
});

test('page script hooks still exist', () => {
  for (const id of ['contactForm', 'formStatus', 'contactTurnstile', 'contact-photos', 'photoNote', 'chatbotToggle',
    'chatbotWindow', 'chatbotClose', 'chatMessages', 'chatInput', 'chatSend', 'navLinks']) {
    assert.match(html + splash, new RegExp(`id="${id}"`), id);
  }
  for (const cls of ['mobile-menu-btn', 'quick-reply', 'referral-code']) assert.match(html + splash, new RegExp(`class="${cls}`), cls);
  assert.match(html, /<script src="\/js\/splash\.js(\?v=[0-9a-f]+)?" defer><\/script>/);
  for (const id of ['services', 'pricing', 'work', 'solar', 'about', 'booking', 'contact', 'faq', 'testimonials']) section(id);
  assert.match(html, /\/api\/contact/);
  assert.match(splash, /\/api\/chat/);
});

test('mobile car wash is quote-only; soap dishes, $25 and $99 stay gone', () => {
  const comm = readFileSync(join(root, 'commercial.html'), 'utf8');
  assert.match(comm, /id="car-wash"/);
  assert.match(comm, /power wash on site and hand dry/i);
  for (const text of [html, comm]) {
    assert.doesNotMatch(text, /id="soap"|href="#soap"|images\/soap|soap dish/i);
    assert.doesNotMatch(text, /\$25/);
    assert.doesNotMatch(text, /\$99(?!\d)/);
  }
  assert.match(html, /href="\/commercial#car-wash"/);
  assert.doesNotMatch(html, /\$25/);
  assert.doesNotMatch(html, /\$99(?!\d)/);
  assert.equal(existsSync(join(root, 'images/soap')), false);
});

test('work section: owner + patio illustrations, all labelled; the paver photo is gone', () => {
  const work = section('work');
  assert.match(work, /coastal\/owner-\d+\.webp/);
  assert.match(work, /images\/coastal\/pool-\d+\.webp/);
  assert.equal((work.match(/<figure /g) || []).length, 2);
  assert.equal((work.match(/<figcaption>[^<]+· Illustration<\/figcaption>/g) || []).length, 2);
  assert.match(section('about'), /jupwash-owners\.jpg/);
  assert.match(section('services'), /coastal\/cage-\d+\.webp/);
  assert.match(section('services'), /coastal\/driveway-\d+\.webp/);
  for (const m of work.matchAll(/<img [^>]*alt="([^"]+)"/g)) assert.match(m[1], /^Illustration/, m[1]);
  assert.doesNotMatch(html, /octagon-paver|octagon concrete pavers/i);
  assert.doesNotMatch(work, /thumbs-up|sunset-driveway|unsplash|pexels|shutterstock|hero-pavers|wikimedia/i);
});

test('withdrawn video and bull artwork are not on the page', () => {
  assert.doesNotMatch(html, /<video|heroFilm|jupwash-hero|id="film"|awaiting Smash|coming soon|reserved for/i);
  assert.doesNotMatch(html, /Jup Wash CEO|bull mascot/i);
  assert.equal(existsSync(join(root, 'video')), false);
  const names = readdirSync(root, { recursive: true }).map(String);
  for (const name of names) {
    assert.doesNotMatch(name, /contact-sheet|preview-contact|\.mp4$/i);
  }
});

test('every local image referenced by the homepage exists', () => {
  const urls = new Set();
  for (const match of html.matchAll(/(?:src|srcset)="([^"]+)"/g)) {
    for (const part of match[1].split(',')) {
      const url = part.trim().split(/\s+/)[0];
      if (!url || /^(https?:|data:|#|mailto:|tel:)/.test(url)) continue;
      urls.add(url.split("?")[0]);
    }
  }
  assert.ok(urls.size > 20);
  for (const url of urls) {
    const file = join(root, url);
    assert.equal(existsSync(file), true, url);
    assert.ok(statSync(file).size > (url.endsWith('.svg') ? 200 : 500), url);
  }
});

test('worker and llms: car wash quote-only, commercial custom quote, no soap dishes, no video', () => {
  assert.match(worker, /MOBILE CAR WASH:/);
  assert.match(worker, /Never quote a car wash price/);
  assert.match(worker, /COMMERCIAL:/);
  assert.match(worker, /does not sell soap dishes/i);
  assert.match(worker, /Do not quote \$25 or \$99/);
  assert.match(llms, /Mobile car wash for homes and businesses/);
  assert.match(llms, /solar-panel-cleaning/);
  assert.doesNotMatch(worker, /\$25 for one exterior wash/);
  assert.doesNotMatch(worker, /\$99\/month for unlimited exterior washes/);
  assert.doesNotMatch(worker, /JUP WASH SOAP DISHES/);
  assert.match(worker, /There is no video on the website/);
  for (const source of [worker, llms]) {
    assert.match(source, /driveway card shows an electric washer/);
    assert.match(source, /pool card shows a screened enclosure/);
    assert.doesNotMatch(source, /same illustration darkened|owner running a surface cleaner/);
  }
  assert.doesNotMatch(worker + llms, /technician giving a thumbs-up/);
  assert.doesNotMatch(llms, /soap dish/i);
  assert.doesNotMatch(llms, /\$25/);
  assert.doesNotMatch(llms, /\$99(?!\d)/);
  assert.doesNotMatch(llms, /montage|homepage film/i);
  execFileSync(process.execPath, ['--check', join(root, 'worker/index.js')], { stdio: 'pipe' });
});

test('service area includes Jupiter Island and Jupiter Inlet Colony everywhere it is listed', () => {
  const towns = ['Jupiter Island', 'Jupiter Inlet Colony', 'Tequesta'];
  for (const text of [html, worker, llms]) for (const t of towns) assert.match(text, new RegExp(t));
  assert.match(worker, /const TOWNS = \['Jupiter', 'Jupiter Island', 'Jupiter Inlet Colony', 'Tequesta'/);
  for (const t of towns) assert.match(html, new RegExp(`<option>${t}</option>`));
  const ld = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const served = ld.flatMap((b) => b.areaServed || []).map((a) => a.name);
  for (const t of towns) assert.ok(served.includes(t), t);
});

test('all-electric: battery power, never a generator, on the site and in llms.txt', () => {
  for (const f of ['index.html', 'commercial.html', 'solar-panel-cleaning.html', 'llms.txt']) {
    assert.doesNotMatch(readFileSync(join(root, f), 'utf8'), /generator/i, f);
  }
  assert.match(worker, /Never mention a gas generator/);
  for (const text of [html, llms, worker]) assert.match(text, /battery power stations/);
});

test('full service end to end: fences and windows are services everywhere', () => {
  const services = section('services');
  assert.match(services, /<h3>Fences<\/h3>/);
  assert.match(services, /<h3>Windows<\/h3>/);
  assert.match(services, /Full service, end to end/);
  for (const t of [/Illustration of a clean white vinyl gate and fence/, /Illustration of palm trees reflected in clean glass/]) assert.match(services, t);
  for (const text of [llms, worker]) { assert.match(text, /fences/); assert.match(text, /window cleaning/); }
});

test('careers: hiring client acquisition + service, market-rate weekly pay, JobPosting schema, Splash + llms know', () => {
  const page = readFileSync(join(root, 'careers.html'), 'utf8');
  assert.match(page, /hiring now for client acquisition and service/i);
  assert.match(page, /Market-rate compensation/);
  assert.match(page, /Weekly pay/);
  for (const t of ['Responsible', 'On time', 'Attention to detail']) assert.match(page, new RegExp(t));
  const ld = [...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  const jobs = ld.filter((b) => b['@type'] === 'JobPosting');
  assert.equal(jobs.length, 2);
  for (const j of jobs) { assert.ok(j.datePosted && j.hiringOrganization && j.jobLocation); assert.equal(j.baseSalary, undefined); }
  assert.doesNotMatch(page, /\$\d+\s*(?:\/|per)\s*(?:hr|hour)|full-time|benefits/i);
  for (const w of ['Respect', 'Appreciate', 'Value', 'Everyone']) assert.match(page, new RegExp(`<h3>${w}</h3>`));
  assert.match(worker, /we RAVE/);
  assert.match(html, /href="\/careers"/);
  assert.match(worker, /CAREERS:/);
  assert.match(worker, /Never quote a wage/);
  assert.match(llms, /jupiterpowerwash\.com\/careers/);
});

test('Clean Report: sample page renders from one renderer, honest labels, no unverified figures', () => {
  const page = readFileSync(join(root, 'clean-report.html'), 'utf8');
  const js = readFileSync(join(root, 'js/clean-report.js'), 'utf8');
  assert.match(page, /src="\/js\/clean-report\.js(\?v=[0-9a-f]+)?"/);
  const sample = JSON.parse(page.match(/<script type="application\/json" id="sampleReport">([\s\S]*?)<\/script>/)[1].replace(/<\\\//g, '</'));
  assert.equal(sample.sample, true);
  assert.equal(sample.photos_are_illustrations, true);
  assert.equal(sample.photos.length, 2);
  for (const { before, after } of sample.photos) {
    assert.notEqual(before.src, after.src);
    assert.equal(before.src.replace('-before-', '-'), after.src);
    assert.equal(before.cls, undefined);
  }
  assert.doesNotMatch(js, /cr-grime/);
  for (const p of sample.photos) for (const k of ['before', 'after']) {
    assert.match(p[k].alt, /^Illustration/);
    assert.equal(existsSync(join(root, p[k].src)), true, p[k].src);
  }
  assert.doesNotMatch(js, /\.innerHTML|\.outerHTML|insertAdjacentHTML/);
  for (const text of [page, js, html]) assert.doesNotMatch(text, /\$1\.61|insurance discount|prevents? (?:water )?damage|1 in 9|No other crew/i);
  // v1 has no photo upload: never promise photos on real reports
  // Before and after illustrations belong only to the sample.
  assert.match(page, /before and after photos/i);
  for (const label of ['Time in', 'Time out', 'What we cleaned', 'Before and after', 'Property']) assert.match(js, new RegExp(label), label);
  for (const text of [page, js, worker, llms, section('clean-report'), readFileSync(join(root, 'crew.html'), 'utf8'), readFileSync(join(root, 'worker/reports.js'), 'utf8')])
    assert.doesNotMatch(text, /water_gal|energy_kwh|kWh|water used|electricity used|Water and electricity|By the numbers/i);
  // Homepage: Clean Report + Smart Home Care, pilot framing, no prices, licensed plumber line
  const cr = section('clean-report');
  assert.match(cr, /href="\/clean-report"/);
  assert.doesNotMatch(cr, /every job ends/i);
  const sh = section('smart-home');
  assert.match(sh, /Pilot/);
  assert.match(sh, /never go inside your home/);
  for (const item of ['AC condenser', 'Hose bibs', 'Gutters', 'Stone and pavers', 'single-story homes only', 'Shutters and windows', 'Fences', 'Patio furniture']) assert.match(sh, new RegExp(item), item);
  // Outdoor only: nothing about the inside of the home on the site, the sample report or the renderer
  for (const text of [sh, page, js, worker, llms]) assert.doesNotMatch(text, /indoor|water heater|kitchen sink|laundry|AC drain pan|humidity_pct|under the sink|inside the home sensor/i);
  assert.match(sh, /licensed plumber/);
  // Founder decision (Dec 9 2026): outdoor leak sensor is an optional add-on, outdoors only, no price.
  assert.match(sh, /Outdoor leak sensor[\s\S]*Add-on[\s\S]*Outdoors only/);
  for (const m of sh.matchAll(/<img [^>]*alt="([^"]+)"/g)) assert.match(m[1], /^Illustration of /, m[1]);
  assert.match(sh, /Illustrations of an outdoor leak sensor and a dripping hose bib/);
  assert.doesNotMatch(sh, /\$\d/);
  for (const text of [worker, llms]) { assert.match(text, /clean-report/); assert.match(text, /Smart Home/); }
  assert.match(worker, /never quote one/);
  assert.match(worker, /cannot look up anyone's real report/);
});

test('Clean Report engine: private pages, sanitizer, id rules', async () => {
  const { cleanReport } = await import('../worker/reports.js');
  const r = cleanReport({ home: ' Smith home ', surfaces: [{ name: 'Driveway', note: '<b>oil</b>' }, { name: '' }], water_gal: '212', energy_kwh: -3, power: 'gas', visit: 'Hack', start: '8:30', next_clean: '2027-06', extra: 'x' });
  assert.equal(r.home, 'Smith home');
  assert.equal(r.surfaces.length, 1);
  assert.equal(r.surfaces[0].note, '<b>oil</b>'); // stored as text; the renderer only ever uses textContent
  assert.equal('water_gal' in r, false);
  assert.equal('energy_kwh' in r, false);
  assert.equal('power' in r, false);
  assert.equal(r.visit, '');
  assert.equal(r.start, '');
  assert.equal('extra' in r, false);
  const src = readFileSync(join(root, 'worker/reports.js'), 'utf8');
  assert.match(src, /getRandomValues\(new Uint8Array\(16\)\)/);
  assert.doesNotMatch(src, /SELECT[^']*FROM reports(?! WHERE id = \?)/); // no list/search query
  for (const f of ['report.html', 'crew.html']) {
    const page = readFileSync(join(root, f), 'utf8');
    assert.match(page, /<meta name="robots" content="noindex, nofollow">/, f);
    assert.match(page, /<meta name="referrer" content="no-referrer">/, f);
    assert.doesNotMatch(page, /rel="canonical"/, f);
    assert.doesNotMatch(page, /\.innerHTML/, f);
  }
  const sitemap = readFileSync(join(root, 'sitemap.xml'), 'utf8');
  assert.doesNotMatch(sitemap, /\/report|\/crew/);
  const headers = readFileSync(join(root, '_headers'), 'utf8');
  assert.match(headers, /\/report\n\s+X-Robots-Tag: noindex, nofollow/);
  assert.match(headers, /\/crew\n\s+X-Robots-Tag: noindex, nofollow/);
  assert.match(readFileSync(join(root, 'privacy.html'), 'utf8'), /Clean Reports and Smart Home Care/);
  assert.match(worker, /handleReports/);
});

test('Clean Report engine: POST needs the crew key, GET returns only by exact id', async () => {
  const { handleReports } = await import('../worker/reports.js');
  const rows = new Map();
  const db = {
    prepare(sql) {
      return {
        bind(...args) {
          return {
            async run() { rows.set(args[0], { created_at: args[1], data: args[2] }); },
            async first() { return /WHERE id = \?/.test(sql) && rows.has(args[0]) ? { data: rows.get(args[0]).data } : null; },
          };
        },
      };
    },
  };
  const env = { REPORTS_DB: db, CREW_TOKEN: 'crew-secret-123' };
  const body = JSON.stringify({ home: 'Smith home', surfaces: [{ name: 'Driveway' }], water_gal: 212 });
  const post = (auth) => handleReports(new Request('https://x/api/reports', { method: 'POST', headers: auth ? { Authorization: auth } : {}, body }), env, {}, new URL('https://x/api/reports'));
  assert.equal((await post()).status, 401);
  assert.equal((await post('Bearer wrong')).status, 401);
  const ok = await post('Bearer crew-secret-123');
  assert.equal(ok.status, 201);
  const { id, url } = await ok.json();
  assert.match(id, /^[A-Za-z0-9_-]{22}$/);
  assert.equal(url, `https://jupiterpowerwash.com/report#${id}`);
  const get = (p) => handleReports(new Request(`https://x${p}`), env, {}, new URL(`https://x${p}`));
  const got = await get(`/api/reports/${id}`);
  assert.equal(got.status, 200);
  assert.equal(got.headers.get('Cache-Control'), 'no-store');
  const data = await got.json();
  assert.equal(data.home, 'Smith home');
  assert.equal('water_gal' in data, false);
  assert.match(data.id, /^JPW-/);
  assert.equal((await get('/api/reports/AAAAAAAAAAAAAAAAAAAAAA')).status, 404);
  assert.equal((await get('/api/reports/../../etc')).status, 404);
  assert.equal((await get('/api/reports')).status, 404);
  assert.equal((await handleReports(new Request('https://x/api/reports/x'), {}, {}, new URL('https://x/api/reports/x'))).status, 503);
});

test('chat is branded Ask Splash', () => {
  assert.match(splash, /<span class="chatbot-toggle-label">Ask Splash<\/span>/);
  assert.match(splash, /<h4>Ask Splash<\/h4>/);
});

test('neighborhood pages: generated, canonical, one H1, images labeled, disclaimer, sitemap, linked', () => {
  const dir = join(root, 'neighborhoods');
  assert.deepEqual(readdirSync(dir).filter((f) => f.endsWith('.html')), ['index.html']);
  const towns = Object.values(JSON.parse(readFileSync(join(root, 'seo', 'neighborhood-domains.json'), 'utf8')).redirects);
  const slugs = [...new Set(towns)].filter((p) => /^\/[a-z]+(-[a-z]+)*$/.test(p)).map((p) => p.replace(/^\//, ''));
  assert.ok(slugs.length >= 7);
  for (const s of slugs) assert.match(s, /^[a-z]+(-[a-z]+)*$/);
  const files = [['neighborhoods/index.html', '/neighborhoods/'], ...slugs.map((s) => [`${s}.html`, `/${s}`])];
  const sitemap = readFileSync(join(root, 'sitemap.xml'), 'utf8');
  const redirects = readFileSync(join(root, '_redirects'), 'utf8');
  for (const [f, path] of files) {
    const page = readFileSync(join(root, f), 'utf8');
    assert.match(page, new RegExp(`<link rel="canonical" href="https://jupiterpowerwash\\.com${path}">`), f);
    assert.match(sitemap, new RegExp(`<loc>https://jupiterpowerwash\\.com${path}</loc>`), f);
    assert.equal((page.match(/<h1>/g) || []).length, 1, f);
    assert.match(page, /tel:\+15615327120/);
    assert.match(page, /cleanit@jupiterpowerwash\.com/);
    assert.match(page, /not affiliated with or endorsed by/);
    assert.match(page, /Caballerz Network LLC \(d\/b\/a Swarm and Bee\) &middot; D-U-N-S 138652395/, f);
    // Founder rule (Dec 2026): town pages may use South Florida lifestyle photos, but never as job photos.
    for (const m of page.matchAll(/<img [^>]*alt="([^"]+)"/g)) {
      if (!/^Jupiter Power Wash$/.test(m[1])) assert.match(m[1], /^(Illustration|Photo) of /, `${f}: ${m[1]}`);
      if (/^Photo of /.test(m[1])) assert.match(m[0], /src="\/images\/homes\//, `${f}: photos live in /images/homes/`);
    }
    for (const m of page.matchAll(/<figure class="hood-art">([\s\S]*?)<\/figure>/g)) {
      assert.match(m[1], /<figcaption>[^<]*[Nn]ot a job photo\.<\/figcaption>/, `${f}: hero caption must say it is not a job photo`);
    }
    assert.doesNotMatch(page, /before (and|&amp;) after/i, `${f}: lifestyle photos are not before/after results`);
    for (const m of page.matchAll(/(?:src|srcset)="(\/[^"\s]+)/g)) assert.equal(existsSync(join(root, m[1].split("?")[0])), true, `${f}: ${m[1]}`);
    const ld = [...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
    assert.ok(ld.some((b) => b['@type'] === 'BreadcrumbList'), f);
    const faq = ld.find((b) => b['@type'] === 'FAQPage');
    if (faq) assert.equal(faq.mainEntity.length, (page.match(/class="faq-item"/g) || []).length, f);
    assert.doesNotMatch(page, /before and after photos|\$300|\$550|href="\/neighborhoods\/[a-z]/i, f);
    if (path !== '/neighborhoods/') assert.match(redirects, new RegExp(`^/neighborhoods${path} ${path} 301$`, 'm'), f);
  }
  assert.doesNotMatch(sitemap, /neighborhoods\/[a-z]/);
  // Search snippets: every indexable page keeps title <= 60 and description <= 160 characters
  for (const f of readdirSync(root).filter((x) => x.endsWith('.html')).concat(['neighborhoods/index.html'])) {
    const p = readFileSync(join(root, f), 'utf8');
    if (/<meta name="robots" content="noindex/.test(p)) continue;
    const dec = (x) => x.replace(/&amp;/g, '&').replace(/&rsquo;|’/g, "'");
    const title = dec((p.match(/<title>([^<]*)<\/title>/) || [])[1] || '');
    const desc = dec((p.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '');
    assert.ok(title.length > 0 && title.length <= 60, `${f} title ${title.length}`);
    assert.ok(desc.length >= 70 && desc.length <= 160, `${f} description ${desc.length}`);
  }
  // Every town page is linked straight from the homepage
  for (const slug of slugs) assert.match(html, new RegExp(`href="/${slug}"`), slug);
  // Every domain we own has a forward target with UTM tracking
  const map = JSON.parse(readFileSync(join(root, 'seo', 'neighborhood-domains.json'), 'utf8'));
  for (const d of ['NorthPalmBeachPowerWash.com', 'HobeSoundPowerWash.com', 'JupiterSmartHome.com', 'JupiterSmartSensors.com', 'TequestaPowerWash.com'])
    assert.match(map.forward_to[d], /^https:\/\/jupiterpowerwash\.com\/.*utm_source=/, d);
  // Yearly plan: 2 full days = $1,990, plan $1,495, savings exactly $495
  for (const f of ['index.html', 'llms.txt', 'worker/index.js']) {
    const t = readFileSync(join(root, f), 'utf8');
    assert.match(t, /\$1,495/, f);
    assert.match(t, /[Ss]aves? \$495/, f);
    assert.doesNotMatch(t, /\$500 (off|discount|savings)|save \$500/i, f);
  }
  // Package lengths: half day up to 5 hours, full day up to 10 hours, stated everywhere prices are.
  for (const f of ['index.html', 'llms.txt', 'worker/index.js', 'tequesta.html']) {
    const t = readFileSync(join(root, f), 'utf8');
    assert.match(t, /up to 5 h(ou)?rs/i, f);
    assert.match(t, /up to 10 h(ou)?rs/i, f);
  }
  // Only towns in the published service area get pages until they are added.
  assert.equal(existsSync(join(root, 'north-palm-beach.html')), false);
  assert.equal(existsSync(join(root, 'hobe-sound.html')), false);
  assert.match(html, /href="\/neighborhoods\/"/);
  assert.match(llms, /jupiterpowerwash\.com\/neighborhoods\//);
});

test('local CSS/JS references carry a current ?v= content hash (run scripts/version_assets.py)', async () => {
  const { createHash } = await import('node:crypto');
  const skip = new Set(['.git', 'node_modules', 'worker', 'tests', 'scripts']);
  const walk = (dir) => readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) return skip.has(name) ? [] : walk(p);
    return name.endsWith('.html') ? [p] : [];
  });
  const hashes = new Map();
  let refs = 0;
  for (const file of walk(root)) {
    const src = readFileSync(file, 'utf8');
    for (const m of src.matchAll(/(?:href|src)="(\/(?:css|js)\/[^"?]+\.(?:css|js))(\?v=([0-9a-f]+))?"/g)) {
      refs += 1;
      const [, path, , v] = m;
      if (!hashes.has(path)) hashes.set(path, createHash('sha256').update(readFileSync(join(root, path))).digest('hex').slice(0, 10));
      assert.equal(v, hashes.get(path), `${file.slice(root.length)}: ${path} needs ?v=${hashes.get(path)}`);
    }
  }
  assert.ok(refs >= 15, `expected versioned asset refs, found ${refs}`);
});

test('coastal illustrations have real responsive widths and predictable layout', () => {
  const files = readdirSync(root).filter(f => f.endsWith('.html')).concat('neighborhoods/index.html');
  const used = new Set();
  const readWebP = src => {
    const data = readFileSync(join(root, src));
    assert.equal(data.toString('ascii', 8, 12), 'WEBP', src);
    // This series uses static lossy WebP without additional metadata.
    assert.equal(data.toString('ascii', 12, 16), 'VP8 ', src);
    used.add(src);
    return [data.readUInt16LE(26) & 0x3fff, data.readUInt16LE(28) & 0x3fff];
  };
  for (const f of files) {
    const page = readFileSync(join(root, f), 'utf8');
    assert.doesNotMatch(page, /images\/(?:services|jobs|solar|jupiter|homes)\/|jpw-tee-mockup/, f);
    for (const [tag, src] of page.matchAll(/<img [^>]*src="(\/images\/coastal\/[^"]+)"[^>]*>/g)) {
      const size = name => Number(tag.match(new RegExp(name + '="(\\d+)"'))?.[1]);
      assert.deepEqual(readWebP(src), [size('width'), size('height')], src);
      assert.match(tag, /sizes="[^"]+"/, src);
      assert.match(tag, /loading="lazy"|fetchpriority="high"/, src);
      const choices = tag.match(/srcset="([^"]+)"/)[1].split(', ');
      assert.equal(choices.length, 2);
      for (const choice of choices) {
        const [url, descriptor] = choice.split(' ');
        const [w, h] = readWebP(url);
        assert.equal(descriptor, w + 'w', url);
        assert.equal(w * size('height'), h * size('width'), url);
      }
    }
    const json = page.match(/id="sampleReport">([\s\S]*?)<\/script>/);
    if (json) for (const pair of JSON.parse(json[1]).photos) {
      assert.deepEqual(readWebP(pair.before.src), readWebP(pair.after.src));
    }
  }
  const all = readdirSync(join(root, 'images/coastal')).filter(f => f.endsWith('.webp'));
  assert.deepEqual([...used].sort(), all.map(f => '/images/coastal/' + f).sort());
});

test('each service card presents its own illustration and action', () => {
  const cards = [...section('services').matchAll(/<picture class="service-art[^"]*"><img src="([^"]+)"[^>]+>.*?<\/picture>([\s\S]*?)(?:class="service-quote"|class="more")/g)];
  assert.equal(cards.length, 10);
  assert.equal(new Set(cards.map(m => m[1])).size, 10);
  for (const card of cards) assert.match(card[2], /<h3>[^<]+<\/h3>/);
});
