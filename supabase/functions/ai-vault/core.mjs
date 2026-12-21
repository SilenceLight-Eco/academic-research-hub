const hosts={
  deepseek:'https://api.deepseek.com/chat/completions',
  kimi:'https://api.moonshot.cn/v1/chat/completions',
  qwen:'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
  siliconflow:'https://api.siliconflow.cn/v1/chat/completions',
  openrouter:'https://openrouter.ai/api/v1/chat/completions',
  gemini:'https://generativelanguage.googleapis.com/v1beta/models/',
  claude:'https://api.anthropic.com/v1/messages',
  openai:'https://api.openai.com/v1/responses'
};

const headers={'Access-Control-Allow-Origin':'https://silencelight-eco.github.io',
 'Access-Control-Allow-Methods':'POST, OPTIONS','Access-Control-Allow-Headers':'authorization,apikey,content-type',
 'Cache-Control':'no-store'};
const reply=(data,status=200)=>Response.json(data,{status,headers});
export function createHandler({auth,store,request=fetch}){
  return async req=>{
    if(req.method==='OPTIONS')return new Response(null,{headers});
    if(req.method!=='POST')return reply({},405);
    try{
      const token=req.headers.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
      const owner=token&&await auth(token);
      if(!owner)return reply({},401);

      if(Number(req.headers.get('Content-Length'))>21000000)return reply({},413);
      const {action,provider,secret,body,model}=await req.json();
      if(action==='list')return reply({providers:(await store(owner,'list','')).filter(x=>Object.hasOwn(hosts,x))});
      if(!Object.hasOwn(hosts,provider)||typeof provider!=='string')return reply({},400);

      if(action==='save'){
        if(typeof secret!=='string'||!/^\S{6,2048}$/.test(secret))return reply({},400);
        await store(owner,'save',provider,secret);
        return reply({ok:true});
      }
      if(action==='remove'){await store(owner,'remove',provider);return reply({ok:true});}
      const list=action==='models'&&['openrouter','siliconflow'].includes(provider);
      if(!list&&(action!=='run'||!body||typeof body!=='object'||Array.isArray(body)))return reply({},400);
      let url=hosts[provider];
      if(provider==='gemini'){
        if(typeof model!=='string'||!/^[-a-zA-Z0-9_.]{1,120}$/.test(model))return reply({},400);
        url+=model+':generateContent';
      }
      if(list)url=url.replace(/chat\/completions$/,'models');
      const key=await store(owner,'read',provider);
      if(!key)return reply({},409);
      const h={'Content-Type':'application/json'};
      if(provider==='gemini')h['x-goog-api-key']=key;
      else if(provider==='claude')Object.assign(h,{'x-api-key':key,'anthropic-version':'2023-06-01'});
      else h.Authorization='Bearer '+key;
      if(provider==='openai')body.store=false;
      const r=await request(url,{headers:h,method:list?'GET':'POST',redirect:'error',
        body:list?undefined:JSON.stringify(body),signal:AbortSignal.timeout(120000)});
      if(!r.ok)return reply({upstream:r.status});
      const raw=await r.text();
      if(raw.includes(key))return reply({},502);
      return reply({result:JSON.parse(raw)});
    }catch{return reply({},502);}
  };
}
