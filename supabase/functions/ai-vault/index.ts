import {createHandler} from './core.mjs';
const root=Deno.env.get('SUPABASE_URL')!;
const service=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
Deno.serve(createHandler({
  async auth(token:string){
    const r=await fetch(root+'/auth/v1/user',{headers:{apikey:service,Authorization:'Bearer '+token}});
    return r.ok?(await r.json()).id:null;
  },
  async store(p_owner:string,p_action:string,p_provider:string,p_value:string|null=null){
    const r=await fetch(root+'/rest/v1/rpc/scholar_vault_v1',{
      method:'POST',headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json'},
      body:JSON.stringify({p_owner,p_action,p_provider,p_value})
    });
    if(!r.ok)throw Error('vault unavailable');
    return r.json();
  }
}));
