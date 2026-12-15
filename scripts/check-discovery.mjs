// Read-only production smoke test. Run with Node 20+ after release.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const origin = 'https://jupiterpowerwash.com';
const urls = xml => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m=>m[1]).sort();
const expected = urls(readFileSync(new URL('../sitemap.xml',import.meta.url),'utf8'));
async function get(path) {
  const response = await fetch(origin + path, {redirect:'manual', signal:AbortSignal.timeout(15000)});
  assert.equal(response.status, 200, path + ' HTTP ' + response.status);
  assert.doesNotMatch(response.headers.get('x-robots-tag') || '', /noindex/i, path);
  return response.text();
}
async function check(path, verify) {
  try {
    verify(await get(path));
    console.log('PASS',path);
  } catch (e) {
    console.error('FAIL',path,e.message.slice(0,240));
    process.exitCode = 1;
  }
}
await check('/robots.txt', text => {
  assert.ok(text.includes('Sitemap: ' + origin + '/sitemap.xml'));
  assert.match(text,/User-agent:\s*OAI-SearchBot\s+Allow:\s*\//i);
});
await check('/sitemap.xml', text => assert.deepEqual(urls(text),expected));
await check('/llms.txt', text => assert.ok(text.includes(origin + '/pool-deck-cleaning')));
for (const url of expected) {
  assert.equal(new URL(url).origin, origin);
  await check(new URL(url).pathname, html => {
    assert.ok(html.includes('rel="canonical" href="' + url + '"'));
    assert.ok(/<h1\b/i.test(html));
    assert.doesNotMatch(html, /name="robots" content="[^"]*noindex/i);
    for (const m of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) JSON.parse(m[1]);
  });
}
