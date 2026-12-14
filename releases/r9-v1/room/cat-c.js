import {gridToScreen} from './coordinates.js';

export const CAT_STORAGE_KEY='ouchieigo-my-room-cat-v1';
export const CAT_POSES=Object.freeze(['walk','sit','lie','curl']);
export const CAT_DIRECTIONS=Object.freeze({walk:'right',sit:'front',lie:'front',curl:'front'});
export const CAT_FILES=Object.freeze(Object.fromEntries(CAT_POSES.map(pose=>[
  pose,new URL(`./cat-candidates/cat-${pose}-foundation.webp`,import.meta.url),
])));
export const CAT_DISPLAY_FILES=Object.freeze(Object.fromEntries(CAT_POSES.map(pose=>[
  pose,new URL(`./cat-candidates/pose-normalization-v1/cat-${pose}-normalized-v1.webp`,import.meta.url),
])));
export const CAT_WALK_DURATION_MS=800;
export const CAT_WALK_FRAME_COUNT=4;
export const CAT_WALK_FILES=Object.freeze(Array.from({length:CAT_WALK_FRAME_COUNT},(_,index)=>
  new URL(`./cat-candidates/cat-walk-down-right-${index+1}-v1.webp`,import.meta.url)));
export const CAT_WALK_FILES_V2=Object.freeze(Array.from({length:CAT_WALK_FRAME_COUNT},(_,index)=>
  new URL(`./cat-candidates/cat-walk-down-right-${index+1}-v2.webp`,import.meta.url)));
export const CAT_WALK_FILES_V3=Object.freeze(Array.from({length:CAT_WALK_FRAME_COUNT},(_,index)=>
  new URL(`./cat-candidates/cat-walk-down-right-${index+1}-v3.webp`,import.meta.url)));
export const CAT_WALK_FILES_V4=Object.freeze(Array.from({length:CAT_WALK_FRAME_COUNT},(_,index)=>
  new URL(`./cat-candidates/cat-walk-down-right-${index+1}-v4.webp`,import.meta.url)));
export const CAT_WALK_DOWN_LEFT_FILES_V1=Object.freeze(Array.from({length:CAT_WALK_FRAME_COUNT},(_,index)=>
  new URL(`./cat-candidates/cat-walk-down-left-${index+1}-v1.webp`,import.meta.url)));
export const CAT_WALK_DOWN_LEFT_MIRROR_V4_FILES=Object.freeze(Array.from({length:CAT_WALK_FRAME_COUNT},(_,index)=>
  new URL(`./cat-candidates/cat-walk-down-left-mirror-v4-f${index+1}.webp`,import.meta.url)));
export const CAT_DOWN_LEFT_NEUTRAL_FILE=new URL('./cat-candidates/cat-down-left-neutral-stance-candidate.webp',import.meta.url);
export const CAT_DOWN_LEFT_F1_CANDIDATE_FILE=new URL('./cat-candidates/cat-walk-down-left-f1-candidate.webp',import.meta.url);
export const CAT_UP_RIGHT_NEUTRAL_FILE=new URL('./cat-candidates/cat-up-right-neutral-stance-candidate.webp',import.meta.url);
export const CAT_UP_RIGHT_NEUTRAL_V2_FILE=new URL('./cat-candidates/cat-up-right-neutral-stance-v2-candidate.webp',import.meta.url);
export const CAT_UP_RIGHT_F1_V1_FILE=new URL('./cat-candidates/cat-walk-up-right-f1-v1-candidate.webp',import.meta.url);
export const CAT_UP_RIGHT_F2_V1_FILE=new URL('./cat-candidates/cat-walk-up-right-f2-v1-candidate.webp',import.meta.url);
export const CAT_UP_RIGHT_F2_V2_FILE=new URL('./cat-candidates/cat-walk-up-right-f2-v2-user-selected.webp?v=user-selected-20261108',import.meta.url);
export const CAT_UP_RIGHT_F3_V1_FILE=new URL('./cat-candidates/cat-walk-up-right-f3-v1-candidate.webp',import.meta.url);
export const CAT_UP_RIGHT_F4_V1_FILE=new URL('./cat-candidates/cat-walk-up-right-f4-v1-candidate.webp',import.meta.url);
export const CAT_UP_RIGHT_F4_V2_FILE=new URL('./cat-candidates/cat-walk-up-right-f4-v2-candidate.webp',import.meta.url);
export const CAT_WALK_UP_RIGHT_FILES=Object.freeze([
  CAT_UP_RIGHT_F1_V1_FILE,CAT_UP_RIGHT_F2_V2_FILE,CAT_UP_RIGHT_F3_V1_FILE,CAT_UP_RIGHT_F4_V2_FILE,
]);
export const CAT_WALK_UP_RIGHT_IMPLEMENTATION_V1_FILES=Object.freeze(
  Array.from({length:CAT_WALK_FRAME_COUNT},(_,index)=>
    new URL(`./cat-candidates/cat-walk-up-right-implementation-v1-f${index+1}.webp`,import.meta.url)));
