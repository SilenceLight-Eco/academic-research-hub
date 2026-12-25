begin;
create table if not exists journal_tracker_private.backfill_queue(
 subscription_id uuid primary key references public.journal_subscriptions(id) on delete cascade,
 run_day date not null, sent_at timestamptz not null, attempts int not null
);
alter table journal_tracker_private.backfill_queue enable row level security;
revoke all on journal_tracker_private.backfill_queue from public,anon,authenticated;
create index if not exists journal_backfill_log_idx on public.journal_tracker_refresh_logs(subscription_id,checked_at desc) where source='backfill';

create or replace function journal_tracker_private.dispatch_backfill()
returns integer language plpgsql security invoker set search_path='' as $dispatch$
declare
 d date := (now() at time zone 'Asia/Shanghai')::date;
 ids uuid[]; secret text;
begin
 if (now() at time zone 'Asia/Shanghai')::time < time '09:00' or not pg_try_advisory_xact_lock(20261225,904) then return 0; end if;
 with due as materialized (
   select s.id,s.issn,coalesce(q.attempts,0) as tries,s.last_error
   from public.journal_subscriptions s
   left join journal_tracker_private.backfill_queue q on q.subscription_id=s.id and q.run_day=d
   where s.enabled and (s.issn='NBER-WP' or s.issn ~ '^[0-9]{4}-[0-9]{3}[0-9X]$')
     and (q.sent_at is null or (q.attempts<3 and q.sent_at < now()-interval '15 minutes' * q.attempts))
     and not exists(select from public.journal_tracker_refresh_logs l where l.subscription_id=s.id
        and l.source='backfill' and l.ok and l.checked_at >= ((d + time '09:00') at time zone 'Asia/Shanghai'))
 ), first_due as (
   select issn from due order by tries,(last_error is not null) desc,(issn='NBER-WP') desc,id limit 1
 )
 select array(select id from due join first_due using(issn) order by tries,id limit 40) into ids;
 if cardinality(ids)=0 then return 0; end if;
 select decrypted_secret into strict secret from vault.decrypted_secrets where name='journal_tracker_cron_secret';
 if coalesce(secret,'')='' then raise exception 'Missing tracker secret'; end if;
 perform net.http_post(
   url:='https://gqopwqpysoixcgdacurx.supabase.co/functions/v1/journal-tracker',
   headers:=jsonb_build_object('Content-Type','application/json','x-cron-secret',secret),
   body:=jsonb_build_object('action','cron-backfill','ids',ids,'day',d),
   timeout_milliseconds:=120000
 );
 insert into journal_tracker_private.backfill_queue as old
 select id,d,now(),1 from unnest(ids) as target(id) where true
 on conflict(subscription_id) do update set run_day=d,sent_at=now(),
 attempts=case when old.run_day=d then old.attempts+1 else 1 end;
 return cardinality(ids);
end $dispatch$;
revoke all on function journal_tracker_private.dispatch_backfill() from public,anon,authenticated;

create or replace function public.hub_journal_backfill()
returns jsonb language plpgsql security definer set search_path='' as $report$
declare
 d date := ((now() at time zone 'Asia/Shanghai')-interval '9 hours')::date;
 result jsonb;
begin
 if not exists(select from hub_admin.owner where uid=auth.uid()) then
   raise exception 'Admin only' using errcode='42501';
 end if;
 with items as (
 select s.journal_title as title,s.issn,coalesce(q.attempts,0) as tries,
   case when bool_or(l.ok) then 'ok'
        when q.attempts=3 and (max(l.checked_at)>=q.sent_at or q.sent_at < now()-interval '5 minutes') then 'failed'
        when q.attempts>0 and (max(l.checked_at)>=q.sent_at or q.sent_at < now()-interval '5 minutes') then 'retry'
        else 'pending' end as state,
   coalesce(sum((l.details->>'added')::integer),0) as added,
   coalesce(sum((l.details->>'read_blocked')::integer),0) as blocked
 from public.journal_subscriptions s
 left join journal_tracker_private.backfill_queue q on q.subscription_id=s.id and q.run_day=d
 left join public.journal_tracker_refresh_logs l on l.subscription_id=s.id and l.user_id=s.user_id
   and l.source='backfill' and l.checked_at >= ((d + time '09:00') at time zone 'Asia/Shanghai')
 where s.enabled and (s.issn='NBER-WP' or s.issn ~ '^[0-9]{4}-[0-9]{3}[0-9X]$')
 group by s.id,s.journal_title,s.issn,q.attempts,q.sent_at
 )
 select jsonb_build_object('day',d,'rows',coalesce(jsonb_agg(i order by added desc,title),'[]'::jsonb))
 into result from items i;
 return result;
end $report$;
revoke all on function public.hub_journal_backfill() from public,anon,authenticated;
grant execute on function public.hub_journal_backfill() to authenticated;

create or replace function public.hub_journal_history()
returns jsonb language plpgsql security definer set search_path='' as $history$
declare
 d date := ((now() at time zone 'Asia/Shanghai') - interval '7 hours 30 minutes')::date;
 result jsonb;
begin
 if not exists(select from hub_admin.owner where uid=auth.uid()) then
   raise exception 'Admin only' using errcode='42501';
 end if;
 with per_subscription as (
   select ((l.checked_at at time zone 'Asia/Shanghai') - interval '7 hours 30 minutes')::date as day,
     s.id,s.issn,s.journal_title as title,bool_or(l.ok) as succeeded,
     count(*) filter(where not l.ok) as errors,
     sum(case when not l.ok then 0 when l.details->>'added' ~ '^[0-9]{1,9}$'
              then (l.details->>'added')::integer end) as added,
     bool_or(l.ok and coalesce(l.details->>'added','') !~ '^[0-9]{1,9}$') as incomplete
   from public.journal_tracker_refresh_logs l
   join public.journal_subscriptions s on s.id=l.subscription_id and s.user_id=l.user_id
   where l.source <> 'backfill' and l.checked_at >= ((d-29 + time '07:30') at time zone 'Asia/Shanghai')
     and l.checked_at <= now() and s.issn not like 'KEYWORD-%'
   group by 1,s.id,s.issn,s.journal_title
 ), journals as (
   select day,issn,min(title) as title,count(*) as total,count(*) filter(where succeeded) as ok,
     sum(errors) as errors,coalesce(sum(added),0) as added,bool_or(incomplete) as incomplete
   from per_subscription group by day,issn
 )
 select jsonb_build_object('day',d,'rows',coalesce(jsonb_agg(j order by day desc,title,issn),'[]'::jsonb))
 into result from journals j;
 return result;
end $history$;
revoke all on function public.hub_journal_history() from public,anon,authenticated;
grant execute on function public.hub_journal_history() to authenticated;
select cron.schedule('journal-tracker-backfill','* 1-15 * * *','select journal_tracker_private.dispatch_backfill();');
commit;
