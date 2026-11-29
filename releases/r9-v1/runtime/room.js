import {createCompactUI,furnitureInputAllowed} from './../room/ui-compact-v1/ui.js';
import {startCatAutonomyPreview} from './../room/cat-autonomy-preview-c.js';
import {importedBehaviorFor,importedDemoBehaviors,loadImportedBehaviorFrames,importedBehaviorSprite} from './../room/cat-behavior-import-registry-c.js';
import {makeMetrics,screenToGrid,cellAtPoint} from './../room/coordinates.js';
import {FURNITURE_TYPES,createInstance} from './../room/furniture.js';
import {canPlace,startDraft,moveDraft,rotateDraft,storeDraft,commitDraft,cancelDraft} from './../room/placement.js';
import {STORAGE_KEY,loadRoom,saveRoom} from './../room/storage.js';
import {drawRoom,hitRoomTarget,seatedCatVisibility} from './../room/renderer-c.js';
import {loadCMaterials,C_FLOOR_GRID_V2_ID} from './../room/materials-c.js';
import {BED_V2_FILES,loadBedV2Sprites} from './../room/bed-sprites-c.js';
import {loadFurnitureV2Sprites} from './../room/furniture-sprites-c.js';
import {loadBookshelfV9Sprites} from './../room/bookshelf-v9-sprites-c.js';
import {BOOKSHELF_CURRENT_FILES as BOOKSHELF_ILLUSTRATED_B_BOOKS_FILES,loadBookshelfIllustratedBBooksSprites} from './../room/bookshelf-illustrated-b-books-sprites-c.js';
import {DESK_CURRENT_FILES as DESK_ILLUSTRATED_B_BOOKS_FILES,loadDeskV4Sprites,loadDeskStyleCSprites,loadDeskIllustratedBBooksSprites} from './../room/desk-v4-sprites-c.js';
import {loadChairV3Sprites} from './../room/chair-v3-sprites-c.js';
import {loadChairV4Sprites} from './../room/chair-v4-sprites-c.js';
import {CHAIR_CURRENT_FILES as CHAIR_ILLUSTRATED_A_FILES,loadChairIllustratedASprites} from './../room/chair-illustrated-a-sprites-c.js';
import {loadRoundTableASprite,roundTableSpriteStatus,ROUND_TABLE_CURRENT_URL as ROUND_TABLE_A_URL} from './../room/round-table-sprites-c.js';
import {ROUND_RUG_A_URL,loadRoundRugSprite,roundRugSpriteStatus,pointInRoundRug} from './../room/round-rug-sprite-c.js';
import {ROUND_RUG_ID,loadRoundRug,saveRoundRug,startRoundRugDraft,moveRoundRugDraft,
  storeRoundRugDraft,commitRoundRugDraft} from './../room/floor-decoration-c.js';
import {WALL_CLOCK_ID,loadWallClock,saveWallClock,startWallClockDraft,moveWallClockDraft,
  switchWallClockDraft,storeWallClockDraft,commitWallClockDraft,wallAtPoint,wallCoordinates} from './../room/wall-decoration-c.js';
import {WALL_CLOCK_LEFT_A_URL,loadWallClockSprites,wallClockSpriteStatus,wallClockHit} from './../room/wall-clock-sprite-c.js';
import {isSmartphone} from './../room/device.js';
import {previewStorageNamespace} from './../room/preview-storage-c.js';
import {catBehaviorWalkOptions,createCatBehaviorDemo,sampleCatBehaviorDemo} from './../room/cat-behavior-demo-c.js';
import {loadCatCurledSleepBreatheFrames} from './../room/cat-curled-sleep-breathe-c.js';
import {loadCatSitTailWagFrames} from './../room/cat-sit-tail-wag-c.js';
import {loadCatLieTailWagFrames} from './../room/cat-lie-tail-wag-c.js';
import {loadCat,setCatPose,loadCatSprites,loadCatDownLeftNeutralSprite,loadCatDownLeftF1CandidateSprite,loadCatUpRightNeutralSprite,loadCatUpRightNeutralV2Sprite,loadCatUpRightF1V1Sprite,loadCatUpRightF2V1Sprite,loadCatUpRightF2V2Sprite,loadCatUpRightF3V1Sprite,loadCatUpRightF4V1Sprite,loadCatUpRightF4V2Sprite,loadCatWalkFrames,startCatWalk,sampleCatWalk,catWalkPreviewOptions} from './../room/cat-c.js';

import {coreReady,readEconomy} from './economy.js';
import {openPlacementStore} from './placement-store.js';
import {recoverPendingRewards} from './recovery.js';
import {inspectLayout} from './layout-validation.js';
await coreReady;
await recoverPendingRewards();
const roomStorage=await openPlacementStore();
window.addEventListener('pagehide',()=>roomStorage.close(),{once:true});
let persistenceBlocked=false,savePending=false;
import {createShop} from './shop.js';
let owned=new Set((await readEconomy()).inventory.map(i=>i.itemId)),ownershipError=null;
let shop=null;
const owns=id=>owned.has(id);

document.documentElement.dataset.smartphone=String(isSmartphone({
  userAgent:navigator.userAgent,
  uaMobile:navigator.userAgentData?.mobile===true,
}));

