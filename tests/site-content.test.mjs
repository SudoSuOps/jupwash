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

test('hero is the Jupiter lighthouse sunset illustration, with Palmetto Yellow accents and the Proudly Jupiter strip', () => {
  const hero = html.match(/<section class="hero">[\s\S]*?<\/section>/)[0];
  assert.match(hero, /images\/hero\/jupiter-lighthouse-sunset-1600w\.jpg/);
  assert.match(hero, /alt="Illustration of the red Jupiter Inlet Lighthouse at sunset/);
  assert.doesNotMatch(html, /hero-pavers|Cvcuk|jupiter-inlet-lighthouse-dusk/);
  assert.equal(existsSync(join(root, 'images/hero-pavers.jpg')), false);
  assert.match(html, /--palmetto: #F2C94C/);
  const town = section('jupiter');
  const alts = [...town.matchAll(/alt="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(alts.length, 4);
  for (const alt of alts) assert.match(alt, /^Illustration of /);
});

test('service illustrations are labelled as illustrations, not job photos', () => {
  const services = section('services');
  const alts = [...services.matchAll(/<img [^>]*src="images\/services\/[^"]+"[^>]*alt="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(alts.length, 5);
  for (const alt of alts) assert.match(alt, /^Illustration of /);
  assert.doesNotMatch(section('work'), /images\/services\//);
  assert.match(html, /url\('images\/services\/pool-deck-1920w\.jpg'\)/);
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
  assert.match(llms, /Jupiter Inlet Lighthouse/);
});

test('page script hooks still exist', () => {
  for (const id of ['contactForm', 'formStatus', 'contactTurnstile', 'contact-photos', 'photoNote', 'chatbotToggle',
    'chatbotWindow', 'chatbotClose', 'chatMessages', 'chatInput', 'chatSend', 'navLinks']) {
    assert.match(html, new RegExp(`id="${id}"`), id);
  }
  for (const cls of ['mobile-menu-btn', 'quick-reply', 'referral-code']) assert.match(html, new RegExp(`class="${cls}`), cls);
  for (const id of ['services', 'pricing', 'work', 'solar', 'about', 'booking', 'contact', 'faq', 'testimonials']) section(id);
  assert.match(html, /\/api\/contact/);
  assert.match(html, /\/api\/chat/);
});

test('car wash and soap dish offers are gone from the site', () => {
  assert.doesNotMatch(html, /id="cars"|id="soap"|href="#cars"|href="#soap"|images\/soap/i);
  assert.doesNotMatch(html, /soap dish|soap dishes|exterior car wash|car cleaning/i);
  assert.doesNotMatch(html, /\$25/);
  assert.doesNotMatch(html, /\$99(?!\d)/);
  assert.equal(existsSync(join(root, 'images/soap')), false);
});

test('job photographs are the two real crops and are not a before-and-after', () => {
  const work = section('work');
  assert.match(work, /jupwash-thumbs-up-portrait-4x5-800w\.jpg/);
  assert.match(work, /jupwash-thumbs-up-portrait-4x5-1200w\.webp/);
  assert.match(work, /jupwash-thumbs-up-portrait-4x5-400w\.webp/);
  assert.doesNotMatch(work, /thumbs-up-landscape|sunset-driveway/);
  assert.match(work, /object-fit: contain|work-shot-lead/);
  assert.match(work, /octagon-paver-detail-landscape-16x9-1600w\.jpg/);
  assert.match(work, /octagon-paver-detail-portrait-4x5-2400w\.webp/);
  assert.match(work, /Close-up of octagon concrete pavers with a brick border beside a lawn/);
  assert.doesNotMatch(work, /before|after|unsplash|pexels|shutterstock|hero-pavers|wikimedia/i);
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
      urls.add(url);
    }
  }
  assert.ok(urls.size > 20);
  for (const url of urls) {
    const file = join(root, url);
    assert.equal(existsSync(file), true, url);
    assert.ok(statSync(file).size > (url.endsWith('.svg') ? 200 : 500), url);
  }
});

test('worker and llms drop car wash and soap dish offers, and still have no published video', () => {
  assert.match(worker, /does not offer exterior car washing and does not sell soap dishes/i);
  assert.match(worker, /focuses on power washing/);
  assert.match(worker, /Do not quote \$25 or \$99/);
  assert.doesNotMatch(worker, /\$25 for one exterior wash/);
  assert.doesNotMatch(worker, /\$99\/month for unlimited exterior washes/);
  assert.doesNotMatch(worker, /JUP WASH SOAP DISHES/);
  assert.match(worker, /There is no video on the website/);
  assert.match(worker, /thumbs-up while holding a pressure washer wand/);
  assert.doesNotMatch(llms, /exterior car wash|soap dish/i);
  assert.doesNotMatch(llms, /\$25/);
  assert.doesNotMatch(llms, /\$99(?!\d)/);
  assert.doesNotMatch(llms, /montage|homepage film/i);
  execFileSync(process.execPath, ['--check', join(root, 'worker/index.js')], { stdio: 'pipe' });
});
