-- Each UTC day starts at 08:00 Asia/Shanghai. Keep one dispatch record per subscription.
begin;
create table if not exists journal_tracker_private.dispatch (
 subscription_id uuid primary key references public.journal_subscriptions(id) on delete cascade,
 run_day date not null, attempts integer not null, sent_at timestamptz not null, request_id bigint not null
);
alter table journal_tracker_private.dispatch enable row level security;
revoke all on journal_tracker_private.dispatch from public, anon, authenticated;

create or replace function journal_tracker_private.dispatch_due(prefer_issn text default null)
returns integer language plpgsql security invoker set search_path='' as $dispatch$
declare
 d date := (now() at time zone 'UTC')::date;
 item record; secret text; rid bigint; sent integer := 0;
begin
 if not pg_try_advisory_xact_lock(20261225, 803) then return 0; end if;
 for item in
   select s.id from public.journal_subscriptions s
   left join journal_tracker_private.dispatch q on q.subscription_id=s.id
   where s.enabled and (s.last_success_at is null or s.last_success_at < (d::timestamp at time zone 'UTC'))
     and (q.sent_at is null or (q.sent_at < now()-interval '5 minutes'
       and (q.run_day < d or (q.attempts < 4 and q.sent_at < now()-interval '5 minutes' * q.attempts))))
   order by (s.issn=prefer_issn) desc nulls last,
     case when q.run_day=d then q.attempts else 0 end, s.last_success_at nulls first, s.id
   limit 1
 loop
   if secret is null then
     select decrypted_secret into strict secret from vault.decrypted_secrets where name='journal_tracker_cron_secret';
     if coalesce(secret,'')='' then raise exception 'Missing tracker secret'; end if;
   end if;
   select net.http_post(
     url:='https://gqopwqpysoixcgdacurx.supabase.co/functions/v1/journal-tracker',
     headers:=jsonb_build_object('Content-Type','application/json','x-cron-secret',secret),
     body:=jsonb_build_object('action','cron-one','id',item.id,'day',d,'cleanup',sent=0 and not exists(select 1 from journal_tracker_private.dispatch where run_day=d)),
     timeout_milliseconds:=120000
   ) into rid;
   insert into journal_tracker_private.dispatch as old values(item.id,d,1,now(),rid)
   on conflict(subscription_id) do update set run_day=d,
     attempts=case when old.run_day=d then old.attempts+1 else 1 end,sent_at=now(),request_id=rid;
   sent:=sent+1;
 end loop;
 return sent;
end $dispatch$;
revoke all on function journal_tracker_private.dispatch_due(text) from public, anon, authenticated;
select cron.schedule('journal-tracker-auto-refresh','15 seconds',
  'select journal_tracker_private.dispatch_due();');
commit;