const canvas=document.querySelector('#room-canvas');
const context=canvas.getContext('2d');
const inventory=document.querySelector('#inventory');
const editor=document.querySelector('#editor');
const status=document.querySelector('#room-status');
const app=document.querySelector('.app');
const menuToggle=document.querySelector('#furniture-menu-toggle');
const menuClose=document.querySelector('#furniture-menu-close');
const params=new URLSearchParams(); // Adopted production settings; URL cannot select diagnostic variants.
for(const[k,v]of Object.entries({floor:'v2',furniture:'v2',bed:'v2',bookshelf:'illustrated-b-books',desk:'illustrated-b-books',chair:'illustrated-a','cat-behavior':'autonomous'}))if(!params.has(k))params.set(k,v);
const compactMode=true; // This private integrated room uses the adopted compact UI.
const bedV2Mode=params.get('bed')==='v2';
const furnitureV2Mode=params.get('furniture')==='v2';
const bookshelfIllustratedBBooksMode=params.get('bookshelf')==='illustrated-b-books';
const bookshelfV9Mode=params.get('bookshelf')==='v9'||bookshelfIllustratedBBooksMode;
const deskStyleCMode=params.get('desk')==='style-c';
const deskIllustratedBBooksMode=params.get('desk')==='illustrated-b-books';
const deskV4Mode=params.get('desk')==='v4'||deskStyleCMode||deskIllustratedBBooksMode;
const chairV3Mode=params.get('chair')==='v3';
const chairV4Mode=params.get('chair')==='v4';
const chairIllustratedAMode=params.get('chair')==='illustrated-a';
const floorV2Mode=params.get('floor')==='v2';
// This adopted private combination gains the table; ?table=none keeps the old comparison.
const roundTableAMode=floorV2Mode&&furnitureV2Mode&&bookshelfIllustratedBBooksMode&&deskIllustratedBBooksMode&&chairIllustratedAMode&&params.get('table')!=='none';
const roundRugAMode=roundTableAMode&&params.get('rug')!=='none';
const wallClockAMode=roundTableAMode&&params.get('clock')!=='none';
const catMode=roundTableAMode&&params.get('cat')!=='none';
const catWalkDemoMode=catMode&&params.get('cat-walk')==='demo';
const catBehaviorMode=params.get('cat-behavior');
const catAutonomyMode=catMode&&!catWalkDemoMode&&catBehaviorMode==='autonomous';
const importedBehavior=importedBehaviorFor(catBehaviorMode);
const catBehaviorDemoMode=catMode&&!catWalkDemoMode&&
  (Boolean(importedBehavior)||['demo','curled-sleep-breathe'].includes(catBehaviorMode));
const catPreviewIsolated=catAutonomyMode||catBehaviorDemoMode;
const catBehaviorStatus=document.querySelector('#cat-behavior-status');
const catDownLeftNeutralMode=false,catUpRightNeutralMode=false,catUpRightNeutralV2Mode=false,catUpRightF1V1Mode=false,catUpRightF2V1Mode=false,catUpRightF2V2Mode=false,catUpRightF3V1Mode=false,catUpRightF4V1Mode=false,catUpRightF4V2Mode=false,catDownLeftF1CandidateMode=false;
const {direction:catWalkDirection,style:catWalkStyle}=catWalkPreviewOptions(params);
const floorMaterialId=floorV2Mode?C_FLOOR_GRID_V2_ID:undefined;
const demoMode=catPreviewIsolated||params.get('demo')==='furnished'?'furnished':'empty';
const modes={bedV2Mode,furnitureV2Mode,bookshelfV9Mode,bookshelfIllustratedBBooksMode,deskV4Mode,deskStyleCMode,deskIllustratedBBooksMode,chairV3Mode,chairV4Mode,chairIllustratedAMode,roundTableAMode,roundRugAMode,floorV2Mode,demoMode};
// Dedicated prototype storage adapter; no old C preview namespace is read.
const previousNamespace=null;
const previewStorage=roomStorage;
const rugStorage=roomStorage;
const fresh=previewStorage.getItem(STORAGE_KEY)===null;
const loaded=loadRoom(previewStorage);
let state=loaded.state;persistenceBlocked=inspectLayout(roomStorage,owned).issues.length>0;
if(fresh&&previousNamespace) {
  try {
    const oldKey=`${previousNamespace}-${STORAGE_KEY}`;
    if(sessionStorage.getItem(oldKey)!==null) {
      const previous=loadRoom({getItem:key=>sessionStorage.getItem(`${previousNamespace}-${key}`)});
      if(!previous.recovered)state=previous.state; // Copy into memory; never write the old namespace.
    }
  } catch { /* Storage may be unavailable; keep the fresh room usable. */ }
}
if(fresh&&owns('bed')){const bed=state.instances.find(i=>i.typeId==='bed');const proposal={...bed,placed:true,x:2,y:0,rotation:0};if(!canPlace(state,proposal))throw Error('INVALID_STARTER_POSITION');state={...state,instances:state.instances.map(i=>i.id===bed.id?proposal:i)};}
if(roundTableAMode&&!state.instances.some(item=>item.id==='round-table-1'))
  state={...state,instances:[...state.instances,createInstance('round-table-1','round-table')]};
state={...state,instances:state.instances.map(i=>owns(i.typeId)?i:{...i,placed:false,x:null,y:null})};
// Initial bed placement is created once by the atomic placement adapter.
const loadedRug=roundRugAMode?loadRoundRug(rugStorage,state.room):null;
let roundRug=loadedRug?.rug??null;if(roundRug&&!owns(ROUND_RUG_ID))roundRug={...roundRug,placed:false,centerX:null,centerY:null};
const loadedClock=wallClockAMode?loadWallClock(previewStorage,state.room):null;
let wallClock=loadedClock?.clock??null;if(wallClock&&!owns(WALL_CLOCK_ID))wallClock={...wallClock,placed:false,position:null,height:null};
const loadedCat=catMode?loadCat(previewStorage,state.room):null;
let cat=loadedCat?.cat&&['walk','sit','lie','curl'].includes(params.get('cat-pose'))?
  setCatPose(loadedCat.cat,params.get('cat-pose')):loadedCat?.cat??null;
