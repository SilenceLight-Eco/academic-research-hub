-- First installation: set app.bootstrap_email to a verified owner's email in this transaction.
begin;
create schema if not exists hub_admin;
revoke all on schema hub_admin from public, anon, authenticated;
create table if not exists hub_admin.owner (
 singleton boolean primary key default true check(singleton),
 uid uuid not null references auth.users(id) on delete restrict
);
create table if not exists hub_admin.requests (
 email text primary key, requested timestamptz not null default now(),
 state text not null default 'pending' check(state in ('pending','approved','rejected','used')),
 decided timestamptz
);
create table if not exists hub_admin.visits (
 uid uuid primary key references auth.users(id) on delete cascade, seen timestamptz not null
);
alter table hub_admin.owner enable row level security;
alter table hub_admin.requests enable row level security;
alter table hub_admin.visits enable row level security;
revoke all on all tables in schema hub_admin from public,anon,authenticated;
do $$
begin
 if not exists(select from hub_admin.owner) then
   insert into hub_admin.owner(uid) select id from auth.users
   where lower(email)=lower(current_setting('app.bootstrap_email',true)) and email_confirmed_at is not null and deleted_at is null and not is_anonymous;
   if not found then raise exception 'Verified owner required'; end if;
 end if;
end $$;

create or replace function public.hub_apply(p_email text) returns boolean
language plpgsql security definer set search_path='' as $$
declare e text:=lower(trim(p_email));
begin
 if e is null or length(e)>254 or e !~ '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' then raise exception 'Invalid email'; end if;
 if exists(select from auth.users where lower(email)=e) then return false; end if;
 if not exists(select from hub_admin.requests where email=e) then
   if (select count(*) from hub_admin.requests where requested>now()-interval '1 hour') >= 100 then raise exception 'Busy'; end if;
   insert into hub_admin.requests(email) values(e) on conflict do nothing;
 end if;
 return exists(select from hub_admin.requests where email=e and state='approved');
end $$;

create or replace function hub_admin.check_signup() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 update hub_admin.requests set state='used' where email=lower(trim(new.email)) and state='approved';
 if not found then raise exception 'Registration requires approval'; end if;
 return new;
end $$;
create or replace trigger hub_approved_only before insert on auth.users
for each row execute function hub_admin.check_signup();

create or replace function public.hub_visit() returns boolean
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid();
begin
 if u is null then return false; end if;
 insert into hub_admin.visits values(u,now()) on conflict(uid) do update set seen=now()
 where hub_admin.visits.seen < now()-interval '10 minutes';
 return exists(select from hub_admin.owner where uid=u);
end $$;

create or replace function public.hub_manage(p_email text default null,p_state text default null) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 if not exists(select from hub_admin.owner where uid=auth.uid()) then raise exception 'Admin only' using errcode='42501'; end if;
 if p_email is not null then
   if p_state is null or p_state not in ('approved','rejected') then raise exception 'Invalid decision'; end if;
   update hub_admin.requests set state=p_state,decided=now() where email=p_email and state<>'used';
   if not found then raise exception 'Request unavailable'; end if;
 end if;
 return jsonb_build_object(
   'requests',(select jsonb_agg(r order by (state='pending') desc,requested desc) from hub_admin.requests r where state<>'used'),
   'members',(select jsonb_agg(jsonb_build_object('email',u.email,'created',u.created_at,'login',u.last_sign_in_at,
     'seen',v.seen,'verified',u.email_confirmed_at is not null,'bytes',coalesce(o.bytes,0),
     'workspace',coalesce(octet_length(w.payload::text),0)) order by u.created_at desc)
     from auth.users u left join hub_admin.visits v on v.uid=u.id
     left join public.user_workspaces w on w.user_id=u.id
     left join (select split_part(name,'/',1) uid,sum((metadata->>'size')::bigint) bytes from storage.objects group by 1) o on o.uid=u.id::text
     where u.deleted_at is null and not u.is_anonymous),
   'db',pg_database_size(current_database()),'files',(select coalesce(sum((metadata->>'size')::bigint),0) from storage.objects),
   'time',now());
end $$;
revoke all on function public.hub_apply(text),public.hub_visit(),public.hub_manage(text,text) from public,anon,authenticated;
grant execute on function public.hub_apply(text) to anon,authenticated;
grant execute on function public.hub_visit(), public.hub_manage(text,text) to authenticated;
commit;
