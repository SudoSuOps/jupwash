import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import worker from '../worker/index.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(join(root, file), 'utf8');
const home = read('index.html');
const controller = read('js/quote.js');
const pages = [...readdirSync(root).filter(name => name.endsWith('.html')), 'neighborhoods/index.html'];

test('every internal page, fragment, rendered asset and navigation destination exists', () => {
  const sources = new Map(pages.map(page => [page, read(page)]));
  for (const [page, html] of sources) {
    const ids = [...html.replaceAll(/<svg[\s\S]*?<\/svg>/g, '').matchAll(/\sid="([^"]+)"/g)].map(match => match[1]);
    assert.equal(ids.length, new Set(ids).size, 'duplicate id on ' + page);
    for (const [,value] of html.matchAll(/\s(?:src|href)="([^"]+)"/g)) {
      const url = new URL(value, 'https://jupiterpowerwash.com/' + page);
      if (url.origin !== 'https://jupiterpowerwash.com') continue;
      let file = url.pathname.slice(1);
      if (url.pathname.endsWith('/')) file += 'index.html';
      if (!file.includes('.')) file += '.html';
      assert.ok(existsSync(join(root, file)), page + ' → ' + value);
      if (url.hash && sources.has(file)) {
        assert.ok(sources.get(file).includes('id="' + url.hash.slice(1) + '"'), page + ' → ' + value);
      }
    }
  }
});