if(catDownLeftNeutralMode&&cat)cat={...cat,placed:true,col:2.5,row:4.5,pose:'sit',facing:'down-left-neutral'};
if(catUpRightNeutralMode&&cat)cat={...cat,placed:true,col:2.5,row:4.5,pose:'sit',facing:'up-right-neutral'};
if(catUpRightNeutralV2Mode&&cat)cat={...cat,placed:true,col:2.5,row:4.5,pose:'sit',facing:'up-right-neutral-v2'};
if(catUpRightF1V1Mode&&cat)cat={...cat,placed:true,col:2.5,row:4.5,pose:'sit',facing:'up-right-f1-v1'};
if(catUpRightF2V1Mode&&cat)cat={...cat,placed:true,col:2.5,row:4.5,pose:'sit',facing:'up-right-f2-v1'};
if(catUpRightF2V2Mode&&cat)cat={...cat,placed:true,col:2.5,row:4.5,pose:'sit',facing:'up-right-f2-v2'};
if(catUpRightF3V1Mode&&cat)cat={...cat,placed:true,col:2.5,row:4.5,pose:'sit',facing:'up-right-f3-v1'};
if(catUpRightF4V1Mode&&cat)cat={...cat,placed:true,col:2.5,row:4.5,pose:'sit',facing:'up-right-f4-v1'};
if(catUpRightF4V2Mode&&cat)cat={...cat,placed:true,col:2.5,row:4.5,pose:'sit',facing:'up-right-f4-v2'};
if(catDownLeftF1CandidateMode&&cat)cat={...cat,placed:true,col:2.5,row:4.5,pose:'sit',facing:'down-left-f1-candidate'};
let catFrameIndex=null;
let catBehaviorSample=null;
let catAutonomySample=null;
const catEditorListeners=new Set();
let catEditorActive=false;
function syncCatEditor(){
  if(!catAutonomyMode)return;
  const editing=Boolean(draft);
  if(editing!==catEditorActive){catEditorActive=editing;for(const notify of catEditorListeners)notify(editing);}
}
function continueCatFurnitureEditing(){
  if(compactMode){setMenuOpen(false);return;}
  if(catAutonomyMode&&catEditorActive)setMenuOpen(true);
}

let catWalkRaf=0;
let draft=null;
let metrics=null;
let hitRegions=[];
let activeDrag=null;
let editorReady=false;
let statusTimer=null;
const compactUI=compactMode?createCompactUI({app,editor,menuToggle,say}):null;
const iconFor={bed:'▰',desk:'▱',chair:'▣',bookshelf:'▤'};
const inventoryImageFor={
  bed:furnitureV2Mode||bedV2Mode?BED_V2_FILES[0]:null,
  desk:deskIllustratedBBooksMode?DESK_ILLUSTRATED_B_BOOKS_FILES[0]:null,
  chair:chairIllustratedAMode?CHAIR_ILLUSTRATED_A_FILES[0]:null,
  bookshelf:bookshelfIllustratedBBooksMode?BOOKSHELF_ILLUSTRATED_B_BOOKS_FILES[0]:null,
};
const isRugDraft=()=>draft?.kind==='floor-decoration';
const isClockDraft=()=>draft?.kind==='wall-decoration';

function say(message) {
  status.textContent=message;
  clearTimeout(statusTimer);
  statusTimer=setTimeout(()=>{status.textContent='';},2400);
}
function setMenuOpen(open) {
  if(open)shop?.close();
  app.classList.toggle('menu-open',open);
  menuToggle.setAttribute('aria-expanded',String(open));
  compactUI?.sync({hasDraft:Boolean(draft),menuOpen:open});
  syncCatEditor();draw();
}
menuToggle.addEventListener('click',()=>{if(!draft) setMenuOpen(compactMode?!app.classList.contains('menu-open'):true);});
menuClose.addEventListener('click',()=>setMenuOpen(false));

function draw() {
  if(!metrics) return;
  syncCatEditor();
  const renderedCat=catAutonomyMode?(catEditorActive?null:catAutonomySample):catBehaviorSample;
  hitRegions=drawRoom(context,metrics,state,isRugDraft()||isClockDraft()?null:draft,{bedV2Mode,furnitureV2Mode,bookshelfV9Mode,bookshelfIllustratedBBooksMode,deskV4Mode,chairV3Mode,chairV4Mode,floorMaterialId,deskStyleCMode,deskIllustratedBBooksMode,chairIllustratedAMode,roundRug,rugDraft:isRugDraft()?draft:null,wallClock,clockDraft:isClockDraft()?draft:null,catAction:renderedCat?.temporaryAction??renderedCat?.importedBehavior?.id,cat:renderedCat?.cat??(catAutonomyMode?null:cat),catFrameIndex:renderedCat?renderedCat.frameIndex:catFrameIndex,
    catWalkStyle:renderedCat?.walkStyle??catWalkStyle,catLieTailWagFrameIndex:renderedCat?.lieTailWagFrameIndex,
    catSitTailWagFrameIndex:renderedCat?.sitTailWagFrameIndex,
    catCurledSleepBreatheFrameIndex:renderedCat?.curledSleepBreatheFrameIndex,
    importedCatSprite:importedBehaviorSprite(renderedCat)});
  document.querySelector('#placed-count').textContent=`${state.instances.filter(item=>item.placed).length+(roundRug?.placed?1:0)+(wallClock?.placed?1:0)}こ`;
}

