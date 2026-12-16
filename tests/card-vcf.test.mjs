import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (file) => readFileSync(join(root, file));

test('the live card adds one Save to contacts link and leaves Smash’s colors', () => {
  const page = read('card.html').toString('utf8');
  assert.match(page, /<a href="\/card\.vcf" style="background:#004537;color:white;margin-bottom:9px">Save to contacts<\/a>/);
  assert.equal(page.match(/Save to contacts/g).length, 1);
  assert.doesNotMatch(page, /#0D5C3E/);
  assert.match(page, /#004537/);
  assert.match(page, /#ffdc45/);
});

test('card.vcf is vCard 3.0 with CRLF, a Jupiter address, and the roundel photo', () => {
  const headers = read('_headers').toString('utf8');
  const block = headers.split('/card.vcf\n')[1];
  assert.match(block, /Content-Type: text\/vcard\n/);
  assert.match(block, /Content-Disposition: attachment; filename="card\.vcf"/);
  const buf = read('card.vcf');
  for (let i = 0; i < buf.length; i += 1) {
    if (buf[i] === 0x0a) assert.equal(buf[i - 1], 0x0d);
    if (buf[i] === 0x0d) assert.equal(buf[i + 1], 0x0a);
  }
  const parts = buf.toString('utf8').split('\r\n');
  assert.equal(parts.at(-1), '');
  const lines = [];
  for (const part of parts.slice(0, -1)) {
    assert.ok(part.length <= 75, `line is ${part.length} octets`);
    if (part.startsWith(' ') || part.startsWith('\t')) lines[lines.length - 1] += part.slice(1);
    else lines.push(part);
  }
  const value = (name) => {
    const line = lines.find((item) => item.slice(0, item.indexOf(':')) === name);
    assert.ok(line, name);
    return line.slice(name.length + 1);
  };
  assert.equal(value('N'), 'Mackey;Donovan;;;');
  assert.equal(value('FN'), 'Donovan Mackey');
  assert.equal(value('NICKNAME'), 'Smash');
  assert.equal(value('ORG'), 'Jupiter Power Wash');
  assert.equal(value('TITLE'), 'Owner');
  assert.equal(value('TEL;TYPE=CELL,VOICE'), '+1-561-532-7120');
  assert.equal(value('EMAIL;TYPE=INTERNET,WORK'), 'cleanit@jupiterpowerwash.com');
  assert.equal(value('URL'), 'https://jupiterpowerwash.com');
  assert.equal(value('ADR;TYPE=WORK'), ';;;Jupiter;FL;;');
  const photo = Buffer.from(value('PHOTO;ENCODING=b;TYPE=PNG'), 'base64');
  assert.equal(photo.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  assert.equal(photo.readUInt32BE(16), 256);
  assert.equal(photo.readUInt32BE(20), 256);
  assert.ok(photo.length < 40 * 1024);
});
