import {prepare} from './prerecorded-audio.js';
import {SHOP_WELCOMES} from './shop-conversation.js';
import{pageSaves,createSavedRecord}from'./save-state.js';
import{shopPhrase,createShopWelcomeSelector}from'./shop-conversation.js';
import{createSpeechPlayback,selectEnglishVoice,recordedEngine,RecordedUtterance}from'./speech-playback.js';
import{LEARNING_PREFIX}from'./config.js';
export const ROOM_AUDIO_SETTINGS_KEY=LEARNING_PREFIX+'ouchieigo-room-audio-v1';
export const FURNITURE_AUDIO=Object.freeze({bed:'Bed',desk:'Desk',chair:'Chair',bookshelf:'Bookshelf','round-table':'Table','round-rug':'Rug','wall-clock':'Clock',window:'Window',curtain:'Curtains',sofa:'Sofa',plant:'Plant','tv-stand':'TV stand',tv:'TV','chest-of-drawers':'Chest of drawers','floor-lamp':'Floor lamp','framed-picture':'Picture'});
export const MATERIAL_AUDIO=Object.freeze({'floor-standard':'Natural wood','floor-warm':'White wood','floor-light':'Dark wood','floor-beige':'Gray wood','wall-standard':'Ivory','wall-warm':'Pastel blue','wall-greige':'Sage green','wall-mist':'Pastel pink'});
export const ACTION_AUDIO=Object.freeze({home:'Home',cat:'Cat',interior:'Interior',edit:'Edit',undo:'Undo',store:'Put it away.',rotate:'Turn',confirm:'OK',cancel:'Cancel',close:'Close',apply:'Apply',attach:'Attach',changeWall:'Change wall',later:'Later'});
export const CATEGORY_AUDIO=Object.freeze({all:'All',floor:'Furniture',wall:'Wall decorations',flooring:'Floor',wallpaper:'Wallpaper'});
export function productAudio(id){return FURNITURE_AUDIO[id]??MATERIAL_AUDIO[id]??null;}
export function uiAudioTarget(node){const b=node?.closest?.('button,a');if(!b)return null;if(['storage-drop','store-button','confirm-button','room-audio-toggle'].includes(b.id))return null;if(b.id==='compact-shop'||b.closest('#coin-shop,#purchase-confirm')&&!b.dataset.catalogCategory||b.closest('#shop-material')&&b.id!=='material-apply'&&b.id!=='material-back'&&b.id!=='material-close')return null;const id=b.dataset.buy??b.dataset.interiorChoice??b.dataset.type;
 if(id){const text=productAudio(id),ownedProduct=b.dataset.buy&&b.dataset.limited==='true';return text&&(!b.disabled||ownedProduct)?{node:b,text}:null;}
 if(b.disabled||b.getAttribute('aria-disabled')==='true')return null;
 if(b.dataset.catalogCategory)return{node:b,text:CATEGORY_AUDIO[b.dataset.catalogCategory],role:b.closest('#coin-shop')?'father':'mother'};
 const action=b.matches('.home-button,.portrait-home-button')?'home':b.matches('.shop-close')?'close':({'compact-shop':'shop','compact-cat':'cat','furniture-menu-toggle':b.dataset.assist==='true'?'edit':'interior','edit-undo':'undo','storage-drop':'store','rotate-button':'rotate','confirm-button':'confirm','cancel-button':b.getAttribute('aria-label')?.includes('とじる')?'close':'cancel','store-button':'store','furniture-menu-close':'close','interior-close':'close','interior-cancel':'cancel','interior-apply':'apply','purchase-yes':'buy','purchase-no':'cancel','material-close':'close','material-back':'later','material-buy':'buy','material-apply':'apply'})[b.id];
 // Rotation is announced by its handler or successful committed operation.
 if(action==='rotate')return null;
 return action?{node:b,text:ACTION_AUDIO[action],home:action==='home'}:null;
}
export function createRoomAudio({app,storage=globalThis.localStorage,engine=recordedEngine,Utterance=RecordedUtterance,now=()=>performance.now(),isSafari=/^((?!chrome|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent),observe=()=>{}}={}){
 const nextWelcome=createShopWelcomeSelector();
 let muteRecord,muted=false;
 muteRecord=createSavedRecord({key:ROOM_AUDIO_SETTINGS_KEY,storage,initial:{version:1,muted:false},label:'消音設定',onRestore(value){if(muteRecord){muted=value.muted===true;if(muted)stop('muted');}}});
 muted=muteRecord.value.muted===true;
 if(!muted){
   prepare(ACTION_AUDIO.interior);
   for(const line of SHOP_WELCOMES)prepare(line,'father');
   prepare(ACTION_AUDIO.cat);
   for(const key of ['rotate','store','confirm','undo','cancel','close','apply'])prepare(ACTION_AUDIO[key]);
   for(const name of Object.values(FURNITURE_AUDIO))prepare(name);
 }
 const emit=event=>{try{observe(event)}catch{}};
 const state={activeUtterance:null,speechStartTimer:null,speechWatchTimer:null,instructionSpeechActive:false};let speechTimer=null,tapTimer=null,latest=null,generation=0,canvasTap=null,lastTap=null,uiTap=null,primed=false,primePromise=Promise.resolve(),finishPrime=null;
 const safeEngine=engine;
 const player=createSpeechPlayback({state,voice:()=>null,IS_SAFARI:isSafari,getEngine:()=>safeEngine,startDelay:0,speechEvents:{push(){}},trackSpeech(u){u.addEventListener?.('start',()=>{u._started=true;emit({type:'start',text:u.text,at:now()})});for(const type of['end','error'])u.addEventListener?.(type,e=>emit({type,text:u.text,error:e.error??null,at:now()}));}});
 function stop(reason='manual'){finishPrime?.();emit({type:'stop',reason:typeof reason==='string'?reason:reason?.type??'unknown',text:state.activeUtterance?.text??latest,at:now(),visible:!document.hidden,focused:document.hasFocus()});generation++;clearTimeout(speechTimer);clearTimeout(tapTimer);clearTimeout(state.speechStartTimer);clearTimeout(state.speechWatchTimer);speechTimer=tapTimer=null;latest=null;canvasTap=uiTap=lastTap=null;state.activeUtterance=null;try{engine?.cancel();}catch{}}
 function cancelTap(){clearTimeout(tapTimer);tapTimer=null;lastTap=null;}
 function prepareGesture(){} // No device-TTS silent priming.
 function speak(text,{immediate=false,role='mother'}={}){
  if(muted||!text||document.hidden)return;cancelTap();const token=++generation,requestedAt=now();latest=text;clearTimeout(speechTimer);
  // Coalesce same-task requests. Keep double-tap detection separate.
  const fire=()=>{speechTimer=null;if(muted||token!==generation||document.hidden)return;const u=new Utterance(text);u._audioRole=role;u._requestedAt=requestedAt;latest=null;emit({type:'request',text,at:now()});player(u)};
  if(immediate)fire();else speechTimer=setTimeout(fire,16);
 }
 function setMuted(value){const next=Boolean(value);if(next===muted)return muted;muted=next;if(muted){stop('muted');primed=false;}else cancelCanvas();muteRecord.update(value=>{value.version=1;value.muted=muted;});return muted;}
 function syncMute(event){
  if(event.type==='storage'&&event.key!==ROOM_AUDIO_SETTINGS_KEY||muteRecord.pending)return;
  let next;
  try{next=JSON.parse(storage.getItem(ROOM_AUDIO_SETTINGS_KEY))}catch{return}
  if(next?.version!==1||typeof next.muted!=='boolean'||next.muted===muted)return;
  muted=next.muted;muteRecord.value.muted=muted;
  stop('mute-sync');pageSaves.changed();
 }
 window.addEventListener('storage',syncMute);
 window.addEventListener('pageshow',syncMute);
 function beginCanvas(e,target){if(muted){cancelCanvas();return;}prepareGesture();canvasTap={pointerId:e.pointerId,target,start:{x:e.clientX,y:e.clientY},moved:false};}
 function moveCanvas(e){if(canvasTap?.pointerId===e.pointerId&&Math.hypot(e.clientX-canvasTap.start.x,e.clientY-canvasTap.start.y)>=8){canvasTap.moved=true;cancelTap();}}
 function endCanvas(e){if(muted){cancelCanvas();return;}const t=canvasTap;if(!t||t.pointerId!==e.pointerId)return;moveCanvas(e);canvasTap=null;if(t.moved)return;const previous=lastTap,isDouble=previous&&previous.id===t.target.id&&e.timeStamp-previous.time>=0&&e.timeStamp-previous.time<=300&&Math.hypot(e.clientX-previous.x,e.clientY-previous.y)<=12;clearTimeout(tapTimer);tapTimer=null;lastTap=null;if(isDouble){if(!t.target.rotatable)speak(t.target.text);return;}lastTap={id:t.target.id,time:e.timeStamp,x:e.clientX,y:e.clientY};tapTimer=setTimeout(()=>{tapTimer=null;lastTap=null;speak(t.target.text)},320);}
 function cancelCanvas(){canvasTap=uiTap=null;cancelTap();}
 const down=e=>{if(e.target.closest?.('#room-audio-toggle'))return;if(muted){uiTap=null;return;}if(e.pointerType==='mouse'&&e.button!==0)return;const shopButton=e.target.closest?.('#compact-shop,#coin-shop button,#purchase-confirm button,#shop-material button');if(shopButton&&!shopButton.disabled)prepareGesture();const t=uiAudioTarget(e.target);if(!t){uiTap=null;return;}prepareGesture();cancelCanvas();uiTap={...t,pointerId:e.pointerId,x:e.clientX,y:e.clientY,moved:false};if(t.home)speak(t.text,{immediate:true});};
 const move=e=>{if(uiTap?.pointerId===e.pointerId&&Math.hypot(e.clientX-uiTap.x,e.clientY-uiTap.y)>=8)uiTap.moved=true;};
 const up=e=>{const t=uiTap;if(!t||t.pointerId!==e.pointerId)return;move(e);uiTap=null;if(!t.moved&&!t.home)speak(t.text,{role:t.role});};
 const key=e=>{if(e.target.closest?.('#room-audio-toggle')||muted)return;if(e.detail!==0||!e.isTrusted)return;const shopButton=e.target.closest?.('#compact-shop,#coin-shop button,#purchase-confirm button,#shop-material button');if(shopButton&&!shopButton.disabled)prepareGesture();const t=uiAudioTarget(e.target);if(t){prepareGesture();speak(t.text,{immediate:t.home,role:t.role})}};
 const hidden=()=>{if(document.hidden)stop('visibility-hidden')};
 document.addEventListener('pointerdown',down,true);document.addEventListener('pointermove',move,true);document.addEventListener('pointerup',up,true);document.addEventListener('pointercancel',cancelCanvas,true);document.addEventListener('click',key,true);document.addEventListener('visibilitychange',hidden);window.addEventListener('blur',stop);window.addEventListener('pagehide',stop);
 return{speak,setMuted,isMuted:()=>muted,shop:(kind,id)=>{if(kind==='stop'){stop('shop-exit');return;}if(muted)return;if(kind==='welcome'){
    stop('shop-entry');
    for(const name of ['cancel','insufficient','goodbye'])prepare(shopPhrase(name),'father');
    for(const item of Object.keys(FURNITURE_AUDIO))prepare(shopPhrase('select',item),'father');
   }
   if(kind==='select')prepare(shopPhrase('purchased',id),'father');speak(kind==='welcome'?nextWelcome():shopPhrase(kind,id),{role:'father'});},action:id=>speak(ACTION_AUDIO[id]),stop,beginCanvas,moveCanvas,endCanvas,cancelCanvas,dispose(){window.removeEventListener('storage',syncMute);window.removeEventListener('pageshow',syncMute);muteRecord.release();stop();document.removeEventListener('pointerdown',down,true);document.removeEventListener('pointermove',move,true);document.removeEventListener('pointerup',up,true);document.removeEventListener('pointercancel',cancelCanvas,true);document.removeEventListener('click',key,true);document.removeEventListener('visibilitychange',hidden);window.removeEventListener('blur',stop);window.removeEventListener('pagehide',stop);}};
}
// Pixel-accurate cat read target; no cat action or furniture hit-test change.
export function createCatAudioHit(){let region=null;const cache=new WeakMap();return{clear(){region=null},record(value){region=value},hit(x,y,blocked){const r=region;if(!r||blocked(r.index)||x<r.rect.x||y<r.rect.y||x>=r.rect.x+r.rect.width||y>=r.rect.y+r.rect.height)return false;try{let mask=cache.get(r.image);if(!mask){const c=document.createElement('canvas');c.width=r.image.naturalWidth||r.image.width;c.height=r.image.naturalHeight||r.image.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(r.image,0,0);mask={data:ctx.getImageData(0,0,c.width,c.height).data,width:c.width,height:c.height};cache.set(r.image,mask)}const sx=Math.floor((x-r.rect.x)/r.rect.width*mask.width),sy=Math.floor((y-r.rect.y)/r.rect.height*mask.height);return mask.data[(sy*mask.width+sx)*4+3]>=128;}catch{return false;}}};}
