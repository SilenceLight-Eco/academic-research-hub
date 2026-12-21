(function () {
  'use strict';
  function fields(type, item, normalize, folders) {
    const result = new Map();
    const add = (name,value) => result.set(name, String(value ?? ''));
    if (type === 'variable') {
      add('变量名称', item.name);
      add('变量定义', item.definition);
      normalize(item).forEach((entry,i) => {
        const prefix = '第 ' + (i+1) + ' 组 · ';
        add(prefix+'研究角色',entry.role.join('、'));
        add(prefix+'衡量方式',entry.measures.join('\n'));
        add(prefix+'数据来源',entry.source);
        add(prefix+'工具变量',entry.instrumentVariables.join('\n'));
        add(prefix+'参考文献',entry.papers.join('\n'));
      });
      add('备注',item.notes);
    } else {
      add('标题',item.title);
      if (type === 'note') {
        add('样式',({paper:'雅纸',ink:'墨黑',mint:'薄荷'})[item.style] || item.style);
        add('正文',item.markdown);
      } else if (type === 'prompt') {
        add('分类',item.category);
        add('标签',item.tags);
        add('提示词',item.body);
      } else {
        const folder = folders.find(f => String(f.id) === String(item.folderId));
        add('文件夹',folder?.title || item.folderId || '未归档');
        add('正文',item.content);
      }
    }
    return result;
  }

  function compare(before, after) {
    const changes = [];
    const deadline = Date.now()+100;
    for (const name of new Set([...before.keys(), ...after.keys()])) {
      const a = before.get(name) || '', b = after.get(name) || '';
      if (a === b) continue;
      const remaining = deadline-Date.now();
      const parts = remaining>0 && a.length+b.length<100000 && window.Diff?.diffChars(a,b,{timeout:remaining,maxEditLength:1000});
      changes.push({name,kind:!a?'新增':!b?'删除':'修改',
        parts:parts && parts.length<800 ? parts : [{removed:true,value:a},{added:true,value:b}]});
    }
    return changes;
  }

  function render(root,type,current,version,normalize,folders,selection,onChange) {
    const changes = selection ? selection.rows : compare(fields(type,current,normalize,folders),fields(type,version,normalize,folders));
    root.replaceChildren();
    function append(parent,tag,text) {
      const element = document.createElement(tag);
      element.textContent = text;
      parent.append(element);
      return element;
    }
    if (!changes.length) { root.textContent='所选版本与当前内容一致'; return; }
    const summary = append(root,'p','恢复后将变更 '+changes.length+' 项　');
    append(summary,'del','删除');
    append(summary,'ins','新增');
    if (selection) append(root,'p','勾选后只恢复所选内容。未勾选时可恢复整个版本。');
    for (const change of changes) {
      const block = append(root,'section','');
      const heading = selection ? append(block,'label','') : block;
      if (selection) {
        const box = append(heading,'input','');
        box.type = 'checkbox';
        box.checked = !!change.checked;
        box.onchange = () => { change.checked=box.checked; onChange(); };
      }
      append(heading,'strong',change.kind+' · '+change.name);
      const content = append(block,'div','');
      for (const part of change.parts) {
        if (!part.value) continue;
        const tag = part.removed?'del':part.added?'ins':'span';
        const value = tag!=='span' && !part.value.trim() ? part.value.replaceAll(' ','·').replaceAll('\n','↵\n').replaceAll('\t','⇥') : part.value;
        append(content,tag,value);
      }
    }
  }
  window.historyDiff = {fields,compare,render};
})();
