begin;
create extension if not exists supabase_vault with schema vault;
create or replace function public.scholar_vault_v1(p_owner uuid,p_action text,p_provider text,p_value text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  prefix text := 'scholar_ai_v1:' || p_owner::text || ':';
  target text := prefix || p_provider;
  sid uuid;
begin
  if p_owner is null then raise exception 'owner required'; end if;
  if p_action='list' then
    return (select coalesce(jsonb_agg(substr(name,length(prefix)+1)), '[]'::jsonb)
            from vault.secrets where starts_with(name,prefix));
  end if;
  if p_provider is null or p_provider not in ('gemini','openai','claude','qwen','kimi','deepseek','siliconflow','openrouter') then
    raise exception 'unknown provider';
  end if;
  select id into sid from vault.secrets where name=target;
  if p_action='save' and length(p_value) between 6 and 2048 then
    if sid is null then perform vault.create_secret(p_value,target);
    else perform vault.update_secret(sid,p_value); end if;
  elsif p_action='remove' then
    delete from vault.secrets where name=target;
  elsif p_action='read' then
    return (select to_jsonb(decrypted_secret) from vault.decrypted_secrets where id=sid);
  else raise exception 'invalid operation'; end if;
  return 'true'::jsonb;
end; $$;
revoke all on function public.scholar_vault_v1(uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.scholar_vault_v1(uuid,text,text,text) to service_role;
commit;
