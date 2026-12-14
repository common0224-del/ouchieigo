// Page-local pending saves. Existing keys and serialized records remain unchanged.
export function createSaveCoordinator(){
 const records=new Map(),listeners=new Set();
 const emit=()=>{for(const listener of listeners)listener();};
 return{register(record){records.set(record.key,record);emit();return()=>{if(records.get(record.key)===record){records.delete(record.key);emit();}};},changed:emit,
  pending:()=>[...records.values()].filter(r=>r.pending),
  retry(){for(const record of [...records.values()])if(record.pending)record.flush();return this.pending().length===0;},
  subscribe(listener){listeners.add(listener);return()=>listeners.delete(listener);}};
}
export const pageSaves=createSaveCoordinator();
export function createSavedRecord({key,storage,initial={},validate=v=>v&&typeof v==='object'&&!Array.isArray(v),coordinator=pageSaves,label='学習記録',onRestore=()=>{}}){
 const value=structuredClone(initial);let loaded=false,dirty=false,error=null,revision=0,writing=false;const deferred=[];
 const replace=v=>{for(const key of Object.keys(value))delete value[key];Object.assign(value,v);};
 function read(){const text=storage.getItem(key),saved=text===null?structuredClone(initial):JSON.parse(text);if(!validate(saved))throw Error('INVALID_SAVED_RECORD');replace(saved);loaded=true;for(const op of deferred)op(value);deferred.length=0;onRestore(value);}
 try{read();}catch(e){error=e;dirty=true;}
 const record={key,label,value,get pending(){return dirty||!loaded;},get error(){return error;},
  update(op){if(!loaded)deferred.push(op);op(value);dirty=true;revision++;return this.flush();},
  flush(){if(writing)return false;writing=true;try{
    if(!loaded)read();if(!dirty)return true;
    const token=revision,text=JSON.stringify(value);storage.setItem(key,text);
    if(storage.getItem(key)!==text)throw Error('SAVE_NOT_CONFIRMED');
    // A callback must not acknowledge a newer edit with an older write.
    if(token===revision){dirty=false;error=null;}return !dirty;
   }catch(e){dirty=true;error=e;return false;}finally{writing=false;coordinator.changed();}},
  release(){if(!this.pending)unregister();}};
 const unregister=coordinator.register(record);return record;
}
export function installUnsavedGuard({coordinator=pageSaves,window:win=globalThis.window}={}){
 const guard=e=>{if(coordinator.pending().length){e.preventDefault();e.returnValue='';}};
 win.addEventListener('beforeunload',guard);return()=>win.removeEventListener('beforeunload',guard);
}
export function createSaveNotice({coordinator=pageSaves,retry=()=>coordinator.retry(),extra=()=>null,document:doc=globalThis.document}={}){
 const notice=doc.createElement('aside');notice.className='reward-save-warning';notice.hidden=true;notice.setAttribute('role','alert');notice.setAttribute('aria-live','polite');
 const text=doc.createElement('span'),button=doc.createElement('button');button.type='button';button.textContent='もう一度保存する';notice.append(text,button);doc.body.append(notice);let running=false,modalOwner=null;
 function sync(changes=[]){const opened=changes.filter(r=>r.target.matches?.('dialog:modal')).at(-1)?.target;if(opened)modalOwner=opened;if(!modalOwner?.matches('dialog:modal'))modalOwner=[...doc.querySelectorAll('dialog:modal')].at(-1)??null;const pending=coordinator.pending(),other=extra();notice.hidden=!pending.length&&!other;if(notice.hidden)return;
  const label=pending.some(r=>r.label==='学習記録')?'学習記録':pending[0]?.label;
  const message=label?`${label}を保存できませんでした。もう一度保存してください。保存する前に画面を閉じると、変更が失われることがあります。`:other;if(text.textContent!==message)text.textContent=message;
  const owner=modalOwner??doc.body;if(notice.parentNode!==owner)owner.append(notice);
 }
 button.addEventListener('click',async()=>{if(running)return;running=true;button.disabled=true;try{await retry();}catch{/* Pending state stays visible; no false success. */}finally{running=false;button.disabled=false;sync();}});
 const unsubscribe=coordinator.subscribe(sync),observer=new MutationObserver(sync);observer.observe(doc.body,{subtree:true,attributes:true,attributeFilter:['open']});sync();
 return{notice,text,button,sync,dispose(){unsubscribe();observer.disconnect();notice.remove();}};
}