export const CAT_WALK_UP_LEFT_FILES_V4=Object.freeze(Array.from({length:CAT_WALK_FRAME_COUNT},(_,index)=>
  new URL(`./cat-candidates/cat-walk-up-left-${index+1}-v4.webp`,import.meta.url)));
export const CAT_WALK_UP_RIGHT_MIRROR_V4_FILES=Object.freeze(Array.from({length:CAT_WALK_FRAME_COUNT},(_,index)=>
  new URL(`./cat-candidates/cat-walk-up-right-${index+1}-mirror-v4.webp`,import.meta.url)));
const UP_RIGHT_WALK_FILES=Object.freeze({
  __proto__:null,
  'mirror-v4':CAT_WALK_UP_RIGHT_MIRROR_V4_FILES,
  adopted:CAT_WALK_UP_RIGHT_FILES,
  'implementation-v1':CAT_WALK_UP_RIGHT_IMPLEMENTATION_V1_FILES,
});
export const CAT_WALK_STYLES=Object.freeze({v1:CAT_WALK_FILES,v2:CAT_WALK_FILES_V2,v3:CAT_WALK_FILES_V3,v4:CAT_WALK_FILES_V4});
// Source canvas coordinates of the floor contact center, excluding the raised silhouette.
const STILL_LAYOUTS={
  walk:{scale:.75,x:290,y:316},
  sit:{scale:.82,x:154,y:363},
  lie:{scale:.79,x:220,y:234},
  curl:{scale:.82,x:228,y:225},
};
const WALK_LAYOUTS={
  'down-right':{scale:.77,x:241,y:354},
  'down-left':{scale:.77,x:271,y:354},
  'up-left':{scale:.322,x:615,y:932},
  'up-right':{scale:.322,x:697,y:932},
};
const upRightWalkStyle=style=>style==='v1'?'mirror-v4':style;

export function catWalkPreviewOptions(params){
  const requestedDirection=params.get('cat-walk-direction');
  const direction=['down-left','up-right','up-left'].includes(requestedDirection)?requestedDirection:'down-right';
  const requestedStyle=params.get('cat-walk-style');
  if(direction==='down-left')return {direction,style:requestedStyle==='v1'?'v1':'mirror-v4'};
  if(direction==='up-right')return {direction,style:
    ['adopted','implementation-v1'].includes(requestedStyle)?requestedStyle:'mirror-v4'};
  return {direction,style:Object.hasOwn(CAT_WALK_STYLES,requestedStyle)?requestedStyle:'v4'};
}

export function initialCat(room={cols:6,rows:8}){
  return {version:1,id:'room-cat-1',placed:true,col:Math.min(3,room.cols-1),row:Math.min(5,room.rows-1),
    pose:'sit',facing:'front'};
}
export function validCat(cat,room){
  return cat?.version===1&&cat.id==='room-cat-1'&&typeof cat.placed==='boolean'&&
    Number.isFinite(cat.col)&&Number.isFinite(cat.row)&&cat.col>=0&&cat.col<=room.cols&&
    cat.row>=0&&cat.row<=room.rows&&CAT_POSES.includes(cat.pose)&&cat.facing===CAT_DIRECTIONS[cat.pose];
}
export function setCatPose(cat,pose){
  if(!CAT_POSES.includes(pose))return cat;
  return {...cat,pose,facing:CAT_DIRECTIONS[pose]};
}
export function setCatPosition(cat,col,row,room){
  const next={...cat,col,row};return validCat(next,room)?next:cat;
}
export function loadCat(storage,room){
  try{
    const data=storage.getItem(CAT_STORAGE_KEY);
    if(data===null)return {cat:initialCat(room),recovered:false};
    const cat=JSON.parse(data);
    return validCat(cat,room)?{cat,recovered:false}:{cat:initialCat(room),recovered:true};
  }catch{return {cat:initialCat(room),recovered:true}}
}
export function saveCat(storage,cat,room){
  if(!validCat(cat,room))return false;
  try{storage.setItem(CAT_STORAGE_KEY,JSON.stringify(cat));return true}catch{return false}
}