test('mobile navigation, town handoff and specialty quotes stay wired after regeneration', () => {
  for (const town of ['abacoa','admirals-cove','juno-beach','jupiter-inlet-colony','jupiter-island','palm-beach-gardens','tequesta']) {
    const html = read(town + '.html');
    assert.ok(html.includes('href="/?area=' + town + '#contact"'));
    assert.ok(!html.includes('?service=commercial#contact'));
    assert.ok(controller.includes("['" + town + "',"));
  }
  for (const page of pages) {
    const html = read(page);
    if (html.includes('id="navLinks"')) assert.match(html, /src="\/js\/navigation\.js\?v=/, page);
  }
  assert.match(read('commercial.html'), /\?service=car#contact/);
  assert.match(read('solar-panel-cleaning.html'), /\?service=solar#contact/);
  for (const file of ['index.html','coaster.html']) {
    const html = read(file);
    assert.match(html, /<form [^>]*method="post" data-endpoint="https:\/\/[^"]+\/api\/contact"/);
    assert.match(html, /<input type="checkbox" id="[^"]*sms[^"]*" name="sms_consent" value="yes">/);
    assert.match(html, /src="\/js\/quote\.js\?v=/);
    assert.match(html, /addEventListener\('quote:accepted'/);
  }
  assert.doesNotMatch(home, /200\+|Satisfaction Rate|24hr/);
  assert.match(read('clean-report.html'), /written details only/);
});

// Exercise the shipped form controller with in-memory browser and delivery fixtures.
// None of the test paths can access a real inbox, widget, analytics endpoint or phone.
function fixture({search = '', coaster = false, reply, token = 'sample'} = {}) {
  function node(props = {}) {
    const handlers = {};
    return {
      value:'', textContent:'', disabled:false, children:[],
      addEventListener(name, fn) { handlers[name] = fn; },
      fire(name, event = {}) { return handlers[name]({preventDefault(){}, ...event}); },
      focus(){}, setAttribute(){}, removeAttribute(){},
      setCustomValidity(value) { this.error = value; },
      reportValidity() { this.reported = this.error; },
      append(...items) { this.children.push(...items); },
      replaceChildren() { this.children = []; },
      ...props,
    };
  }
  const values = {name:'Example', email:'test@example.invalid', phone:'', street:'Example St', town:'', message:'', website:''};
  if (coaster) Object.assign(values, {source:'coaster', code:'COAST-H2', message:'Wash the patio'});
  const fields = Object.fromEntries(Object.entries(values).map(([k,value]) => [k,node({value})]));
  const choices = [...home.matchAll(/value="([\w-]+)" data-wash><span>([^<]+)<\/span>/g)]
    .map(([,value,textContent]) => node({value, nextElementSibling:{textContent}}));
  const ids = Object.fromEntries(['formStatus','visit','scopeNote','visitGroup','contact-photos','photoNote','photoList'].map(k=>[k,node()]));
  if (coaster) { delete ids.visit; delete ids['contact-photos']; choices.length = 0; }
  const sent = [];
  const submit = node({innerHTML:'Request'});
  const plan = node({dataset:{plan:'half'}});
  if (!coaster) ids.visit.selectedOptions = [{textContent:'Half day · up to 5 hours · $495'}];
  const form = node({
    id:coaster ? 'coasterForm' : 'contactForm',
    dataset:{endpoint:'/api/contact'},
    elements:{namedItem:name=>fields[name]},
    querySelector:()=>submit, querySelectorAll:q=>q==='[data-wash]' ? choices : [],
    dispatchEvent(event) { assert.equal(event.type,'quote:accepted'); this.count++; },
    reset() { for (const el of Object.values(fields)) el.value = ''; },
    count:0,
  });
  const document = {
    querySelector:()=>form, querySelectorAll:()=>coaster ? [] : [plan],
    getElementById:name=>ids[name],
    createElement:tag=>tag==='canvas' ? {getContext:()=>({drawImage(){}}),toDataURL:()=> 'data:image/jpeg;base64,YWJj'} : node(),
  };
  runInNewContext(controller, {
    document, location:{search}, URLSearchParams, AbortController, setTimeout, clearTimeout, Event,
    URL:{createObjectURL:f=>f.name,revokeObjectURL(){}},
    Image:class {naturalWidth=800;naturalHeight=600;async decode(){if(this.src==='bad') throw Error('image');}},
    window:{contactTurnstileId:0, coasterTurnstileId:1, turnstile:{getResponse:()=>token,reset(){}}},
    FormData:class { *[Symbol.iterator]() { for(const [name,el] of Object.entries(fields)) yield [name,el.value]; } },
    fetch:async (url, request) => {
      assert.equal(url, '/api/contact');
      sent.push(JSON.parse(request.body));
      return reply ? reply() : Response.json({success:true,messageId:'JPW42'});
    },
  });
  return {form, fields, choices, ids, sent, submit, plan};
}

test('quote preserves town, services and plan, accepts email alone, tracks success only once', async () => {
  const f = fixture({search:'?area=tequesta&service=driveway'});
  assert.equal(f.fields.town.value, 'Tequesta');
  await f.plan.fire('click');
  await Promise.all([f.form.fire('submit'),f.form.fire('submit')]);
  assert.equal(f.sent.length,1);
  assert.match(f.sent[0].message,/Requested: Driveway\nResidential preference: Half day/);
  assert.equal(f.sent[0].sms_consent,undefined);
  assert.equal(f.form.count,1);
  assert.match(f.ids.formStatus.textContent,/JPW42/);
  assert.equal(f.fields.street.value,'');
});

test('specialty scope, unrecognized URL values and empty requests', async () => {
  const f = fixture({search:'?area=unlisted&service=solar'});
  assert.equal(f.fields.town.value,'');
  assert.equal(f.ids.visit.disabled,true);
  f.fields.town.value='Jupiter';
  await f.form.fire('submit');
  assert.equal(f.sent[0].message,'Requested: Solar panels');
  const blank = fixture({search:'?area=abacoa&service=unknown'});
  await blank.form.fire('submit');
  assert.match(blank.fields.message.reported,/Choose an area/);
  assert.equal(blank.sent.length,0);
});

test('invalid contact, absent verification and failed responses preserve customer input', async () => {
  for (const status of [400,403,429,502,200,'offline','missing']) {
    const f = fixture({search:'?area=jupiter&service=house', token:status==='missing'?'':'sample',
      reply:()=>{if (status==='offline') throw Error('offline');return Response.json({success:false},{status});}});
    f.fields.phone.value='123';
    await f.form.fire('submit');
    assert.ok(f.fields.phone.reported);
    assert.equal(f.sent.length,0);
    f.fields.phone.value='(561) 555-0134';
    await f.form.fire('submit');
    assert.equal(f.sent.length,status==='missing'?0:1);
    assert.equal(f.ids.formStatus.className,'form-status err');
    assert.equal(f.fields.name.value,'Example');
    assert.equal(f.submit.disabled,false);
    assert.equal(f.form.count,0);
  }
});

test('photo picker accumulates previews, reports unreadable files, supports removal and honors the cap',async () => {
  const f = fixture({search:'?area=jupiter&service=pool'});
  const input = f.ids['contact-photos'];
  async function add(...names) {input.files=names.map(name=>({name}));await input.fire('change');}
  await add('backyard.jpg','bad');
  assert.match(f.ids.photoNote.textContent,/1 not added/);
  await add('second.jpg');
  assert.equal(f.ids.photoList.children.length,2);
  await f.ids.photoList.children[0].children[2].fire('click');
  await add('1','2','3','4','5');
  assert.match(f.ids.photoNote.textContent,/No new photos/);
  await add('1','2','3','4');
  assert.equal(input.disabled,true);
  await f.form.fire('submit');
  assert.equal(f.sent[0].photos.length,5);
  assert.deepEqual(f.sent[0].photos[0],{filename:'wash-1.jpg',content:'YWJj'});
  assert.equal(f.ids.photoList.children.length,0);
  assert.equal(input.disabled,false);
});

test('coaster promotion keeps its code and accepts phone alone', async () => {
  const f=fixture({coaster:true});
  f.fields.town.value='Tequesta';
  f.fields.phone.value='561-555-0101';
  f.fields.email.value='';
  await f.form.fire('submit');
  assert.equal(f.sent[0].source,'coaster');
  assert.equal(f.sent[0].code,'COAST-H2');
  assert.equal(f.fields.code.value,'COAST-H2');
  assert.match(f.ids.formStatus.textContent,/COAST-H2/);
});

// Inject deterministic provider responses. All outbound requests are mocked.
function delivery(t, {verify = true, provider = 200} = {}) {
  const messages = [];
  const pending = [];
  const errors = [];
  t.mock.method(console, 'error', (...items) => errors.push(items.join(' ')));
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
      return Response.json({success:verify, action:'contact',hostname:'fixture.invalid'});
    }
    assert.equal(url,'https://api.resend.com/emails');
    messages.push(JSON.parse(options.body));
    return Response.json({id:'simulated'}, {status:provider});
  });
  const env = {TURNSTILE_SECRET:'fixture',TURNSTILE_HOSTNAMES:'fixture.invalid',
    RESEND_API_KEY:'fixture',NOTIFY_EMAIL:'operator@example.invalid',FROM_EMAIL:'no-reply@example.invalid'};
  const send = async extra => {
    const body = {
      name:'Fictional customer',phone:'5615550105',email:'example@example.invalid',street:'Testing street',
      town:'Jupiter',message:'Requested: Solar panels','cf-turnstile-response':'fixture',...extra,
    };
    const response = await worker.fetch(new Request('https://fixture.invalid/api/contact', {
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),
    }),env,{waitUntil:promise=>pending.push(promise)});
    await Promise.all(pending);
    return response;
  };
  return {send,messages,errors};
}

test('Worker acknowledges only an accepted lead and keeps specialty confirmations accurate',async t=>{
  const {send,messages}=delivery(t);
  const res=await send({photos:[{filename:'wash.jpg',content:'YWJj'}]});
  const result=await res.json();
  assert.equal(result.success,true);
  assert.equal(messages.length,2);
  assert.match(messages[0].text,/Do not text/);
  assert.equal(messages[0].attachments.length,1);
  assert.ok(messages[1].text.includes(result.messageId));
  assert.doesNotMatch(messages[1].html + messages[1].text,/half day|24 hours/i);
});
test('Worker preserves distinct coaster attribution and explicit service-text consent',async t=>{
  const {send,messages}=delivery(t);
  await send({code:'COAST-H2',source:'coaster',sms_consent:'yes',email:''});
  assert.equal(messages.length,1);
  assert.match(messages[0].text,/coaster COAST-H2/);
  assert.match(messages[0].text,/SMS opt-in: Yes/);
});
test('Worker rejects unusable inputs without dropping attachments silently',async t=>{
  const {send,messages}=delivery(t);
  for (const data of [{email:'',phone:''},{street:''},{town:''},{photos:[{content:'!'}]}]) {
    assert.equal((await send(data)).status,400);
  }
  assert.equal(messages.length,0);
});
test('failed verification produces no lead or confirmation',async t=>{
  const {send,messages}=delivery(t,{verify:false});
  assert.equal((await send({})).status,403);
  assert.equal(messages.length,0);
});
test('provider failure gives no receipt, secondary email or customer data in failure logs',async t=>{
  const {send,messages,errors}=delivery(t,{provider:502});
  const res=await send({});
  assert.equal(res.status,502);
  assert.equal((await res.json()).success,undefined);
  assert.equal(messages.length,1);
  assert.match(errors.join(' '),/NOT delivered/);
  assert.doesNotMatch(errors.join(' '),/Fictional|Solar|Testing street|5615550105|example\.invalid/);
});
