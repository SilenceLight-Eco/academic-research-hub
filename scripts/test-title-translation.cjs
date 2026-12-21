const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = require('node:fs').readFileSync(require.resolve('../web/app.js'),'utf8');
const code = source.slice(source.indexOf('  var trackerTitleTranslationStorageKey'),source.indexOf('  function scheduleVisibleTrackerTitleTranslations'));
function harness(fetch,Translator) {
  const articles=[{id:1,title:'International trade costs'},{id:2,title:'Market access and investment'}];
  const nodes=articles.map(a=>({dataset:{trackerTitleTranslation:a.id},closest:()=>null,getClientRects:()=>[{}],classList:{toggle(){}},appendChild(button){this.button=button;}}));
  const timers=[];
  const controls={};
  const ctx=vm.createContext({URLSearchParams,Blob,AbortController,fetch,state:{journalTracker:{articles}},$$:()=>nodes,$:id=>controls[id] ||= {},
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
  return {ctx,nodes,controls,flush,run:i=>ctx.scheduleTrackerTitleTranslation(articles[i])};
}
const ok=()=>Response.json({responseStatus:200,responseData:{translatedText:'市场准入与投资'}});
test('timeout retries do not discard other titles, page button retries and cached result survives redraw',async()=>{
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
  assert.equal(h.nodes[0].button,undefined);
  h.nodes[1].closest=()=>({});
  await h.ctx.translateTrackerPage(false);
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

test('local page action translates visible titles without online calls and replaces queued work',async()=>{
  let requests=0;
  const h=harness(async()=>{requests++;return ok();},
    {create:async()=>({translate:async title=>'中文 '+title})});
  h.run(0);h.run(1);
  await h.ctx.translateTrackerPage(true);
  await h.flush();
  assert.equal(requests,0);
  assert.match(h.nodes[0].textContent,/中文 International/);
  assert.match(h.nodes[1].textContent,/中文 Market/);
  assert.match(h.controls['#trackerTranslationProgress'].textContent,/2\/2/);
  assert.equal(h.controls['#trackerTranslateLocal'].disabled,false);
});
test('unsupported local translation never calls online service',async()=>{
  let requests=0;
  const h=harness(async()=>{requests++;return ok();});
  await h.ctx.translateTrackerPage(true);
  assert.match(h.controls['#trackerTranslationProgress'].textContent,/不支持/);
  assert.equal(requests,0);
});
test('page action refreshes cached translations once each and preserves text on failure',async()=>{
  let calls=0;
  const h=harness(async()=>++calls<=2?ok():new Response('',{status:400}));
  h.run(0);h.run(1);await h.flush();
  await h.ctx.translateTrackerPage(false);await h.ctx.translateTrackerPage(false);await h.flush();
  assert.equal(calls,4);
  assert.match(h.controls['#trackerTranslationProgress'].textContent,/2 条失败/);
  assert.equal(h.nodes[0].textContent,'市场准入与投资');
});

function connect(h,rpc,owner='A'){
  vm.runInContext(require('node:fs').readFileSync(require.resolve('../web/title-sync.js'),'utf8'),h.ctx);
  h.ctx.window.academicTitles=rpc;
  h.ctx.resetTitleSync(owner);
}
test('cloud results restore both articles in one request without invoking a translator',async()=>{
  let translations=0,reads=0;
  const h=harness(async()=>{translations++;return ok()});
  connect(h,async(owner,titles,rows)=>{
    reads++;
    assert.equal(owner,'A');assert.equal(rows.length,0);
    return titles.map(title=>({title,translation:'已同步'}));
  });
  h.run(0);h.run(1);await h.flush();
  assert.equal(reads,1);assert.equal(translations,0);
  assert.equal(h.nodes[1].textContent,'已同步');
});
test('cloud miss saves once, second device reuses it, explicit retry replaces it',async()=>{
  const data=new Map(),flags=[];
  const rpc=async(owner,titles,rows,replace)=>{
    for(const row of rows){flags.push(replace);data.set(row.title,row.translation);}
    return titles.filter(t=>data.has(t)).map(title=>({title,translation:data.get(title)}));
  };
  const a=harness(ok);connect(a,rpc);a.run(0);await a.flush();
  let calls=0;
  const b=harness(()=>{calls++;return ok()});connect(b,rpc);b.run(0);await b.flush();
  assert.equal(calls,0);
  b.nodes[0].closest=()=>({});
  await b.ctx.translateTrackerPage(false);await b.flush();
  assert.deepEqual(flags,[false,true]);
});
test('blocked reads do not spend translation quota, failed writes can be retried',async()=>{
  let calls=0,online=false;
  const h=harness(()=>{calls++;return ok()});
  connect(h,async(owner,titles,rows)=>{if(!online)throw Error('offline');return rows;});
  h.run(0);await h.flush();assert.equal(calls,0);
  await h.ctx.saveTrackerTitleTranslation('International trade costs','成本',true).catch(()=>{});
  assert.equal(h.ctx.titleSync.dirty(),true);
  online=true;await h.ctx.titleSync.retry();
  assert.equal(h.ctx.titleSync.dirty(),false);
});
test('late read cannot populate another account or send a new translation',async()=>{
  let deliver,calls=0;
  const h=harness(()=>{calls++;return ok()});
  connect(h,()=>new Promise(r=>deliver=r));h.run(0);
  await new Promise(r=>setImmediate(r));
  h.ctx.resetTranslationQueue();h.ctx.state.journalTracker={articles:[]};
  h.ctx.$('#trackerArticles').replaceChildren=()=>{};
  h.ctx.resetTitleSync('B');
  deliver([{title:'International trade costs',translation:'上个账号'}]);await h.flush();
  assert.equal(calls,0);assert.equal(Object.keys(h.ctx.trackerTitleTranslations).length,0);
});
test('legacy import requires confirmation, filters unrelated titles and never replaces',async()=>{
  const h=harness(ok),writes=[];
  connect(h,async(owner,titles,rows,replace)=>{writes.push({owner,titles,replace});return rows;});
  h.ctx.localStorage={getItem:()=>JSON.stringify({'International trade costs':{text:'贸易成本'},'Other user article':{text:'无关'}})};
  h.ctx.account={email:'demo@example.org'};h.ctx.toast=()=>{};
  h.ctx.confirm=()=>false;
  await h.ctx.importOldTitles();assert.equal(writes.length,0);
  h.ctx.confirm=()=>true;
  await h.ctx.importOldTitles();
  assert.deepEqual(JSON.parse(JSON.stringify(writes)),[{owner:'A',titles:['International trade costs'],replace:false}]);
});
