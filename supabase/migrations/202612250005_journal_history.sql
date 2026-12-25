begin;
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
   where l.checked_at >= ((d-29 + time '07:30') at time zone 'Asia/Shanghai')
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
commit;
