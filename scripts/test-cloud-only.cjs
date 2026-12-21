const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');

function page(parent) {
  const window = {};
  window.parent = parent || window;
  vm.runInNewContext(fs.readFileSync('web/cloud-memory.js','utf8'), {
    window,document:{currentScript:{hasAttribute:()=>!!parent}}
  });
  return window;
}

test('pipeline and parent share memory until logout or reload without browser storage',()=>{
  const main = page(), frame = page(main), key='research-hub-fields-v1';
  frame.workbenchMemory.setItem(key,'private');
  assert.equal(main.workbenchMemory.getItem(key),'private');
  assert.equal(page().workbenchMemory.getItem(key),null);
  main.workbenchMemory.reset();
  assert.equal(frame.workbenchMemory.getItem(key),null);
  frame.workbenchMemory.setItem(key,'late edit');
  assert.equal(main.workbenchMemory.getItem(key),null);
});

test('EasyScholar can be unlocked on another device only with matching account and passphrase',async()=>{
  function device(){
    const window={};
    vm.runInNewContext(fs.readFileSync('web/scholar-envelope.js','utf8'), {
      window,crypto:require('node:crypto').webcrypto,TextEncoder,TextDecoder,btoa,atob
    });
    return window.scholarEnvelope;
  }
  const key='fictional-api-value',pass='sample-password-only';
  const stored=await device()('a',pass,key);
  assert.ok(!JSON.stringify(stored).includes(key));
  assert.equal(await device()('a',pass,'',stored),key);
  await assert.rejects(device()('b',pass,'',stored));
  await assert.rejects(device()('a','incorrect','',stored));
});
