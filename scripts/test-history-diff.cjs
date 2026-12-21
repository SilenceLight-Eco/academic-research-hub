const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm');
const window={Diff:require('../web/vendor/diff-9.0.0.min.js')};
function node(){return {children:[],append(child){this.children.push(child)},replaceChildren(){this.children=[]}}}
vm.runInNewContext(fs.readFileSync('web/history-diff.js','utf8'),{window,document:{createElement:node}});
const {compare,fields,render}=window.historyDiff;
for(const [type,old,next] of [
  ['note',{markdown:'前文\n\n后文'},{markdown:'前文\n后文'}],
  ['knowledge',{content:'论文样本期2010年'},{content:'论文样本期2012年'}],
  ['prompt',{tags:'金融'},{tags:'金融、管理'}],
  ['knowledge',{content:'a'.repeat(110000)},{content:'b'}]
]){
  test(type+' preserves both sides of edits '+JSON.stringify(old).length,()=>{
    const a=fields(type,old,null,[]),b=fields(type,next,null,[]);
    const [change]=compare(a,b);
    assert.equal(change.parts.filter(p=>!p.added).map(p=>p.value).join(''),a.get(change.name));
    assert.equal(change.parts.filter(p=>!p.removed).map(p=>p.value).join(''),b.get(change.name));
    assert.equal(compare(a,a).length,0);
  });
}
test('only changed variable reference appears, preview never inserts HTML',()=>{
  const a={role:['控制变量'],papers:['甲'],measures:['x'],instrumentVariables:[]};
  const b={...a,papers:['<img src=x>']};
  const root=node();
  render(root,'variable',[a],[b],v=>v,[]);
  assert.equal(root.children.length,2);
  assert.match(root.children[1].children[0].textContent,/参考文献/);
  assert.equal(root.children[1].children[1].children.find(el=>el.textContent.includes('img')).textContent,'<img src=x>');
  assert.equal(a.papers[0],'甲');
});
test('version selection uses pending edits, allows original mode, and keeps recorded ordering',()=>{
  const source=fs.readFileSync('web/app.js','utf8');
  const nodes={},history={type:'note',id:'n',compare:true,versions:[{markdown:'one'},{markdown:'two'}]};
  const c={activeVersionHistory:history,window,autoSaveSlots:{'note:n':{dirty:true,payload:{markdown:'draft'}}},
    state:{},versionHistoryItem:()=>({markdown:'saved'}),normalizedVariableMeasureReferences(){},formatVersionTimestamp(){},
    $$:()=>[],$:id=>nodes[id]??={...node(),setAttribute(){},parentElement:{}}};
  vm.runInNewContext(source.slice(source.indexOf('  function showHistoryChanges'),source.indexOf('  function closeVersionHistory')),c);
  c.renderVersionHistory(0);
  assert.equal(nodes['#historyChanges'].children[1].children[1].children.filter(x=>x.textContent==='draft').length,1);
  c.showHistoryChanges(false);
  c.renderVersionHistory(1);
  assert.equal(nodes['#versionHistoryContent'].textContent,'two');
  assert.equal(nodes['#historyChanges'].hidden,true);
});
