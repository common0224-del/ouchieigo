import {catAutonomyRulesFor} from './cat-autonomy-rules-c.js';
import {loadImportedBehaviorFrames} from './cat-behavior-import-registry-c.js';
import {loadCatSitTailWagFrames} from './cat-sit-tail-wag-c.js';
import {loadCatLieTailWagFrames} from './cat-lie-tail-wag-c.js';
import {createCatAutonomy,updateCatAutonomy,disposeCatAutonomy,setCatAutonomyEditing,sampleCatAutonomy,catAutonomyImportedBehaviors,requestCatRoll} from './cat-autonomy-c.js';
import {loadCatSprites,loadCatWalkFrames} from './cat-c.js';
import {loadCatCurledSleepBreatheFrames} from './cat-curled-sleep-breathe-c.js';
const labels={walking:'歩く',sitting:'座る',lying:'伏せる',sleeping:'眠る',yawn:'あくび','ear-scratch':'耳を掻く',stretch:'伸び',roll:'ごろん','sit-tail-wag':'座る＋しっぽゆらし','lie-tail-wag':'伏せる＋しっぽゆらし'};
export async function startCatAutonomyPreview({getState,getRug,isEditing,onSample,status,seed=1,tempo='normal',subscribeEditing=()=>()=>{},spawnVisible=null}){
  const rules=catAutonomyRulesFor(tempo);
  let disposed=false,raf=0,controller=null,editOccurred=false;
  const unsubscribe=subscribeEditing(editing=>{
    if(editing)editOccurred=true;
    if(disposed||!controller)return;
    setCatAutonomyEditing(controller,editing,performance.now(),getState());
    onSample(sampleCatAutonomy(controller,getRug(),getState().instances));
  });
  const stop=()=>{disposed=true;unsubscribe();cancelAnimationFrame(raf);if(controller)disposeCatAutonomy(controller);
    document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pagehide',stop);};
  stop.requestRoll=()=>{
    if(disposed||!controller||document.hidden||isEditing())return false;
    const state=getState();updateCatAutonomy(controller,performance.now(),state,{editing:isEditing(),paused:false,rug:getRug()});
    const started=requestCatRoll(controller,state);if(started)onSample(sampleCatAutonomy(controller,getRug(),state.instances));
    return started;
  };
  const visibility=()=>{
    cancelAnimationFrame(raf);
    if(controller)updateCatAutonomy(controller,performance.now(),getState(),{editing:isEditing(),paused:true,rug:getRug()});
    if(!disposed&&!document.hidden)raf=requestAnimationFrame(tick);
  };
  function tick(now){
    if(disposed)return;
    const sample=updateCatAutonomy(controller,now,getState(),{editing:isEditing(),paused:document.hidden,rug:getRug()});
    status.textContent=sample.editing||!sample.cat.placed?'':sample.blocked?'自律行動 · 安全停止（家具配置を確認）':`自律行動${rules.tempo==='diagnostic'?'（診断）':''} · ${labels[sample.temporaryAction??sample.internalState]}`;
    Object.assign(status.dataset,{autonomyTempo:rules.tempo,editing:String(sample.editing),sessionId:String(sample.sessionId),clock:String(sample.clock),catVisible:String(sample.cat.placed),gesture:sample.temporaryAction??'',gestureToken:String(sample.temporaryToken??''),
      gestureStartedAt:String(sample.temporaryStartedAt??''),gestureEndsAt:String(sample.temporaryEndsAt??''),autonomyState:sample.internalState,transitionBridge:String(sample.transitionBridge),stateStartedAt:String(controller.stateStartedAt),stateDeadline:String(controller.nextDecisionAt),animation:sample.currentAnimation,
      floorCol:String(sample.cat.col),floorRow:String(sample.cat.row),surfaceId:sample.position.surfaceId,
      surfaceKind:sample.position.surfaceKind,layoutRevision:String(sample.layoutRevision),
      frame:String(sample.importedFrameIndex??sample.sitTailWagFrameIndex??sample.lieTailWagFrameIndex??sample.frameIndex??sample.curledSleepBreatheFrameIndex??''),blocked:sample.blocked??''});
    onSample(sample);
    if(!document.hidden)raf=requestAnimationFrame(tick);
  }
  // Register disposal before asynchronous loads; late completion cannot start a second loop.
  window.addEventListener('pagehide',stop,{once:true});
  status.textContent='自律行動 · 読み込み中';
  const ready=await Promise.all([loadCatSprites(),loadCatCurledSleepBreatheFrames(),
    loadCatSitTailWagFrames(),loadCatLieTailWagFrames(),...catAutonomyImportedBehaviors().map(loadImportedBehaviorFrames),
    loadCatWalkFrames(()=>{},'v4','down-right'),loadCatWalkFrames(()=>{},'mirror-v4','down-left'),
    loadCatWalkFrames(()=>{},'v4','up-left'),loadCatWalkFrames(()=>{},'mirror-v4','up-right')]);
  if(disposed)return stop;
  if(!ready.every(Boolean)){status.textContent='自律行動 · 素材を読み込めませんでした';return stop;}
  controller=createCatAutonomy(getState(),{now:performance.now(),seed,rules,startWalking:!editOccurred,respawn:editOccurred,spawnVisible});
  setCatAutonomyEditing(controller,isEditing(),performance.now(),getState());
  document.addEventListener('visibilitychange',visibility);
  raf=requestAnimationFrame(tick);
  return stop;
}