function resizeCanvas() {
  const rect=canvas.getBoundingClientRect();
  if(rect.width<2||rect.height<2) return;
  const ratio=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.round(rect.width*ratio);
  canvas.height=Math.round(rect.height*ratio);
  context.setTransform(ratio,0,0,ratio,0,0);
  metrics=makeMetrics(rect.width,rect.height,state.room);
  const interrupted=activeDrag;
  activeDrag=null; // A resize/orientation change cannot commit a half-dragged state.
  if(interrupted&&draft) {editorReady=true;setMenuOpen(false);refresh();}
  draw();
}

function replayCatWalk(){
  if(!catWalkDemoMode||!loadedCat?.cat)return;
  if(catWalkRaf)cancelAnimationFrame(catWalkRaf);
  const start={...loadedCat.cat,placed:true,col:2.5,row:4.5,pose:'walk',facing:'right'};
  const walk=startCatWalk(start,performance.now(),state.room,{direction:catWalkDirection});
  if(!walk)return;
  const tick=now=>{
    const sample=sampleCatWalk(walk,now);
    cat=sample.cat;catFrameIndex=sample.frameIndex;
    draw();
    catWalkRaf=sample.complete?0:requestAnimationFrame(tick);
  };
  tick(walk.startTime);
}

async function startCatBehaviorDemo(){
  const sleepOnly=catBehaviorMode==='curled-sleep-breathe';
  const additionalBehaviors=catBehaviorMode==='demo'?importedDemoBehaviors():[];
  const demo=createCatBehaviorDemo(state.room,{sleepOnly,behavior:importedBehavior,additionalBehaviors});
  catBehaviorStatus.textContent='行動デモ · 読み込み中';
  const ready=await Promise.all([
    loadCatSprites(draw),
    ...(importedBehavior?[loadImportedBehaviorFrames(importedBehavior)]:[loadCatCurledSleepBreatheFrames()]),
    ...additionalBehaviors.map(loadImportedBehaviorFrames),
    ...(sleepOnly||importedBehavior?[]:[
      loadCatLieTailWagFrames(),
      loadCatSitTailWagFrames(),
      ...Object.entries(catBehaviorWalkOptions).map(([direction,style])=>loadCatWalkFrames(()=>{},style,direction)),
    ]),
  ]);
  if(!demo||!ready.every(Boolean)){
    catBehaviorStatus.textContent='行動デモを開始できませんでした';
    return;
  }
  const start=performance.now();
  let previousIndex=-1;
  let previousTailFrame=null;
  const tick=now=>{
    catBehaviorSample=sampleCatBehaviorDemo(demo,now-start);
    const {index,label,lieTailWagFrameIndex,sitTailWagFrameIndex,curledSleepBreatheFrameIndex}=catBehaviorSample;
    if(curledSleepBreatheFrameIndex===null){
      if('curledSleepBreatheFrame' in catBehaviorStatus.dataset)delete catBehaviorStatus.dataset.curledSleepBreatheFrame;
    }else if(catBehaviorStatus.dataset.curledSleepBreatheFrame!==String(curledSleepBreatheFrameIndex+1)){
      catBehaviorStatus.dataset.curledSleepBreatheFrame=String(curledSleepBreatheFrameIndex+1);
    }
    if(sitTailWagFrameIndex===null){
      if('sitTailWagFrame' in catBehaviorStatus.dataset)delete catBehaviorStatus.dataset.sitTailWagFrame;
    }else if(catBehaviorStatus.dataset.sitTailWagFrame!==String(sitTailWagFrameIndex+1)){
      catBehaviorStatus.dataset.sitTailWagFrame=String(sitTailWagFrameIndex+1);
    }
    const importedFrame=catBehaviorSample.importedFrameIndex;
    if(importedFrame==null)delete catBehaviorStatus.dataset.importedFrame;
    else if(catBehaviorStatus.dataset.importedFrame!==String(importedFrame+1))
      catBehaviorStatus.dataset.importedFrame=String(importedFrame+1);
    if(index!==previousIndex){
      catBehaviorStatus.textContent=`${index+1}/${demo.steps.length} · ${label}`;
      previousIndex=index;
    }
    if(lieTailWagFrameIndex!==previousTailFrame){
      if(lieTailWagFrameIndex===null)delete catBehaviorStatus.dataset.lieTailWagFrame;
      else catBehaviorStatus.dataset.lieTailWagFrame=String(lieTailWagFrameIndex+1);
      previousTailFrame=lieTailWagFrameIndex;
    }
    draw();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function refresh() {
  for(const button of editor.querySelectorAll('button'))button.disabled=false;
  for(const item of state.instances) {
    const button=inventory.querySelector(`[data-instance-id="${item.id}"]`);
    if(!button) continue;
    button.hidden=!owns(item.typeId);
    button.disabled=(!compactMode&&item.placed)||item.typeId==='round-table'&&roundTableSpriteStatus()!=='ready';
    button.classList.toggle('selected',draft?.id===item.id);
    button.querySelector('small').textContent=item.placed?'おへやに ある':item.typeId==='round-table'&&roundTableSpriteStatus()!=='ready'?'がぞうを かくにんちゅう':'おけるよ';
  }
  if(roundRugAMode){
    const button=inventory.querySelector(`[data-instance-id="${ROUND_RUG_ID}"]`);
    button.hidden=!owns(ROUND_RUG_ID);
    button.disabled=roundRugSpriteStatus()!=='ready';
    button.classList.toggle('selected',isRugDraft());
    button.querySelector('small').textContent=button.disabled?'よみこみちゅう':roundRug.placed?'なおせるよ':'ゆかに おく';
  }
  if(wallClockAMode){
    const button=inventory.querySelector(`[data-instance-id="${WALL_CLOCK_ID}"]`);
    button.hidden=!owns(WALL_CLOCK_ID);
    button.disabled=wallClockSpriteStatus('left')!=='ready'||wallClockSpriteStatus('right')!=='ready';
    button.classList.toggle('selected',isClockDraft());
    button.querySelector('small').textContent=button.disabled?'よみこみちゅう':wallClock.placed?'なおせるよ':'かべに おく';
  }
  editor.hidden=!(draft&&editorReady);
  app.classList.toggle('has-draft',Boolean(draft&&editorReady));
  if(draft) {
    const item=draft.proposal,type=isRugDraft()?{name:'まるラグ'}:isClockDraft()?{name:'かべどけい'}:FURNITURE_TYPES[item.typeId];
    document.querySelector('#cancel-button').textContent=`× ${draft.before.placed?'もどす':'やめる'}`;
    document.querySelector('#editor-name').textContent=type.name;
    document.querySelector('#editor-position').textContent=draft.mode==='store'?'しまう？':
      !(isRugDraft()?Number.isInteger(item.centerX)&&Number.isInteger(item.centerY):isClockDraft()?Number.isInteger(item.position)&&Number.isInteger(item.height):Number.isInteger(item.x)&&Number.isInteger(item.y))?isClockDraft()?'かべに おいてね':'ゆかに おいてね':
        draft.valid?'ここで いいかな？':'ここには おけないよ';
    document.querySelector('#confirm-button').disabled=!draft.valid;
    document.querySelector('#rotate-button').disabled=draft.mode==='store'||isRugDraft();
    document.querySelector('#rotate-button').textContent=isClockDraft()?'↔ かべを かえる':'⤵ まわす';
    document.querySelector('#store-button').disabled=draft.mode==='store';
  }
  compactUI?.sync({hasDraft:Boolean(draft),menuOpen:app.classList.contains('menu-open')});
  if(savePending)for(const b of editor.querySelectorAll('button'))b.disabled=true;
  if(persistenceBlocked&&draft)for(const id of ['confirm-button','rotate-button','store-button'])document.getElementById(id).disabled=true;
  draw();publish();
}

function bindInventoryCard(button,createDraft,kind,message) {
  const select=()=>{
    if(savePending||persistenceBlocked){say('きろくを かくにんしてね');return false;}
    if(button.disabled||draft||!owns(button.dataset.type))return false;
    shop?.close();
    draft=createDraft();editorReady=false;say(message);refresh();return true;
  };
  // A touch on a card must remain available to the list's native vertical scroll.
  // A short tap enters editing; mouse/pen dragging retains the existing shortcut.
  button.addEventListener('pointerdown',event=>{
    if(event.pointerType==='touch'||event.pointerType==='mouse'&&event.button!==0||!select())return;
    event.preventDefault();
    activeDrag={pointerId:event.pointerId,kind,startX:event.clientX,startY:event.clientY,moved:false};
    button.setPointerCapture?.(event.pointerId);
  });
  button.addEventListener('click',()=>{
    if(select()){editorReady=true;setMenuOpen(false);refresh();}
  });
}

for(const item of state.instances) {
  const type=FURNITURE_TYPES[item.typeId],button=document.createElement('button');
  button.type='button';button.className='furniture-card';button.dataset.instanceId=item.id;button.dataset.type=item.typeId;
  button.setAttribute('aria-label',`${type.name}を えらぶ`);
  const image=item.typeId==='round-table'?ROUND_TABLE_A_URL:inventoryImageFor[item.typeId];
  button.innerHTML=`<span class="icon" aria-hidden="true">${image?`<img src="${image.href}" alt="">`:iconFor[item.typeId]}</span><span class="info"><span>${type.name}</span><small>おけるよ</small></span>`;
  bindInventoryCard(button,()=>startDraft(state,item.id),'inventory',`${type.name}を ゆかへ うごかしてね`);
  inventory.append(button);
}
if(roundRugAMode){
  const button=document.createElement('button');button.type='button';button.className='furniture-card';
  button.dataset.instanceId=ROUND_RUG_ID;button.dataset.type=ROUND_RUG_ID;
  button.setAttribute('aria-label','まるラグを えらぶ');
  button.innerHTML=`<span class="icon" aria-hidden="true"><img src="${ROUND_RUG_A_URL.href}" alt=""></span><span class="info"><span>まるラグ</span><small>おけるよ</small></span>`;
  bindInventoryCard(button,()=>startRoundRugDraft(roundRug,state.room),'inventory-rug','まるラグを ゆかへ うごかしてね');inventory.append(button);
}
if(wallClockAMode){
  const button=document.createElement('button');button.type='button';button.className='furniture-card';
  button.dataset.instanceId=WALL_CLOCK_ID;button.dataset.type=WALL_CLOCK_ID;
  button.setAttribute('aria-label','かべどけいを えらぶ');
  button.innerHTML=`<span class="icon" aria-hidden="true"><img src="${WALL_CLOCK_LEFT_A_URL.href}" alt=""></span><span class="info"><span>かべどけい</span><small>おけるよ</small></span>`;
  bindInventoryCard(button,()=>startWallClockDraft(wallClock,state.room),'inventory-clock','かべどけいを かべへ うごかしてね');inventory.append(button);
}

function localPoint(event) {
  const rect=canvas.getBoundingClientRect();
  return {x:event.clientX-rect.left,y:event.clientY-rect.top,
    inside:event.clientX>=rect.left&&event.clientX<rect.right&&event.clientY>=rect.top&&event.clientY<rect.bottom};
}

function positionAtPointer(event) {
  if(isClockDraft()){
    const point=localPoint(event),wall=point.inside?wallAtPoint(metrics,point.x,point.y):null;
    if(wall){const coordinates=wallCoordinates(metrics,wall,point.x,point.y);
      draft=moveWallClockDraft(draft,state.room,wall,Math.round(coordinates.position),Math.round(coordinates.height));
      say(draft.valid?'✓ ここに おけるよ':'× かべから はみでるよ');}
    else{draft={...draft,valid:false};say('× かべの うえに おいてね');}
    refresh();return;
  }
  if(isRugDraft()){
    const point=localPoint(event),grid=point.inside?screenToGrid(metrics,point.x,point.y):null;
    if(grid){draft=moveRoundRugDraft(draft,state.room,Math.round(grid.col),Math.round(grid.row));
      say(draft.valid?'✓ ここに おけるよ':'× ゆかから はみでるよ');}
    else{draft={...draft,valid:false};say('× ゆかの うえに おいてね');}
    refresh();return;
  }
  const point=localPoint(event),cell=point.inside?cellAtPoint(metrics,point.x,point.y):null;
  if(cell) {draft=moveDraft(state,draft,cell.x,cell.y);say(draft.valid?'✓ ここに おけるよ':'× ここには おけないよ');}
  else {draft={...draft,valid:false};say('× ゆかの うえに おいてね');}
  refresh();
}

canvas.addEventListener('pointerdown',event=>{
  if(event.pointerType==='mouse'&&event.button!==0) return;
  if(savePending||persistenceBlocked)return;
  // Future cat input belongs before this furniture-only gate; no cat action is added.
  if(!furnitureInputAllowed(compactMode,Boolean(draft),app.classList.contains('menu-open')))return;
  event.preventDefault();
  const point=localPoint(event);
  if(!draft) {
    const target=hitRoomTarget(hitRegions,metrics,roundRug,
      roundRugAMode&&roundRugSpriteStatus()==='ready',point.x,point.y,wallClockAMode?wallClock:null);
    if(!target)return;
    const type=target.kind==='floor-decoration'?ROUND_RUG_ID:target.kind==='wall-decoration'?WALL_CLOCK_ID:state.instances.find(i=>i.id===target.id)?.typeId;
    if(!owns(type))return;
    const rugHit=target.kind==='floor-decoration',clockHit=target.kind==='wall-decoration';
    draft=rugHit?startRoundRugDraft(roundRug,state.room):clockHit?startWallClockDraft(wallClock,state.room):startDraft(state,target.id);
    editorReady=false;
    activeDrag={pointerId:event.pointerId,kind:rugHit?'existing-rug':clockHit?'existing-clock':'existing',startX:event.clientX,startY:event.clientY,
      x:rugHit?draft.proposal.centerX:clockHit?draft.proposal.position:draft.proposal.x,
      y:rugHit?draft.proposal.centerY:clockHit?draft.proposal.height:draft.proposal.y,moved:false};
    say(clockHit?'うごかす？ かべを かえる？ しまう？':'うごかす？ まわす？ しまう？');
  } else if(draft.mode!=='store') {
    if(isRugDraft()&&draft.before.placed&&!pointInRoundRug(metrics,draft.proposal,point.x,point.y))return;
    if(isClockDraft()&&draft.before.placed&&!wallClockHit(metrics,draft.proposal,point.x,point.y))return;
    activeDrag={pointerId:event.pointerId,kind:isRugDraft()&&draft.before.placed?'existing-rug':isClockDraft()&&draft.before.placed?'existing-clock':'draft',
      startX:event.clientX,startY:event.clientY,x:draft.proposal.centerX,y:draft.proposal.centerY,moved:false};
    if((!isRugDraft()&&!isClockDraft())||!draft.before.placed)positionAtPointer(event);
  } else return;
  canvas.setPointerCapture?.(event.pointerId);
  refresh();
});

function updateDrag(event) {
  if(savePending||!activeDrag||event.pointerId!==activeDrag.pointerId||!draft) return;
  event.preventDefault();
  const drag=activeDrag;
  if(Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)>5) drag.moved=true;
  if(!drag.moved&&['existing','existing-rug','existing-clock'].includes(drag.kind)) return;
  if(isClockDraft()){positionAtPointer(event);return;}
  if(drag.kind==='existing'||drag.kind==='existing-rug') {
    const dx=event.clientX-drag.startX,dy=event.clientY-drag.startY;
    const sx=dx/metrics.halfW,sy=dy/metrics.halfH;
    const x=drag.x+Math.round((sx+sy)/2),y=drag.y+Math.round((sy-sx)/2);
    const point=localPoint(event);
    if(point.inside) {draft=isRugDraft()?moveRoundRugDraft(draft,state.room,x,y):moveDraft(state,draft,x,y);say(draft.valid?'✓ ここに おけるよ':'× ここには おけないよ');}
    else {draft={...draft,valid:false};say('× ゆかの うえに もどしてね');}
    refresh();
  } else positionAtPointer(event);
}

window.addEventListener('pointermove',updateDrag,{passive:false});
window.addEventListener('pointerup',event=>{
  if(!activeDrag||event.pointerId!==activeDrag.pointerId) return;
  if(activeDrag.moved) updateDrag(event);
  activeDrag=null;
  if(draft) {editorReady=true;setMenuOpen(false);}
  if(draft&&!draft.valid) say('× ここには おけないよ');
  refresh();
});
window.addEventListener('pointercancel',event=>{
  if(!activeDrag||event.pointerId!==activeDrag.pointerId) return;
  activeDrag=null;
  if(draft) {editorReady=true;setMenuOpen(false);}
  say(draft?.before.placed?'つづけるか もどしてね':'つづけるか やめてね');refresh();
});

document.querySelector('#rotate-button').addEventListener('click',()=>{
  if(savePending||!draft||isRugDraft()) return;
  draft=isClockDraft()?switchWallClockDraft(draft,state.room):rotateDraft(state,draft);
  say(draft.valid?isClockDraft()?'✓ かべを かえたよ':'✓ まわしたよ':'× ここでは まわせないよ');refresh();
});
document.querySelector('#store-button').addEventListener('click',()=>{
  if(savePending||!draft) return;
  if(!draft.before.placed) {draft=null;continueCatFurnitureEditing();say('もとに もどしたよ');refresh();return;}
  draft=isRugDraft()?storeRoundRugDraft(draft):isClockDraft()?storeWallClockDraft(draft):storeDraft(draft);say('しまう？');refresh();
});
document.querySelector('#cancel-button').addEventListener('click',()=>{
  if(savePending||!draft) return;
  const wasPlaced=draft.before.placed;
  state=cancelDraft(state);draft=null;activeDrag=null;continueCatFurnitureEditing();
  say(wasPlaced?'もどしたよ':'やめたよ');refresh();
});
document.querySelector('#confirm-button').addEventListener('click',async()=>{
 if(savePending||persistenceBlocked||!draft||!draft.valid)return;
 const type=isRugDraft()?ROUND_RUG_ID:isClockDraft()?WALL_CLOCK_ID:draft.proposal.typeId;
 const rugMode=isRugDraft(),clockMode=isClockDraft(),next=rugMode?commitRoundRugDraft(draft,state.room):clockMode?commitWallClockDraft(draft,state.room):commitDraft(state,draft);
 if(!next)return;
 const stored=draft.mode==='store';savePending=true;refresh();
 try{
  const ownership=await readEconomy();if(!ownership.inventory.some(i=>i.itemId===type))throw Object.assign(Error('NOT_OWNED'),{code:'NOT_OWNED'});
  const staged=rugMode?saveRoundRug(rugStorage,next,state.room):clockMode?saveWallClock(previewStorage,next,state.room):saveRoom(next,previewStorage);
  if(!staged)throw Error('PLACEMENT_INVALID');await roomStorage.persist();
  if(rugMode)roundRug=next;else if(clockMode)wallClock=next;else state=next;
  draft=null;activeDrag=null;continueCatFurnitureEditing();say(`✓ ${stored?'しまったよ':'おいたよ'}`);
 }catch(error){roomStorage.rollback();if(error.code==='PLACEMENT_CONFLICT'||error.code==='PLACEMENT_CORRUPT'){persistenceBlocked=true;showPersistenceWarning('ほかの がめんで かわったよ。よみなおしてね');}say('きろく できなかったよ。まだ ほぞんしていないよ');}
 finally{savePending=false;refresh();}
});

window.addEventListener('keydown',event=>{
  if(catWalkDemoMode&&!draft&&event.key.toLowerCase()==='r'&&!event.target?.closest?.('input,textarea,[contenteditable]')){
    event.preventDefault();replayCatWalk();return;
  }
  if(savePending||!draft) return;
  // Native compact buttons own Enter/Space; Canvas shortcuts must not confirm a focused rotate/cancel button.
  if(compactMode&&event.key!=='Escape'&&event.target?.closest?.('button,a,input,textarea,[contenteditable]'))return;
  if(event.key==='Escape') {event.preventDefault();document.querySelector('#cancel-button').click();}
  else if(event.key.toLowerCase()==='r'&&!isRugDraft()) {event.preventDefault();document.querySelector('#rotate-button').click();}
  else if(event.key==='Enter'&&draft.valid) {event.preventDefault();document.querySelector('#confirm-button').click();}
  else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)&&draft.mode!=='store') {
    event.preventDefault();
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];
    if(isClockDraft()){
      draft=moveWallClockDraft(draft,state.room,draft.proposal.wall,
        (draft.proposal.position??(draft.proposal.wall==='left'?4:3))+delta[0],(draft.proposal.height??2)-delta[1]);
      say(draft.valid?'✓ ここに おけるよ':'× ここには おけないよ');refresh();return;
    }
    const x=(isRugDraft()?draft.proposal.centerX:draft.proposal.x)??2;
    const y=(isRugDraft()?draft.proposal.centerY:draft.proposal.y)??2;
    draft=isRugDraft()?moveRoundRugDraft(draft,state.room,x+delta[0],y+delta[1]):moveDraft(state,draft,x+delta[0],y+delta[1]);
    say(draft.valid?'✓ ここに おけるよ':'× ここには おけないよ');refresh();
  }
});

