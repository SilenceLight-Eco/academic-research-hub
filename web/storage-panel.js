window.createStoragePanel = function(client, drafts, snapshot) {
  const labels = {knowledge:'知识库', project:'研究项目', reference:'文献与引用', paper:'论文管线',
    replication:'论文复现', variable:'变量库', note:'笔记', prompt:'提示词', 'peer-review':'审稿',
    'tracker-feed':'文献追踪', 'data-code':'数据与代码', 'study-progress':'学业进度','academic-record-draft':'学术履历'};
  const label = key => labels[key.split(':')[0]] || '其他';
  const size = n => n < 1024 ? n+' B' : n < 1048576 ? (n/1024).toFixed(1)+' KB' : (n/1048576).toFixed(2)+' MB';
  let version = 0;
  async function totals(owner) {
    const groups = new Map();
    let total = 0, count = 0;
    for (;;) {
      const {data,error} = await client.from('research_attachments').select('context_kind,context_id,file_size')
        .eq('user_id',owner).order('id').range(count,count+499);
      if (error) throw error;
      for (const row of data) {
        const name = row.context_id.startsWith('replication_') ? '论文复现' : label(row.context_kind);
        const group = groups.get(name) || {count:0,bytes:0};
        group.count++;
        group.bytes += Number(row.file_size);
        total += Number(row.file_size);
        groups.set(name,group);
        count++;
      }
      if (data.length < 500) return {total,count,groups};
    }
  }
  function reset() {
    version++;
    const panel = document.getElementById('storagePanel');
    panel.open = false;
    document.getElementById('storageBody').replaceChildren();
  }
  async function show(owner, current, slots) {
    const token = ++version;
    const valid = () => owner && current() === owner && token === version;
    const body = document.getElementById('storageBody');
    body.replaceChildren();
    if (!valid()) return;
    function add(parent,tag,text) {
      const node = document.createElement(tag);
      node.textContent = text;
      parent.append(node);
      return node;
    }
    const refresh = add(body,'button','刷新用量');
    refresh.type = 'button';
    refresh.className = 'auto-backup-run';
    refresh.onclick = () => { if(valid()) show(owner,current,slots); };
    const pending = Object.keys(slots).filter(key => slots[key].dirty);
    add(body,'p','待保存 '+pending.length+' 项 '+pending.map(label).join('、'));
    const payload = snapshot(owner);
    if (payload) {
      const bytes = value => new Blob([JSON.stringify(value)]).size;
      const section = add(body,'details','');
      add(section,'summary','工作台数据约 '+size(bytes(payload))+' · 查看明细');
      const names = {todos:'待办',journal:'日志',publications:'已发表论文',academicRecords:'学术履历',knowledgeBase:'知识库',
        noteStudio:'笔记',promptLibrary:'提示词',researchProjects:'研究项目',variableLibrary:'变量库',dataCodeLibrary:'数据与代码',
        references:'文献与引用',peerReviews:'审稿',replications:'论文复现',papers:'论文管线'};
      const grouped = new Map();
      for (const [key,value] of Object.entries(payload)) {
        const name = names[key] || '其他数据';
        grouped.set(name,(grouped.get(name)||0)+bytes(value));
      }
      for (const [name,n] of [...grouped].sort((a,b)=>b[1]-a[1])) add(section,'div',name+'　'+size(n));
      add(section,'p','按本页最近同步的工作台 JSON 估算，不含独立数据表。');
    }
    const files = add(body,'div','正在统计附件…');
    const list = add(body,'div','正在读取草稿…');
    await Promise.all([
      totals(owner).then(({total,count,groups}) => {
        if (!valid()) return;
        files.replaceChildren();
        add(files,'b','云端附件 · '+count+' 个 · '+size(total));
        for (const [name,g] of [...groups].sort((a,b)=>b[1].bytes-a[1].bytes))
          add(files,'div',name+'　'+g.count+' 个　'+size(g.bytes));
        add(files,'p','仅统计本账号登记的附件，不含正文、快照和外部链接。项目共享剩余容量无法从当前账号读取。');
      }).catch(()=>{ if(valid()) files.textContent='附件用量读取失败，请重试'; }),
      drafts.list(owner).then(({records,partial})=>{
        if (!valid()) return;
        list.replaceChildren();
        add(list,'b','云端草稿 · '+records.length+' 条 · '+size(records.reduce((n,r)=>n+r.bytes,0)));
        if (partial) add(list,'p','部分草稿读取失败，仅显示已读取的记录。');
        for (const r of records.sort((a,b)=>b.updatedAt-a.updatedAt)) {
          const line = add(list,'div','');
          const title = label(r.key)+' · '+new Date(r.updatedAt).toLocaleString('zh-CN');
          add(line,'div',title+' · '+size(r.bytes));
          const preview = Object.values(r.payload || {}).filter(v=>typeof v==='string').join(' · ').slice(0,120);
          add(line,'small',preview);
          const button = add(line,'button','删除草稿');
          button.type='button';
          button.className='auto-backup-run';
          const busy = () => slots[r.key]?.dirty || slots[r.key]?.inFlight;
          if (busy()) { button.disabled=true; button.textContent='编辑中，暂不可删除'; }
          button.onclick=async()=>{
            if (!valid() || busy() || !confirm('永久删除这条草稿？已保存的正文不受影响。\n'+title+'\n'+preview)) return;
            button.disabled=true;
            try {
              await drafts.remove(owner,r.path);
              if(valid()) show(owner,current,slots);
            } catch { if(valid()) { button.disabled=false; button.textContent='删除失败，重试'; } }
          };
        }
      }).catch(()=>{ if(valid()) list.textContent='云端草稿读取失败，请重试'; })
    ]);
  }
  return {show,reset,totals};
};
