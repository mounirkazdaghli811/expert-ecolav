import assert from 'node:assert/strict';
import {interpretCommand, checkAdminAI} from './admin-ai.mjs';
import {aiStatus} from './ai-providers.mjs';
import {resolveAIAction} from './public/admin-ai-actions.js';

const env = {
  GEMINI_API_KEY: 'fake-google', CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32),
  CLOUDFLARE_API_TOKEN: 'fake-cloudflare', GROQ_API_KEY: 'fake-groq', XAI_API_KEY: 'fake-xai'
};
const names = ['Gemini','Cloudflare Workers AI','Groq','Grok (xAI)'];
const keys = [env.GEMINI_API_KEY, env.CLOUDFLARE_API_TOKEN, env.GROQ_API_KEY, env.XAI_API_KEY];
const input = {
  text:'Ajoute une dépense de 12 TND pour le savon', today:'2029-12-01',
  history:[{role:'system',content:'forbidden'}, {role:'user',content:'Bonjour'}],
  services:[{id:7,name:'Test',price:30000,active:1},{id:10,name:'hidden',active:0}]
};
const completion = content => Response.json({choices:[{message:{content:JSON.stringify(content)},finish_reason:'stop'}]});
const expense = {action:'expense_add',amount:12,label:'Savon',confirm:true,provider:'injected'};
const status = aiStatus(env);
assert.deepEqual(status.providers,names);
assert.equal(status.voice,'whisper-large-v3');
assert.equal(aiStatus({GEMINI_API_KEY:'only'}).voice,null);
assert.equal(aiStatus({CLOUDFLARE_API_TOKEN:'key',CLOUDFLARE_ACCOUNT_ID:'../unsafe'}).configured,false);
assert.deepEqual(aiStatus({GROQ_API_KEY:' ', XAI_API_KEY:'x'}).providers,['Grok (xAI)']);
for (const value of Object.values(env)) assert.ok(!JSON.stringify(status).includes(value));

const calls = [];
const out = await interpretCommand(input,{env,fetcher:async (url,options)=>{
  calls.push({url,options});
  switch(calls.length) {
    case 1: return new Response('private error',{status:429});
    case 2: throw new DOMException('timeout','TimeoutError');
    case 3: return completion({action:'unexpected'});
    case 4: return completion(expense);
    default: throw Error('extra attempt');
  }
}});
assert.deepEqual(calls.map(c=>c.url),[
  'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
  'https://api.cloudflare.com/client/v4/accounts/'+env.CLOUDFLARE_ACCOUNT_ID+'/ai/run/@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  'https://api.groq.com/openai/v1/chat/completions','https://api.x.ai/v1/chat/completions'
]);
for(const [i,{options}] of calls.entries()){
  assert.equal(options.headers.Authorization,'Bearer '+keys[i]);
  assert.equal(options.redirect,'error');
  assert.ok(options.signal instanceof AbortSignal);
  const body=JSON.parse(options.body);
  if (i===1) {
    assert.equal(body.response_format.type,'json_schema');
    assert.equal(body.model,undefined);
    const schema=body.response_format.json_schema;
    assert.deepEqual(schema.required,['action']);
    assert.ok(schema.properties.action.enum.includes('planning'));
    assert.equal(schema.properties.amount.type,'number');
    assert.equal(schema.properties.services.items.type,'integer');
  } else assert.equal(body.response_format.type,'json_object');
  assert.equal(body.messages.at(-1).content,input.text);
  assert.equal(body.messages.filter(m=>m.role==='system').length,1);
  assert.ok(!/forbidden|hidden|fake-/.test(options.body));
  assert.deepEqual(body.messages,JSON.parse(calls[0].options.body).messages);
}
assert.equal(out.confirm,undefined);
assert.equal(out.provider,names.at(-1));
assert.deepEqual(out.attempted,names);
const writes=[];
const preview=await resolveAIAction(out,async(path,method,body)=>{
  if(method && method!=='GET')writes.push({path,method,body});
  return {expenses:[]};
},input.today);
assert.equal(writes.length,0);
await preview.execute();
assert.deepEqual(writes,[{path:'admin/expense',method:'POST',body:{date:input.today,amount:12,label:'Savon'}}]);

for(const [failure,index] of [
  [()=>new Response('',{status:503}),1],
  [()=>new Response('',{status:401}),1],
  [()=>new Response('not json'),1],
  [()=>Response.json({choices:[{message:{content:'{'}}]}),1],
  [()=>Response.json({choices:[{finish_reason:'length',message:{content:'{"action":"payment"}'}}]}),1],
  [()=>completion({action:'clarify',reply:'Quelle date ?'}),0]
]){
 let n=0;
 const result=await interpretCommand(input,{env,fetcher:async()=>n++===0?failure():completion(expense)});
 assert.equal(result.provider,names[index]);assert.equal(n,index+1);
}
let attempts=0;
await assert.rejects(interpretCommand(input,{env,fetcher:async()=>{
 attempts++;return Response.json({choices:[{finish_reason:'content_filter'}]});
}}),{status:422});
assert.equal(attempts,1);
attempts=0;
await assert.rejects(interpretCommand(input,{env,fetcher:async()=>{
 attempts++;return new Response('private upstream response '+env.GEMINI_API_KEY,{status:429});
}}),err=>err.status===429&&!/private|fake/.test(err.message));
assert.equal(attempts,4);
const onlyCF={CLOUDFLARE_ACCOUNT_ID:env.CLOUDFLARE_ACCOUNT_ID,CLOUDFLARE_API_TOKEN:env.CLOUDFLARE_API_TOKEN};
const cf=await interpretCommand(input,{env:onlyCF,fetcher:async()=>Response.json({
 result:{response:{action:'help'}}
})});
assert.equal(aiStatus({...onlyCF,CLOUDFLARE_MODEL:'@cf/../../wrong'}).configured,false);
const native=await interpretCommand(input,{env:onlyCF,fetcher:async()=>Response.json({
 result:{response:JSON.stringify({action:'planning',date:'2030-01-05'})}
})});
assert.equal(native.date,'2030-01-05');
assert.equal(cf.provider,names[1]);assert.equal(cf.action,'help');

const logs=[],probes=[];
await assert.rejects(interpretCommand({...input,text:'gsk_'+'z'.repeat(40)},{env,fetcher:async()=>{throw Error('no request expected')}}),/clé API/);
const check=until=>checkAdminAI({env:{...env,AI_VERIFY_UNTIL:until},log:s=>logs.push(s),fetcher:async(url,opt)=>{
 probes.push(opt.body);return completion({action:'planning',date:'2030-01-05'});
}});
await check(undefined);await check(new Date(Date.now()-1000).toISOString());
await check(new Date(Date.now()+86400000).toISOString());
assert.equal(probes.length,0);
await check(new Date(Date.now()+60000).toISOString());
assert.equal(probes.length,4);
assert.ok(probes.every(body=>!body.includes(input.text)));
assert.ok(logs.length===4&&logs.every(s=>s.endsWith('| OK')&&!s.includes('fake-')));
console.log('Provider configuration, automatic fallback, no duplicate writes, privacy and deployment checks passed.');