shop=createShop({app,images:{...inventoryImageFor,'round-table':ROUND_TABLE_A_URL,[ROUND_RUG_ID]:ROUND_RUG_A_URL,[WALL_CLOCK_ID]:WALL_CLOCK_LEFT_A_URL},hasDraft:()=>Boolean(draft),closeFurniture:()=>setMenuOpen(false),onOwnership:ids=>{owned=ids;refresh();publish();},observe:()=>publish()});
function publish(){}
function showPersistenceWarning(text){let banner=document.querySelector('#persistence-warning');if(!banner){banner=document.createElement('div');banner.id='persistence-warning';banner.className='integration-warning';banner.setAttribute('role','alert');app.append(banner);}banner.textContent=text;}
if(persistenceBlocked)showPersistenceWarning('きろくを かくにん中。へんこうは おやすみだよ');
for(const homeLink of document.querySelectorAll('.home-button,.portrait-home-button')){
 homeLink.href=new URL('./../../../index.html',import.meta.url).href;
 homeLink.addEventListener('click',event=>{if(savePending||shop?.isPending()){event.preventDefault();say('ほぞんを かくにん中だよ');document.querySelector('#portrait-home-status').textContent='ほぞんを かくにん中だよ';return;}if(draft)document.querySelector('#cancel-button').click();shop?.close();});
}
window.addEventListener('beforeunload',event=>{if(savePending||shop?.isPending()){event.preventDefault();event.returnValue='';}});
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});

