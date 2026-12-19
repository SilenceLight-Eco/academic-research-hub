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
    #scholarSettings .save{background:#176659;color:white}
    #scholarSettings p{font-size:13px;margin:10px 0}
  </style>
  <h2 id="aiHeading">AI 设置</h2>
  <div class="pair"><label>论文讲解<select id="aiPaper"></select></label><label>标题翻译<select id="aiTitles"></select></label></div>
  <p>模型偏好保存在本设备。密钥只留在当前页面，刷新或切换账号后清除。</p>
  <div id="aiRows"></div>
  <label id="aiPermission"><input type="checkbox" id="aiAgree"> 允许本次会话自动将待译标题发送至所选 API，可能产生费用。</label>
  <p role="status" id="aiNotice"></p>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="aiClear">清除密钥</button><button type="button" style="margin-left:auto" id="aiClose">取消</button><button type="button" class="save" id="aiApply">保存设置</button></div>`;
  dialog.setAttribute('aria-labelledby','aiHeading');
  document.body.append(dialog);
  let keys={},prefs={},storage,applyEngine,legacy='auto',enabled=false;
  const model=id=>prefs.models?.[id]||ai.providers[id][1];
  const key=id=>keys[id]||'';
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
  function wipe(){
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
    by('aiAgree').checked=enabled&&prefs.title===by('aiTitles').value;
  }
  function open(title=prefs.title){
    by('aiPaper').value=prefs.paper||'4b';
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
        const row=document.createElement('div');
        row.className='pair';
        row.innerHTML=`<label>${label}<input id="model-${id}" autocomplete="off"></label><label>密钥<input type="password" autocomplete="off" id="secret-${id}"></label>`;
        by('aiRows').append(row);
      }
    }
    for(const o of by('trackerAI').options)by('aiTitles').add(new Option(o.text,o.value));
    document.querySelectorAll('[data-ai-open]').forEach(b=>b.onclick=()=>open());
    by('aiTitles').onchange=permission;
    by('aiClose').onclick=()=>dialog.close();
    dialog.onclose=()=>dialog.querySelectorAll('input[type=password]').forEach(el=>el.value='');
    by('aiClear').onclick=()=>{wipe();apply();open();by('aiNotice').textContent='密钥已清除，云端 AI 标题翻译已暂停。';};
    by('aiApply').onclick=()=>{
      const title=by('aiTitles').value,models={},next={...keys};
      for(const id of ids){
        models[id]=by('model-'+id).value.trim()||ai.providers[id][1];
        const value=by('secret-'+id).value.trim();
        if(value)next[id]=value;
      }
      if(ids.includes(title)&&by('aiAgree').checked&&!next[title]){
        by('aiNotice').textContent='请填写 '+ai.providers[title][0]+' 的密钥。';return;
      }
      prefs={models,title,paper:by('aiPaper').value};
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
    return ai.translate(id,model(id),enabled&&prefs.title===id?key(id):'',title,AbortSignal.timeout(90000));
  }
  return {init,account,model,key,select,translate,restorePaper};
})();
