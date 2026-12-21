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
  <p>登录后同步默认模型、模型名称和预设地址。密钥默认仅本次使用。点击「保存到云端」后加密保存，使用时请求经工作台服务器转发。自填地址及本机接口不托管密钥。</p>
  <p>测试会翻译固定短语 Economic growth，不发送论文。云端测试可能产生少量费用，成功仅代表文本调用可用。</p>
  <p role="status" id="vaultNotice"></p>
  <div id="aiRows"></div>
  <label id="aiPermission"><input type="checkbox" id="aiAgree"> 允许本次会话自动将待译标题发送至所选 API，可能产生费用。</label>
  <p role="status" id="aiNotice"></p>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" id="aiClear">清除本次密钥</button><button type="button" style="margin-left:auto" id="aiClose">取消</button><button type="button" class="save" id="aiApply">保存设置</button></div>`;
  dialog.setAttribute('aria-labelledby','aiHeading');
  document.body.append(dialog);
  let keys={},prefs={},storage,applyEngine,legacy='auto',enabled=false;
  const model=id=>prefs.models?.[id]||ai.providers[id][1];
  let hosted=new Set(),generation=0,vaultReady=false;
  const remote=(id,address)=> {
    const provider=ai.vaultProvider(id,address);
    return hosted.has(provider)?{owner:ownerId,provider}:'';
  };
  const key=id=>keys[id]||remote(id,base());
  const draftKey=id=>(id!=='custom'||sameBase()?keys[id]:'')||remote(id,draftBase());
  function refreshVault(){
    for(const id of ids){
      const row=by('vault-'+id);
      if(!row)continue;
      row.hidden=!ownerId||!window.academicVault||!ai.vaultProvider(id,draftBase());
      row.children[0].disabled=row.children[1].disabled=!vaultReady||row.dataset.busy==='1';
      row.children[1].hidden=!remote(id,draftBase());
      row.children[2].textContent=remote(id,draftBase())?'已托管':'';
    }
  }
  function vaultControls(id){
    const row=document.createElement('div');
    row.id='vault-'+id;
    row.hidden=true;
    row.innerHTML='<button type="button">保存到云端</button> <button type="button">删除云端密钥</button> <span role="status"></span>';
    by('aiRows').append(row);
    const [save,remove,status]=row.children;
    async function update(action){
      const provider=ai.vaultProvider(id,draftBase()),owner=ownerId;
      const input=by('secret-'+id);
      const secret=input.value.trim()||(id!=='custom'||sameBase()?keys[id]:'');
      if(!provider||!owner)return;
      if(action==='save'&&!secret){status.textContent='请先输入密钥';return;}
      if(action==='remove'&&!confirm('删除该服务商的云端密钥？所有设备将停止使用它。'))return;
      if(action==='save'&&hosted.has(provider)&&!confirm('替换该服务商现有的云端密钥？'))return;
      const stamp=generation;
      row.dataset.busy='1';
      save.disabled=remove.disabled=true;
      status.textContent='处理中…';
      try{
        const result=await window.academicVault(owner,{action,provider,secret:action==='save'?secret:undefined});
        if(!result.ok)throw Error();
        if(owner!==ownerId||stamp!==generation)return;
        if(action==='save')hosted.add(provider);else hosted.delete(provider);
        if(provider===ai.vaultProvider(id,base()))delete keys[id];
        if(provider===ai.vaultProvider(id,draftBase())&&(!input.value||input.value.trim()===secret)){
          input.value='';input.placeholder=action==='save'?'已托管，留空使用':'API Key';
          input.dispatchEvent(new Event('input'));
        }
        refreshVault();
        if(stamp===generation&&provider===ai.vaultProvider(id,draftBase()))status.textContent=action==='save'?'已加密保存':'已删除';
      }catch{if(owner===ownerId)status.textContent='操作失败，请检查登录、密钥及云端服务';}
      finally{row.dataset.busy='';save.disabled=remove.disabled=!vaultReady;}
    }
    save.onclick=()=>update('save');
    remove.onclick=()=>update('remove');
    if(id==='custom')by('customBase').addEventListener('input',refreshVault);
  }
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
      <p>仅填写可信地址，不要在地址中加入密钥。自动补齐 /chat/completions。选择本机预设或填完预设密钥后自动获取模型。手填地址请点击获取，也可直接填写模型 ID。本机无鉴权时可留空密钥。</p>`;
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
  function modelPicker(){
    const panel=document.createElement('div');
    panel.innerHTML=`<button type="button" id="fetchModels">获取模型</button>
      <span role="status" id="modelStatus"></span>
      <div hidden id="modelChoices" class="modelChoices"><label>搜索模型<input type="search" id="modelFilter" autocomplete="off"></label>
      <label>可用模型<select id="modelList"></select></label></div>`;
    by('aiRows').append(panel);
    const button=by('fetchModels'),status=by('modelStatus'),choices=by('modelChoices');
    const list=by('modelList'),filter=by('modelFilter'),model=by('model-custom');
    const secret=by('secret-custom'),preset=by('customPreset');
    const credential=()=>secret.value.trim()||draftKey('custom');
    let active,ids=[];
    function reset(){
      active?.abort();
      active=null;
      ids=[];
      list.replaceChildren();
      filter.value='';
      choices.hidden=true;
      button.textContent='获取模型';
      status.textContent='';
    }
    function render(){
      const query=filter.value.trim().toLowerCase();
      const matches=ids.filter(id=>id.toLowerCase().includes(query));
      list.replaceChildren(new Option(matches.length?'请选择模型':'没有匹配的模型',''),
        ...matches.map(id=>new Option(id,id)));
      if(matches.includes(model.value))list.value=model.value;
      status.textContent='显示 '+matches.length+' / '+ids.length+' 个模型';
    }
    async function load(){
      reset();
      const base=draftBase(),token=active=new AbortController();
      const timer=setTimeout(()=>token.abort(),15000);
      button.textContent='取消获取';
      status.textContent='正在读取模型列表…';
      try{
        const result=await ai.listModels(base,credential(),token.signal);
        if(active!==token)return;
        ids=result;
        choices.hidden=false;
        render();
      }catch(err){
        if(active===token)status.textContent=(token.signal.aborted?'获取超时':err.message)+'。可手动填写模型 ID。';
      }finally{
        clearTimeout(timer);
        if(active===token){active=null;button.textContent='重新获取';}
      }
    }
    resetProbes.push(reset);
    button.onclick=()=>active?reset():load();
    filter.oninput=render;
    list.onchange=()=>{
      if(!list.value)return;
      model.value=list.value;
      model.dispatchEvent(new Event('input'));
    };
    model.addEventListener('input',()=>{if(ids.length)list.value=ids.includes(model.value)?model.value:'';});
    secret.addEventListener('input',reset);
    secret.addEventListener('blur',event=>{
      if([button,preset,by('customBase'),by('aiClose'),by('aiClear'),by('aiApply')].includes(event.relatedTarget))return;
      if(preset.value&&secret.value.trim()&&dialog.open&&!active&&!ids.length)load();
    });
    preset.addEventListener('change',()=>{
      if(preset.value&&ai.customEndpoint(preset.value).loopback)load();
    });
  }
  let ownerId,legacyRecord=false;
  function cloudFields(value){
    const models={};
    for(const id of ids){
      const name=value.models?.[id];
      if(typeof name==='string'&&name.length<=180&&/^[a-z0-9._:/@+ -]+$/i.test(name)&&!/^sk[-_]/i.test(name))models[id]=name;
    }
    const preset=Array.from(by('customPreset').options).some(o=>o.value===value.base);
    return {
      paper:[...ids,'4b','8b'].includes(value.paper)?value.paper:'4b',
      title:[...ids,'auto','4b','8b'].includes(value.title)?value.title:'auto',
      models,base:preset?value.base:''
    };
  }
  function restoreCloud(owner,remote){
    if(!owner||owner!==ownerId||dialog.open||by('lectureFields').disabled)return;
    if(remote===undefined){
      if(legacyRecord)window.academicPreferences.set(owner,'ai',cloudFields(prefs),true);
      return;
    }
    if(!remote||typeof remote!=='object')return;
    const next=cloudFields(remote);
    if(JSON.stringify(next)===JSON.stringify(cloudFields(prefs)))return;
    // Never reuse an authorized key after a different device changes the endpoint.
    if(next.base!==base())delete keys.custom;
    enabled=false;
    prefs=next;
    apply();
  }
  function persist(){
    if(ownerId&&window.academicPreferences){
      legacyRecord=false;
      return window.academicPreferences.set(ownerId,'ai',cloudFields(prefs));
    }
    try{window.workbenchMemory.setItem(storage,JSON.stringify(prefs));return true;}catch{return false;}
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
          local?'':by('secret-'+id).value.trim()||draftKey(id),token.signal,draftBase());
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
    ownerId=id;
    hosted.clear();vaultReady=false;
    by('vaultNotice').textContent=id&&window.academicVault?'正在读取云端密钥状态…':'';
    const stamp=++generation;
    refreshVault();
    if(id&&window.academicVault)window.academicVault(id,{action:'list'}).then(result=>{
      if(stamp!==generation||ownerId!==id)return;
      hosted=new Set(result.providers);vaultReady=true;
      by('vaultNotice').textContent='';
      refreshVault();
      if(!by('lectureKey').value&&key(by('lectureProvider').value))by('lectureKey').placeholder='已配置，留空使用';
    }).catch(()=>{if(stamp===generation)by('vaultNotice').textContent='无法读取云端密钥状态，请刷新后再试。本次密钥仍可使用。';});
    storage='scholar-prefs-v1:'+(id||'guest');
    try{prefs=JSON.parse(window.workbenchMemory.getItem(storage))||{};}catch{prefs={};}
    legacyRecord=!!id&&!!(prefs.paper||prefs.title||prefs.models);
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
    refreshVault();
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
        vaultControls(id);
      }
      if(id==='custom')modelPicker();
      addProbe(id,label);
    }
    for(const o of by('trackerAI').options)by('aiTitles').add(new Option(o.text,o.value));
    document.querySelectorAll('[data-ai-open]').forEach(b=>b.onclick=()=>open());
    by('aiTitles').onchange=permission;
    by('aiClose').onclick=()=>dialog.close();
    dialog.onclose=()=>{
      if(dialog.open)return;
      resetProbes.forEach(reset=>reset());
      dialog.querySelectorAll('input[type=password]').forEach(el=>el.value='');
    };
    by('aiClear').onclick=()=>{wipe();apply();open();by('aiNotice').textContent='已清除本次密钥并暂停自动翻译，云端密钥保留。';};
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
          if(title==='custom'&&by('aiAgree').checked)ai.validateCustom(draftBase(),models.custom,next.custom||remote('custom',draftBase()));
        }
      }catch(err){by('aiNotice').textContent=err.message;return;}
      if(title!=='custom'&&ids.includes(title)&&by('aiAgree').checked&&!next[title]&&!remote(title,draftBase())){
        by('aiNotice').textContent='请填写 '+ai.providers[title][0]+' 的密钥。';return;
      }
      prefs={base:draftBase(),models,title,paper:by('aiPaper').value};
      enabled=ids.includes(title)&&by('aiAgree').checked;
      keys=next;
      if(!persist())alert('设置尚未保存，请检查登录状态和浏览器存储权限。');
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
  return {init,account,model,key,base,restoreCloud,select,translate,restorePaper};
})();