new ResizeObserver(resizeCanvas).observe(canvas);
window.addEventListener('resize',resizeCanvas);
refresh();resizeCanvas();
loadCMaterials(draw,floorMaterialId);
if(furnitureV2Mode) loadFurnitureV2Sprites(draw);
else if(bedV2Mode) loadBedV2Sprites(draw);
if(bookshelfV9Mode) loadBookshelfV9Sprites(draw);
if(bookshelfIllustratedBBooksMode) loadBookshelfIllustratedBBooksSprites(draw);
if(deskIllustratedBBooksMode) {loadDeskV4Sprites(draw);loadDeskStyleCSprites(draw);loadDeskIllustratedBBooksSprites(draw);}
else if(deskStyleCMode) loadDeskStyleCSprites(draw);
else if(deskV4Mode) loadDeskV4Sprites(draw);
if(chairV3Mode) loadChairV3Sprites(draw);
if(chairV4Mode) loadChairV4Sprites(draw);
if(chairIllustratedAMode) {loadChairV4Sprites(draw);loadChairIllustratedASprites(draw);}
if(roundTableAMode) loadRoundTableASprite(()=>{refresh();if(roundTableSpriteStatus()==='failed')say('× まるテーブルの がぞうを よみこめないよ')});
if(roundRugAMode) loadRoundRugSprite(()=>{refresh();if(roundRugSpriteStatus()==='failed')say('× まるラグの がぞうを よみこめないよ')});
if(wallClockAMode) loadWallClockSprites(()=>{refresh();if(wallClockSpriteStatus('left')==='failed'||wallClockSpriteStatus('right')==='failed')say('× かべどけいの がぞうを よみこめないよ')});
if(catAutonomyMode)startCatAutonomyPreview({getState:()=>state,getRug:()=>roundRug,isEditing:()=>catEditorActive,
  spawnVisible:point=>{
    const fraction=seatedCatVisibility(metrics,state,point,{bedV2Mode,furnitureV2Mode,bookshelfV9Mode,bookshelfIllustratedBBooksMode,
      deskV4Mode,deskStyleCMode,deskIllustratedBBooksMode,chairV3Mode,chairV4Mode,chairIllustratedAMode});
    return fraction!==null&&fraction>=.70;
  },
  subscribeEditing:notify=>{catEditorListeners.add(notify);return ()=>catEditorListeners.delete(notify);},
  onSample:sample=>{catAutonomySample=sample;draw();},status:catBehaviorStatus,
  seed:Number(params.get('cat-autonomy-seed')??1),tempo:params.get('cat-autonomy-tempo')});
