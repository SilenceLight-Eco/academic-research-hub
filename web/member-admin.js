window.createMemberAdmin = function(client) {
  const by = id => document.getElementById(id);
  const dialog=by('memberDialog'), body=by('memberBody'), status=by('memberStatus');
  let owner=null, generation=0, timer, loading=false;
  function add(parent,tag,text) {
    const el=document.createElement(tag);
    el.textContent=text;
    parent.append(el);
    return el;
  }
  const date = value => value ? new Date(value).toLocaleString('zh-CN',{hour12:false}) : '暂无';
  const mb = n => (n/1048576).toFixed(2)+' MB';
  function draw(data) {
    body.replaceChildren();
    const members=data.members||[], requests=data.requests||[];
    const since=days=>members.filter(m=>m.seen && Date.parse(data.time)-Date.parse(m.seen)<days*86400000).length;
    const stats=add(body,'div','');
    stats.className='member-stats';
    for (const [name,n] of [['注册账号',members.length],['近 24 小时',since(1)],['近 7 天',since(7)],['近 30 天',since(30)]]) {
      const cell=add(stats,'div',name);
      add(cell,'strong',String(n));
    }
    add(body,'p','活跃按新版工作台在前台使用的账号去重统计，从功能上线起记录。');
    const pending=requests.filter(r=>r.state==='pending');
    add(body,'h3','注册申请 · '+pending.length+' 条待审');
    if (!pending.length) add(body,'p','暂无待审批的邮箱');
    const earlier=add(body,'details','');
    add(earlier,'summary','已处理但尚未注册 · '+(requests.length-pending.length));
    for (const r of requests) {
      const line=add(r.state==='pending'?body:earlier,'div','');
      line.className='member-line';
      const info=add(line,'div',r.email);
      add(info,'small',({pending:'待审批',approved:'已同意',rejected:'已拒绝'})[r.state]+' · '+date(r.decided||r.requested));
      for(const [key,label] of [['approved','同意'],['rejected',r.state==='approved'?'撤销批准':'拒绝']]){
        if(key===r.state)continue;
        const btn=add(line,'button',label);
        btn.onclick=()=>{ if(!loading && confirm(label+' '+r.email+' 的注册申请？')) load({p_email:r.email,p_state:key}); };
      }
    }
    body.append(earlier);
    add(body,'p','审批后请通知对方用同一邮箱继续注册。此处不会发送通知邮件。');
    add(body,'h3','项目用量');
    add(body,'p','数据库 '+mb(data.db)+' · 文件 '+mb(data.files));
    add(body,'p','按免费版 500 MB 数据库、1 GB 文件估算，分别剩余 '+mb(Math.max(0,500*1048576-data.db))+' 和 '+mb(Math.max(0,1073741824-data.files))+'。文件只计算当前项目的 Supabase Storage，组织共享额度以后台为准。');
    add(body,'h3','账号明细');
    for(const m of members) {
      const row=add(body,'details','');
      add(row,'summary',m.email+' · '+(m.verified?'已验证':'未验证'));
      add(row,'p','注册时间　'+date(m.created)+'\n最近登录　'+date(m.login)+'\n最近使用　'+date(m.seen)+'\n工作区 JSON 约 '+mb(m.workspace)+' · 私有目录文件 '+mb(m.bytes));
    }
  }
  async function load(params={}) {
    if(loading || !owner)return;
    const stamp=generation;
    loading=true;
    body.inert=true;
    status.textContent='正在读取…';
    try {
      const {data,error}=await client.rpc('hub_manage',params);
      if(stamp!==generation)return;
      if(error||!data)throw Error();
      draw(data);
      status.textContent='已更新 · '+date(data.time);
    } catch {
      if(stamp===generation){body.replaceChildren();status.textContent='未能确认结果，请刷新核对或重新登录。';}
    } finally { if(stamp===generation){loading=false;body.inert=false;} }
  }
  by('memberRefresh').onclick=()=>load();
  by('memberClose').onclick=()=>dialog.close();
  by('memberOpen').onclick=()=>{by('accountMenu').hidden=true;dialog.showModal();load();};
  dialog.onclose=()=>body.replaceChildren();
  async function visit(){
    if(!owner||document.hidden)return;
    const stamp=generation;
    try {
      const {data,error}=await client.rpc('hub_visit');
      if(stamp===generation)by('memberOpen').hidden=!!error || data!==true;
    } catch {}
  }
  document.addEventListener('visibilitychange',visit);
  return {
    account(id) {
      if(owner===id)return;
      generation++;owner=id;loading=false;
      clearInterval(timer);
      by('memberOpen').hidden=true;
      dialog.close();body.replaceChildren();
      if(id){visit();timer=setInterval(visit,600000);}
    },
    async apply(email) {
      const {data,error}=await client.rpc('hub_apply',{p_email:email});
      if(error||typeof data!=='boolean')throw Error('申请服务暂不可用，请检查邮箱或稍后重试。');
      return data;
    }
  };
};
