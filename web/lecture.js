window.initLecture = function(download) {
  const get = id => document.getElementById('lecture'+id);
  const form=get('Form'), text=get('Text'), title=get('Title'), status=get('Status');
  const say=s=>status.textContent=s;
  let task;
  const ai=window.scholarAI;
  function configure(){
    const id=get('Provider').value, local=id==='local';
    const plain=ai.textProvider(id);
    get('Hint').hidden=!plain;
    get('Format').textContent=plain?'论文 PDF / TXT / MD · 最多 14 MB':'论文 PDF · 最多 14 MB';
    get('File').accept=plain?'.pdf,.txt,.md':'.pdf,application/pdf';
    get('Cloud').hidden=local;get('Local').hidden=!local;
    get('Key').value='';get('Consent').checked=false;
    get('Model').value=window.aiSettings.model(id);
    get('Key').placeholder=window.aiSettings.key(id)?'已配置，留空使用本次会话密钥':'仅本次请求使用，请使用限额密钥';
    get('Vendor').textContent=id==='custom'?(window.aiSettings.base()||'尚未配置的自定义接口'):ai.providers[id][0];
    if(id==='custom'&&!window.aiSettings.key(id))get('Key').placeholder='本机无鉴权服务可留空';
    say('');
  }
  get('Provider').onchange=configure;
  get('Check').onclick=async()=>{
    try {await ai.local('status',{},AbortSignal.timeout(5000));say('本机服务已连接');}
    catch(err){say(err.message);}
  };
  configure();
  function busy(on){
    text.readOnly=title.readOnly=on;
    get('Fields').disabled=on;
    get('Cancel').hidden=!on;
  }
  function reset(){
    task?.abort(); task=null; form.reset(); configure(); busy(false); say('');
  }
  get('Clear').onclick=()=>{reset();window.aiSettings.restorePaper();};
  get('Cancel').onclick=()=>task?.abort();
  get('File').onchange=()=>{get('Consent').checked=false;say('');};
  const heading=()=>text.value.match(/^#\s+(.+)$/m)?.[1]?.trim()||'';
  get('Save').onclick=()=>{
    const name=title.value.trim()||heading();
    if(!name||!text.value.trim())return say('请填写论文题目和讲解正文。');
    const d=new Date();
    const day=[d.getFullYear(),d.getMonth()+1,d.getDate()].map(x=>String(x).padStart(2,'0')).join('-');
    const safe=Array.from(name.replace(/[\\/:*?"<>|\x00-\x1f]/g,'-')).slice(0,75).join('');
    download(new Blob([text.value],{type:'text/markdown;charset=utf-8'}),safe+'-'+day+'.md');
  };
  get('Copy').onclick=async()=>{
    try{await navigator.clipboard.writeText(get('Prompt').value);say('已复制，请连同论文提交给所选 AI。');}
    catch{get('Prompt').select();say('请手动复制选中的内容。');}
  };
  form.onsubmit=async e=>{
    e.preventDefault();
    if(task)return;
    const file=get('File').files[0], key=get('Key').value.trim()||window.aiSettings.key(get('Provider').value), model=get('Model').value.trim();
    const provider=get('Provider').value,local=provider==='local';
    const base=window.aiSettings.base();
    if(provider==='custom'){
      if(base&&get('Vendor').textContent!==base){configure();return say('接口地址已更改，请重新确认发送目标。');}
      try{ai.validateCustom(base,model,key);}catch(err){return say(err.message+'，请检查 AI 设置。');}
    }
    if(!file)return say('请选择论文文件');
    if(!local&&((!key&&provider!=='custom')||!model||!get('Consent').checked))return say('请检查模型、密钥并确认发送。');
    if(file.size>14*1024*1024)return say('请先将 PDF 压缩到 14 MB 以内。');
    if(text.value.trim()&&!confirm('生成成功后将替换当前讲解和题目，是否继续？'))return;
    const current=task=new AbortController();
    busy(true);get('Key').value='';say('正在读取论文并生成讲解…');
    const timer=local?null:setTimeout(()=>current.abort(),240000);
    try{
      let md;
      if(ai.textProvider(provider)){
        say('正在提取论文文字…');
        md=await ai.textLecture(provider,model,key,file,get('Prompt').value,current.signal,say,base);
      }else{
        if(!(await file.slice(0,1024).text()).includes('%PDF-'))throw Error('请选择有效的 PDF。');
        if(local)md=await ai.lecture(file,get('Size').value,get('Prompt').value,current.signal,say);
        else {
          const data=await new Promise((resolve,reject)=>{
            const reader=new FileReader();
            reader.onload=()=>resolve(reader.result.split(',')[1]);
            reader.onerror=()=>reject(Error('无法读取文件。'));
            reader.readAsDataURL(file);
          });
          if(current.signal.aborted)throw Error();
          md=await ai.cloud(provider,model,key,data,get('Prompt').value,current.signal);
        }
      }
      if(task!==current||current.signal.aborted)throw Error();
      text.value=md;title.value=heading();
      say('讲解已生成，请核对原文页码、图表与数值后下载。');
    }catch(err){
      if(task===current)say(current.signal.aborted?'已停止或请求超时。':err instanceof TypeError?'无法连接所选服务，请检查网络和浏览器权限。':err.message);
    }finally{
      clearTimeout(timer);
      if(task===current){task=null;busy(false);get('Consent').checked=false;}
    }
  };
  return reset;
};
