window.aiSettings=(()=>{
  const ai=window.scholarAI, by=id=>document.getElementById(id);
  const ids=Object.keys(ai.providers).filter(id=>id!=='local');
  const dialog=document.createElement('dialog');
  dialog.id='scholarSettings';
  dialog.innerHTML=`<style>
    #scholarSettings{width:min(580px,90vw);max-height:85vh;box-sizing:border-box;padding:22px;border:1px solid #8884;border-radius:16px;background:Canvas;color:CanvasText;font:14px/1.6 system-ui}
    #scholarSettings::backdrop{background:#10232966}
    #scholarSettings .pair{display:grid;grid-template-columns:repeat(auto-fit,minmax(175px,1fr));gap:12px}
    #scholarSettings :is(select,input:not([type=checkbox]),button){font:inherit;padding:7px;border:1px solid #8886;border-radius:7px;background:Canvas;color:CanvasText}
    #scholarSettings :is(select,input:not([type=checkbox])){display:block;width:100%;box-sizing:border-box;margin:4px 0 10px}
    #scholarSettings button{cursor:pointer;padding:7px 14px}
    #scholarSettings .probe{display:flex;align-items:center;gap:10px;padding-bottom:10px;margin:0 0 10px;border-bottom:1px solid #8884;font-size:13px}
    #scholarSettings .probe button{flex:none;padding:4px 10px}
    #scholarSettings .probe [data-result=ok]{color:light-dark(#10624e,#77dbb8)}
    #scholarSettings .probe [data-result=error]{color:light-dark(#ab3624,#ffad9d)}
    #scholarSettings .save{background:#176659;color:white}
    #scholarSettings p{font-size:13px;margin:10px 0}
  </style>
  <h2 id="aiHeading">AI 设置</h2>
  <div class="pair"><label>论文讲解<select id="aiPaper"></select></label><label>标题翻译<select id="aiTitles"></select></label></div>
  <p>模型偏好保存在本设备。密钥只留在当前页面，刷新或切换账号后清除。</p>
  <p>测试会翻译固定短语 Economic growth，不发送论文。云端测试可能产生少量费用，成功仅代表文本调用可用。</p>
  <div id="aiRows"></div>
  <label id="aiPermission"><input type="checkbox" id="aiAgree"> 允许本次会话自动将待译标题发送至所选 API，可能产生费用。</label>
  <p role="status" id="aiNotice"></p>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="aiClear">清除密钥</button><button type="button" style="margin-left:auto" id="aiClose">取消</button><button type="button" class="save" id="aiApply">保存设置</button></div>`;
  dialog.setAttribute('aria-labelledby','aiHeading');
  document.body.append(dialog);
  let keys={},prefs={},storage,applyEngine,legacy='auto',enabled=false;
  const model=id=>prefs.models?.[id]||ai.providers[id][1];
  const key=id=>keys[id]||'';
  const base=()=>prefs.base||'';
  const draftBase=()=>by('customBase').value.trim();
  const sameBase=()=>draftBase()===base();
  function customFields(){
    const box=document.createElement('div');
    box.innerHTML=`<h3>自定义接口 · OpenAI 兼容</h3>
      <label>地址预设<select id="customPreset">
      <option value="">手动填写</option>
      <option value="https://api.siliconflow.cn/v1">硅基流动（国内）</option>
      <option value="https://openrouter.ai/api/v1">OpenRouter</option>
      <option value="http://127.0.0.1:11434/v1">Ollama（本机）</option>
      </select></label>
      <label>Base URL<input type="url" id="customBase" autocomplete="off" placeholder="https://example.com/v1"></label>
      <p>仅填写可信地址，不要在地址中加入密钥。自动补齐 /chat/completions。模型请填写服务商的模型 ID 或本机已安装的模型名。本机无鉴权时可留空密钥。</p>`;
    by('aiRows').append(box);
    const preset=by('customPreset'),input=by('customBase');
    preset.onchange=()=>{
      input.value=preset.value;
      by('model-custom').value='';
      input.dispatchEvent(new Event('input'));
    };
    input.oninput=()=>{
      preset.value=input.value;
      if(preset.selectedIndex<0)preset.selectedIndex=0;
      const secret=by('secret-custom');
      secret.value='';
      secret.placeholder=sameBase()&&key('custom')?'已设置，留空保留':'API Key';
      secret.dispatchEvent(new Event('input'));
      if(by('aiTitles').value==='custom')by('aiAgree').checked=false;
    };
  }
  function persist(){
    try{localStorage.setItem(storage,JSON.stringify(prefs));return true;}catch{return false;}
  }
  function apply(){
    applyEngine(prefs.title);
    restorePaper();
  }
  function restorePaper(){
    const paper=by('lectureProvider');
    if(!by('lectureFields').disabled){
      paper.value=ids.includes(prefs.paper)?prefs.paper:'local';
      by('lectureSize').value=prefs.paper==='8b'?'8b':'4b';
      paper.dispatchEvent(new Event('change'));
    }
  }
  const resetProbes=[];
  function addProbe(id,label){
    const local=!ids.includes(id);
    const bar=document.createElement('div');
    bar.className='probe';
    bar.innerHTML='<button type="button"></button><span role="status"></span>';
    const [button,status]=bar.children;
    const caption=local?label+' · 测试连接':'测试连接';
    button.textContent=caption;
    button.setAttribute('aria-label',label+' 测试连接');
    let active;
    function reset(){
      active?.abort();
      active=null;
      status.textContent='';
      button.textContent=caption;
    }
    resetProbes.push(reset);
    if(!local){
      by('model-'+id).oninput=reset;
      by('secret-'+id).oninput=reset;
    }
    button.onclick=async()=>{
      if(active){reset();return;}
      const token=active=new AbortController();
      const started=performance.now();
      const timer=setTimeout(()=>token.abort(),local?90000:45000);
      button.textContent='停止等待';
      status.dataset.result='';
      status.textContent='正在测试 '+label+'…';
      try{
        await ai.probe(id,local?id:by('model-'+id).value.trim()||ai.providers[id][1],
          local?'':by('secret-'+id).value.trim()||(id==='custom'&&!sameBase()?'':key(id)),token.signal,draftBase());
        if(active!==token)return;
        status.dataset.result='ok';
        status.textContent='连接成功';
      }catch(err){
        if(active!==token)return;
        status.dataset.result='error';
        status.textContent=token.signal.aborted?'等待超时，请检查服务或稍后重试':err.message;
      }finally{
        clearTimeout(timer);
        if(active===token){
          active=null;
          button.textContent=caption;
          status.textContent+=' · '+Math.round(performance.now()-started)+' ms';
        }
      }
    };
    by('aiRows').append(bar);
  }
  function wipe(){
    resetProbes.forEach(reset=>reset());
    keys={};enabled=false;
    dialog.querySelectorAll('input[type=password]').forEach(el=>el.value='');
    by('lectureKey').value='';
    by('aiAgree').checked=false;
  }
  function account(id){
    if(!applyEngine)return;
    dialog.close();wipe();
    storage='scholar-prefs-v1:'+(id||'guest');
    try{prefs=JSON.parse(localStorage.getItem(storage))||{};}catch{prefs={};}
    if(![...ids,'4b','8b','auto'].includes(prefs.title))prefs.title=legacy;
    apply();
  }
  function permission(){
    by('aiPermission').hidden=!ids.includes(by('aiTitles').value);
    by('aiAgree').checked=enabled&&prefs.title===by('aiTitles').value&&(prefs.title!=='custom'||sameBase());
  }
  function open(title=prefs.title){
    by('aiPaper').value=prefs.paper||'4b';
    by('customBase').value=base();
    by('customPreset').value=base();
    if(by('customPreset').selectedIndex<0)by('customPreset').selectedIndex=0;
    by('aiTitles').value=title;
    permission();
    by('aiNotice').textContent='';
    for(const id of ids){
      by('model-'+id).value=model(id);
      by('secret-'+id).placeholder=key(id)?'已设置，留空保留':'API Key（可选）';
    }
    dialog.showModal();
  }
  function init(owner,old,callback){
    applyEngine=callback;
    legacy=['4b','8b'].includes(old)?old:'auto';
    for(const id of ['4b','8b',...ids]){
      const label=ids.includes(id)?ai.providers[id][0]:'本机 Qwen3 '+id.toUpperCase();
      by('aiPaper').add(new Option(label,id));
      if(ids.includes(id)){
        by('trackerAI').add(new Option(label,id));
        if(id==='custom')customFields();
        const row=document.createElement('div');
        row.className='pair';
        row.innerHTML=`<label>${label}<input id="model-${id}" autocomplete="off"></label><label>密钥<input type="password" autocomplete="off" id="secret-${id}"></label>`;
        by('aiRows').append(row);
      }
      addProbe(id,label);
    }
    for(const o of by('trackerAI').options)by('aiTitles').add(new Option(o.text,o.value));
    document.querySelectorAll('[data-ai-open]').forEach(b=>b.onclick=()=>open());
    by('aiTitles').onchange=permission;
    by('aiClose').onclick=()=>dialog.close();
    dialog.onclose=()=>{
      resetProbes.forEach(reset=>reset());
      dialog.querySelectorAll('input[type=password]').forEach(el=>el.value='');
    };
    by('aiClear').onclick=()=>{wipe();apply();open();by('aiNotice').textContent='密钥已清除，云端 AI 标题翻译已暂停。';};
    by('aiApply').onclick=()=>{
      const title=by('aiTitles').value,models={},next={...keys};
      if(!sameBase())delete next.custom;
      for(const id of ids){
        models[id]=by('model-'+id).value.trim()||ai.providers[id][1];
        const value=by('secret-'+id).value.trim();
        if(value)next[id]=value;
      }
      try{
        if(draftBase()||next.custom||title==='custom'||by('aiPaper').value==='custom'){
          ai.customEndpoint(draftBase());
          if(!models.custom)throw Error('请填写自定义模型名称');
          if(title==='custom'&&by('aiAgree').checked)ai.validateCustom(draftBase(),models.custom,next.custom);
        }
      }catch(err){by('aiNotice').textContent=err.message;return;}
      if(title!=='custom'&&ids.includes(title)&&by('aiAgree').checked&&!next[title]){
        by('aiNotice').textContent='请填写 '+ai.providers[title][0]+' 的密钥。';return;
      }
      prefs={base:draftBase(),models,title,paper:by('aiPaper').value};
      enabled=ids.includes(title)&&by('aiAgree').checked;
      keys=next;
      if(!persist())alert('浏览器禁止保存偏好，本次页面仍可使用。');
      apply();dialog.close();
    };
    account(owner);
  }
  function select(id){
    if(ids.includes(id)){open(id);return false;}
    enabled=false;prefs.title=id;persist();applyEngine(id);return true;
  }
  function translate(id,title){
    if(!enabled||prefs.title!==id)return Promise.reject(Error('请在 AI 设置中启用标题翻译'));
    return ai.translate(id,model(id),key(id),title,AbortSignal.timeout(90000),base());
  }
  return {init,account,model,key,base,select,translate,restorePaper};
})();
