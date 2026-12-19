const test=require('node:test'),assert=require('node:assert/strict');
const source=require('node:fs').readFileSync(require.resolve('../web/scholar-ai.js'),'utf8');
function load(fetch){
  const window={};
  require('node:vm').runInNewContext(source,{window,fetch});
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
