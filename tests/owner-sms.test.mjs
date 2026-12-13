import test from 'node:test';
import assert from 'node:assert/strict';
import worker,{notifyOwner} from '../worker/index.js';
const env={TWILIO_ACCOUNT_SID:'AC'+'a'.repeat(32),TWILIO_API_KEY_SID:'SK'+'b'.repeat(32),TWILIO_API_KEY_SECRET:'dummy',TWILIO_MESSAGING_SERVICE_SID:'MG'+'c'.repeat(32),
TURNSTILE_SECRET:'mock',TURNSTILE_HOSTNAMES:'fixture.invalid',RESEND_API_KEY:'mock',FROM_EMAIL:'a@example.invalid',NOTIFY_EMAIL:'b@example.invalid'};
const ref='1234567890ABCDEF';
test('disabled and incomplete configuration send nothing',async t=>{
 t.mock.method(console,'error',()=>{});
 const spy=t.mock.method(globalThis,'fetch',async()=>{throw Error()});
 assert.equal(await notifyOwner({},ref,false),'disabled');
 assert.equal(await notifyOwner({...env,TWILIO_API_KEY_SECRET:''},ref,false),'unconfigured');
 assert.equal(spy.mock.callCount(),0);
});
test('both forms alert only owner, even without marketing or service text consent',async t=>{
 const calls=[],pending=[];
 t.mock.method(globalThis,'fetch',async(u,o)=>{
  if(u.includes('siteverify'))return Response.json({success:true,action:'contact',hostname:'fixture.invalid'});
  if(u.includes('twilio')){calls.push([u,o]);return Response.json({sid:'SMmock',status:'queued'},{status:201})}
  return Response.json({id:'mock'});
 });
 for(const source of ['website','coaster']){
  const r=await worker.fetch(new Request('https://fixture.invalid/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Private Name',phone:'5615550198',message:'Private details',town:'Jupiter',street:'Private address',source,'cf-turnstile-response':'mock',To:'+15615550198'})}),env,{waitUntil:p=>pending.push(p)});
  await Promise.all(pending);
  const data=await r.json();
  assert.equal(data.success,true);
  assert.equal(calls.length,1);
  const [url,o]=calls.pop();
  assert.equal(url,'https://api.twilio.com/2010-04-01/Accounts/'+env.TWILIO_ACCOUNT_SID+'/Messages.json');
  assert.equal(o.redirect,'manual');
  assert.equal(o.headers.Authorization,'Basic '+btoa(env.TWILIO_API_KEY_SID+':dummy'));
  const params=new URLSearchParams(o.body);
  assert.equal(params.get('To'),'+15615327120');
  assert.equal(params.get('MessagingServiceSid'),env.TWILIO_MESSAGING_SERVICE_SID);
  const body=params.get('Body');
  assert.ok(body.includes(data.messageId)&&body.includes(source)&&body.length<=160);
  assert.doesNotMatch(body,/Private|5550198/);
 }
});
test('provider failures do not leak credentials or trigger a paid retry',async t=>{
 const errors=[];
 t.mock.method(console,'error',(...e)=>errors.push(e.join(' ')));
 let calls=0;
 t.mock.method(globalThis,'fetch',async()=>{if(++calls===1)return Response.json({code:21610,message:'dummy'},{status:400});throw Error('dummy')});
 assert.equal(await notifyOwner(env,ref,false),'rejected');
 assert.equal(await notifyOwner(env,ref,false),'unknown');
 assert.equal(calls,2);
 assert.doesNotMatch(errors.join(' '),/dummy/);
});
test('failed human verification sends no alerts',async t=>{
 const calls=[];
 t.mock.method(globalThis,'fetch',async u=>{calls.push(u);return Response.json({success:false})});
 const r=await worker.fetch(new Request('https://fixture.invalid/api/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Test',phone:'5615550100',street:'Test',town:'Jupiter',message:'test','cf-turnstile-response':'bad'})}),env);
 assert.equal(r.status,403);assert.equal(calls.length,1);assert.match(calls[0],/siteverify/);
});
