import{AUDIO_ASSETS}from'./audio-catalog.js';
// Text is deliberately exact. No punctuation/case folding and no TTS fallback.
const index=new Map();for(const a of Object.values(AUDIO_ASSETS))index.set(JSON.stringify([a.role,a.text]),a);
const sceneRoles={'bathroom':'father','breakfast':'mother','living':'mother','bedroom':'father','entrance':'mother','bath-time':'father','shopping':'mother'};
export function audioRoleForScene(scene){return sceneRoles[scene]??'mother';}
export function resolveAudio(text,role){return index.get(JSON.stringify([role,text]))??null;}
export class RecordedUtterance extends EventTarget{
 constructor(text){super();this.text=String(text);this.lang='en-US';this.rate=1;this.pitch=1;this.volume=1;this.voice=null;this._requestedAt=performance.now();}
}
// Only one media element owns all English speech on this document. Browser HTTP
// caching is bounded by the browser; we retain no decoded buffers or blob cache.
export function createRecordedEngine({makeAudio=()=>new Audio(),clock=()=>performance.now()}={}){
 let media=null,current=null,serial=0,cleanup=()=>{};
 const emit=()=>{};
 const terminal=(u,type,error)=>{const e=new Event(type);if(error)e.error=error;u.dispatchEvent(e);try{u['on'+type]?.(e)}catch(err){console.error('English audio callback failed',err)}};
 function cancel(reason='cancelled'){
  serial++;cleanup();cleanup=()=>{};const old=current;current=null;
  if(media){media.pause();media.removeAttribute('src');media.load();}
  if(old)emit({...old.record,type:'cancel',reason});
 }
 const engine={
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
    media??=makeAudio();media.preload='none';media.playbackRate=1;media.volume=1;
    const url=new URL('../../../'+asset.file+'?v='+asset.sha256.slice(0,12),import.meta.url).href;
    let timer;
    const start=()=>{if(token!==serial||!current||current.started)return;current.started=true;u._started=true;clearTimeout(timer);timer=setTimeout(()=>fail('playback-timeout'),Math.max(15000,(asset.duration+5)*1000));emit({...record,type:'start',latencyMs:clock()-requested,interactionLatencyMs:clock()-record.triggeredAt,duration:asset.duration,embeddedLeadingSilence:asset.leadingSilence});terminal(u,'start');};
    const end=()=>{if(token!==serial||!current)return;cleanup();cleanup=()=>{};current=null;emit({...record,type:'end',elapsedMs:clock()-requested});terminal(u,'end');};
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
 document.addEventListener('visibilitychange',()=>{if(document.hidden)recordedEngine.cancel('hidden')});
 window.addEventListener('pagehide',()=>recordedEngine.cancel('pagehide'));
 // Room Home must stop even if a delayed pointer handler attempts Home speech.
 document.addEventListener('click',e=>{if(e.target.closest?.('.home-button,.portrait-home-button'))recordedEngine.cancel('home')});
}
