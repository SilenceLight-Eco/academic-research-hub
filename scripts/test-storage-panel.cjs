const test=require('node:test'), assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs');
function setup(rows) {
  const nodes = {};
  function element() {
    return {children:[], append(n){this.children.push(n)}, replaceChildren(){this.children=[]}};
  }
  const context={window:{},Blob,confirm:()=>true,document:{getElementById:id=>nodes[id]??=element(),createElement:element}};
  vm.runInNewContext(fs.readFileSync('web/storage-panel.js','utf8'),context);
  const client={from(){return {select(){return this},eq(k,v){assert.equal(k,'user_id');assert.equal(v,'a');return this},order(){return this},range(i,j){return {data:rows.slice(i,j+1)}}}}};
  let removed=0;
  const drafts={list:async()=>({records:[{key:'note:x',bytes:9,path:'x',updatedAt:1,payload:{name:'test'}}]}),remove:async()=>{removed++}};
  const panel=context.window.createStoragePanel(client,drafts,()=>({todos:[]}));
  const all=n=>[n,...n.children.flatMap(all)];
  return {panel,buttons:()=>all(nodes.storageBody).filter(n=>n.textContent==='删除草稿'),removed:()=>removed};
}
test('counts every attachment page and separates replication files',async()=>{
  const {panel}=setup([...Array(500).fill({context_id:'p',context_kind:'paper',file_size:2}),{context_id:'replication_1_code',context_kind:'project',file_size:3}]);
  const result=await panel.totals('a');
  assert.equal(result.total,1003);
  assert.equal(result.groups.get('论文复现').bytes,3);
});
test('protects editing drafts, ignores stale buttons and deletes one confirmed draft',async()=>{
  const h=setup([]);
  let owner='a';
  await h.panel.show(owner,()=>owner,{'note:x':{dirty:true}});
  assert.equal(h.buttons().length,0);
  await h.panel.show(owner,()=>owner,{});
  owner='b';
  await h.buttons()[0].onclick();
  assert.equal(h.removed(),0);
  owner='a';
  await h.panel.show(owner,()=>owner,{});
  await h.buttons()[0].onclick();
  assert.equal(h.removed(),1);
});
