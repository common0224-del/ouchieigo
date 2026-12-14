import{manualCatRollSafe}from'./cat-roll-contact-c.js';
import {CAT_SIT_TAIL_WAG_FRAME_MS,CAT_SIT_TAIL_WAG_CYCLE_MS} from './cat-sit-tail-wag-c.js';
import {CAT_LIE_TAIL_WAG_FRAME_MS,CAT_LIE_TAIL_WAG_CYCLE_MS} from './cat-lie-tail-wag-c.js';
import {importedBehaviors} from './cat-candidates/imported-behaviors/manifest.js';
import {importedBehaviorDuration,importedBehaviorFrameAt} from './cat-behavior-import-registry-c.js';
import {initialCat,setCatPose,startCatWalk,sampleCatWalk,catWalkPreviewOptions} from './cat-c.js';
import {catCurledSleepBreatheFrameAt} from './cat-curled-sleep-breathe-c.js';
import {CAT_AUTONOMY_RULES,seededCatRandom,chooseCatWeight,catDwellMs} from './cat-autonomy-rules-c.js';
import {createCatNavigation,catLayoutSignature,catPositionSafe,catSegmentSafe,catReachablePaths,initialCatSafePosition,catRespawnPosition,catFloorSurface} from './cat-autonomy-navigation-c.js';
const poses={sitting:'sit',lying:'lie',sleeping:'curl'};
const direction=(a,b)=>b.col>a.col?'down-right':b.col<a.col?'up-left':b.row>a.row?'down-left':'up-right';
const styles=Object.fromEntries(['down-right','down-left','up-left','up-right'].map(d=>[d,catWalkPreviewOptions(new URLSearchParams({'cat-walk-direction':d})).style]));
function enter(r,state,{wake=false,activity=false}={}){
  r.internalState=state;r.stateStartedAt=r.clock;r.cat=setCatPose(r.cat,poses[state]);
  r.currentAnimation=state==='sleeping'?'curled-sleep-breathe':poses[state];
  r.transitionBridge=activity;
  r.dwellMs=wake?r.rules.wakeLyingMs:activity?r.rules.activitySittingMs:catDwellMs(state,r.rng,r.rules);
  r.nextDecisionAt=r.clock+r.dwellMs;r.waking=wake;
  r.activeAction={id:r.currentAnimation,startedAt:r.clock};
  r.nextGestureCheckAt=r.clock+gestureCheckDelay(r);
  r.pendingNextState=null;
  r.transitions++;r.stateCounts[state]++;
}
function beginSegment(r,room){
  const next=r.path.shift();if(!next)return false;
  if(!catSegmentSafe(r.nav,r.cat,next))return false;
  const distance=Math.abs(next.col-r.cat.col)+Math.abs(next.row-r.cat.row);
  const walk=startCatWalk(setCatPose(r.cat,'sit'),r.clock,room,{direction:direction(r.cat,next),distance,animationOffsetMs:r.manualRollPlan?r.clock-r.manualRollPlan.startedAt:0});
  if(!walk)return false;
  r.currentStep=walk;r.activeAction={id:'walk',startedAt:r.clock,walk};
  r.currentAnimation='walk';r.internalState='walking';return true;
}
function chooseWalkRoute(r,length){
  const routes=catReachablePaths(r.nav,r.cat,length);
  if(!routes.length)return null;
  const longest=Math.max(...routes.map(p=>p.length)),candidates=routes,weights={};
  candidates.forEach((path,i)=>{
    const end=path.at(-1),recent=r.recentCells.some(p=>p.col===end.col&&p.row===end.row);
    const roomy=catPositionSafe(r.nav,end,'stretch')&&catPositionSafe(r.nav,end,'roll');
    // Prefer roomy intermediate/final destinations as well as making progress.
    // All routes still come from the same safe four-neighbor BFS.
    weights[i]=(recent?.25:1)*(path.length/longest)**2*(catPositionSafe(r.nav,end,'sleeping')?2:1)*
      (roomy?(r.rules.restSpaceWeight??1):1);
  });
  return candidates[Number(chooseCatWeight(weights,r.rng))];
}
function startWalk(r,room){
  const length=Number(chooseCatWeight(r.rules.walkLengths,r.rng));
  r.walkStepsRemaining=length;
  const path=chooseWalkRoute(r,length);if(!path){r.walkStepsRemaining=0;return false;}
  r.path=path;r.stateStartedAt=r.clock;r.dwellMs=length*800;r.transitionBridge=false;
  r.transitions++;r.stateCounts.walking++;
  return beginSegment(r,room);
}
export function createCatAutonomy(state,{now=0,seed=1,rng=seededCatRandom(seed),rules=CAT_AUTONOMY_RULES,preferred,startWalking=true,respawn=false,spawnVisible=null}={}){
  const nav=createCatNavigation(state,rules,spawnVisible),point=respawn?catRespawnPosition(nav):initialCatSafePosition(nav,preferred);
  const r={rules,rng,nav,spawnVisible,layoutRevision:0,clock:0,lastNow:now,cat:{...initialCat(state.room),...(point??{col:2.5,row:4.5}),placed:Boolean(point)},
    editing:false,sessionId:1,internalState:'sitting',currentAnimation:'sit',stateStartedAt:0,nextDecisionAt:0,dwellMs:0,
    activeAction:null,path:[],currentStep:null,walkStepsRemaining:0,transitionBridge:false,waking:false,preferWalk:false,blocked:point?null:'no-safe-start',
    recentCells:[],transitions:0,stateCounts:{walking:0,sitting:0,lying:0,sleeping:0},pendingEvent:null,disposed:false,
    temporaryAction:null,manualRollPlan:null,lastManualRollOutcome:null,manualReactionStarts:0,manualReactionCompletions:0,manualRollStarts:0,manualRollCompletions:0,lastGesture:null,lastGestureEndedAt:-Infinity,
    lastGestureStartedAtById:{},cooldownUntil:{},gestureCounts:{},gestureCompletions:{},nextActionToken:1,
    nextGestureCheckAt:0,pendingNextState:null,
    position:{col:point?.col??2.5,row:point?.row??4.5,surfaceId:'floor',surfaceKind:'floor',height:0}};
  enter(r,'sitting');if(point&&startWalking)startWalk(r,state.room);
  return r;
}
export function dispatchCatAutonomyEvent(r,event){
  // Pause events remain separate; user roll requests use guarded requestCatRoll below.
  if(event?.type==='pause')r.externallyPaused=Boolean(event.paused);
}
function discardCatActions(r){
  r.path=[];r.walkStepsRemaining=0;r.currentStep=null;r.temporaryAction=null;r.manualRollPlan=null;r.activeAction=null;
  r.pendingEvent=null;r.pendingNextState=null;r.preferWalk=false;r.waking=false;
}
export function disposeCatAutonomy(r){r.disposed=true;discardCatActions(r);}
export function setCatAutonomyEditing(r,editing,now,state){
  if(r.disposed||r.editing===editing)return false;
  if(editing){
    discardCatActions(r);r.editing=true;r.cat={...r.cat,placed:false};
    r.blocked='editing';r.lastNow=now;
  }else{
    const sessionId=r.sessionId+1;
    const fresh=createCatAutonomy(state,{now,rng:r.rng,rules:r.rules,startWalking:false,respawn:true,spawnVisible:r.spawnVisible});
    // Replace every runtime field; no previous action, pause flag or callback survives.
    for(const key of Object.keys(r))delete r[key];
    Object.assign(r,fresh,{sessionId});
  }
  return true;
}
export function updateCatAutonomy(r,now,state,{editing=false,paused=false,rug=null}={}){
  if(r.disposed)return sampleCatAutonomy(r);
  setCatAutonomyEditing(r,editing,now,state);
  if(r.editing){r.lastNow=now;return sampleCatAutonomy(r,rug,state.instances);}
  const delta=Math.max(0,now-r.lastNow);r.lastNow=now;
  const changed=catLayoutSignature(state)!==r.nav.signature;
  if(changed){r.nav=createCatNavigation(state,r.rules,r.spawnVisible);r.layoutRevision++;if(!r.manualRollPlan){r.path=[];r.walkStepsRemaining=r.currentStep?1:0;}}
  if(r.manualRollPlan&&(paused||r.externallyPaused||!rollRouteSafe(r)))abortRollApproach(r);
  if(r.cat.placed){
    const pose=r.temporaryAction?.id??r.internalState;
    if(!(r.temporaryAction?.manual&&r.temporaryAction.id==='roll'?rollPointSafe(r.nav,r.cat):catPositionSafe(r.nav,r.cat,pose)))r.blocked=r.temporaryAction?'gesture-space-blocked':'current-position-blocked';
    else if(r.currentStep&&!catSegmentSafe(r.nav,r.cat,r.currentStep.to))r.blocked='current-step-blocked';
    else if(r.blocked){r.blocked=null;if(!r.temporaryAction)r.nextDecisionAt=r.clock+r.rules.retryMs;}
  }
  if(r.blocked||paused||r.externallyPaused||editing&&!r.currentStep)return sampleCatAutonomy(r,rug,state.instances);
  r.clock+=delta;
  if(r.manualRollPlan&&r.clock>r.manualRollPlan.deadline)abortRollApproach(r);
  if(r.temporaryAction){
    if(r.clock>=r.temporaryAction.endsAt)finishGesture(r);
    return sampleCatAutonomy(r,rug,state.instances);
  }
  if(r.currentStep){
    const sample=sampleCatWalk(r.currentStep,r.clock);r.cat=sample.cat;
    if(sample.complete){
      r.recentCells=[...r.recentCells,{col:r.cat.col,row:r.cat.row}].slice(-2);r.currentStep=null;
      r.walkStepsRemaining--;
      if(r.walkStepsRemaining>0&&!r.path.length)r.path=chooseWalkRoute(r,r.walkStepsRemaining)??[];
      if(r.manualRollPlan){
        if(r.path.length){if(!beginSegment(r,state.room))abortRollApproach(r);}
        else if(rollPointSafe(r.nav,r.cat))beginManualRoll(r,r.cat,'walking');
        else abortRollApproach(r);
      }else if(r.walkStepsRemaining<=0||!r.path.length||!beginSegment(r,state.room)){
        r.path=[];r.walkStepsRemaining=0;enter(r,'sitting');
      }
    }
  }else if(r.pendingNextState){
    if(r.clock>=r.pendingNextState.at&&catPositionSafe(r.nav,r.cat,r.pendingNextState.state)){
      enter(r,r.pendingNextState.state,{activity:true});r.preferWalk=true;
    }
  }else if(r.clock>=r.nextDecisionAt){
    if(r.waking){
      if(catPositionSafe(r.nav,r.cat,'sitting')){enter(r,'sitting',{activity:true});r.preferWalk=true;}
      else r.nextDecisionAt=r.clock+r.rules.retryMs;
    }else{
      const weights={...r.rules.weights[r.internalState]};
      const age=r.clock-r.stateStartedAt,max=r.rules.dwellMs[r.internalState][2];
      weights.hold=age>=max?0:weights.hold*.5;
      for(const target of ['sitting','lying','sleeping'])if(target in weights&&!catPositionSafe(r.nav,r.cat,target))delete weights[target];
      if('walking' in weights&&!catReachablePaths(r.nav,r.cat,1).length)delete weights.walking;
      const choice=r.preferWalk&&weights.walking?'walking':chooseCatWeight(weights,r.rng);
      if(choice==='walking'&&startWalk(r,state.room))r.preferWalk=false;
      else if(choice&&choice!=='hold'&&choice!=='walking')enter(r,choice,{wake:r.internalState==='sleeping'});
      else {
        const retry=r.clock+Math.round(r.rules.decisionMs[0]+r.rng()*(r.rules.decisionMs[1]-r.rules.decisionMs[0]));
        r.nextDecisionAt=age>=max?retry:Math.min(r.stateStartedAt+max,retry);
      }
    }
  }
  if(!r.currentStep&&!r.temporaryAction&&!r.pendingNextState&&r.clock<r.nextDecisionAt&&r.clock>=r.nextGestureCheckAt){
    r.nextGestureCheckAt=r.clock+gestureCheckDelay(r);
    const available=eligibleCatGestures(r),weights=Object.fromEntries(available.map(id=>[id,r.rules.gestures[id].probability]));
    // Ineligible probability mass stays as 'none'; a cramped room never increases gesture frequency.
    weights.none=Math.max(0,1-Object.values(weights).reduce((a,b)=>a+b,0));
    const id=chooseCatWeight(weights,r.rng);if(id!=='none'&&id)tryStartCatGesture(r,id);
  }
  return sampleCatAutonomy(r,rug,state.instances);
}
export function sampleCatAutonomy(r,rug=null,instances=[]){
  let cat=r.cat,frameIndex=null,walkStyle=null;
  if(r.currentStep){const s=sampleCatWalk(r.currentStep,r.clock);cat=s.cat;frameIndex=s.frameIndex;walkStyle=styles[r.currentStep.direction];}
  const elapsed=r.clock-r.stateStartedAt;
  const surface=catFloorSurface(cat,rug,instances);r.position={col:cat.col,row:cat.row,...surface};
  const temporary=r.temporaryAction;
  const actionElapsed=temporary?Math.min(Math.max(0,r.clock-temporary.startedAt),temporary.durationMs-1):0;
  return {cat:{...cat,...surface},frameIndex,walkStyle,
    manualRollPending:Boolean(r.manualRollPlan),manualRollOutcome:r.lastManualRollOutcome,temporaryAction:temporary?.id??null,temporarySource:temporary?(temporary.manual?'manual':'automatic'):null,temporaryToken:temporary?.token??null,
    temporaryStartedAt:temporary?.startedAt??null,temporaryEndsAt:temporary?.endsAt??null,
    lieTailWagFrameIndex:temporary?.id==='lie-tail-wag'?Math.floor(actionElapsed%CAT_LIE_TAIL_WAG_CYCLE_MS/CAT_LIE_TAIL_WAG_FRAME_MS):null,
    sitTailWagFrameIndex:temporary?.id==='sit-tail-wag'?Math.floor(actionElapsed%CAT_SIT_TAIL_WAG_CYCLE_MS/CAT_SIT_TAIL_WAG_FRAME_MS):null,
    curledSleepBreatheFrameIndex:r.internalState==='sleeping'?catCurledSleepBreatheFrameAt(elapsed):null,
    importedBehavior:temporary?.behavior??null,importedFrameIndex:temporary?.behavior?importedBehaviorFrameAt(temporary.behavior,actionElapsed):null,internalState:r.internalState,currentAnimation:r.currentAnimation,
    position:r.position,blocked:r.blocked,layoutRevision:r.layoutRevision,nextDecisionAt:r.nextDecisionAt,clock:r.clock,transitionBridge:r.transitionBridge,editing:r.editing,sessionId:r.sessionId};
}

