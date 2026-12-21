// A session belongs to one authenticated user. No persistent browser writes.
window.createTitleSync=function(owner,rpc,onResult,onStatus){
  const pending=new Map(),checked=new Map();
  let chain=Promise.resolve(),closed=false,readBlockedUntil=0;
  function serial(fn){
    const job=chain.then(()=>{if(!closed)return fn();});
    chain=job.catch(()=>{});
    return job;
  }
  function report(){
    if(!closed)onStatus(pending.size);
  }
  async function request(titles,rows=[],replace=false){
    if(closed)return [];
    const result=await rpc(owner,titles,rows,replace);
    if(closed)return [];
    for(const row of result){
      if(!pending.has(row.title))onResult(row.title,row.translation);
    }
    return result;
  }
  function flush(){
    return serial(async()=>{
      for(const replace of [true,false]){
        const rows=[...pending.values()].filter(x=>x.replace===replace);
        for(let i=0;i<rows.length&&!closed;i+=100){
          const batch=rows.slice(i,i+100);
          const saved=await request(batch.map(x=>x.title),batch.map(({title,translation})=>({title,translation})),replace);
          for(const row of saved){
            if(batch.includes(pending.get(row.title))){
              pending.delete(row.title);
              onResult(row.title,row.translation);
            }
          }
        }
      }
    }).finally(report);
  }
  return {
    close(){closed=true;pending.clear();checked.clear();},
    dirty:()=>pending.size>0,
    retry(){readBlockedUntil=0;return flush();},
    save(title,translation,replace){
      pending.set(title,{title,translation,replace:!!replace});
      return flush();
    },
    async lookup(title,queued){
      // Collect the rest of the visible page before making a single request.
      await Promise.resolve();
      if(closed||pending.has(title)||checked.get(title)>Date.now())return;
      const titles=[...new Set([title,...queued()])].filter(x=>!pending.has(x)&&!(checked.get(x)>Date.now())).slice(0,100);
      if(!titles.length)return;
      try{
        if(readBlockedUntil>Date.now())throw Error();
        await request(titles);
        for(const name of titles)checked.set(name,Date.now()+60000);
      }catch{
        readBlockedUntil=Date.now()+5000;
        throw Error('未能读取云端译文，已暂停自动翻译，请重试');
      }
    },
    async importRows(rows){
      return serial(async()=>{
        let total=0;
        for(let i=0;i<rows.length&&!closed;i+=100){
          const batch=rows.slice(i,i+100);
          const result=await request(batch.map(x=>x.title),batch,false);
          total+=result.length;
        }
        return total;
      });
    }
  };
};
