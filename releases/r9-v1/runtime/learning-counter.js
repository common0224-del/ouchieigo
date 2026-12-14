import {pageSaves} from './save-state.js';

// Queue only local answer operations. Re-read the shared map inside the lock,
// including after a failed write. Never publish an old tab's entire snapshot.
function exclusive(name,write){
 // WebKit may still see an old localStorage cache after acquiring a Web Lock.
 // Serialize per key and retain a committed high-water map for monotone counters.
 return new Promise((resolve,reject)=>{
  const open=indexedDB.open(name,1);
  open.onupgradeneeded=()=>open.result.createObjectStore('mutex');
  open.onerror=()=>reject(open.error);
  open.onsuccess=()=>{
   const db=open.result;
   try{
    const tx=db.transaction('mutex','readwrite'),store=tx.objectStore('mutex');
    tx.onabort=()=>reject(tx.error);
    tx.oncomplete=()=>resolve();
    const request=store.get(0);
    request.onsuccess=()=>{
     try{
      const next=write(request.result);
      if(next)store.put(next,0);
     }catch(e){reject(e);tx.abort()}
    };
   }catch(e){reject(e)}finally{db.close()}
  };
 });
}
export function learningCounter(key,storage,prefix){
 const value={},ops=[];
 let busy=false,error=null;
 const read=()=>{
  const raw=storage.getItem(key),data=raw===null?{}:JSON.parse(raw);
  if(!data||typeof data!=='object'||Array.isArray(data))throw Error('INVALID_SAVED_RECORD');
  return data;
 };
 function sync(previous){
  const data=read();
  const count=x=>Number(x?.count??x??0);
  for(const [id,entry] of Object.entries(previous||{})){
   if(count(entry)>count(data[id]))data[id]=entry;
  }
  for(const op of ops)op(data);
  for(const k of Object.keys(value))delete value[k];
  Object.assign(value,data);
 }
 try{sync()}catch(e){error=e}
 const record={key,value,label:'学習記録',get pending(){return !!error||ops.length>0},
  update(op){ops.push(op);op(value);return record.flush()},
  flush(){
   if(busy)return false;
   busy=true;
   exclusive(prefix+key,previous=>{
    sync(previous);
    if(ops.length){
     const text=JSON.stringify(value);
     storage.setItem(key,text);
     ops.length=0;
     if(storage.getItem(key)!==text)throw Error('SAVE_NOT_CONFIRMED');
    }
    error=null;
    return value;
   }).catch(e=>{error=e}).finally(()=>{
    busy=false;
    if(!error&&ops.length)record.flush();
    else pageSaves.changed();
   });
   return false;
  }
 };
 pageSaves.register(record);
 const refresh=()=>{if(!busy&&!record.pending)try{sync()}catch(e){error=e;pageSaves.changed()}};
 window.addEventListener('storage',e=>{if(e.key===prefix+key)refresh()});
 window.addEventListener('pageshow',refresh);
 return record;
}