function gestureCheckDelay(r){
  const [min,max]=r.rules.gestureCheckMs??[5000,9000];return Math.round(min+r.rng()*(max-min));
}
export function catAutonomyImportedBehaviors(){
  return importedBehaviors.flatMap(({id,adopted})=>['yawn','ear-scratch','stretch','roll'].includes(id)&&adopted?[adopted]:[]);
}
function gestureBehavior(id){return catAutonomyImportedBehaviors().find(b=>b.id===id)??null;}
export function eligibleCatGestures(r){
  if(r.disposed||r.blocked||r.currentStep||r.temporaryAction||r.waking||r.transitionBridge||r.pendingNextState||r.internalState==='walking'||r.internalState==='sleeping')return [];
  const age=r.clock-r.stateStartedAt;
  if(age<(r.rules.minGestureStableMs??3000)||r.clock-r.lastGestureEndedAt<(r.rules.gestureGapMs??15000))return [];
  return Object.entries(r.rules.gestures??{}).filter(([id,g])=>{
    const behavior=gestureBehavior(id);
    const duration=behavior?importedBehaviorDuration(behavior)*(id==='ear-scratch'?4:id==='roll'?2:1)
      :id==='sit-tail-wag'?2*CAT_SIT_TAIL_WAG_CYCLE_MS:id==='lie-tail-wag'?2*CAT_LIE_TAIL_WAG_CYCLE_MS:null;
    if(duration!==g.durationMs)return false;
    return g.states.includes(r.internalState)&&r.lastGesture!==id&&r.clock>=(r.cooldownUntil[id]??0)&&
      (!g.activityBridge||age>=r.rules.dwellMs[r.internalState][0])&&
      r.clock+g.durationMs+(g.activityBridge?r.rules.wakeLyingMs:0)<=r.stateStartedAt+r.rules.dwellMs[r.internalState][2]&&
      catPositionSafe(r.nav,r.cat,id)&&catPositionSafe(r.nav,r.cat,g.exitState);
  }).map(([id])=>id);
}
export function tryStartCatGesture(r,id){
  if(!eligibleCatGestures(r).includes(id))return false;
  return startCatGesture(r,id);
}
function startCatGesture(r,id,{manual=false}={}){
  const g=r.rules.gestures[id];
  const action={id,manual,token:r.nextActionToken++,startedAt:r.clock,endsAt:r.clock+g.durationMs,
    durationMs:g.durationMs,entryState:r.internalState,exitState:g.exitState,behavior:gestureBehavior(id),
    position:{col:r.cat.col,row:r.cat.row}};
  r.temporaryAction=action;r.activeAction=action;r.currentAnimation=id;
  if(manual){if(id==='roll')r.manualRollStarts++;else r.manualReactionStarts++;}
  else{r.lastGestureStartedAtById[id]=r.clock;r.gestureCounts[id]=(r.gestureCounts[id]??0)+1;}
  return true;
}
function finishGesture(r){
  const a=r.temporaryAction,g=r.rules.gestures[a.id];
  if(a.manual&&a.id==='roll')a.exitState=catPositionSafe(r.nav,r.cat,'lying')?'lying':'sitting';
  r.temporaryAction=null;
  if(a.manual){if(a.id==='roll')r.manualRollCompletions++;else r.manualReactionCompletions++;}
  else{r.lastGesture=a.id;r.lastGestureEndedAt=r.clock;
    r.cooldownUntil[a.id]=r.clock+g.cooldownMs;
    r.gestureCompletions[a.id]=(r.gestureCompletions[a.id]??0)+1;}
  // Returning to the same base state must preserve its existing dwell/decision clocks.
  if(r.internalState!==a.exitState)enter(r,a.exitState);
  r.cat=setCatPose(r.cat,poses[r.internalState]);
  r.currentAnimation=r.internalState==='sleeping'?'curled-sleep-breathe':poses[r.internalState];
  r.activeAction={id:r.currentAnimation,startedAt:r.stateStartedAt};
  r.nextGestureCheckAt=r.clock+gestureCheckDelay(r);
  if(g.activityBridge)r.pendingNextState={state:'sitting',at:r.clock+r.rules.wakeLyingMs};
}

