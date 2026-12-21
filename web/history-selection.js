window.historySelection = function(type, current, old, normalize, folders) {
  const {fields,compare} = window.historyDiff;
  const before = fields(type,current,normalize,folders);
  const after = fields(type,old,normalize,folders);
  const keys = {'标题':'title','样式':'style','分类':'category','标签':'tags','文件夹':'folderId',
    '变量名称':'name','变量定义':'definition','备注':'notes','提示词':'body','正文':type==='note'?'markdown':'content'};
  const groupKeys = {'研究角色':'role','衡量方式':'measures','数据来源':'source','工具变量':'instrumentVariables','参考文献':'papers'};
  const variables = type==='variable';
  const left = variables ? normalize(current) : [];
  const right = variables ? normalize(old) : [];
  const rows = [];
  const textKey = type==='prompt'?'提示词':'正文';
  const a = before.get(textKey)||'', b = after.get(textKey)||'';
  before.delete(textKey);
  after.delete(textKey);
  const common = Math.min(left.length,right.length);
  for (const row of compare(before,after)) {
    const match = /^第 (\d+) 组 · (.+)$/.exec(row.name);
    if (!match) rows.push({...row,key:keys[row.name]});
    else if (+match[1]<=common) rows.push({...row,index:+match[1]-1,key:groupKeys[match[2]]});
  }
  for (let i=common;i<Math.max(left.length,right.length);i++) {
    const prefix = '第 '+(i+1)+' 组';
    const value = [...(left[i]?before:after)].filter(([k])=>k.startsWith(prefix+' · ')).map(([k,v])=>k.split(' · ')[1]+'　'+v).join('\n');
    rows.push({name:prefix+'（整组）',kind:left[i]?'删除':'新增',index:i,group:true,
      parts:[{value,removed:!!left[i],added:!!right[i]}]});
  }
  if (a!==b) {
    const parts = a.length+b.length<300000 && window.Diff?.diffLines(a,b,{timeout:80,maxEditLength:1200});
    const blocks = parts && parts.length<600 ? parts : [{removed:true,value:a},{added:true,value:b}];
    let pos=0, line=1;
    const deadline=Date.now()+80;
    function change(from,to) {
      const ms=deadline-Date.now();
      const fine=ms>0 && from.length+to.length<40000 && window.Diff?.diffChars(from,to,{timeout:ms,maxEditLength:500});
      rows.push({name:textKey+' · 第 '+line+' 行起',kind:!from?'新增':!to?'删除':'修改',
        start:pos,end:pos+from.length,to,parts:fine || [{removed:true,value:from},{added:true,value:to}]});
      pos+=from.length;
      line+=from.split('\n').length-1;
    }
    for(let i=0;i<blocks.length;i++) {
      const part=blocks[i];
      if(!part.added&&!part.removed) { pos+=part.value.length; line+=part.value.split('\n').length-1; continue; }
      const from=part.removed?part.value:'';
      const to=part.added?part.value:blocks[i+1]?.added?blocks[++i].value:'';
      const x=from.split(/(?<=\n)/), y=to.split(/(?<=\n)/);
      if(x.length===y.length && x.length>1 && rows.length+x.length<300) x.forEach((s,j)=>change(s,y[j]));
      else change(from,to);
    }
  }
  function merge() {
    const result={...current};
    delete result.versions;
    const groups=left.map(e=>({...e}));
    let content=a;
    for(const row of rows.slice().reverse()) {
      if(!row.checked) continue;
      if(row.start!==undefined) content=content.slice(0,row.start)+row.to+content.slice(row.end);
      else if(row.group) {
        if(left[row.index]) groups.splice(row.index,1);
        else groups[row.index]={...right[row.index]};
      } else if(row.index!==undefined) {
        const group=groups[row.index], source=right[row.index];
        group[row.key]=source[row.key];
        if(row.key==='papers') group.paperReferenceIds=source.paperReferenceIds;
      } else result[row.key]=old[row.key];
    }
    if(variables) {
      result.measureReferences=groups.filter(Boolean);
      for(const g of result.measureReferences) {
        g.measure=g.measures[0]; g.instrumentVariable=g.instrumentVariables[0]; g.paper=g.papers[0];
      }
      const first=result.measureReferences[0];
      for(const k of ['role','source','measure','paper']) result[k]=first[k];
    } else result[keys[textKey]]=content;
    return result;
  }
  const signature = value => JSON.stringify([...fields(type,value,normalize,folders)]);
  const original = signature(current);
  return {rows,merge,matches:value=>!!value && original===signature(value)};
};
