window.initLecture = function(download) {
  const get = id => document.getElementById('lecture'+id);
  const form=get('Form'), text=get('Text'), title=get('Title'), status=get('Status');
  const say=s=>status.textContent=s;
  let task;
  function busy(on){
    text.readOnly=title.readOnly=on;
    get('Fields').disabled=on;
    get('Cancel').hidden=!on;
  }
  function reset(){
    task?.abort(); task=null; form.reset(); busy(false); say('');
  }
  get('Clear').onclick=reset;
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
    const file=get('File').files[0], key=get('Key').value.trim(), model=get('Model').value.trim();
    if(!file||!key||!/^gemini-[\w.-]+$/.test(model)||!get('Consent').checked)
      return say('请选择 PDF，填写 Gemini 密钥和模型，并确认发送。');
    if(file.size>14*1024*1024)return say('请先将 PDF 压缩到 14 MB 以内。');
    if(text.value.trim()&&!confirm('生成成功后将替换当前讲解和题目，是否继续？'))return;
    const current=task=new AbortController();
    busy(true);get('Key').value='';say('正在读取论文并生成讲解…');
    const timer=setTimeout(()=>current.abort(),240000);
    try{
      if(!(await file.slice(0,1024).text()).includes('%PDF-'))throw Error('请选择有效的 PDF。');
      const data=await new Promise((resolve,reject)=>{
        const reader=new FileReader();
        reader.onload=()=>resolve(reader.result.split(',')[1]);
        reader.onerror=()=>reject(Error('无法读取文件。'));
        reader.readAsDataURL(file);
      });
      if(current.signal.aborted)throw Error();
      const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{
        method:'POST',signal:current.signal,redirect:'error',
        headers:{'Content-Type':'application/json','x-goog-api-key':key},
        body:JSON.stringify({contents:[{parts:[{inline_data:{mime_type:'application/pdf',data}},{text:get('Prompt').value}]}]})
      });
      if(!response.ok)throw Error('Gemini 请求失败（'+response.status+'），请检查模型、地区、密钥和额度。');
      const result=(await response.json()).candidates?.[0];
      const md=result?.content?.parts?.filter(p=>!p.thought).map(p=>p.text).join('').trim();
      if(!md||result.finishReason!=='STOP')throw Error('未收到完整讲解，请尝试其他模型或精简附件。');
      if(task!==current||current.signal.aborted)throw Error();
      text.value=md;title.value=heading();
      say('讲解已生成，请核对原文页码、图表与数值后下载。');
    }catch(err){
      if(task===current)say(current.signal.aborted?'已停止或请求超时。':err instanceof TypeError?'无法连接 Gemini，请检查网络或使用手动方式。':err.message);
    }finally{
      clearTimeout(timer);
      if(task===current){task=null;busy(false);get('Consent').checked=false;}
    }
  };
  return reset;
};
