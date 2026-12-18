import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import { submitDemo } from '../lib/demo-request.mjs';

const endpoint = 'https://script.google.com/macros/s/test-deployment/exec';
const fields = {email:'joe@spotlightsociety.org',phone:'+1 (425) 766-6239',details:'Spotlight contact form delivery test — no customer inquiry',requestId:'12345678-1234-1234-1234-123456789abc'};
let address = 0;
function request(extra={}, headers={}) {
  return new Request('https://www.spotlightsociety.org/api/demo', {method:'POST',headers:{'Content-Type':'application/json',Origin:'https://www.spotlightsociety.org','cf-connecting-ip':`test-${++address}`,...headers},body:JSON.stringify({...fields,...extra})});
}

test('unconfigured delivery and invalid requests cannot contact the sender', async()=>{
  const forbidden=()=>{throw new Error('Unexpected provider call');};
  assert.equal((await submitDemo(request(),forbidden)).status,503);
  assert.equal((await submitDemo(request({website:'spam'}),forbidden,{url:endpoint,token:'test-only'})).status,422);
  assert.equal((await submitDemo(request({}, {Origin:'https://other.example'}),forbidden,{url:endpoint,token:'test-only'})).status,403);
  assert.equal((await submitDemo(request(),forbidden,{url:'https://other.example/exec',token:'test-only'})).status,503);
});

test('only explicit provider acceptance shows success', async()=>{
  let payload;
  const accepted=await submitDemo(request({to:'someone-else@example.com'}),async(url,options)=>{
    assert.equal(url,endpoint); payload=JSON.parse(options.body); return Response.json({ok:true});
  },{url:endpoint,token:'test-only'});
  assert.equal(accepted.status,200);
  assert.deepEqual(payload,{...fields,token:'test-only'});
  const rejected=await submitDemo(request(),async()=>Response.json({ok:false,code:'daily_limit'}),{url:endpoint,token:'test-only'});
  assert.equal(rejected.status,503);
  assert.equal((await rejected.json()).code,'delivery_daily_limit');
  const invalid=await submitDemo(request(),async()=>new Response('<html>error</html>'),{url:endpoint,token:'test-only'});
  assert.equal(invalid.status,502);
});

const source = await readFile(new URL('../integrations/google-contact-sender.gs',import.meta.url),'utf8');
function sender(failSend=false) {
  const stored = new Map([['FORM_TOKEN','test-only']]);
  const messages=[];
  const properties={getProperty:key=>stored.get(key),setProperty:(key,value)=>stored.set(key,value),deleteProperty:key=>stored.delete(key),getProperties:()=>Object.fromEntries(stored)};
  const context=vm.createContext({
    PropertiesService:{getScriptProperties:()=>properties},
    ContentService:{MimeType:{JSON:'json'},createTextOutput:text=>({text,setMimeType(){return this;}})},
    LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
    Utilities:{formatDate:()=> '2026-12-09'},
    MailApp:{getRemainingDailyQuota:()=>100,sendEmail:message=>{if(failSend)throw new Error('Mail unavailable');messages.push(message);}},
  });
  vm.runInContext(source,context);
  return {stored,messages,post:input=>JSON.parse(context.doPost({postData:{contents:JSON.stringify(input)}}).text)};
}

test('sender requires its private token, fixes recipient, and deduplicates retries',()=>{
  const instance=sender();
  assert.equal(instance.post(fields).code,'unauthorized');
  assert.equal(instance.messages.length,0);
  assert.equal(instance.post({...fields,token:'test-only',to:'someone-else@example.com'}).ok,true);
  assert.equal(instance.messages[0].to,'joe@spotlightsociety.org');
  assert.equal(instance.messages[0].replyTo,fields.email);
  assert.equal(instance.post({...fields,token:'test-only'}).duplicate,true);
  assert.equal(instance.messages.length,1);
});

test('daily cap fails safely, and send failures do not record success',()=>{
  const instance=sender();
  instance.stored.set('count_2026-12-09','50');
  assert.equal(instance.post({...fields,token:'test-only'}).code,'daily_limit');
  assert.equal(instance.messages.length,0);
  instance.stored.set('count_2026-12-09','0');
  assert.equal(instance.post({...fields,email:'bad\n@example.com',token:'test-only'}).code,'invalid_request');
  assert.equal(instance.stored.has('sent_'+fields.requestId),false);
  const failing=sender(true);
  assert.equal(failing.post({...fields,token:'test-only'}).code,'delivery_unavailable');
  assert.equal(failing.stored.has('sent_'+fields.requestId),false);
});

test('call preferences and time zone reach Joe unchanged, once per request', async () => {
  const instance = sender();
  const details = 'Call request\nPreferred time: Friday, May 17, 2030 at 2:30 PM EDT (America/New_York)\n\nSpring photoshoot';
  const deliver = async (url, options) => {
    assert.equal(url, endpoint);
    return Response.json(instance.post(JSON.parse(options.body)));
  };
  for (let attempt = 0; attempt < 2; attempt++) {
    const response = await submitDemo(request({details}), deliver, {url:endpoint, token:'test-only'});
    assert.equal((await response.json()).ok, true);
  }
  assert.equal(instance.messages.length, 1);
  const [message] = instance.messages;
  assert.equal(message.to, 'joe@spotlightsociety.org');
  assert.equal(message.replyTo, fields.email);
  assert.ok(message.body.endsWith(details));
});
