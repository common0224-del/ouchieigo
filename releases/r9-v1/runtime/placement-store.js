import {createInitialState} from './../room/furniture.js';
import {canPlace} from './../room/placement.js';
import {STORAGE_KEY} from './../room/storage.js';
import {PLACEMENT_DB} from './config.js';
const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
const problem=code=>Object.assign(Error(code),{code});
export function initialRecords(){const state=createInitialState();const bed={...state.instances[0],placed:true,x:2,y:0,rotation:0};if(!canPlace(state,bed))throw problem('INVALID_STARTER_POSITION');state.instances[0]=bed;return{[STORAGE_KEY]:JSON.stringify(state)};}
export function validDocument(d){return Boolean(d&&d.id==='room'&&d.version===1&&Number.isSafeInteger(d.revision)&&d.revision>=1&&d.values&&typeof d.values==='object'&&!Array.isArray(d.values)&&typeof d.values[STORAGE_KEY]==='string'&&Object.entries(d.values).every(([k,v])=>k.length<100&&typeof v==='string'));}
export async function openPlacementStore({databaseName=PLACEMENT_DB,indexedDB=globalThis.indexedDB}={}){
 const db=await new Promise((resolve,reject)=>{if(!indexedDB)return reject(problem('INDEXEDDB_UNAVAILABLE'));const r=indexedDB.open(databaseName,1);r.onupgradeneeded=()=>r.result.createObjectStore('documents',{keyPath:'id'});r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(problem('PLACEMENT_BLOCKED'));});db.onversionchange=()=>db.close();
 async function transaction(mode,work){const tx=db.transaction('documents',mode),done=new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error??problem('PLACEMENT_ABORT'));tx.onerror=()=>{};});done.catch(()=>{});try{const result=await work(tx.objectStore('documents'));await done;return structuredClone(result);}catch(e){try{tx.abort();}catch{}await done.catch(()=>{});throw e;}}
 let initial;try{initial=await transaction('readwrite',async store=>{const current=await request(store.get('room'));if(current!==undefined){if(!validDocument(current))throw problem('PLACEMENT_CORRUPT');return current;}const fresh={id:'room',version:1,revision:1,values:initialRecords()};await request(store.add(fresh));return fresh;});
 }catch(error){db.close();throw error;}
 let committed=initial,staged={...initial.values};
 return{get revision(){return committed.revision;},getItem:key=>Object.hasOwn(staged,key)?staged[key]:null,setItem:(key,value)=>{if(typeof value!=='string')throw problem('INVALID_PLACEMENT_VALUE');staged[key]=value;},rollback(){staged={...committed.values};},snapshot(){return structuredClone(committed);},
  async persist(){const expected=committed.revision,values={...staged};try{const next=await transaction('readwrite',async store=>{const current=await request(store.get('room'));if(!validDocument(current))throw problem('PLACEMENT_CORRUPT');if(current.revision!==expected)throw problem('PLACEMENT_CONFLICT');const next={id:'room',version:1,revision:expected+1,values};if(!validDocument(next))throw problem('PLACEMENT_REVISION_OVERFLOW');await request(store.put(next));return next;});committed=next;staged={...next.values};return next;}catch(e){staged={...committed.values};throw e;}},
  async readLatest(){return transaction('readonly',async store=>{const current=await request(store.get('room'));if(!validDocument(current))throw problem('PLACEMENT_CORRUPT');return current;});},close(){db.close();}};
}
