const fs=require('node:fs'),vm=require('node:vm'),test=require('node:test'),assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'../web/android-client.js'),'utf8');
function harness(native=true){
  const sent=[],listeners={};let clicks=0,number=0;
  function Anchor(){} Anchor.prototype.click=function(){clicks++;};
  const urls={createObjectURL:()=> 'blob:test/'+(++number),revokeObjectURL:()=>{}};
  const bridge={postMessage:text=>sent.push(JSON.parse(text))};
  const c=vm.createContext({window:native?{AcademicAndroid:bridge}:{},Map,Blob,URL:urls,HTMLAnchorElement:Anchor,crypto,Uint8Array,btoa,Promise,JSON,Number,navigator:{},document:{addEventListener:(event,listener)=>listeners[event]=listener}});
  vm.runInContext(source,c);
  function anchor(blob){const a=new Anchor();a.href=urls.createObjectURL(blob);a.download='test.csv';a.hasAttribute=n=>n==='download';return a;}
  return{c,bridge,sent,listeners,anchor,urls,clicks:()=>clicks,reply:message=>bridge.onmessage({data:JSON.stringify(message)})};
}
test('ordinary browsers retain their original download implementation',()=>{const h=harness(false);h.anchor(new Blob(['test'])).click();assert.equal(h.clicks(),1);assert.equal(h.sent.length,0);assert.equal(Object.keys(h.listeners).length,0);});
test('detached download anchors retain a blob reference even after the object URL is revoked',async()=>{
  const h=harness(),blob=new Blob(['a,b\n1,2'],{type:'text/csv'}),a=h.anchor(blob);a.click();h.urls.revokeObjectURL(a.href);
  assert.equal(h.clicks(),0);assert.equal(h.sent[0].type,'save');assert.equal(h.sent[0].size,blob.size);
  h.reply({type:'pull',id:h.sent[0].id,offset:0});await new Promise(r=>setImmediate(r));
  assert.equal(Buffer.from(h.sent[1].data,'base64').toString(),'a,b\n1,2');
});
test('large exports stream 64 KiB at a time, only when native storage requests the next offset',async()=>{
  const h=harness(),data=Buffer.alloc(150000,97);h.anchor(new Blob([data])).click();const id=h.sent[0].id;
  assert.equal(h.sent.length,1);
  for(const offset of [0,65536,131072]){h.reply({type:'pull',id,offset});await new Promise(r=>setImmediate(r));}
  const chunks=h.sent.slice(1);assert.deepEqual(chunks.map(x=>x.offset),[0,65536,131072]);
  assert.ok(chunks.every(x=>Buffer.from(x.data,'base64').length<=65536));
  assert.deepEqual(Buffer.concat(chunks.map(x=>Buffer.from(x.data,'base64'))),data);
});
test('duplicate, out-of-order, missing and completed save requests cannot produce additional writes',async()=>{
  const h=harness();h.anchor(new Blob(['test'])).click();const id=h.sent[0].id;
  h.reply({type:'pull',id,offset:2});h.reply({type:'pull',id:'unknown',offset:0});assert.equal(h.sent.length,1);
  h.reply({type:'pull',id,offset:0});h.reply({type:'pull',id,offset:0});await new Promise(r=>setImmediate(r));assert.equal(h.sent.length,2);
  h.reply({type:'saved',id});h.reply({type:'pull',id,offset:0});assert.equal(h.sent.length,2);
});
test('cancelled or busy native requests release pending jobs without claiming success',()=>{
  for(const type of ['cancelled','busy']){const h=harness();h.anchor(new Blob(['test'])).click();const id=h.sent[0].id;h.reply({type,id});h.reply({type:'pull',id,offset:0});assert.equal(h.sent.length,1);}
});
test('connected anchors prevent browser download only for recognized local blobs',()=>{
  const h=harness(),a=h.anchor(new Blob(['test']));let prevented=0;
  h.listeners.click({target:{closest:()=>a},preventDefault(){prevented++;},stopImmediatePropagation(){}});assert.equal(prevented,1);assert.equal(h.sent[0].type,'save');
  h.listeners.click({target:{closest:()=>({href:'https://example.org/file.pdf'})},preventDefault(){prevented++;}});assert.equal(prevented,1);
});
