import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {verified,capture,mark,inbox} from '../worker/inbox.js';
import worker from '../worker/index.js';
const url='https://example.invalid/api/office-leads';
test('private inbox requires fresh signature covering path and page',async()=>{
 const pair=await crypto.subtle.generateKey({name:'ECDSA',namedCurve:'P-256'},true,['sign','verify']);
 const key=Buffer.from(await crypto.subtle.exportKey('spki',pair.publicKey)).toString('base64');
 async function sign(ts){
   const sig=await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},pair.privateKey,new TextEncoder().encode('GET\n/api/office-leads\n'+ts));
   return {'x-jpw-time':String(ts),'x-jpw-signature':Buffer.from(sig).toString('base64')};
 }
 const headers=await sign(Date.now());
 assert.ok(await verified(new Request(url,{headers}),key));
 assert.equal(await verified(new Request(url+'?before=2',{headers}),key),false);
 assert.equal(await verified(new Request(url,{headers:await sign(Date.now()-90000)}),key),false);
 assert.equal((await inbox(new Request(url,{headers}),{})).status,401);
 assert.equal((await worker.fetch(new Request(url),{})).status,401);
});
test('verified leads persist with consent and failed confirmations visible',async t=>{
 const sql=new DatabaseSync(':memory:');
 const db={prepare:q=>({run:()=>sql.exec(q),bind:(...a)=>({run:()=>({meta:sql.prepare(q).run(...a)})})})};
 sql.exec('CREATE TABLE used_tokens(hash TEXT PRIMARY KEY,used_at INTEGER)');
 let sends=0;
 t.mock.method(console,'error',()=>{});
 t.mock.method(globalThis,'fetch',async u=>u.includes('siteverify')?Response.json({success:true,action:'contact',hostname:'fixture.invalid'}):Response.json({id:'mock'},{status:++sends===1?200:500}));
 const env={TOKENS_DB:db,TURNSTILE_SECRET:'mock',TURNSTILE_HOSTNAMES:'fixture.invalid',RESEND_API_KEY:'mock',FROM_EMAIL:'a@example.invalid',NOTIFY_EMAIL:'b@example.invalid'};
 const send=async n=>worker.fetch(new Request('https://fixture.invalid/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Test',email:'t@example.invalid',message:'test',town:'Jupiter',street:'Test',source:'coaster','cf-turnstile-response':'mock'+n})}),env);
 assert.equal((await send(1)).status,200);
 assert.equal((await send(2)).status,502);
 const [a,b]=sql.prepare('SELECT * FROM jpw_inbox ORDER BY seq').all();
 assert.equal(a.receipt,'failed');assert.equal(a.alert,'accepted');assert.equal(b.alert,'failed');assert.equal(b.receipt,'not sent');
 assert.equal(JSON.parse(a.payload).sms,false);assert.equal(JSON.parse(a.payload).source,'Coaster');
 await capture(db,{ref:'phone'});await mark(db,'phone','accepted','no email');
 assert.equal(sql.prepare("SELECT receipt FROM jpw_inbox WHERE ref='phone'").get().receipt,'no email');
});
