const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const read=file=>require('node:fs').readFileSync(require('node:path').join(__dirname,'../supabase',file),'utf8');
const {PGlite}=require('@electric-sql/pglite');
test('independent backfill shares pages, validates dates and issuer, isolates read states and logs partial failures',async()=>{
 let handler, broken=false,issn='0095-0696';
 const writes=[],logs=[],queries=[];
 const subs=[1,2].map(i=>({id:'12345678-1234-4321-a123-12345678901'+i,user_id:'user'+i,last_success_at:new Date().toISOString()}));
 const day=new Date(Date.now()+1800000).toISOString().slice(0,10);
 const date={'date-parts':[day.split('-').map(Number)]};
 const ctx=vm.createContext({URL,Response,crypto,console,TextEncoder,TextDecoder,AbortSignal,
 Deno:{serve(fn){handler=fn},env:{get:()=> 'mock'}},
 cr:async(path,params)=>{
   queries.push(params);
   if(broken&&params.filter.includes('online-pub'))throw Error('timeout');
   const work={DOI:'10.1234/test',type:'journal-article',ISSN:[issn],created:date,'published-online':date,title:['A trial']};
   if(issn==='NBER-WP')return {items:['w12345','c23456'].map(p=>({...work,type:'report',DOI:'10.3386/'+p}))};
   if(params.offset==='100')return {items:[{...work,DOI:'10.1234/second'},{...work,DOI:'10.1234/old',created:null,'published-online':null},{...work,DOI:'10.1234/mismatch',ISSN:['1111-1111']}]};
   return {items:Array(100).fill(work),'total-results':103};
 },
 mock:async(path,init)=>{
   if(!init)return subs.map(s=>({...s,issn}));
   const b=JSON.parse(init.body);
   if(path==='journal_tracker_refresh_logs'){logs.push(...b);return;}
   assert.equal(path,'rpc/ingest_journal_articles');writes.push(b);
   const n=b.p_articles.length,r=b.p_user_id==='user1'?n:0;
   return {processed:n,added:n-r,enriched:0,duplicates:r,read_blocked:r};
 }});
 vm.runInContext(require('node:module').stripTypeScriptTypes(read('functions/journal-tracker/index.ts'))+'\nrest=mock;crossref=cr;',ctx);
 const run=(key='mock')=>handler(new Request('https://example.org',{method:'POST',headers:{'x-cron-secret':key},body:JSON.stringify({action:'cron-backfill',day,ids:subs.map(s=>s.id)})}));
 assert.equal((await run('bad')).status,401);
 assert.equal((await run()).status,200);
 assert.equal(queries.length,4);assert.equal(writes.length,2);
 assert.equal(logs[0].details.read_blocked,2);assert.equal(logs[1].details.added,2);
 for(const w of writes)for(const row of w.p_articles){assert.equal(row.user_id,w.p_user_id);assert.ok(!('is_read' in row));}
 broken=true;assert.equal((await run()).status,502);assert.equal(logs.at(-1).ok,false);
 issn='NBER-WP';assert.equal((await run()).status,200);
 assert.equal(writes.at(-1).p_articles.length,1);assert.equal(writes.at(-1).p_articles[0].url,'https://www.nber.org/papers/w12345');
 assert.ok(logs.every(l=>l.source==='backfill'));
});
test('backfill scheduler groups ISSNs, skips success, limits retries, separates admin reports',async()=>{
 const db=new PGlite();
 try{
 await db.exec(`create role anon;create role authenticated;
 create schema journal_tracker_private;create schema vault;create schema cron;create schema net;create schema hub_admin;create schema auth;
 create table hub_admin.owner(uid int);create function auth.uid() returns int language sql as $$select 1$$;
 create function cron.schedule(text,text,text) returns int language sql as $$select 1$$;
 create table vault.decrypted_secrets as select 'journal_tracker_cron_secret' name,'mock' decrypted_secret;
 create function net.http_post(url text,headers jsonb,body jsonb,timeout_milliseconds integer) returns bigint language sql as $$select 1::bigint$$;
 create table journal_subscriptions(id uuid primary key default gen_random_uuid(),user_id int,issn text,enabled boolean,journal_title text,last_error text);
 insert into journal_subscriptions(user_id,issn,enabled) values(1,'0095-0696',true),(2,'0095-0696',true),(3,'KEYWORD-X',true),(4,'NBER-WP',false);
 create table journal_tracker_refresh_logs(subscription_id uuid,user_id int,source text,checked_at timestamptz,ok boolean,details jsonb);`);
 const sql=read('migrations/202612250006_backfill.sql').replaceAll('now()', "timestamptz '2026-12-25 09:05+08'");
 await db.exec(sql);
 const run=async()=> (await db.query('select journal_tracker_private.dispatch_backfill() n')).rows[0].n;
 assert.equal(await run(),2);assert.equal(await run(),0);
 await db.exec(`insert into journal_tracker_refresh_logs select id,user_id,'backfill','2026-12-25 09:05+08',true,'{"added":2}' from journal_subscriptions where user_id=1;`);
 for(const n of [1,1,0]){
   await db.exec("update journal_tracker_private.backfill_queue set sent_at=sent_at-interval '45 minutes'");
   assert.equal(await run(),n);
 }
 await assert.rejects(db.query('select public.hub_journal_backfill()'),/Admin only/);
 await db.exec('insert into hub_admin.owner values(1);set role authenticated');
 const data=(await db.query('select public.hub_journal_backfill() r, public.hub_journal_history() h')).rows[0];
 assert.deepEqual(data.h.rows,[]);assert.equal(data.r.rows[0].added,2);assert.equal(data.r.rows[1].state,'failed');
 }finally{await db.close();}
});
