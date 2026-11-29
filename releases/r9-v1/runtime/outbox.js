import {OUTBOX_DB} from './config.js';
const req=r=>new Promise((res,rej)=>{r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});
export async function openOutbox(indexedDB=globalThis.indexedDB,databaseName=OUTBOX_DB){
 const db=await new Promise((res,rej)=>{const r=indexedDB.open(databaseName,1);r.onupgradeneeded=()=>{r.result.createObjectStore('events',{keyPath:'eventId'});r.result.createObjectStore('sessions',{keyPath:'id'});};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);r.onblocked=()=>rej(Error('OUTBOX_BLOCKED'));});db.onversionchange=()=>db.close();
 async function tx(store,mode,work){const t=db.transaction(store,mode),done=new Promise((res,rej)=>{t.oncomplete=res;t.onabort=()=>rej(t.error??Error('OUTBOX_ABORT'));});done.catch(()=>{});try{const value=await work(t.objectStore(store));await done;return value;}catch(e){try{t.abort();}catch{}await done.catch(()=>{});throw e;}}
 return{putEvent:e=>tx('events','readwrite',s=>req(s.put(e))),events:()=>tx('events','readonly',s=>req(s.getAll())),putSession:s=>tx('sessions','readwrite',o=>req(o.put(s))),sessions:()=>tx('sessions','readonly',s=>req(s.getAll())),close:()=>db.close()};
}
