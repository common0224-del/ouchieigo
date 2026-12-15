import{AUDIO_ASSETS}from'./audio-catalog.js';
// Text is deliberately exact. No punctuation/case folding and no TTS fallback.
const index=new Map();for(const a of Object.values(AUDIO_ASSETS))index.set(JSON.stringify([a.role,a.text]),a);
const sceneRoles={'bathroom':'father','breakfast':'mother','living':'mother','bedroom':'father','entrance':'mother','bath-time':'father','shopping':'mother'};
export function audioRoleForScene(scene){return sceneRoles[scene]??'mother';}
export function resolveAudio(text,role){return index.get(JSON.stringify([role,text]))??null;}
export class RecordedUtterance extends EventTarget{
 constructor(text){super();this.text=String(text);this.lang='en-US';this.rate=1;this.pitch=1;this.volume=1;this.voice=null;this._requestedAt=performance.now();}
}
const fileURL=a=>new URL('../../../'+a.file+'?v='+a.sha256.slice(0,12),import.meta.url).href;
const memory=new Map(),jobs=new Map(),waiting=new Map();
let ctx,bytes=0,scope='',epoch=0;
const limit=8*1024*1024;
function release(){
 epoch++;waiting.clear();memory.clear();bytes=0;
 // Let at most three in-flight reads settle. Their epoch can no longer populate this scene.
}
function enterScene(name){
 if(name===scope)return;
 // The home screen primes only the common Think introduction.
 const intro=scope==='home'&&name==='think'&&resolveAudio("Let's play!",'mother');
 const ready=intro&&memory.get(intro.id);
 scope=name;release();
 if(ready){memory.set(intro.id,ready);bytes=ready.size;}
}
function context(){
 try{
  const AC=window.AudioContext||window.webkitAudioContext;
  if(AC&&(!ctx||ctx.state==='closed'))ctx=new AC({latencyHint:'interactive'});
 }catch{}
 return ctx;
}
function unlock(){
 const c=context();
 if(c&&c.state!=='running')c.resume().catch(()=>{});
}
if(typeof window!=='undefined'){
 for(const type of ['pointerdown','pointerup','touchend','keydown','click'])
  document.addEventListener(type,unlock,{capture:true,passive:true});
 // Navigation can cancel network requests before WebKit delivers pagehide.
 document.addEventListener('click',event=>{
  if(event.target.closest?.('.home-button,.portrait-home-button,#open-my-room'))release();
 },true);
 window.addEventListener('pagehide',()=>{release();ctx?.close().catch(()=>{});ctx=null});
}
function lookup(a){
 const hit=memory.get(a.id);
 if(hit){memory.delete(a.id);memory.set(a.id,hit)}
 return hit;
}
export function prepare(text,role='mother'){
 if(typeof window==='undefined'||document.hidden||navigator.connection?.saveData)return;
 const a=resolveAudio(text,role);
 if(!a||lookup(a)||waiting.has(a.id)||!context())return;
 if(waiting.size>=40)waiting.delete(waiting.keys().next().value);
 waiting.set(a.id,a);pump();
}
function storeBuffer(a,buffer){
 const size=buffer.length*buffer.numberOfChannels*4;
 if(size>limit||memory.has(a.id))return;
 while(bytes+size>limit||memory.size>=40){
  const oldest=memory.keys().next().value;
  bytes-=memory.get(oldest).size;memory.delete(oldest);
 }
 memory.set(a.id,{buffer,size});bytes+=size;
}
function pump(){
 if(!ctx||document.hidden)return;
 while(jobs.size<3&&waiting.size){
  const a=waiting.values().next().value;
  waiting.delete(a.id);
  if(memory.has(a.id)||jobs.get(a.id)&&!jobs.get(a.id).signal.aborted)continue;
  const controller=new AbortController(),when=epoch,c=ctx;
  jobs.set(a.id,controller);
  const timeout=setTimeout(()=>controller.abort(),9000);
  controller.epoch=when;
  controller.ready=fetch(fileURL(a),{signal:controller.signal,priority:'low',mode:'same-origin'})
   .then(r=>{if(!r.ok)throw Error('preload');return r.arrayBuffer()})
   .then(data=>when===epoch&&!controller.signal.aborted?c.decodeAudioData(data):null)
   .then(buffer=>{
    if(!buffer||when!==epoch||controller.signal.aborted)return;
    storeBuffer(a,buffer);return buffer;
   }).catch(()=>{if(when===epoch)waiting.clear(); // Avoid pumping more requests on a broken connection or navigation.
   })
   .finally(()=>{clearTimeout(timeout);if(jobs.get(a.id)===controller)jobs.delete(a.id);pump()});
 }
}
export function createRecordedEngine({makeAudio=()=>new Audio(),clock=()=>performance.now()}={}){
 let media=null,current=null,serial=0,cleanup=()=>{};
 const emit=()=>{};
 const terminal=(u,type,error)=>{const e=new Event(type);if(error)e.error=error;u.dispatchEvent(e);try{u['on'+type]?.(e)}catch(err){console.error('English audio callback failed',err)}};
 function cancel(reason='cancelled'){
  serial++;cleanup();cleanup=()=>{};const old=current;current=null;
  if(media){media.pause();media.removeAttribute('src');media.load();}
  if(old)emit({...old.record,type:'cancel',reason});
 }
 const native=arguments[0]?.makeAudio===undefined;
 const engine={prepare,enterScene,sceneVoice:audioRoleForScene,
  get speaking(){return current?.started===true},get pending(){return Boolean(current&&!current.started)},
  getVoices:()=>['Sulafat','Achird','Leda'].map(name=>({name:'en-US-Chirp3-HD-'+name,lang:'en-US',localService:false})),
  addEventListener(){},removeEventListener(){},resume(){},cancel,
  speak(u){
   cancel('replacement');const token=serial,requested=clock(),role=u._audioRole??audioRoleForScene(u._listenScene),asset=resolveAudio(u.text,role);
   const record={text:u.text,role,voice:asset?.voice??null,audioId:asset?.id??null,file:asset?.file??null,scene:u._listenScene??null,requested,triggeredAt:u._requestedAt??requested};
   emit({...record,type:'request'});
   const fail=error=>{if(token!==serial||!current)return;cleanup();cleanup=()=>{};current=null;emit({...record,type:'error',error:String(error)});terminal(u,'error',String(error));};
   if(!asset){current={record,started:false};queueMicrotask(()=>fail('missing-audio:'+role+':'+u.text));return;}
   current={record,started:false};
   try{

    const url=new URL('../../../'+asset.file+'?v='+asset.sha256.slice(0,12),import.meta.url).href;
    let timer;
    const start=()=>{if(token!==serial||!current||current.started)return;current.started=true;u._started=true;clearTimeout(timer);timer=setTimeout(()=>fail('playback-timeout'),Math.max(15000,(asset.duration+5)*1000));emit({...record,type:'start',latencyMs:clock()-requested,interactionLatencyMs:clock()-record.triggeredAt,duration:asset.duration,embeddedLeadingSilence:asset.leadingSilence});terminal(u,'start');};
    const end=()=>{if(token!==serial||!current)return;cleanup();cleanup=()=>{};current=null;emit({...record,type:'end',elapsedMs:clock()-requested});terminal(u,'end');};
    const decoded=native&&ctx?.state==='running'&&lookup(asset);
    function playBuffer(decoded){
     const source=ctx.createBufferSource();
     source.buffer=decoded.buffer;source.connect(ctx.destination);
     source.onended=end;
     cleanup=()=>{clearTimeout(timer);source.onended=null;try{source.stop()}catch{}source.disconnect()};
     source.start();start();
    }
    if(decoded)return playBuffer(decoded);
    // Only a running, gesture-unlocked context may take the cold path.
    if(native&&ctx?.state==='running'&&!document.hidden){
     const c=ctx,when=epoch,controller=new AbortController();
     waiting.delete(asset.id);
     const valid=()=>token===serial&&current&&c===ctx&&when===epoch&&!document.hidden;
     cleanup=()=>{clearTimeout(timer);controller.abort()};
     timer=setTimeout(()=>fail('load-timeout'),12000);
     // Join only current-scene work. A superseded listener must not start a source.
     const preload=jobs.get(asset.id);
     const pending=preload?.epoch===when&&!preload.signal.aborted?preload.ready:
      fetch(url,{mode:'same-origin',signal:controller.signal,priority:'high'})
      .then(r=>{if(!r.ok)throw Error('http-'+r.status);return r.arrayBuffer()})
      .then(data=>valid()?c.decodeAudioData(data):null);
     pending.then(buffer=>{
       if(token!==serial||!current)return;
       if(!valid()||c.state!=='running')return cancel('interrupted');
       if(!buffer)return fail('preload-failed');
       clearTimeout(timer);
       storeBuffer(asset,buffer);
       playBuffer({buffer});
      }).catch(err=>fail('decode:'+err.name));
     return;
    }
    media??=makeAudio();media.preload='none';media.playbackRate=1;media.volume=1;
    const error=()=>fail('media-error:'+media.error?.code);
    cleanup=()=>{clearTimeout(timer);media.removeEventListener('playing',start);media.removeEventListener('ended',end);media.removeEventListener('error',error)};
    media.addEventListener('playing',start);media.addEventListener('ended',end);media.addEventListener('error',error);media.src=url;
    timer=setTimeout(()=>fail('load-timeout'),12000);
    // Called without fetching/awaiting first, preserving the current user gesture.
    Promise.resolve(media.play()).catch(e=>fail(e.name+':'+e.message));
   }catch(error){fail(error.name+':'+error.message)}
  }
 };
 return engine;
}
export const recordedEngine=createRecordedEngine();
if(typeof window!=='undefined'){
 document.addEventListener('visibilitychange',()=>{if(document.hidden){recordedEngine.cancel('hidden');ctx?.suspend().catch(()=>{})}else pump()});
 window.addEventListener('pagehide',()=>recordedEngine.cancel('pagehide'));
 // Room Home must stop even if a delayed pointer handler attempts Home speech.
 document.addEventListener('click',e=>{if(e.target.closest?.('.home-button,.portrait-home-button'))recordedEngine.cancel('home')});
}
