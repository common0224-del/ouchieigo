import {importedBehaviorDuration,importedBehaviorFrameAt} from './cat-behavior-import-registry-c.js';
import {catWalkPreviewOptions,initialCat,setCatPose,startCatWalk,sampleCatWalk} from './cat-c.js';
import {CAT_LIE_TAIL_WAG_FRAME_MS,CAT_LIE_TAIL_WAG_CYCLE_MS} from './cat-lie-tail-wag-c.js';

import {CAT_SIT_TAIL_WAG_FRAME_MS,CAT_SIT_TAIL_WAG_CYCLE_MS} from './cat-sit-tail-wag-c.js';

import {CAT_CURLED_SLEEP_BREATHE_CYCLE_MS,catCurledSleepBreatheFrameAt} from './cat-curled-sleep-breathe-c.js';

const sleepStep={
  action:'curled-sleep-breathe',pose:'curl',label:'丸くなって寝る＋呼吸・耳ぴく',
  duration:2*CAT_CURLED_SLEEP_BREATHE_CYCLE_MS,
};

const sequence=[
  {direction:'down-right',label:'右下へ歩く'},
  {direction:'up-left',label:'左奥へ歩く'},
  {action:'sit',pose:'sit',label:'座る',duration:800},
  {action:'sit-tail-wag',pose:'sit',label:'座る＋しっぽゆらし',duration:2*CAT_SIT_TAIL_WAG_CYCLE_MS},
  {action:'lie-tail-wag',pose:'lie',label:'伏せる＋しっぽゆらし',duration:2*CAT_LIE_TAIL_WAG_CYCLE_MS},
  sleepStep,
  {action:'roll',pose:'curl',label:'ゴロゴロ（仮）',duration:2000},
  {action:'scratch-ear',pose:'sit',label:'耳を掻く（仮）',duration:1200},
  {action:'stand-up',pose:'walk',label:'立ち上がる（仮）',duration:800},
  {direction:'up-right',label:'右奥へ歩く'},
  {direction:'down-left',label:'左下へ歩く'},
];

export const catBehaviorWalkOptions=Object.freeze(Object.fromEntries(sequence
  .filter(step=>step.direction)
  .map(({direction})=>[direction,catWalkPreviewOptions(new URLSearchParams({'cat-walk-direction':direction})).style])));

function importedStep(behavior){
  const cycles=behavior.loop&&!behavior.timeline?(behavior.id==='stretch'?1:behavior.id==='ear-scratch'?4:2):1;
  return {action:behavior.id,pose:'sit',label:behavior.label,
    duration:importedBehaviorDuration(behavior)*cycles,importedBehavior:behavior};
}

export function createCatBehaviorDemo(room,{sleepOnly=false,behavior=null,additionalBehaviors=[]}={}){
  // This route goes past the chair and behind the bed in the furnished preview.
  let cat={...initialCat(room),col:2.5,row:4.5};
  let duration=0;
  const steps=[];
  const extras=new Map(additionalBehaviors.map(item=>[item.id,importedStep(item)]));
  const route=behavior?[importedStep(behavior)]:sleepOnly?[sleepStep]:
    [...sequence.flatMap(step=>{
      const before=step.action==='lie-tail-wag'
        ?['yawn','stretch'].flatMap(id=>{
          const item=extras.get(id);
          extras.delete(id);
          return item?[item]:[];
        }):[];
      const id=step.action==='scratch-ear'?'ear-scratch':step.action;
      const replacement=extras.get(id);
      extras.delete(id);
      return [...before,replacement??step];
    }),...extras.values()];
  for(const step of route){
    const start=duration;
    if(step.direction){
      const walk=startCatWalk(cat,start,room,{direction:step.direction});
      if(!walk)return null;
      duration+=walk.durationMs;
      steps.push({...step,action:'walk',start,end:duration,walk});
      cat=sampleCatWalk(walk,duration).cat;
    }else{
      duration+=step.duration;
      cat=setCatPose(cat,step.pose);
      steps.push({...step,start,end:duration,cat});
    }
  }
  return {steps,duration,repeat:behavior?.loop??true};
}

export function sampleCatBehaviorDemo(demo,elapsed){
  const time=demo.repeat===false?Math.min(Math.max(0,elapsed),demo.duration-1):Math.max(0,elapsed)%demo.duration;
  const index=demo.steps.findIndex(step=>time<step.end);
  const step=demo.steps[index];
  const sample=step.walk?sampleCatWalk(step.walk,time):{cat:step.cat,frameIndex:null};
  const lieTailWagFrameIndex=step.action==='lie-tail-wag'
    ?Math.floor((time-step.start)%CAT_LIE_TAIL_WAG_CYCLE_MS/CAT_LIE_TAIL_WAG_FRAME_MS):null;
  const sitTailWagFrameIndex=step.action==='sit-tail-wag'
    ?Math.floor((time-step.start)%CAT_SIT_TAIL_WAG_CYCLE_MS/CAT_SIT_TAIL_WAG_FRAME_MS):null;
  const curledSleepBreatheFrameIndex=step.action===sleepStep.action
    ?catCurledSleepBreatheFrameAt(time-step.start):null;
  return {...sample,index,action:step.action,label:step.label,lieTailWagFrameIndex,sitTailWagFrameIndex,
    curledSleepBreatheFrameIndex,
    ...(step.importedBehavior?{importedBehavior:step.importedBehavior,
      importedFrameIndex:importedBehaviorFrameAt(step.importedBehavior,time-step.start)}:{}),
    walkStyle:catBehaviorWalkOptions[step.direction]};
}
