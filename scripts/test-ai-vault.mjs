import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHandler} from '../supabase/functions/ai-vault/core.mjs';
function mock(){
 const records=new Map(),calls=[];
 const handler=createHandler({
   auth:async token=>['alice','bob'].includes(token)?token:null,
   store:async(owner,action,id,value)=>{
     const path=owner+':'+id;
     if(action==='save')records.set(path,value);
     if(action==='remove')records.delete(path);
     if(action==='read')return records.get(path);
     if(action==='list')return [...records.keys()].filter(p=>p.startsWith(owner+':')).map(p=>p.split(':')[1]);
   },
   request:async(url,options)=>{calls.push({url,options});return Response.json({ok:true});}
 });
 return {calls,send:(token,body)=>handler(new Request('http://localhost/',{method:'POST',headers:{Authorization:'Bearer '+token},body:JSON.stringify(body)}))};
}
test('authentication, ownership, key lifecycle and redaction',async()=>{
 const {send,calls}=mock(), run={action:'run',provider:'kimi',body:{model:'demo'}};
 assert.equal((await send('none',{action:'list'})).status,401);
 const save=await send('alice',{action:'save',provider:'kimi',secret:'demo-test',owner:'bob'});
 assert.deepEqual(await save.json(),{ok:true});
 assert.deepEqual(await (await send('alice',{action:'list'})).json(),{providers:['kimi']});
 assert.equal((await send('bob',run)).status,409);
 assert.equal((await send('alice',{...run,provider:'custom'})).status,400);
 assert.equal((await send('alice',{...run,action:'read'})).status,400);
 assert.equal((await send('alice',run)).status,200);
 assert.equal(calls.length,1);
 assert.equal(calls[0].url,'https://api.moonshot.cn/v1/chat/completions');
 assert.equal(calls[0].options.headers.Authorization,'Bearer demo-test');
 assert.equal(calls[0].options.redirect,'error');
 await send('alice',{action:'remove',provider:'kimi'});
 assert.equal((await send('alice',run)).status,409);
});
test('cloud credentials only go through the authenticated function',async()=>{
 const {readFileSync}=await import('node:fs');
 const {runInNewContext}=await import('node:vm');
 const window={academicVault:async(owner,payload)=>{
   assert.equal(owner,'alice');
   assert.equal(payload.provider,'deepseek');
   assert.equal(payload.action,'run');
   return {result:{choices:[{finish_reason:'stop',message:{content:'经济增长'}}]}};
 }};
 runInNewContext(readFileSync('web/scholar-ai.js','utf8'),{window,fetch:()=>assert.fail('direct fetch'),URL});
 const ref={owner:'alice',provider:'deepseek'};
 await window.scholarAI.probe('deepseek','model',ref);
 await assert.rejects(window.scholarAI.probe('kimi','model',ref),/不匹配/);
});
