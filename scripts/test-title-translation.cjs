const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = require('node:fs').readFileSync(require.resolve('../web/app.js'),'utf8');
const code = source.slice(source.indexOf('  var trackerTitleTranslationStorageKey'),source.indexOf('  function scheduleVisibleTrackerTitleTranslations'));
function harness(fetch,Translator) {
  const articles=[{id:1,title:'International trade costs'},{id:2,title:'Market access and investment'}];
  const nodes=articles.map(a=>({dataset:{trackerTitleTranslation:a.id},classList:{toggle(){}},appendChild(button){this.button=button;}}));
  const timers=[];
  const ctx=vm.createContext({URLSearchParams,Blob,AbortController,fetch,state:{journalTracker:{articles}},$$:()=>nodes,
    document:{createElement:()=>({style:{}})},window:{Translator,__academicGetCurrentUserEmail:async()=>'test@example.org',
      setTimeout(fn,ms){const t={fn,ms};timers.push(t);return t;},clearTimeout(t){t.done=true;}}});
  vm.runInContext(code,ctx);
  async function flush(){
    for(let i=0;i<50;i++){
      await new Promise(resolve=>setImmediate(resolve));
      const t=timers.filter(t=>!t.done).sort((a,b)=>a.ms-b.ms)[0];
      if(!t)return;
      t.done=true;t.fn();
    }
    assert.fail('queue stalled');
  }
  return {ctx,nodes,flush,run:i=>ctx.scheduleTrackerTitleTranslation(articles[i])};
}
const ok=()=>Response.json({responseStatus:200,responseData:{translatedText:'市场准入与投资'}});
test('timeout retries do not discard other titles, button retries and cached result survives redraw',async()=>{
  const calls=[];
  const h=harness(async url=>{
    const q=new URL(url).searchParams;
    assert.equal(q.get('de'),'test@example.org');
    calls.push(q.get('q'));
    if(q.get('q').startsWith('International')&&calls.length<=5)return new Promise(()=>{});
    return ok();
  });
  h.run(0);h.run(1);await h.flush();
  assert.equal(calls.length,5);
  assert.match(calls[1],/Market/);
  assert.match(h.nodes[0].textContent,/超时/);
  assert.equal(h.nodes[1].textContent,'市场准入与投资');
  h.nodes[0].button.onclick({stopPropagation(){}});
  await h.flush();h.run(0);await h.flush();
  assert.equal(calls.length,6);
  assert.equal(h.nodes[0].textContent,'市场准入与投资');
});
test('rate limit honors retry-after without flooding',async()=>{
  let calls=0;
  const h=harness(async()=>{calls++;return new Response('',{status:429,headers:{'Retry-After':'90'}})});
  h.run(0);h.run(1);await h.flush();
  assert.equal(calls,1);assert.match(h.nodes[1].textContent,/频繁/);
  h.ctx.resetTranslationQueue();h.run(1);await h.flush();assert.equal(calls,2);
});
test('local model handles quota without caching provider warnings',async()=>{
  const h=harness(async()=>Response.json({quotaFinished:true,responseStatus:200,responseData:{translatedText:'MYMEMORY WARNING'}}),
    {availability:async()=>'available',create:async()=>({translate:async()=>'本机译文'})});
  h.run(0);await h.flush();assert.equal(h.nodes[0].textContent,'本机译文');
});
test('network error retries three times; stale tasks are dropped on account change',async()=>{
  let calls=0;
  const h=harness(async()=>{calls++;throw Error('offline')});
  h.run(0);await h.flush();assert.equal(calls,4);
  h.run(1);h.ctx.resetTranslationQueue();await h.flush();assert.equal(calls,4);
});
