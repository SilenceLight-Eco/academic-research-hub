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
  function monitor(parent) {
    const panel=add(parent,'details','');
    add(panel,'summary','期刊更新监控 · 全部账号');
    const box=add(panel,'div','');
    const stamp=generation;
    let busy=false, loaded=false, filter='failed';
    const bj=value=>value?new Date(value).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}):'暂无';
    async function refresh(retry=false){
      if(busy || stamp!==generation || !panel.isConnected)return;
      busy=true;
      box.replaceChildren();
      add(box,'p',retry?'正在安排重试…':'正在读取更新记录…');
      try {
        const {data,error}=await client.rpc('hub_journal_monitor',{p_retry:retry});
        if(stamp!==generation || !panel.isConnected)return;
        if(error || !Array.isArray(data?.rows))throw Error();
        loaded=true;
        const rows=data.rows, ok=rows.filter(r=>r.state==='ok').length;
        const failed=rows.filter(r=>['error','timeout'].includes(r.state));
        const pending=rows.length-ok-failed.length;
        box.replaceChildren();
        add(box,'p',data.day+' 07:30 起至 '+bj(data.time)+'（北京时间）\n按启用的期刊订阅统计，同刊不同账号分别计数，不含关键词。');
        const stats=add(box,'div','');
        stats.className='member-stats';
        for(const [label,value] of [['成功率',rows.length?(100*ok/rows.length).toFixed(1)+'%':'—'],['成功',ok],['失败',failed.length],['待完成',pending]]){
          add(add(stats,'div',label),'strong',String(value));
        }
        const actions=add(box,'div','');
        actions.style.cssText='display:flex;gap:8px;flex-wrap:wrap;align-items:center';
        const select=add(actions,'select','');
        select.setAttribute('aria-label','按更新状态筛选');
        for(const [key,label] of [['failed','失败'],['pending','待完成'],['ok','成功'],['all','全部 '+rows.length]]){
          add(select,'option',label).value=key;
        }
        select.value=filter;
        add(actions,'button','刷新结果').onclick=()=>refresh();
        const btn=add(actions,'button','重试失败任务（'+data.retryable+'）');
        btn.disabled=!data.retryable;
        btn.onclick=()=>{if(confirm('让调度器重新检查所有账号中符合条件的失败期刊？'))refresh(true);};
        if(data.queued)add(box,'p','已安排 '+data.queued+' 条重试，以下为提交前状态，稍后请刷新结果。');
        else if(failed.length)add(box,'p','最近 5 分钟已调度的任务受保护。未调度的订阅将由定时任务处理。');
        const list=add(box,'div','');
        function show(){
          filter=select.value;
          list.replaceChildren();
          const matches=rows.filter(r=>filter==='all'||(filter==='failed'?!!r.reason:filter==='pending'?['waiting','queued'].includes(r.state):r.state==='ok'));
          if(!matches.length)add(list,'p','该状态下暂无期刊');
          for(const r of matches){
            const line=add(list,'div','');
            line.className='member-line';
            const info=add(line,'div',r.title+' · '+r.issn);
            add(info,'small',(r.reason||({ok:'成功',queued:'已排队',waiting:'待完成'})[r.state])+' · 本轮调度 '+r.attempts+' 次\n最近检查 '+bj(r.checked)+'　最近成功 '+bj(r.success));
          }
        }
        select.onchange=show;
        show();
      }catch{
        box.replaceChildren();
        add(box,'p','未能确认监控结果，请重新读取。');
        add(box,'button','重新读取').onclick=()=>refresh();
      }finally{busy=false;}
    }
    panel.ontoggle=()=>{if(panel.open&&!loaded)refresh();};
  }
  function historyPanel(parent){
    const panel=add(parent,'details','');
    add(panel,'summary','期刊更新历史与趋势 · 近 7 天 / 30 天');
    const controls=add(panel,'div','');
    controls.className='journal-history-tools';
    const range=add(controls,'select','');
    range.setAttribute('aria-label','统计周期');
    for(const n of [7,30])add(range,'option','近 '+n+' 天').value=n;
    const reload=add(controls,'button','刷新历史');
    const box=add(panel,'div','');
    const stamp=generation;
    let report;
    const rate=r=>r.total?(100*r.ok/r.total).toFixed(1)+'%':'—';
    const volume=r=>!r.total?'—':r.incomplete?(r.added?'≥'+r.added:'未知'):String(r.added);
    function render(){
      if(!report)return;
      box.replaceChildren();
      const days=new Map();
      for(let i=0;i<Number(range.value);i++){
        const day=new Date(Date.parse(report.day+'T00:00:00Z')-86400000*i).toISOString().slice(0,10);
        days.set(day,{day,total:0,ok:0,added:0,incomplete:false,rows:[]});
      }
      const failures=new Map(), sum={total:0,ok:0,added:0,incomplete:false};
      for(const r of report.rows){
        const day=days.get(r.day);
        if(!day)continue;
        day.rows.push(r);
        for(const target of [day,sum]){
          target.total+=r.total;
          target.ok+=r.ok;
          target.added+=r.added;
          target.incomplete ||= r.incomplete;
        }
        if(r.errors){
          if(!failures.has(r.issn))failures.set(r.issn,{...r,days:0,count:0,unresolved:0});
          const f=failures.get(r.issn);
          f.days++;
          f.count+=r.errors;
          if(r.total>r.ok)f.unresolved++;
        }
      }
      const records=[...days.values()];
      const stats=add(box,'div','');
      stats.className='member-stats';
      for(const [label,n] of [['更新成功率',rate(sum)],['新增收录',volume(sum)],['有记录天数',records.filter(r=>r.total).length+' / '+range.value]]){
        add(add(stats,'div',label),'strong',n);
      }
      add(box,'p','每天北京时间 07:30 起算，含手动与自动检查，不含关键词。每条有日志的订阅每天计一次，任一次成功即计成功。新增按账号分别累计，缺失记录不计入成功率。');
      if(sum.incomplete)add(box,'p','部分日志缺少新增数，≥ 表示已知下限。');
      if(!sum.total){add(box,'p','所选期间暂无期刊更新记录。');return;}
      const frequent=[...failures.values()].filter(f=>f.days>=2).sort((a,b)=>b.days-a.days||b.count-a.count);
      const ranking=add(box,'details','');
      add(ranking,'summary','频繁失败期刊 · '+frequent.length+' 本（至少 2 天出现失败）');
      for(const f of frequent){
        add(ranking,'p',f.title+' · '+f.issn+'\n'+f.days+' 天共失败 '+f.count+' 次，其中 '+f.unresolved+' 天有订阅未成功');
      }
      if(!frequent.length)add(ranking,'p','暂无频繁失败的期刊。');
      add(box,'h3','每日趋势');
      add(box,'p','点击日期查看期刊明细。新增条形以所选期间的单日最高值为基准。');
      const max=Math.max(1,...records.map(r=>r.added));
      for(const day of records){
        if(!day.total){add(box,'p',day.day+'　暂无记录');continue;}
        const item=add(box,'details','');
        const summary=add(item,'summary','');
        const line=add(summary,'span','');
        line.className='journal-history-line';
        add(line,'span',day.day);
        for(const [label,pct] of [['成功 '+rate(day),day.ok/day.total],['新增 '+volume(day),day.added/max]]){
          const bar=add(line,'span',label);
          bar.style.setProperty('--share',pct*100+'%');
        }
        item.ontoggle=()=>{
          if(!item.open)return;
          item.ontoggle=null;
          add(item,'p','成功 '+day.ok+' / '+day.total+' 条订阅，未成功 '+(day.total-day.ok)+' 条');
          for(const r of day.rows.slice().sort((a,b)=>b.errors-a.errors||b.added-a.added)){
            const row=add(item,'div','');
            row.className='member-line';
            const title=add(row,'div',r.title+' · '+r.issn);
            add(title,'small','成功 '+r.ok+' / '+r.total+'　新增 '+volume(r)+'　失败尝试 '+r.errors+' 次');
          }
        };
      }
    }
    async function loadHistory(){
      if(reload.disabled||generation!==stamp)return;
      reload.disabled=true;
      report=null;
      box.replaceChildren();
      add(box,'p','正在读取历史…');
      try{
        const {data,error}=await client.rpc('hub_journal_history');
        if(generation!==stamp||!panel.isConnected)return;
        if(error||!Array.isArray(data?.rows))throw Error();
        report=data;
        render();
      }catch{
        box.replaceChildren();
        add(box,'p','读取失败，请点击「刷新历史」重试。');
      }finally{reload.disabled=false;}
    }
    range.onchange=render;
    reload.onclick=loadHistory;
    panel.ontoggle=()=>{if(panel.open&&!report)loadHistory();};
  }
  function backfillPanel(parent){
    const panel=add(parent,'details','');
    add(panel,'summary','近 7 天漏抓检测与自动补抓');
    const refresh=add(panel,'button','刷新补抓结果');
    const box=add(panel,'div','');
    const stamp=generation;
    let loaded=false;
    async function read(){
      if(stamp!==generation||refresh.disabled)return;
      refresh.disabled=true;
      box.replaceChildren();
      add(box,'p','正在读取补抓记录…');
      try{
        const {data,error}=await client.rpc('hub_journal_backfill');
        if(stamp!==generation||!panel.isConnected)return;
        if(error||!Array.isArray(data?.rows))throw Error();
        const rows=data.rows;
        loaded=true;
        box.replaceChildren();
        add(box,'p',data.day+' 09:00 起（北京时间） · 按订阅统计本轮结果\n核对含当天在内近 7 天的 Crossref 登记和在线发表记录。仅限有效 ISSN 格式的期刊及 NBER 工作论文。');
        const stats=add(box,'div','');
        stats.className='member-stats';
        const sum=k=>rows.reduce((n,r)=>n+r[k],0);
        const count=state=>rows.filter(r=>r.state===state).length;
        for(const [label,n] of [['已完成',count('ok')+' / '+rows.length],['实际补入',sum('added')],['待重试',count('retry')],['未完成重试',count('failed')]]){
          add(add(stats,'div',label),'strong',String(n));
        }
        add(box,'p','同一论文进入不同账号分别计数。已读历史拦截 '+sum('blocked')+' 次。补入条目也可能是常规检查后刚上线的文章。');
        const all=add(box,'details','');
        add(all,'summary','已完成且无新增 · '+rows.filter(r=>r.state==='ok'&&!r.added).length);
        for(const r of rows){
          const line=add(r.state==='ok'&&!r.added?all:box,'div','');
          line.className='member-line';
          const info=add(line,'div',r.title+' · '+r.issn);
          add(info,'small',({pending:r.tries?'检查中':'等待调度',ok:'已完成',retry:'等待重试',failed:'本轮重试已用尽'})[r.state]+'　补入 '+r.added+' 条　调度 '+r.tries+' 次');
        }
        box.append(all);
      }catch{
        box.replaceChildren();
        add(box,'p','补抓记录暂不可用，请稍后刷新。');
      }finally{refresh.disabled=false;}
    }
    refresh.onclick=read;
    panel.ontoggle=()=>{if(panel.open&&!loaded)read();};
  }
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
    monitor(body);
    historyPanel(body);
    backfillPanel(body);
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
