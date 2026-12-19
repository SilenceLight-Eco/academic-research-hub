const test=require('node:test'),assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('../web/scholar-ai.js'),'utf8');
function load(fetch){
  const window={};
  require('node:vm').runInNewContext(source,{window,fetch,URL});
  return window.scholarAI;
}
test('local PDF stays on loopback and preserves sections',async()=>{
  const ai=load(async url=>{
    assert.equal(new URL(url).origin,'http://127.0.0.1:48729');
    return {ok:true,json:async()=>url.endsWith('/pdf')?{pages:['sample'],missing:[]}:{text:'# Test\n## 1. Abstract\nExample'}};
  });
  assert.match(await ai.lecture({name:'a.pdf'},'4b','## 0. Paper\n## 1. Abstract',null,()=>{}),/## 1. Abstract\n\nExample/);
});
for(const [provider,host,response] of [
  ['gemini','generativelanguage.googleapis.com',{candidates:[{finishReason:'STOP',content:{parts:[{text:'OK'}]}}]}],
  ['openai','api.openai.com',{status:'completed',output:[{content:[{type:'output_text',text:'OK'}]}]}],
  ['claude','api.anthropic.com',{stop_reason:'end_turn',content:[{type:'text',text:'OK'}]}]
])test(provider,async()=>{
  const ai=load(async(url,opts)=>{
    assert.equal(new URL(url).hostname,host);
    assert.ok(!url.includes('secret')&&!opts.body.includes('secret'));
    assert.match(opts.body,/samplePDF/);
    return {ok:true,json:async()=>response};
  });
  assert.equal(await ai.cloud(provider,'model','secret','samplePDF','prompt'),'OK');
});

for(const [id,host] of Object.entries({deepseek:'api.deepseek.com',kimi:'api.moonshot.cn',qwen:'dashscope.aliyuncs.com'})){
  test(id+' sends only extracted text to selected provider',async()=>{
    const calls=[];
    const ai=load(async(url,opts)=>{
      calls.push(new URL(url).hostname);
      if(calls.length===1){
        assert.ok(!opts.headers.Authorization);
        return {ok:true,json:async()=>({pages:['page one'],missing:[]})};
      }
      assert.equal(opts.headers.Authorization,'Bearer secret');
      assert.equal(JSON.parse(opts.body).messages[1].content,'page one');
      return {ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:'OK'}}]})};
    });
    assert.equal(await ai.textLecture(id,ai.providers[id][1],'secret',new Blob(['%PDF-']),'prompt',null,()=>{}),'OK');
    assert.deepEqual(calls,['127.0.0.1',host]);
  });
}
test('plain text bypasses local service and rejects truncated output',async()=>{
  const ai=load(async url=>{
    assert.equal(new URL(url).hostname,'api.deepseek.com');
    return {ok:true,json:async()=>({choices:[{finish_reason:'length',message:{content:'partial'}}]})};
  });
  const file=Object.assign(new Blob(['paper']),{name:'paper.md'});
  await assert.rejects(ai.textLecture('deepseek','model','key',file,'prompt',null,()=>{}),/未完整/);
});

test('probe never sends a blank key or exposes provider messages',async()=>{
  let sent=0;
  const ai=load(async()=>{
    sent++;
    return {ok:false,status:429,json:async()=>({error:{code:'insufficient_quota',message:'sensitive'}})};
  });
  await assert.rejects(ai.probe('kimi','model',''),/API Key/);
  assert.equal(sent,0);
  await assert.rejects(ai.probe('kimi','model','key'),e=>/429.*额度不足/.test(e.message)&&!e.message.includes('sensitive'));
});
for(const id of ['deepseek','kimi','qwen','gemini','openai','claude','4b','8b']){
  test('fixed text probe '+id,async()=>{
    const ai=load(async(url,opts)=>{
      assert.match(opts.body,/Economic growth/);
      assert.doesNotMatch(opts.body,/application\/pdf|secret/);
      if(id.endsWith('b')){
        assert.equal(new URL(url).hostname,'127.0.0.1');
        assert.equal(opts.headers.Authorization,undefined);
      }
      const text='经济增长';
      return {ok:true,json:async()=>({text,status:'completed',output:[{content:[{type:'output_text',text}]}],
        stop_reason:'end_turn',content:[{type:'text',text}],choices:[{finish_reason:'stop',message:{content:text}}],
        candidates:[{finishReason:'STOP',content:{parts:[{text}]}}]})};
    });
    await ai.probe(id,'model','secret');
  });
}

test('custom URLs enforce HTTPS and normalize completion paths',()=>{
  const ai=load();
  for(const path of ['','/v1/','/v1/chat/completions/'])
    assert.equal(ai.customEndpoint('https://example.org'+path).url,'https://example.org/v1/chat/completions');
  for(const bad of ['http://example.org','https://x:y@example.org','https://example.org/?key=x','https://example.org/#x','file:///tmp/test'])
    assert.throws(()=>ai.customEndpoint(bad));
  assert.throws(()=>ai.validateCustom('https://example.org','model',''),/API Key/);
});
test('custom title, probe and lecture use the requested model without sending a key to local Ollama',async()=>{
  const base='http://127.0.0.1:11434/v1';
  let calls=0;
  const ai=load(async(url,opts)=>{
    assert.equal(url,base+'/chat/completions');
    assert.equal(opts.headers.Authorization,undefined);
    assert.equal(opts.redirect,'error');
    assert.equal(JSON.parse(opts.body).model,'demo');
    calls++;
    return {ok:true,json:async()=>({choices:[{finish_reason:'stop',message:{content:'经济增长'}}]})};
  });
  await ai.probe('custom','demo','',null,base);
  await ai.translate('custom','demo','','growth',null,base);
  await ai.textLecture('custom','demo','',Object.assign(new Blob(['paper']),{name:'test.md'}),'prompt',null,()=>{},base);
  assert.equal(calls,3);
});

test('custom model discovery normalizes paths, sorts and deduplicates IDs',async()=>{
  const ai=load(async(url,opts)=>{
    assert.equal(url,'https://example.org/api/v1/models');
    assert.equal(opts.method,'GET');
    assert.equal(opts.redirect,'error');
    assert.equal(opts.credentials,'omit');
    assert.equal(opts.headers.Authorization,'Bearer test');
    return {ok:true,json:async()=>({data:[{id:'m10'},{id:'m2'},null,{id:' m2 '},{id:' '}]})};
  });
  assert.deepEqual(Array.from(await ai.listModels('https://example.org/api/v1/chat/completions','test')),['m2','m10']);
});
test('local model list does not require authorization and handles unsupported endpoints',async()=>{
  const ai=load(async(url,opts)=>{
    assert.equal(url,'http://127.0.0.1:11434/v1/models');
    assert.equal(opts.headers.Authorization,undefined);
    return {ok:false,status:404};
  });
  await assert.rejects(ai.listModels('http://127.0.0.1:11434',''),/models/);
  await assert.rejects(ai.listModels('http://remote.example/v1','test'),/HTTPS/);
});
test('model discovery rejects empty and malformed responses',async()=>{
  for(const body of [{data:[]},{data:[{}]},{}]){
    const ai=load(async()=>({ok:true,json:async()=>body}));
    await assert.rejects(ai.listModels('https://example.org',''),/模型/);
  }
});