else if(catBehaviorDemoMode)startCatBehaviorDemo();
else if(catMode)loadCatSprites(draw);
if(catDownLeftNeutralMode)loadCatDownLeftNeutralSprite(draw);
if(catDownLeftF1CandidateMode)loadCatDownLeftF1CandidateSprite(draw);
if(catUpRightNeutralMode)loadCatUpRightNeutralSprite(draw);
if(catUpRightNeutralV2Mode)loadCatUpRightNeutralV2Sprite(draw);
if(catUpRightF1V1Mode)loadCatUpRightF1V1Sprite(draw);
if(catUpRightF2V1Mode)loadCatUpRightF2V1Sprite(draw);
if(catUpRightF2V2Mode)loadCatUpRightF2V2Sprite(draw);
if(catUpRightF3V1Mode)loadCatUpRightF3V1Sprite(draw);
if(catUpRightF4V1Mode)loadCatUpRightF4V1Sprite(draw);
if(catUpRightF4V2Mode)loadCatUpRightF4V2Sprite(draw);
if(catWalkDemoMode)loadCatWalkFrames(draw,catWalkStyle,catWalkDirection).then(ready=>{if(ready)replayCatWalk()});
if(loaded.recovered) say('× きろくが よめなかったよ');
if(loadedRug?.recovered) say('× まるラグの きろくが よめなかったよ');
if(loadedClock?.recovered) say('× かべどけいの きろくが よめなかったよ');
