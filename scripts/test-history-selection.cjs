const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'),vm=require('node:vm');
const window={Diff:require('../web/vendor/diff-9.0.0.min.js')};
for(const file of ['history-diff','history-selection']) vm.runInNewContext(fs.readFileSync('web/'+file+'.js','utf8'),{window});
const plan=window.historySelection;
for(const [type,key] of [['knowledge','content'],['note','markdown'],['prompt','body']]){
  test(type+' restores disjoint lines, retains blank lines and current title',()=>{
    const current={title:'新标题',[key]:'甲\n乙\n\n丙\n\n'};
    const old={title:'旧标题',[key]:'A\nB\n\nC\n\n'};
    const p=plan(type,current,old,null,[]);
    const edits=p.rows.filter(r=>r.start!==undefined);
    edits[0].checked=edits[2].checked=true;
    assert.equal(p.merge()[key],'A\n乙\n\nC\n\n');
    assert.equal(p.merge().title,'新标题');
    p.rows.forEach(r=>r.checked=true);
    assert.equal(p.merge()[key],old[key]);
    assert.equal(current[key],'甲\n乙\n\n丙\n\n');
  });
}
test('variable preserves unrelated properties and copies reference IDs with papers',()=>{
  const g={role:['控制变量'],source:'new',measures:['x'],instrumentVariables:['z'],papers:['a'],paperReferenceIds:['1']};
  const h={...g,source:'old',papers:['b'],paperReferenceIds:['2']};
  const p=plan('variable',{name:'new',measureReferences:[g]},{name:'old',measureReferences:[h,h]},x=>x.measureReferences,[]);
  p.rows.find(r=>r.key==='papers').checked=true;
  const m=p.merge();
  assert.equal(m.name,'new');
  assert.equal(m.paper,'b');
  assert.equal(m.source,'new');
  assert.equal(m.measureReferences[0].paperReferenceIds[0],'2');
  assert.equal(m.measureReferences.length,1);
  p.rows.find(r=>r.group).checked=true;
  assert.equal(p.merge().measureReferences.length,2);
});
test('all text edits reconstruct the requested version including insertions and removals',()=>{
  for(const a of ['','a','a\n','a\n\nb','b\na\n','文\r\n本','a'.repeat(310000)])for(const b of ['','a\n\nb','c\na\nb','a\n','b','文\n本']){
    const p=plan('note',{markdown:a},{markdown:b},null,[]);
    assert.equal(p.merge().markdown,a);
    p.rows.forEach(r=>r.checked=true);
    assert.equal(p.merge().markdown,b);
  }
});
