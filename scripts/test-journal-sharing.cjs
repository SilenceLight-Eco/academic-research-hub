const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { PGlite } = require('@electric-sql/pglite');
const read = file => fs.readFileSync(path.join(__dirname,'../supabase',file),'utf8');

test('scheduler shares one request per matching source and keeps independent retry budgets', async()=>{
  const db=new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated;
      create schema journal_tracker_private; create schema net; create schema vault;
      create table vault.decrypted_secrets as select 'journal_tracker_cron_secret' as name, 'mock' as decrypted_secret;
      create table journal_subscriptions(id uuid primary key default gen_random_uuid(),issn text, publisher text,
        journal_title text, feed_url text, enabled boolean default true,last_success_at timestamptz);
      create table journal_tracker_private.dispatch(subscription_id uuid primary key,run_day date,attempts int,sent_at timestamptz,request_id bigint);
      create table net.requests(id bigserial primary key,payload jsonb);
      create function net.http_post(url text,headers jsonb,body jsonb,timeout_milliseconds integer)
        returns bigint language sql as $$insert into net.requests(payload) values(body) returning id$$;
      insert into journal_subscriptions(issn,feed_url,enabled,last_success_at) values
        ('0095-0696','',true,null),('0095-0696',null,true,null),('0095-0696','different',true,null),
        ('0095-0696','',false,null),('0095-0696','',true,now()),
        ('KEYWORD-abc','',true,null),('KEYWORD-abc','',true,null);
    `);
    await db.exec(read('migrations/202612250003_shared_tracker.sql'));
    const run=async()=> (await db.query('select journal_tracker_private.dispatch_due() n')).rows[0].n;
    const first=[await run(),await run(),await run(),await run(),await run()];
    assert.deepEqual(first.sort(),[0,1,1,1,2]);
    const ids=(await db.query('select payload from net.requests where jsonb_array_length(payload->\'ids\')=2')).rows[0].payload.ids;
    await db.query('update journal_subscriptions set last_success_at=now() where id=$1',[ids[0]]);
    await db.query("update journal_tracker_private.dispatch set sent_at=now()-interval '6 minutes' where subscription_id=any($1::uuid[])",[ids]);
    assert.equal(await run(),1);
    assert.deepEqual((await db.query('select payload from net.requests order by id desc limit 1')).rows[0].payload.ids,[ids[1]]);
    await db.exec(`
      create schema auth; create schema hub_admin;
      create table hub_admin.owner(uid uuid);
      create function auth.uid() returns uuid language sql as $$select '00000000-0000-4000-8000-000000000001'::uuid$$;
      alter table journal_subscriptions add column last_checked_at timestamptz, add column last_error text;
      update journal_subscriptions set last_checked_at=now(),last_error='HTTP 429 secret' where last_success_at is null;
      update journal_tracker_private.dispatch set attempts=4, sent_at=now()-interval '25 minutes'
        where subscription_id in (select id from journal_subscriptions where feed_url='different');
    `);
    await db.exec(read('migrations/202612250004_monitor.sql'));
    const monitor=async(retry=false)=>(await db.query('select public.hub_journal_monitor($1) m',[retry])).rows[0].m;
    await db.exec('set role anon');
    await assert.rejects(monitor(),/permission denied/);
    await db.exec('set role authenticated');
    await assert.rejects(monitor(true),/Admin only/);
    await db.exec('reset role; insert into hub_admin.owner values(auth.uid()); set role authenticated');
    const report=await monitor();
    assert.equal(report.rows.length,4);
    assert.equal(report.rows.filter(r=>r.state==='ok').length,2);
    assert.equal(report.retryable,1);
    assert.equal(JSON.stringify(report).includes('secret'),false);
    assert.equal((await monitor(true)).queued,1);
    assert.equal((await monitor(true)).queued,0);
    await db.exec('reset role');
    assert.equal(await run(),1);
    assert.equal(await run(),0);
  } finally {await db.close();}
});

test('one public fetch, independent ownership, read blocking, errors and per-user logs', async()=>{
  let fetches=0, handler;
  const writes=[], logs=[];
  const subs=[1,2,3,4,5].map(i=>({id:'12345678-1234-4321-a123-12345678901'+i,user_id:'user'+i,issn:'0095-0696',
    feed_url:i===4?'https://example.org/custom':'https://example.org/rss',last_success_at:i===5?new Date().toISOString():null}));
  const ctx=vm.createContext({
    Deno:{env:{get:()=> 'test'},serve(fn){handler=fn}},Response,URL,TextEncoder,TextDecoder,console,crypto,AbortSignal,
    feed:async url=>{fetches++;return [{title:url,doi:'10.1016/j.jeem.2026.103464',feed_kind:'rss'}]},
    mock:async (url,init={})=>{
      if(url.startsWith('journal_subscriptions?')&&!init.method)return subs;
      const body=JSON.parse(init.body);
      if(url==='journal_tracker_refresh_logs')logs.push(...body);
      if(url==='rpc/ingest_journal_articles'){
        writes.push(body);
        if(body.p_user_id==='user3')throw Error('write failed');
        const read=Number(body.p_user_id==='user1');
        return {processed:1,added:1-read,enriched:0,duplicates:read,read_blocked:read};
      }
    }
  });
  vm.runInContext(require('node:module').stripTypeScriptTypes(read('functions/journal-tracker/index.ts'))+`
    fetchFeed=feed;rest=mock;crossref=async()=>({items:[]});
    semanticScholarByDois=openAlexWorksByDoi=crossrefWorksByDoi=async()=>new Map();
    fetchArticlePageMetadata=async()=>({abstract:'',keywords:[]});
  `,ctx);
  const res=await handler(new Request('https://example.org',{method:'POST',headers:{'x-cron-secret':'test'},
    body:JSON.stringify({action:'cron-one',day:new Date(Date.now()+1800000).toISOString().slice(0,10),ids:subs.map(s=>s.id)})}));
  assert.deepEqual(await res.json(),{ok:false,checked:4,failed:1});
  assert.equal(fetches,2);
  assert.equal(writes.length,4);
  for(const w of writes){
    const sub=subs.find(s=>s.id===w.p_subscription_id);
    assert.equal(w.p_user_id,sub.user_id);
    assert.equal(w.p_articles[0].user_id,sub.user_id);
    assert.equal(w.p_articles[0].subscription_id,sub.id);
    assert.equal(w.p_articles[0].title,sub.feed_url);
    assert.ok(!('is_read' in w.p_articles[0]));
  }
  assert.equal(logs.find(l=>l.user_id==='user1').details.read_blocked,1);
  assert.equal(logs.find(l=>l.user_id==='user2').details.added,1);
  assert.equal(logs.find(l=>l.user_id==='user3').ok,false);
});

test('journal history isolates admin, groups retries by Shanghai cutoff and counts actual additions', async()=>{
  const db=new PGlite();
  try{
    await db.exec(`
      create role anon; create role authenticated;
      create schema auth; create schema hub_admin; create table hub_admin.owner(uid int);
      create function auth.uid() returns int language sql as $$ select 1 $$;
      create table journal_subscriptions(id int primary key,user_id int,issn text,journal_title text);
      insert into journal_subscriptions values(1,1,'A','Title'),(2,2,'A','Title'),(3,1,'KEYWORD-1','Private');
      create table journal_tracker_refresh_logs(subscription_id int,user_id int,checked_at timestamptz,ok boolean,details jsonb);
      insert into journal_tracker_refresh_logs
      select id,u,(((now() at time zone 'Asia/Shanghai'-interval '7 hours 30 minutes')::date + time '07:30') at time zone 'Asia/Shanghai')+delta,ok,details::jsonb
      from (values(1,1,interval '-1 second',true,'{}'),(1,1,interval '0',false,'{}'),
        (1,1,interval '0',true,'{"added":2,"processed":50}'),(2,2,interval '0',true,'{"added":1}'),
        (3,1,interval '0',true,'{"added":10}'),(1,1,interval '-30 days',true,'{}'),
        (1,2,interval '0',true,'{"added":5}')) v(id,u,delta,ok,details);
    `);
    await db.exec(read('migrations/202612250005_journal_history.sql'));
    const get=async()=> (await db.query('select public.hub_journal_history() h')).rows[0].h;
    await db.exec('set role anon');
    await assert.rejects(get(),/permission denied/);
    await db.exec('set role authenticated');
    await assert.rejects(get(),/Admin only/);
    await db.exec('reset role; insert into hub_admin.owner values(1); set role authenticated');
    const {day,rows}=await get();
    assert.equal(rows.length,2);
    assert.deepEqual(rows[0],{day,title:'Title',issn:'A',total:2,ok:2,added:3,errors:1,incomplete:false});
    assert.equal(rows[1].incomplete,true);
  }finally{await db.close();}
});
