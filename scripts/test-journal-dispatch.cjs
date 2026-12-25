const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const src = require('node:module').stripTypeScriptTypes(require('node:fs').readFileSync(require('node:path').join(__dirname,'../supabase/functions/journal-tracker/index.ts'),'utf8'));
test('scheduled worker validates secret and day, only refreshes one enabled subscription and skips completed work', async()=>{
  const id='12345678-1234-4321-a123-123456789012';
  const day=new Date().toISOString().slice(0,10);
  let handler, seen=0, logged=0, success=null;
  const ctx=vm.createContext({Response,URL,crypto,console,TextEncoder,TextDecoder,AbortSignal,
    Deno:{serve(fn){handler=fn},env:{get:()=> 'mock'}},
    lookup:path=>{assert.equal(path,'journal_subscriptions?id=eq.'+id+'&enabled=eq.true&select=*&limit=1');return [{id,last_success_at:success}]},
    run:sub=>{seen++;assert.equal(sub.id,id);return {ok:seen>1}},
    log:(subs,results,source)=>{assert.equal(subs.length,1);assert.equal(source,'scheduled');logged++}});
  vm.runInContext(src+'\nrest=lookup; refreshSubscription=run; recordRefreshLogs=log;',ctx);
  const req=(secret='mock',date=day)=>handler(new Request('https://example.org',{method:'POST',headers:{'x-cron-secret':secret},body:JSON.stringify({action:'cron-one',id,day:date})}));
  assert.equal((await req('bad')).status,401);
  assert.equal((await req('mock','2000-01-01')).status,400);
  assert.equal((await req()).status,502);
  assert.equal((await req()).status,200);
  success=new Date().toISOString();
  assert.equal((await (await req()).json()).skipped,true);
  assert.equal(seen,2);assert.equal(logged,2);
});

test('discovery retries a short Crossref rate limit once and respects longer cooldowns', async()=>{
  let calls=0, delay=0, retry='4';
  const ctx=vm.createContext({URL,AbortSignal,Deno:{serve(){},env:{get(){}}},
    setTimeout(fn,ms){delay=ms;fn()},
    fetch:async()=> ++calls===2 ? Response.json({message:{items:[1]}}) :
      new Response('',{status:429,headers:{'Retry-After':retry}})});
  vm.runInContext(src,ctx);
  assert.equal((await ctx.crossref('works',{sort:'created'})).items[0],1);
  assert.ok(delay>=4000&&delay<4500);
  retry='90';
  await assert.rejects(ctx.crossref('works',{sort:'published'}),/429/);
  assert.equal(calls,3);
  retry='1';
  await assert.rejects(ctx.crossref('works'),/429/);
  assert.equal(calls,4);
});
