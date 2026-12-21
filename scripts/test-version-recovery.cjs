const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), vm = require('node:vm');
const api = fs.readFileSync('web/static-api.js','utf8');
const app = fs.readFileSync('web/app.js','utf8');
const archive = vm.runInNewContext('('+api.slice(api.indexOf('function archiveVersion('),api.indexOf('function currentPayload()')).trim()+')');
test('nested variable changes are independent, identical edits skipped, latest ten retained',()=>{
  const item={measureReferences:[{measures:['a'],papers:['x']}]};
  const save=()=>archive(item,['measureReferences'],{measureReferences:[{measures:['b']}]},true);
  save();
  item.measureReferences[0].papers[0]='y';
  assert.equal(item.versions[0].measureReferences[0].papers[0],'x');
  archive(item,['measureReferences'],structuredClone(item),true);
  assert.equal(item.versions.length,1);
  for(let i=0;i<15;i++){item.measureReferences[0].papers[0]=String(i);save();}
  assert.equal(item.versions.length,10);
  assert.equal(item.versions[9].measureReferences[0].papers[0],'5');
});
test('rapid restore keeps current text even within one minute and preserves empty values',()=>{
  const item={updated:new Date().toISOString(),markdown:'',versions:[{savedAt:new Date().toISOString()}]};
  archive(item,['markdown'],{markdown:'old'},true);
  assert.equal(item.versions[0].markdown,'');
});
test('variable restore waits for pending changes, stops on failed save or switched account',async()=>{
  for(const mode of ['failed','switch','ok']){
    const calls=[];
    const c={account:{id:'a'},activeVersionHistory:{type:'variable',id:2,selected:{name:'earlier',measureReferences:[{papers:['ref']}] }},
      versionHistoryItem:()=>({id:2}),confirm:()=>true,$:()=>({}),toast(){},normalizedVariableMeasureReferences:v=>v.measureReferences,
      flushAutoSaveKey:async key=>{assert.equal(key,'variable:2');if(mode==='switch') c.account.id='b';if(mode==='failed')throw Error();},
      api:async (path,opt)=>{calls.push([path,JSON.parse(opt.body)]);return {ok:true,variableLibrary:{items:[]}}},
      state:{},renderVariableLibrary(){},closeVersionHistory(){}};
    vm.runInNewContext(app.slice(app.indexOf('function restoreSelectedVersion()'),app.indexOf('// ===== 提示词库：模板变量'))+'\nrestoreSelectedVersion()',c);
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(calls.length,mode==='ok'?1:0);
    if(calls.length){
      assert.equal(calls[0][0],'/api/variable-library');
      assert.equal(calls[0][1].restoreVersion,true);
      assert.equal(calls[0][1].measureReferences[0].papers[0],'ref');
    }
  }
});
