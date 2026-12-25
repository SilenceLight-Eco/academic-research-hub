begin;
create or replace function public.hub_journal_monitor(p_retry boolean default false)
returns jsonb language plpgsql security definer set search_path='' as $monitor$
declare
 d date := ((now() at time zone 'Asia/Shanghai') - interval '7 hours 30 minutes')::date;
 cutoff timestamptz := (d + time '07:30') at time zone 'Asia/Shanghai';
 result jsonb;
begin
 if not exists(select from hub_admin.owner where uid=auth.uid()) then
   raise exception 'Admin only' using errcode='42501';
 end if;
 if p_retry then perform pg_advisory_xact_lock(20261225,803); end if;
 with checks as materialized (
   select s.id,s.journal_title as title,s.issn,s.last_checked_at as checked,s.last_success_at as success,
     q.attempts,q.sent_at,
     case when s.last_success_at >= cutoff then 'ok'
       when q.attempts=0 then 'queued'
       when s.last_checked_at >= cutoff and nullif(s.last_error,'') is not null then 'error'
       when q.sent_at < now()-interval '5 minutes' then 'timeout'
       else 'waiting' end as state,
     case when s.last_error ~* 'timeout|timed out|abort' then '请求超时'
       when s.last_error ~* '429|rate limit' then '来源限制请求频率'
       when s.last_error ~* '403|401|forbidden' then '来源拒绝访问'
       when s.last_error ~* 'crossref' then 'Crossref 查询失败'
       when s.last_error ~* 'rss|atom|feed' then '期刊订阅源读取失败'
       when s.last_error ~* 'fetch|network' then '网络连接失败'
       else '更新失败，需检查函数日志' end as reason
   from public.journal_subscriptions s
   left join journal_tracker_private.dispatch q on q.subscription_id=s.id and q.run_day=d
   where s.enabled and s.issn not like 'KEYWORD-%'
 ), retryable as (
   select id from checks where state in ('error','timeout') and sent_at < now()-interval '5 minutes'
 ), queued as (
   update journal_tracker_private.dispatch set attempts=0
   where p_retry and run_day=d and subscription_id in (select id from retryable)
   returning subscription_id
 )
 select jsonb_build_object('day',d,'time',now(),'queued',(select count(*) from queued),
   'retryable',(select count(*) from retryable),
   'rows',coalesce(jsonb_agg(jsonb_build_object('title',title,'issn',issn,'checked',checked,'success',success,
   'attempts',coalesce(attempts,0),'state',state,'reason',case when state='error' then reason
     when state='timeout' then '调度后超过 5 分钟未收到成功结果' end)
   order by title,issn),'[]'::jsonb)) into result from checks;
 return result;
end $monitor$;
revoke all on function public.hub_journal_monitor(boolean) from public,anon,authenticated;
grant execute on function public.hub_journal_monitor(boolean) to authenticated;
commit;
