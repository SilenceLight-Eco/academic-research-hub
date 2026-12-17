const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const code = require('node:module').stripTypeScriptTypes(require('fs').readFileSync(require.resolve('../supabase/functions/journal-tracker/index.ts'),'utf8'));
const sub = {issn:'0095-0696'};
const work = { DOI:'10.1016/j.jeem.2026.103463', title:['Adapting to natural disasters through better information'], published:{'date-parts':[[2026,12]]} };
const now = new Date('2026-12-17T00:00:00Z');
function query(f, feed=[], rss=false) {
  const ctx = vm.createContext({Error,Deno:{env:{get(){}}, serve(){}},f});
  vm.runInContext(code+';crossref=f;',ctx);
  return ctx.supplementJournal(sub,feed,rss,'2026-12-03',now);
}
test('JEEM month-only publication missed by date filter is discovered even with successful RSS',async()=>{
  const result = await query((path,p)=>{
    assert.equal(path,'journals/0095-0696/works');
    if(p.sort==='created') {
      assert.match(p.filter,/from-created-date:2026-11-17/);
      return {items:[work]};
    }
    return {items:[]};
  },[{title:'Unrelated article'}],true);
  assert.equal(result.merged[1].doi,work.DOI);
  assert.equal(result.notices.length,0);
});
test('combine RSS without DOI and both Crossref windows, keep distinct DOIs',async()=>{
  const result=await query(()=>({items:[work,{...work,DOI:'10.1016/other'}]}),[{title:work.title[0]}],true);
  assert.equal(result.merged.length,2);
  assert.equal(result.merged[0].doi,work.DOI);
});
test('partial failure preserves other sources and reports missing coverage',async()=>{
  const fail=()=>{throw Error('429')};
  const result=await query((_,p)=>p.sort==='created'?fail():{items:[work]});
  assert.equal(result.merged.length,1);
  assert.equal(result.notices.length,1);
  await assert.rejects(query(fail),/429/);
  assert.equal((await query(fail,[{title:'RSS'}],true)).merged.length,1);
});
