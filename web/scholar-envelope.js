// Only the encrypted envelope travels with workspace preferences.
window.scholarEnvelope = async function(owner,passphrase,secret,stored) {
  const encode = bytes => btoa(String.fromCharCode(...bytes));
  const decode = str => Uint8Array.from(atob(str),c=>c.charCodeAt(0));
  const utf = new TextEncoder();
  const seal = !!secret;
  if (!owner || !passphrase || (!seal && stored?.version!==1)) throw Error();
  const salt = seal ? crypto.getRandomValues(new Uint8Array(16)) : decode(stored.salt);
  const iv = seal ? crypto.getRandomValues(new Uint8Array(12)) : decode(stored.iv);
  const base = await crypto.subtle.importKey('raw',utf.encode(passphrase),'PBKDF2',false,['deriveKey']);
  const key = await crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:600000,hash:'SHA-256'},base,
    {name:'AES-GCM',length:256},false,['encrypt','decrypt']);
  const params = {name:'AES-GCM',iv,additionalData:utf.encode('EasyScholar:'+owner)};
  if (!seal) return new TextDecoder().decode(await crypto.subtle.decrypt(params,key,decode(stored.data)));
  const encrypted = await crypto.subtle.encrypt(params,key,utf.encode(secret));
  return {version:1,salt:encode(salt),iv:encode(iv),data:encode(new Uint8Array(encrypted))};
};