const sprites=new Map();
let downLeftNeutralSprite=null;
let downLeftF1CandidateSprite=null;
let upRightNeutralSprite=null;
let upRightNeutralV2Sprite=null;
let upRightF1V1Sprite=null;
let upRightF2V1Sprite=null;
let upRightF2V2Sprite=null;
let upRightF3V1Sprite=null;
let upRightF4V1Sprite=null;
let upRightF4V2Sprite=null;
const walkFrames={v1:[],v2:[],v3:[],v4:[]};
const walkFramesDownLeft={v1:[], 'mirror-v4':[]};
const walkFramesUpRight={'mirror-v4':[],adopted:[],'implementation-v1':[]};
const walkFramesUpLeft=[];
let loading=null;
const walkLoading=new Map();
export const catSpriteFor=(cat,walkFrameIndex=null,walkStyle='v1')=>{
  if(cat?.pose==='sit'&&cat.facing==='down-left-neutral')
    return downLeftNeutralSprite??sprites.get('sit')?.image??null;
  if(cat?.pose==='sit'&&cat.facing==='down-left-f1-candidate')
    return downLeftF1CandidateSprite??sprites.get('sit')?.image??null;
  if(cat?.pose==='sit'&&cat.facing==='up-right-neutral')
    return upRightNeutralSprite??sprites.get('sit')?.image??null;
  if(cat?.pose==='sit'&&cat.facing==='up-right-neutral-v2')
    return upRightNeutralV2Sprite??sprites.get('sit')?.image??null;
  if(cat?.pose==='sit'&&cat.facing==='up-right-f1-v1')
    return upRightF1V1Sprite??sprites.get('sit')?.image??null;
  if(cat?.pose==='sit'&&cat.facing==='up-right-f2-v1')
    return upRightF2V1Sprite??sprites.get('sit')?.image??null;
  if(cat?.pose==='sit'&&cat.facing==='up-right-f2-v2')
    return upRightF2V2Sprite??sprites.get('sit')?.image??null;
  if(cat?.pose==='sit'&&cat.facing==='up-right-f3-v1')
    return upRightF3V1Sprite??sprites.get('sit')?.image??null;
  if(cat?.pose==='sit'&&cat.facing==='up-right-f4-v1')
    return upRightF4V1Sprite??sprites.get('sit')?.image??null;
  if(cat?.pose==='sit'&&cat.facing==='up-right-f4-v2')
    return upRightF4V2Sprite??sprites.get('sit')?.image??null;
  if(cat?.pose==='walk'&&Number.isInteger(walkFrameIndex)){
    if(cat.facing==='down-right')return walkFrames[walkStyle]?.[walkFrameIndex]??null;
    if(cat.facing==='down-left')return walkFramesDownLeft[walkStyle]?.[walkFrameIndex]??null;
    if(cat.facing==='up-right')return walkFramesUpRight[upRightWalkStyle(walkStyle)]?.[walkFrameIndex]??null;
    if(cat.facing==='up-left')return walkFramesUpLeft[walkFrameIndex]??null;
  }
  return sprites.get(cat?.pose)?.facing===cat?.facing?sprites.get(cat.pose).image:null;
};
export function setCatDownLeftNeutralSpriteForPreview(image){downLeftNeutralSprite=image;}
export function setCatDownLeftF1CandidateSpriteForPreview(image){downLeftF1CandidateSprite=image;}
export function setCatUpRightNeutralSpriteForPreview(image){upRightNeutralSprite=image;}
export function setCatUpRightNeutralV2SpriteForPreview(image){upRightNeutralV2Sprite=image;}
export function setCatUpRightF1V1SpriteForPreview(image){upRightF1V1Sprite=image;}
export function setCatUpRightF2V1SpriteForPreview(image){upRightF2V1Sprite=image;}
export function setCatUpRightF2V2SpriteForPreview(image){upRightF2V2Sprite=image;}
export function loadCatUpRightF2V2Sprite(onChange=()=>{}){
  if(typeof Image==='undefined')return Promise.resolve(false);
  return new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{upRightF2V2Sprite=image;onChange();resolve(true)};
    image.onerror=()=>{upRightF2V2Sprite=null;onChange();resolve(false)};
    image.src=CAT_UP_RIGHT_F2_V2_FILE.href;
  });
}
export function setCatUpRightF4V2SpriteForPreview(image){upRightF4V2Sprite=image;}
export function loadCatUpRightF4V2Sprite(onChange=()=>{}){
  if(typeof Image==='undefined')return Promise.resolve(false);
  return new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{upRightF4V2Sprite=image;onChange();resolve(true)};
    image.onerror=()=>{upRightF4V2Sprite=null;onChange();resolve(false)};
    image.src=CAT_UP_RIGHT_F4_V2_FILE.href;
  });
}
export function setCatUpRightF4V1SpriteForPreview(image){upRightF4V1Sprite=image;}
export function loadCatUpRightF4V1Sprite(onChange=()=>{}){
  if(typeof Image==='undefined')return Promise.resolve(false);
  return new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{upRightF4V1Sprite=image;onChange();resolve(true)};
    image.onerror=()=>{upRightF4V1Sprite=null;onChange();resolve(false)};
    image.src=CAT_UP_RIGHT_F4_V1_FILE.href;
  });
}
export function setCatUpRightF3V1SpriteForPreview(image){upRightF3V1Sprite=image;}
export function loadCatUpRightF3V1Sprite(onChange=()=>{}){
  if(typeof Image==='undefined')return Promise.resolve(false);
  return new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{upRightF3V1Sprite=image;onChange();resolve(true)};
    image.onerror=()=>{upRightF3V1Sprite=null;onChange();resolve(false)};
    image.src=CAT_UP_RIGHT_F3_V1_FILE.href;
  });
}
export function loadCatUpRightF2V1Sprite(onChange=()=>{}){
  if(typeof Image==='undefined')return Promise.resolve(false);
  return new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{upRightF2V1Sprite=image;onChange();resolve(true)};
    image.onerror=()=>{upRightF2V1Sprite=null;onChange();resolve(false)};
    image.src=CAT_UP_RIGHT_F2_V1_FILE.href;
  });
}
export function loadCatUpRightF1V1Sprite(onChange=()=>{}){
  if(typeof Image==='undefined')return Promise.resolve(false);
  return new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{upRightF1V1Sprite=image;onChange();resolve(true)};
    image.onerror=()=>{upRightF1V1Sprite=null;onChange();resolve(false)};
    image.src=CAT_UP_RIGHT_F1_V1_FILE.href;
  });
}
export function loadCatUpRightNeutralV2Sprite(onChange=()=>{}){
  if(typeof Image==='undefined')return Promise.resolve(false);
  return new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{upRightNeutralV2Sprite=image;onChange();resolve(true)};
    image.onerror=()=>{upRightNeutralV2Sprite=null;onChange();resolve(false)};
    image.src=CAT_UP_RIGHT_NEUTRAL_V2_FILE.href;
  });
}
export function loadCatUpRightNeutralSprite(onChange=()=>{}){
  if(typeof Image==='undefined')return Promise.resolve(false);
  return new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{upRightNeutralSprite=image;onChange();resolve(true)};
    image.onerror=()=>{upRightNeutralSprite=null;onChange();resolve(false)};
    image.src=CAT_UP_RIGHT_NEUTRAL_FILE.href;
  });
}
export function loadCatDownLeftF1CandidateSprite(onChange=()=>{}){
  if(typeof Image==='undefined')return Promise.resolve(false);
  return new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{downLeftF1CandidateSprite=image;onChange();resolve(true)};
    image.onerror=()=>{downLeftF1CandidateSprite=null;onChange();resolve(false)};
    image.src=CAT_DOWN_LEFT_F1_CANDIDATE_FILE.href;
  });
}
export function loadCatDownLeftNeutralSprite(onChange=()=>{}){
  if(typeof Image==='undefined')return Promise.resolve(false);
  return new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{downLeftNeutralSprite=image;onChange();resolve(true)};
    image.onerror=()=>{downLeftNeutralSprite=null;onChange();resolve(false)};
    image.src=CAT_DOWN_LEFT_NEUTRAL_FILE.href;
  });
}
export function setCatSpriteForPreview(pose,image){
  if(!CAT_POSES.includes(pose))throw new Error(`Unknown cat pose: ${pose}`);
  sprites.set(pose,{image,facing:CAT_DIRECTIONS[pose]});
}
export function loadCatSprites(onChange=()=>{}){
  if(typeof Image==='undefined')return Promise.resolve(false);
  if(loading)return loading;
  loading=Promise.all(CAT_POSES.map(pose=>new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{sprites.set(pose,{image,facing:CAT_DIRECTIONS[pose]});onChange();resolve(true)};
    image.onerror=()=>{sprites.delete(pose);onChange();resolve(false)};
    image.src=CAT_DISPLAY_FILES[pose].href;
  }))).then(results=>results.every(Boolean));
  return loading;
}
export function setCatWalkFrameForPreview(index,image,style='v1',direction='down-right'){
  const target=direction==='down-left'?walkFramesDownLeft:
    direction==='up-right'?walkFramesUpRight:direction==='down-right'?walkFrames:null;
  const frames=direction==='up-left'?walkFramesUpLeft:target?.[direction==='up-right'?upRightWalkStyle(style):style];
  if(!Number.isInteger(index)||index<0||index>=CAT_WALK_FRAME_COUNT||!frames)
    throw new Error('Unknown walk frame or style');
  frames[index]=image;
}
export function loadCatWalkFrames(onChange=()=>{},style='v1',direction='down-right'){
  const files=direction==='up-left'?CAT_WALK_UP_LEFT_FILES_V4:
    direction==='up-right'?UP_RIGHT_WALK_FILES[upRightWalkStyle(style)]:
    direction==='down-left'?(style==='v1'?CAT_WALK_DOWN_LEFT_FILES_V1:
    style==='mirror-v4'?CAT_WALK_DOWN_LEFT_MIRROR_V4_FILES:null):
    direction==='down-right'?CAT_WALK_STYLES[style]:null;
  if(!files)return Promise.resolve(false);
  if(typeof Image==='undefined')return Promise.resolve(false);
  const key=direction==='up-left'?direction:`${direction}:${direction==='up-right'?upRightWalkStyle(style):style}`;
  if(walkLoading.has(key))return walkLoading.get(key);
  const loadingFrames=Promise.all(files.map((file,index)=>new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{setCatWalkFrameForPreview(index,image,style,direction);onChange();resolve(true)};
    image.onerror=()=>{setCatWalkFrameForPreview(index,null,style,direction);onChange();resolve(false)};
    image.src=file.href;
  }))).then(results=>results.every(Boolean));
  walkLoading.set(key,loadingFrames);
  return loadingFrames;
}
export function startCatWalk(cat,startTime,room,{cyclesPerCell=1,direction='down-right',distance=1,animationOffsetMs=0}={}){
  if(!validCat(cat,room)||!Number.isFinite(startTime)||
    !Number.isFinite(cyclesPerCell)||cyclesPerCell<=0||!Number.isFinite(distance)||distance<=0||distance>1||!Number.isFinite(animationOffsetMs)||animationOffsetMs<0||
    !['down-right','down-left','up-right','up-left'].includes(direction)||
    direction==='down-right'&&cat.col+distance>room.cols||
    direction==='down-left'&&cat.row+distance>room.rows||
    direction==='up-right'&&cat.row-distance<0||
    direction==='up-left'&&cat.col-distance<0)return null;
  return {from:{col:cat.col,row:cat.row},to:{col:cat.col+(direction==='down-right'?distance:direction==='up-left'?-distance:0),
    row:cat.row+(direction==='down-left'?distance:direction==='up-right'?-distance:0)},direction,
    startTime,durationMs:CAT_WALK_DURATION_MS*distance,cyclesPerCell:cyclesPerCell*distance,animationOffsetMs,cat};
}
export function sampleCatWalk(walk,now){
  const elapsed=Math.max(0,Math.min(walk.durationMs,now-walk.startTime));
  const progress=elapsed/walk.durationMs,complete=progress>=1;
  const frameIndex=complete?null:Math.floor((progress*walk.cyclesPerCell+(walk.animationOffsetMs??0)/CAT_WALK_DURATION_MS)*CAT_WALK_FRAME_COUNT)%CAT_WALK_FRAME_COUNT;
  return {cat:{...walk.cat,col:walk.from.col+(walk.to.col-walk.from.col)*progress,
    row:walk.from.row+(walk.to.row-walk.from.row)*progress,pose:complete?'sit':'walk',
    facing:complete?'front':(walk.direction??'down-right')},progress,frameIndex,complete};
}
export function catDrawRectAtAnchor(metrics,cat,image,{scale:sourceScale,x,y}){
  const foot=gridToScreen(metrics,cat.col,cat.row),scale=metrics.halfW/230*sourceScale;
  return {x:foot.x-x*scale,y:foot.y-y*scale,width:image.width*scale,height:image.height*scale};
}
export function catDrawRect(metrics,cat,image,walkStyle='v1'){
  const {pose,facing}=cat;
  const officialWalk=pose==='walk'&&(
    facing==='down-right'&&walkStyle==='v4' ||
    facing==='down-left'&&walkStyle==='mirror-v4' ||
    facing==='up-left' ||
    facing==='up-right'&&image.width===1312&&upRightWalkStyle(walkStyle)==='mirror-v4'
  );
  const layout=officialWalk?WALK_LAYOUTS[facing]:facing===CAT_DIRECTIONS[pose]?STILL_LAYOUTS[pose]:null;
  return catDrawRectAtAnchor(metrics,cat,image,layout??{scale:1,x:image.width/2,y:image.height});
}
