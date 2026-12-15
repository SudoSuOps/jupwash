import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const base = 'https://jupiterpowerwash.com';
const urls = [...read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]);
const pages = new Map(urls.map(url => {
  const path = new URL(url).pathname.slice(1);
  return [url, read(!path || path.endsWith('/') ? path + 'index.html' : path + '.html')];
}));
const home = pages.get(base + '/');
const schema = page => [...page.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
const services = {
  'driveway-cleaning':'driveway', 'house-washing':'house', 'pool-deck-cleaning':'pool',
  'patio-cleaning':'patio', 'sidewalk-cleaning':'walkway', 'fence-cleaning':'fence',
  'exterior-window-cleaning':'windows'
};

test('canonical public pages have unique metadata, valid JSON and working internal links', () => {
  assert.equal(pages.size, urls.length);
  assert.ok(read('robots.txt').includes('Sitemap: ' + base + '/sitemap.xml'));
  const titles = new Set(), descriptions = new Set();
  for (const [url, page] of pages) {
    assert.ok(url.startsWith(base + '/'));
    assert.doesNotMatch(url, /[?#]|\/(crew|report|api|404)\b/);
    assert.doesNotMatch(page, /name="robots" content="[^"]*noindex/);
    assert.deepEqual([...page.matchAll(/rel="canonical" href="([^"]+)"/g)].map(m=>m[1]), [url]);
    assert.equal(page.match(/<h1\b/g)?.length, 1, url);
    titles.add(page.match(/<title>([^<]+)<\/title>/)[1]);
    descriptions.add(page.match(/name="description" content="([^"]+)"/)[1]);
    schema(page);
    for (const [,href] of page.matchAll(/<a\b[^>]*?href="([^"]+)"/g)) {
      const link = new URL(href, url);
      if (link.origin !== base || /\.[a-z]+$/i.test(link.pathname)) continue;
      const target = pages.get(base + link.pathname);
      assert.ok(target, url + ' -> ' + href);
      if (link.hash) assert.ok(target.includes('id="' + link.hash.slice(1) + '"'), url + ' -> ' + href);
    }
  }
  assert.equal(titles.size, pages.size);
  assert.equal(descriptions.size, pages.size);
});

for (const [slug,key] of Object.entries(services)) test(slug + ' matches public answers and selects the correct estimate option', () => {
  const page = pages.get(base + '/' + slug);
  assert.ok(home.includes('href="/' + slug + '"'));
  assert.ok(read('llms.txt').includes(base + '/' + slug));
  const [service, faq, crumbs] = schema(page);
  assert.equal(service.provider['@id'], base + '/#business');
  assert.equal(service.url, base + '/' + slug);
  assert.equal(crumbs.itemListElement.at(-1).item, service.url);
  assert.deepEqual(service.offers.map(o => [o.price,o.priceCurrency]), [['495','USD'],['995','USD']]);
  const visible = page.split('<main')[1].split('</main>')[0].replaceAll('&amp;', '&');
  for (const q of faq.mainEntity) {
    assert.ok(visible.includes(q.name));
    assert.ok(visible.includes(q.acceptedAnswer.text));
  }
  const search = visible.match(/href="\/(\?service=[a-z]+)#contact"/)[1];
  const input = value => ({value, addEventListener() {}});
  const choices = [...home.matchAll(/value="([^"]+)" data-wash/g)].map(m => input(m[1]));
  const form = {...input(''), querySelector:()=>input(''), querySelectorAll:()=>choices};
  const document = {querySelector:()=>form, getElementById:()=>input(''), querySelectorAll:()=>[]};
  runInNewContext(read('js/quote.js'), {location:{search}, document, URLSearchParams});
  assert.deepEqual(choices.filter(c=>c.checked).map(c=>c.value), [key]);
});
