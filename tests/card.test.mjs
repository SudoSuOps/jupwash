// Digital card at /card: contacts, vCard 3.0, share tags, and the print QR.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFileSync(join(root, file), 'utf8');
const page = read('card.html');

function htmlFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === '.git' || entry.name === 'node_modules') return [];
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return htmlFiles(path);
    return entry.name.endsWith('.html') ? [path] : [];
  });
}

function pngSize(buf) {
  assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(buf.subarray(12, 16).toString('ascii'), 'IHDR');
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

function logicalLines(buf) {
  assert.equal(buf[buf.length - 1], 0x0a);
  const parts = buf.toString('utf8').split('\r\n');
  assert.equal(parts.at(-1), '');
  const lines = [];
  for (const part of parts.slice(0, -1)) {
    assert.equal(Buffer.byteLength(part), part.length);
    assert.ok(part.length <= 75, `vCard line is ${part.length} octets`);
    if (part.startsWith(' ') || part.startsWith('\t')) lines[lines.length - 1] += part.slice(1);
    else lines.push(part);
  }
  return lines;
}

test('card page is a Jupiter Power Wash contact card with no prices or review button', () => {
  assert.match(page, /<h1>Donovan “Smash” Mackey<\/h1>/);
  assert.match(page, /Locally owned and operated in Jupiter, FL/);
  assert.match(page, /Power washing and solar panel cleaning\./);
  assert.match(page, /src="\/images\/brand\/jpw-roundel\.svg"/);
  assert.match(page, /href="tel:\+15615327120"/);
  assert.match(page, /href="sms:\+15615327120"/);
  assert.match(page, /href="mailto:cleanit@jupiterpowerwash\.com"/);
  assert.match(page, /href="\/#contact"/);
  assert.match(page, /href="\/card\/jupiter-power-wash\.vcf"/);
  assert.match(page, /<link rel="canonical" href="https:\/\/jupiterpowerwash\.com\/card">/);
  assert.match(page, /property="og:title" content="Donovan “Smash” Mackey · Jupiter Power Wash"/);
  assert.match(page, /property="og:description" content="Power washing and solar panel cleaning, locally owned and operated in Jupiter, FL\."/);
  assert.match(page, /property="og:image" content="https:\/\/jupiterpowerwash\.com\/images\/brand\/jpw-card-og-1200x630\.png"/);
  assert.match(page, /property="og:url" content="https:\/\/jupiterpowerwash\.com\/card"/);
  assert.match(page, /name="twitter:card" content="summary_large_image"/);
  assert.match(page, /name="robots" content="index, follow"/);
  assert.doesNotMatch(page, /noindex/);
  assert.doesNotMatch(page, /\$\d|\b495\b|\b995\b|JUP LIFE|coaster|Swarm|Caballero|Berkshire|33469|Leave a review|writereview|g\.page/i);
  assert.match(read('sitemap.xml'), /<loc>https:\/\/jupiterpowerwash\.com\/card<\/loc>/);
  for (const file of htmlFiles(root)) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /jpw-card-qr|assets\/qr/, file);
  }
});

test('vCard 3.0 is CRLF, folded at 75 octets, and carries a small roundel photo', () => {
  const headers = read('_headers');
  const block = headers.split('/card/jupiter-power-wash.vcf\n')[1].split(/\n\//)[0];
  assert.match(block, /Content-Type: text\/vcard\n/);
  assert.match(block, /Content-Disposition: attachment; filename="jupiter-power-wash\.vcf"/);
  assert.doesNotMatch(block, /noindex/);
  const buf = readFileSync(join(root, 'card/jupiter-power-wash.vcf'));
  for (let i = 0; i < buf.length; i += 1) {
    if (buf[i] === 0x0a) assert.equal(buf[i - 1], 0x0d);
    if (buf[i] === 0x0d) assert.equal(buf[i + 1], 0x0a);
  }
  const lines = logicalLines(buf);
  const value = (name) => {
    const line = lines.find((item) => item.slice(0, item.indexOf(':')) === name);
    assert.ok(line, name);
    return line.slice(name.length + 1);
  };
  assert.equal(lines[0], 'BEGIN:VCARD');
  assert.equal(lines[1], 'VERSION:3.0');
  assert.equal(value('N'), 'Mackey;Donovan;;;');
  assert.equal(value('FN'), 'Donovan Mackey');
  assert.equal(value('NICKNAME'), 'Smash');
  assert.equal(value('ORG'), 'Jupiter Power Wash');
  assert.equal(value('TITLE'), 'Owner');
  assert.equal(value('TEL;TYPE=CELL,VOICE'), '+1-561-532-7120');
  assert.equal(value('EMAIL;TYPE=INTERNET,WORK'), 'cleanit@jupiterpowerwash.com');
  assert.equal(value('URL'), 'https://jupiterpowerwash.com');
  assert.equal(value('ADR;TYPE=WORK'), ';;;Jupiter;FL;;');
  const withoutPhoto = lines.filter((item) => !item.startsWith('PHOTO;')).join('\n');
  assert.doesNotMatch(withoutPhoto, /Berkshire|33469/);
  const photo = Buffer.from(value('PHOTO;ENCODING=b;TYPE=PNG'), 'base64');
  assert.deepEqual(pngSize(photo), [256, 256]);
  assert.ok(photo.length < 40 * 1024, `photo is ${photo.length} bytes`);
  assert.equal(lines.at(-1), 'END:VCARD');
});

test('share image is 1200x630 and both QR files read the production card URL', () => {
  const og = readFileSync(join(root, 'images/brand/jpw-card-og-1200x630.png'));
  assert.deepEqual(pngSize(og), [1200, 630]);
  const qrPng = readFileSync(join(root, 'assets/qr/jpw-card-qr.png'));
  const [width, height] = pngSize(qrPng);
  assert.ok(width >= 2400 && height >= 2400, `${width}x${height}`);
  const svg = read('assets/qr/jpw-card-qr.svg');
  assert.match(svg, /<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.doesNotMatch(svg, /<image|base64/);
  assert.match(svg, /fill="#0D5C3E"/);
  assert.match(svg, /fill="#ffffff"/);
  assert.match(svg, /viewBox="0 0 41 41"/);
  assert.match(svg, /<!-- qr: url=https:\/\/jupiterpowerwash\.com\/card ecc=H quiet=4 dark=#0D5C3E -->/);
  assert.match(svg, /M4 4h/);
  const decode = (file) => execFileSync('zbarimg', ['--raw', '-q', join(root, file)], { encoding: 'utf8' }).trim();
  assert.equal(decode('assets/qr/jpw-card-qr.png'), 'https://jupiterpowerwash.com/card');
  assert.equal(decode('assets/qr/jpw-card-qr.svg'), 'https://jupiterpowerwash.com/card');
});
