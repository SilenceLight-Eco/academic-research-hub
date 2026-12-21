window.createDraftStore = function(client) {
  async function bucket(owner) {
    if (!owner || (await client.auth.getSession()).data.session?.user?.id !== owner) throw Error('账号已切换');
    return client.storage.from('research-attachments');
  }
  function folder(owner) { return owner + '/workspace-drafts-v1'; }
  function check(result) {
    if (result.error) throw result.error;
    return result.data;
  }
  return {
    async put(owner, record) {
      const storage = await bucket(owner);
      const path = folder(owner) + '/' + crypto.randomUUID() + '.json';
      check(await storage.upload(path, new Blob([JSON.stringify({...record,owner})], {type:'application/json'})));
      return path;
    },
    async remove(owner, path) {
      if (!path || !path.startsWith(folder(owner) + '/') || !/^[a-f0-9-]{36}\.json$/.test(path.slice(folder(owner).length+1))) return;
      check(await (await bucket(owner)).remove([path]));
    },
    async list(owner) {
      const storage = await bucket(owner), records = [];
      let partial = false;
      for (let offset=0;;offset+=100) {
        const files = check(await storage.list(folder(owner), {limit:100,offset}));
        for (const file of files) {
          if (!/^[a-f0-9-]{36}\.json$/.test(file.name)) continue;
          const path = folder(owner)+'/'+file.name;
          try {
            const blob = check(await storage.download(path));
            const record = JSON.parse(await blob.text());
            if (record.owner === owner && typeof record.key === 'string' && Number.isFinite(record.updatedAt))
              records.push({...record,path,bytes:blob.size});
          } catch { partial = true; }
        }
        if (files.length < 100) break;
      }
      return {records,partial};
    }
  };
};
