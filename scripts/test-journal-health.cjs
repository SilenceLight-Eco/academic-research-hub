const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const src = require('node:fs').readFileSync(require.resolve('../web/app.js'),'utf8');
function harness() {
  const state = {journalTracker:{subscriptions:[],refreshLogs:[]},trackerJournalCategoryFilter:'A',journalTrackerFilter:'a'};
  const ctx = vm.createContext({state,account:{id:'owner'},titleSync:{},renderTrackerView(){},setTrackerStatus(){},toast(){},applyJournalTrackerData(){}});
  const part = (a,b)=>src.slice(src.indexOf('  function '+a),src.indexOf('  function '+b));
  vm.runInContext(part('trackerNextDailyRun','trackerBeijingDateLabel') + part('trackerRefreshIsBusy','showTrackerHealth') +
    src.slice(src.indexOf('  async function retryFailedTrackerJournals'),src.indexOf('  function refreshOneTrackerJournal')),ctx);
  return ctx;
}
test('07:30 cycle excludes paused entries and separates stale from failed',()=>{
  const ctx=harness(),now=Date.parse('2026-12-26T07:30:00+08:00');
  const ago = n=>new Date(now-n).toISOString();
  const result=ctx.trackerHealth([
    {last_success_at:ago(0),last_sync_details:{status:'fallback'}},
    {last_success_at:ago(1)}, {last_success_at:ago(86400000)},
    {last_success_at:ago(86400001)}, {created_at:ago(86400001)},
    {last_error:'429',last_success_at:ago(90000000)},
    {enabled:false,last_error:'429'}, {created_at:ago(200)}
  ],now);
  assert.deepEqual([result.total,result.done,result.failed.length,result.stale.length,result.issues.size],[7,1,1,2,3]);
});
for (const mode of ['scope','all','switch']) test('independent retry requests: '+mode,async()=>{
  const ctx=harness(),calls=[];
  ctx.state.journalTracker.subscriptions=['a','b','c'].map((id,i)=>({id,category:i?'B':'A',enabled:i!==2,last_error:'429'}));
  ctx.journalTrackerRequest=async args=>{
    calls.push(args.journalId);
    if(mode==='switch')ctx.account={id:'another'};
    throw Error('timeout');
  };
  await ctx.retryFailedTrackerJournals(mode!=='scope');
  assert.deepEqual(calls,mode==='all'?['a','b']:['a']);
});
