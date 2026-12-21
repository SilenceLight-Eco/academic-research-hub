begin;
create table if not exists public.journal_title_translations(
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check(octet_length(title) between 1 and 2000),
  translation text not null check(length(translation) between 1 and 4000),
  updated_at timestamptz not null default now(),
  primary key(user_id,title)
);
alter table public.journal_title_translations enable row level security;
revoke all on public.journal_title_translations from public,anon,authenticated;
grant select,insert,update on public.journal_title_translations to authenticated;
do $policy$ begin
create policy own_titles on public.journal_title_translations to authenticated
using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));
exception when duplicate_object then null; end $policy$;
create or replace function public.tracker_translations_v1(p_owner uuid,p_titles text[],p_rows jsonb,p_replace boolean)
returns table(title text,translation text) language plpgsql security invoker set search_path='' as $$
begin
  if auth.uid() is null or auth.uid() is distinct from p_owner then raise exception 'wrong account'; end if;
  if cardinality(p_titles)>100 or jsonb_array_length(p_rows)>100 then raise exception 'batch too large'; end if;
  insert into public.journal_title_translations as t(user_id,title,translation)
  select p_owner,x.title,x.translation from jsonb_to_recordset(p_rows) as x(title text,translation text)
  on conflict on constraint journal_title_translations_pkey do update
  set translation=excluded.translation,updated_at=now() where p_replace and t.translation is distinct from excluded.translation;
  return query select j.title,j.translation from public.journal_title_translations j
    where j.user_id=p_owner and j.title=any(p_titles);
end; $$;
revoke all on function public.tracker_translations_v1(uuid,text[],jsonb,boolean) from public,anon;
grant execute on function public.tracker_translations_v1(uuid,text[],jsonb,boolean) to authenticated;
commit;