// User-triggered plans are bounded, transient and use the same navigation and gestures.
export const MANUAL_ROLL_SEARCH=Object.freeze({step:.25,maxSteps:6,maxNodes:85,maxDistance:1.5,deadlineMs:2000});
function rollPointSafe(nav,point){return manualCatRollSafe(nav,point)&&catPositionSafe(nav,point,'sitting');}
function stopAtCurrentPoint(r){
  if(r.currentStep)r.cat=sampleCatWalk(r.currentStep,r.clock).cat;
  r.currentStep=null;r.path=[];r.walkStepsRemaining=0;r.manualRollPlan=null;
}
function beginManualRoll(r,point,method){
  stopAtCurrentPoint(r);r.cat={...point};
  if(r.internalState!=='lying')enter(r,'lying');
  r.cat=setCatPose(r.cat,'lie');r.lastManualRollOutcome=method;
  const started=startCatGesture(r,'roll',{manual:true});
  if(started)r.temporaryAction.exitState=catPositionSafe(r.nav,r.cat,'lying')?'lying':'sitting';
  return started;
}
function reactWithoutRoll(r){
  stopAtCurrentPoint(r);r.lastManualRollOutcome='unavailable';
  if(!catPositionSafe(r.nav,r.cat,'sitting')){r.blocked='current-position-blocked';return false;}
  enter(r,'sitting',{activity:true});
  const id='yawn';
  if(!catPositionSafe(r.nav,r.cat,id))return false;
  return startCatGesture(r,id,{manual:true});
}
function rollRouteSafe(r){
  if(!r.manualRollPlan||!rollPointSafe(r.nav,r.manualRollPlan.destination))return false;
  let from=r.currentStep?sampleCatWalk(r.currentStep,r.clock).cat:r.cat;
  for(const to of[...(r.currentStep?[r.currentStep.to]:[]),...r.path]){
    if(!catSegmentSafe(r.nav,from,to))return false;from=to;
  }
  return true;
}
function abortRollApproach(r){return reactWithoutRoll(r);}
export function requestCatRoll(r,state){
  if(!r||r.disposed||r.editing||r.externallyPaused||r.blocked||!r.cat.placed||r.temporaryAction||r.manualRollPlan||r.waking||r.transitionBridge||r.pendingNextState||!['sitting','lying','walking'].includes(r.internalState))return false;
  const nav=catLayoutSignature(state)===r.nav.signature?r.nav:createCatNavigation(state,r.rules,r.spawnVisible);
  const point=r.currentStep?sampleCatWalk(r.currentStep,r.clock).cat:r.cat;
  const behavior=gestureBehavior('roll'),g=r.rules.gestures.roll;
  if(!behavior||importedBehaviorDuration(behavior)*2!==g.durationMs)return false;
  if(nav!==r.nav){r.nav=nav;r.layoutRevision++;}
  if(rollPointSafe(nav,point))return beginManualRoll(r,point,'current');
  // No directional roll asset exists. Do not invent rotation/mirroring of its projection.
  const route=catReachablePaths(nav,point,MANUAL_ROLL_SEARCH.maxSteps,{step:MANUAL_ROLL_SEARCH.step,maxNodes:MANUAL_ROLL_SEARCH.maxNodes})
    .find(path=>rollPointSafe(nav,path.at(-1)));
  if(route){
    stopAtCurrentPoint(r);r.cat={...point};r.path=route;r.walkStepsRemaining=route.length;
    r.manualRollPlan={destination:{...route.at(-1)},startedAt:r.clock,deadline:r.clock+MANUAL_ROLL_SEARCH.deadlineMs};
    r.lastManualRollOutcome='preparing';r.stateStartedAt=r.clock;r.dwellMs=0;r.transitionBridge=false;r.preferWalk=false;
    r.transitions++;r.stateCounts.walking++;
    if(beginSegment(r,state.room))return true;
  }
  return reactWithoutRoll(r);
}
