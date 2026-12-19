(function(){
  const providers={
    local:['本机 Qwen3','4b'],
    gemini:['Google Gemini','gemini-2.5-flash'],
    openai:['OpenAI','gpt-4.1-mini'],
    claude:['Anthropic Claude','claude-sonnet-4-6']
  };
  async function local(path,body,signal){
    const pdf=path==='pdf';
    const response=await fetch('http://127.0.0.1:48729/'+path,{
      method:'POST',redirect:'error',credentials:'omit',signal,
      headers:{'X-Scholar':'1','Content-Type':pdf?'application/pdf':'application/json'},
      body:pdf?body:JSON.stringify(body)
    }).catch(err=>{
      if(signal?.aborted)throw err;
      throw Error('未连接本机 AI，请在电脑上双击 Start-Scholar-AI.cmd 并允许浏览器访问本机。');
    });
    const data=await response.json();
    if(!response.ok)throw Error(data.error||'本机处理失败');
    return data;
  }

  async function lecture(file,model,prompt,signal,say){
    say('正在本机提取 PDF 正文…');
    const {pages,missing}=await local('pdf',file,signal);
    const groups=[];
    for(const page of pages){
      if(!groups.length||groups.at(-1).length+page.length>9000)groups.push(page);
      else groups[groups.length-1]+='\n'+page;
    }
    const headings=prompt.split('\n').filter(x=>x.startsWith('## '));
    const sections=headings.map(()=>[]);
    let name=file.name.replace(/\.pdf$/i,'');
    for(let i=0;i<groups.length;i++){
      const text=groups[i];
      say('本机分段讲解 '+(i+1)+' / '+groups.length+'，请保持页面打开…');
      const result=await local('lecture',{model,text,prompt:prompt+
        '\n当前仅有部分页面。仅讲解本段有依据的内容，严格保留对应的 ## 数字. 标题。只在第一页给出 # 原文题目。按标记引用 PDF 页码。未提供图像，不得推断图形。'},signal);
      if(result.split){
        if(text.length<1200)throw Error('本段输出过长，请尝试另一模型。');
        const mid=Math.floor(text.length/2);
        const marker=text.slice(0,mid).match(/\[PDF 第\d+页\]/g)?.at(-1)||'';
        groups.splice(i,1,text.slice(0,mid),marker+'\n'+text.slice(mid));i--;continue;
      }
      if(!i)name=result.text.match(/^# +(.+)$/m)?.[1]?.trim()||name;
      let index=0;
      for(const line of result.text.split('\n')){
        if(/^# +/.test(line))continue;
        const match=line.match(/^## +([0-9])(?:[.、．：: ]|$)/);
        if(match){index=Number(match[1]);continue;}
        sections[index].push(line);
      }
    }
    const content=sections.map((lines,i)=>lines.join('\n').trim()?headings[i]+'\n\n'+lines.join('\n').trim():'').filter(Boolean);
    if(!content.length)throw Error('未收到有效讲解');
    return '# '+name+'\n\n> 本机分段讲解，仅依据提取的文字，图表与公式请核对原文。'+
      (missing.length?' 未提取到文字的页码：'+missing.join('、'):'')+'\n\n'+content.join('\n\n');
  }

  async function cloud(provider,model,key,data,prompt,signal){
    let url,body,headers={'Content-Type':'application/json'};
    if(provider==='openai'){
      url='https://api.openai.com/v1/responses';
      headers.Authorization='Bearer '+key;
      body={model,store:false,input:[{role:'user',content:[
        {type:'input_file',filename:'paper.pdf',file_data:'data:application/pdf;base64,'+data},
        {type:'input_text',text:prompt}]}]};
    }else if(provider==='claude'){
      url='https://api.anthropic.com/v1/messages';
      Object.assign(headers,{'x-api-key':key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'});
      body={model,max_tokens:16000,messages:[{role:'user',content:[
        {type:'document',source:{type:'base64',media_type:'application/pdf',data}},{type:'text',text:prompt}]}]};
    }else if(provider==='gemini'){
      url='https://generativelanguage.googleapis.com/v1beta/models/'+encodeURIComponent(model)+':generateContent';
      headers['x-goog-api-key']=key;
      body={contents:[{parts:[{inline_data:{mime_type:'application/pdf',data}},{text:prompt}]}]};
    }else throw Error('请选择服务商');
    const response=await fetch(url,{method:'POST',signal,redirect:'error',headers,body:JSON.stringify(body)});
    if(!response.ok)throw Error(providers[provider][0]+' 请求失败（'+response.status+'），请检查模型、文件、密钥和额度。');
    const r=await response.json();
    let md;
    if(provider==='openai'&&r.status==='completed')md=r.output?.flatMap(x=>x.content||[]).filter(x=>x.type==='output_text').map(x=>x.text).join('\n');
    if(provider==='claude'&&r.stop_reason==='end_turn')md=r.content?.filter(x=>x.type==='text').map(x=>x.text).join('\n');
    if(provider==='gemini'&&r.candidates?.[0]?.finishReason==='STOP')md=r.candidates[0].content?.parts?.filter(x=>!x.thought).map(x=>x.text).join('');
    if(!md?.trim())throw Error('未收到完整讲解，请检查模型是否支持 PDF 或缩小文件。');
    return md.trim();
  }
  window.scholarAI={providers,local,lecture,cloud};
})();
