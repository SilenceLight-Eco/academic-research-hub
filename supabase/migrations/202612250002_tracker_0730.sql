-- Keep the existing 15-second dispatch interval. Roll over at 07:30 Beijing.
begin;
create or replace function journal_tracker_private.dispatch_due(prefer_issn text default null)
returns integer language plpgsql security invoker set search_path='' as $dispatch$
declare
 d date := ((now() at time zone 'Asia/Shanghai') - interval '7 hours 30 minutes')::date;
 item record; secret text; rid bigint; sent integer := 0;
begin
 if not pg_try_advisory_xact_lock(20261225, 803) then return 0; end if;
 for item in
   select s.id from public.journal_subscriptions s
   left join journal_tracker_private.dispatch q on q.subscription_id=s.id
   where s.enabled and (s.last_success_at is null or s.last_success_at < ((d + time '07:30') at time zone 'Asia/Shanghai'))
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
commit;
