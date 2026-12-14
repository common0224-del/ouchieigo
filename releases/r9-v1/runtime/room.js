import{pageSaves,createSaveNotice,installUnsavedGuard}from'./save-state.js';
import{createRoomAudioToggle}from'./room-audio-toggle.js';
import{clearOutside,outsideDrag}from'../room/outside-room.js';
import{createStorageFeedback}from'./storage-feedback.js';
import{createCatTapGesture}from'../room/cat-interaction-c.js';
import{createRoomAudio,createCatAudioHit,productAudio}from'./room-audio.js';
import {createInventoryPresentation,ENGLISH_NAMES,uiIcon} from './catalog-ui.js';
import {createEditHistory,restoreEdit,validEditScene,sameRecord} from './../room/edit-undo.js';
import {createUndoButton} from './../room/edit-undo-ui.js';
import {beginChildDrag,floatingChildGeometry,childAttachmentTargets,chooseChildTarget,sameChildPlacement} from './../room/child-attachment-drag.js';
import {createStorageDrop,resolveRoomDrop} from './../room/storage-drop.js';
import {createGestureMachine} from './../room/direct-gestures.js';
import {TV_ID,TV_INSTANCE_ID,emptyTV,canAttachTV,recoverTV,saveTV,startTVDraft,attachTVDraft,storeTVDraft,stageSurfaceChange,extendTVStands,televisionAfterParent} from './../room/surface-attachment.js';
import {LAMP_THUMBNAIL_URL,loadLampSprite,lampSpriteStatus} from './../room/floor-lamp-sprite.js';
import {CHEST_THUMBNAIL_URL,loadChestSprites,chestSpriteStatus} from './../room/chest-of-drawers-sprite.js';
import {TV_THUMBNAIL_URL,TV_STAND_THUMBNAIL_URL,loadTVSprites,tvSpriteStatus} from './../room/tv-sprites.js';
import {PLANT_THUMBNAIL_URL,loadPlantSprites,plantSpriteStatus} from './../room/plant-sprite.js';
import {SOFA_THUMBNAIL_URL,loadSofaSprites,sofaSpriteStatus} from './../room/sofa-sprite.js';
import {loadWindows,extendWindows,saveWindows} from './../room/window-records.js';
import {CURTAIN_ID,CURTAIN_INSTANCE_ID,emptyCurtain,curtainParent,canAttachCurtain,recoverCurtain,saveCurtain,startCurtainDraft,attachCurtainDraft,storeCurtainDraft,stageWindowWithCurtain} from './../room/curtain-attachment.js';
import {CURTAIN_THUMBNAIL_URL,loadCurtainSprites,curtainSpriteStatus} from './../room/curtain-sprite.js';
import {WINDOW_ID,WINDOW_INSTANCE_ID,loadWindow,saveWindow,validWallItem,wallItemsOverlap} from './../room/wall-decoration-c.js';
import {WINDOW_LEFT_URL,WINDOW_THUMBNAIL_URL,loadWindowSprites,windowSpriteStatus,windowHit} from './../room/window-sprite.js';
import {createCompactUI,furnitureInputAllowed} from './../room/ui-compact-v1/ui.js';
import {startCatAutonomyPreview} from './../room/cat-autonomy-preview-c.js';
import {importedBehaviorFor,importedDemoBehaviors,loadImportedBehaviorFrames,importedBehaviorSprite} from './../room/cat-behavior-import-registry-c.js';
import {makeMetrics,screenToGrid,cellAtPoint,gridToScreen} from './../room/coordinates.js';
import {FURNITURE_TYPES,createInstance,dimensions} from './../room/furniture.js';
import {canPlace,startDraft,moveDraft,rotateDraft,storeDraft,commitDraft,cancelDraft} from './../room/placement.js';
import {STORAGE_KEY,loadRoom,saveRoom} from './../room/storage.js';
import {drawRoom,hitRoomTarget,hitFurniture,seatedCatVisibility} from './../room/renderer-c.js';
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
import {PICTURE_ID,emptyPicture,loadPicture,savePicture,pictureConflicts} from './../room/framed-picture.js';
import {PICTURE_THUMBNAIL_URL,loadPictureSprites,pictureSpriteStatus,pictureHit} from './../room/framed-picture-sprite.js';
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
const initialEconomy=await readEconomy();
const roomStorage=await openPlacementStore({starterItemId:initialEconomy.inventory.find(i=>i.source==='starter')?.itemId});
window.addEventListener('pagehide',()=>roomStorage.close(),{once:true});
let persistenceBlocked=false,savePending=false;
import {createInteriorUI} from './interior-ui.js';
import {defaultInterior,loadInterior,saveInterior,validInterior,ownsInteriorChoice,interiorMaterials} from '../room/interior-state.js';
import {ensureMaterialImage} from '../room/materials-c.js';
import {createShop} from './shop.js';

let owned=new Set(initialEconomy.inventory.map(i=>i.itemId)),windowQuantity=initialEconomy.inventory.find(i=>i.itemId===WINDOW_ID)?.quantity??0,ownershipError=null;
let standQuantity=initialEconomy.inventory.find(i=>i.itemId==='tv-stand')?.quantity??0;
let shop=null,interiorUI=null,inventoryPresentation=null;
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
const loadedInterior=loadInterior(roomStorage,owned);let interior=loadedInterior.interior,interiorPreview=null;if(loadedInterior.recovered)persistenceBlocked=true;
if(fresh&&previousNamespace) {
  try {
    const oldKey=`${previousNamespace}-${STORAGE_KEY}`;
    if(sessionStorage.getItem(oldKey)!==null) {
      const previous=loadRoom({getItem:key=>sessionStorage.getItem(`${previousNamespace}-${key}`)});
      if(!previous.recovered)state=previous.state; // Copy into memory; never write the old namespace.
    }
  } catch { /* Storage may be unavailable; keep the fresh room usable. */ }
}

if(roundTableAMode&&!state.instances.some(item=>item.id==='round-table-1'))
  state={...state,instances:[...state.instances,createInstance('round-table-1','round-table')]};
if(!state.instances.some(i=>i.id==='floor-lamp-1'))state={...state,instances:[...state.instances,createInstance('floor-lamp-1','floor-lamp')]};
if(!state.instances.some(i=>i.id==='chest-of-drawers-1'))state={...state,instances:[...state.instances,createInstance('chest-of-drawers-1','chest-of-drawers')]};
state={...state,instances:state.instances.map(i=>owns(i.typeId)?i:{...i,placed:false,x:null,y:null})};
if(!state.instances.some(i=>i.id==='sofa-1'))state={...state,instances:[...state.instances,createInstance('sofa-1','sofa')]};
if(!state.instances.some(i=>i.id==='plant-1'))state={...state,instances:[...state.instances,createInstance('plant-1','plant')]};
state=extendTVStands(state,standQuantity);
const loadedTV=recoverTV(previewStorage,state);let television=loadedTV.tv;
if(television.placed&&(!owns(TV_ID)||!owns('tv-stand')))television=emptyTV();
if(loadedTV.recovered){try{if(!saveTV(previewStorage,television))throw Error('TV_RECOVERY');await roomStorage.persist();}catch{roomStorage.rollback();persistenceBlocked=true;}}
// Initial placement is created only once by the atomic placement adapter.
const loadedRug=roundRugAMode?loadRoundRug(rugStorage,state.room):null;
let roundRug=loadedRug?.rug??null;if(roundRug&&!owns(ROUND_RUG_ID))roundRug={...roundRug,placed:false,centerX:null,centerY:null};
const loadedClock=wallClockAMode?loadWallClock(previewStorage,state.room):null;
let wallClock=loadedClock?.clock??null;if(wallClock&&!owns(WALL_CLOCK_ID))wallClock={...wallClock,placed:false,position:null,height:null};
const loadedWindow=loadWindows(previewStorage,state.room,windowQuantity);
let windowItems=loadedWindow.windows,windowItem=windowItems[0];
if(loadedWindow.recovered||windowItems.some(p=>wallItemsOverlap(p,wallClock)))persistenceBlocked=true;
const loadedPicture=loadPicture(previewStorage,state.room);let picture=loadedPicture.picture;if(!owns(PICTURE_ID))picture=emptyPicture();if(loadedPicture.recovered)persistenceBlocked=true;
const loadedCurtain=recoverCurtain(previewStorage,windowItems,state.room,wallClock);
let curtain=loadedCurtain.curtain;
if(pictureConflicts(picture,windowItems,wallClock,curtain))persistenceBlocked=true;
if(curtain.placed&&(!owns(CURTAIN_ID)||!owns(WINDOW_ID))){curtain=emptyCurtain();loadedCurtain.recovered=true;}
if(loadedCurtain.recovered){
 try{if(!saveCurtain(previewStorage,curtain))throw Error('ATTACHMENT_RECOVERY');await roomStorage.persist();}
 catch{roomStorage.rollback();persistenceBlocked=true;}
}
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
let catAutonomyControl=null;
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
// Transient UI origin only; never persisted or added to Undo.
let inventoryReturn=null;
let statusTimer=null;
const compactUI=compactMode?createCompactUI({app,editor,menuToggle,say}):null;
const roomAudio=createRoomAudio({app});
const settingSaveNotice=createSaveNotice();installUnsavedGuard();
document.querySelectorAll('.home-button,.portrait-home-button').forEach(button=>button.addEventListener('click',event=>{if(!pageSaves.retry()){event.preventDefault();event.stopImmediatePropagation();settingSaveNotice.sync();}},true));
const catAudioHit=createCatAudioHit();
const storageDrop=createStorageDrop({app,say,onActivate:()=>{if(draft)requestStorage();else say('かぐを ドラッグして、はこの うえで はなしてね');}});
const storageFeedback=createStorageFeedback({app,storageDrop});
let marginPress=null;
const editHistory=createEditHistory();
const completedOperations=editHistory.entries;
let undoPending=false;
const undoButton=createUndoButton({app,onUndo:undoEdit});
const iconFor={bed:'▰',desk:'▱',chair:'▣',bookshelf:'▤'};
const inventoryImageFor={'floor-lamp':LAMP_THUMBNAIL_URL,'chest-of-drawers':CHEST_THUMBNAIL_URL,tv:TV_THUMBNAIL_URL,'tv-stand':TV_STAND_THUMBNAIL_URL,plant:PLANT_THUMBNAIL_URL,sofa:SOFA_THUMBNAIL_URL,
  bed:furnitureV2Mode||bedV2Mode?BED_V2_FILES[0]:null,
  desk:deskIllustratedBBooksMode?DESK_ILLUSTRATED_B_BOOKS_FILES[0]:null,
  chair:chairIllustratedAMode?CHAIR_ILLUSTRATED_A_FILES[0]:null,
  bookshelf:bookshelfIllustratedBBooksMode?BOOKSHELF_ILLUSTRATED_B_BOOKS_FILES[0]:null,
};
const isSurfaceDraft=()=>draft?.kind==='surface-attachment';
const isCurtainDraft=()=>draft?.kind==='attachment';
const rotationDisabled=()=>FURNITURE_TYPES[draft?.proposal.typeId]?.rotatable===false;
const isRugDraft=()=>draft?.kind==='floor-decoration';
const isClockDraft=()=>draft?.kind==='wall-decoration';
const isPictureDraft=()=>isClockDraft()&&draft.id===PICTURE_ID;
const wallRecord=id=>id===PICTURE_ID?picture:id===WALL_CLOCK_ID?wallClock:windowItems.find(w=>w.id===id);
const isWindowDraft=()=>isClockDraft()&&draft.proposal.typeId===WINDOW_ID;
const wallHit=(m,item,x,y)=>item?.typeId===WINDOW_ID?windowHit(m,item,x,y):item?.typeId===PICTURE_ID?pictureHit(m,item,x,y):wallClockHit(m,item,x,y);

function cancelLegacyStorage(){if(activeDrag){if(activeDrag.before)draft={...activeDrag.before};activeDrag=null;editorReady=Boolean(draft);storageDrop.end();refresh();}}
function roomContour(){const{cols,rows,wallHeight}=state.room;return[[0,rows,wallHeight],[0,0,wallHeight],[cols,0,wallHeight],[cols,0,0],[cols,rows,0],[0,rows,0]].map(([x,y,z])=>gridToScreen(metrics,x,y,z));}
function waterPoint(event,{dragging=false}={}){if(!metrics)return false;const p=localPoint(event),ignored=new Set();if(dragging&&draft){ignored.add(draft.id);if(curtain.parentInstanceId===draft.id)ignored.add(curtain.id);if(television.parentInstanceId===draft.id)ignored.add(television.id);}if(!p.inside||!clearOutside(p,roomContour())||currentTarget(event,ignored)||catTapTarget(event))return false;const e=document.elementFromPoint(event.clientX,event.clientY);return e===canvas;}
function draftAnchor(d){const i=d.before??d.proposal,wallPoint=w=>w.wall==='left'?gridToScreen(metrics,0,w.position,w.height):gridToScreen(metrics,w.position,0,w.height);if(d.kind==='wall-decoration')return wallPoint(i);if(d.kind==='attachment'){const w=windowItems.find(w=>w.id===i.parentInstanceId);if(w)return wallPoint(w);}if(d.kind==='surface-attachment'){const parent=state.instances.find(p=>p.id===i.parentInstanceId),t=parent&&FURNITURE_TYPES[parent.typeId]?dimensions(parent):null;if(parent&&t)return gridToScreen(metrics,parent.x+t.width/2,parent.y+t.depth/2);}if(d.kind==='floor-decoration')return gridToScreen(metrics,i.centerX??3,i.centerY??4);const t=FURNITURE_TYPES[i.typeId]?dimensions(i):null;return gridToScreen(metrics,(i.x??0)+(t?.width??1)/2,(i.y??0)+(t?.depth??1)/2);}

function storageOrigin(d,delta={x:0,y:0}){const h=hitRegions.find(x=>x.id===d.id)?.bounds,r=canvas.getBoundingClientRect(),a=h?{x:(h.minX+h.maxX)/2,y:(h.minY+h.maxY)/2}:draftAnchor(d);return{x:r.x+a.x+delta.x,y:r.y+a.y+delta.y};}
function markOutside(active,event){if(!active.before)return false;const delta={x:event.clientX-active.start.clientX,y:event.clientY-active.start.clientY},a=active.storageAnchor??(active.storageAnchor=draftAnchor(active.before)),pointer=localPoint(event);if(!waterPoint(event,{dragging:true})||!outsideDrag(pointer,{x:a.x+delta.x,y:a.y+delta.y},roomContour()))return false;active.storagePoint=storageOrigin(active.before,delta);draft={...active.before,direct:Boolean(active.before.direct),dragging:true,outsidePending:true,outsideDelta:delta,storagePoint:active.storagePoint};refresh();return true;}
async function storeCurrent(){if(savePending||persistenceBlocked||!draft)return;if(!draft.before.placed){draft=null;activeDrag=null;editorReady=false;refresh();return;}draft=storedProposal(draft);editorReady=true;refresh();await confirmPlacement();}
async function confirmCurrent({silentSelection=false}={}){if(savePending||persistenceBlocked||!draft)return;if(draft.direct){if(!silentSelection&&!draft.valid)return;clearDirectSelection();if(!silentSelection)roomAudio.action('confirm');return;}if(!draft.valid)return;await confirmPlacement({announce:true});}
function say(message) {
  if(status.textContent===message)return;
  status.textContent=message;
  clearTimeout(statusTimer);
  statusTimer=setTimeout(()=>{status.textContent='';},2400);
}
function setMenuOpen(open) {
  if(open)shop?.close();
  app.classList.toggle('menu-open',open);
  menuToggle.setAttribute('aria-expanded',String(open));
  compactUI?.sync({hasDraft:Boolean(draft),direct:Boolean(draft?.direct),assist:Boolean(draft?.assist),busy:savePending||Boolean(draft?.dragging),menuOpen:open});
  syncCatEditor();syncInteriorControls();draw();
}
menuToggle.addEventListener('click',()=>{if(savePending||draft?.dragging)return;if(draft?.direct){draft={...draft,assist:!draft.assist};editorReady=true;refresh();return;}if(!draft)setMenuOpen(compactMode?!app.classList.contains('menu-open'):true);});
menuClose.addEventListener('click',()=>setMenuOpen(false));

function draw() {
  if(!metrics) return;
  syncCatEditor();
  const selectionOnly=Boolean(draft?.direct&&!draft.dragging);
  const renderedCat=catAutonomyMode?(catEditorActive?null:catAutonomySample):catBehaviorSample;
  catAudioHit.clear();
  hitRegions=drawRoom(context,metrics,state,selectionOnly||isRugDraft()||isClockDraft()||isCurtainDraft()||isSurfaceDraft()?null:draft,{onAudioCat:region=>catAudioHit.record(region),selection:selectionOnly?{id:draft.id,kind:draft.kind,proposal:draft.proposal}:null,childDrag:draft?.childDrag??null,television,tvDraft:isSurfaceDraft()&&!selectionOnly?draft:null,bedV2Mode,furnitureV2Mode,bookshelfV9Mode,bookshelfIllustratedBBooksMode,deskV4Mode,chairV3Mode,chairV4Mode,floorMaterialId:interiorMaterials(interiorPreview??interior).floor,wallMaterialId:interiorMaterials(interiorPreview??interior).wall,deskStyleCMode,deskIllustratedBBooksMode,chairIllustratedAMode,roundRug,rugDraft:isRugDraft()&&!selectionOnly?draft:null,wallClock,picture,pictureDraft:isPictureDraft()&&!selectionOnly?draft:null,clockDraft:isClockDraft()&&!isWindowDraft()&&!isPictureDraft()&&!selectionOnly?draft:null,windows:windowItems,windowDraft:isWindowDraft()&&!selectionOnly?draft:null,curtain,curtainDraft:isCurtainDraft()&&!selectionOnly?draft:null,catAction:renderedCat?.temporaryAction??renderedCat?.importedBehavior?.id,cat:renderedCat?.cat??(catAutonomyMode?null:cat),catFrameIndex:renderedCat?renderedCat.frameIndex:catFrameIndex,
    catWalkStyle:renderedCat?.walkStyle??catWalkStyle,catLieTailWagFrameIndex:renderedCat?.lieTailWagFrameIndex,
    catSitTailWagFrameIndex:renderedCat?.sitTailWagFrameIndex,
    catCurledSleepBreatheFrameIndex:renderedCat?.curledSleepBreatheFrameIndex,
    importedCatSprite:importedBehaviorSprite(renderedCat)});
  document.querySelector('#placed-count').textContent=`${state.instances.filter(item=>item.placed).length+(roundRug?.placed?1:0)+(wallClock?.placed?1:0)+(picture?.placed?1:0)+windowItems.filter(p=>p.placed).length+(curtain?.placed?1:0)}こ`;
}

function resizeCanvas() {
  const rect=canvas.getBoundingClientRect();
  if(rect.width<2||rect.height<2) return;
  gestures.reset();
  const ratio=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.round(rect.width*ratio);
  canvas.height=Math.round(rect.height*ratio);
  context.setTransform(ratio,0,0,ratio,0,0);
  metrics=makeMetrics(rect.width,rect.height,state.room);
  const {cols,rows,wallHeight}=state.room;
  const roomPolygon=[[0,rows,wallHeight],[0,0,wallHeight],[cols,0,wallHeight],[cols,0,0],[cols,rows,0],[0,rows,0]].map(([x,y,z])=>{const p=gridToScreen(metrics,x,y,z);return{x:p.x+rect.left,y:p.y+rect.top};});
  storageDrop.place(roomPolygon);undoButton.place(roomPolygon);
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
  const restoreInventory=!draft?inventoryReturn:null;if(restoreInventory)inventoryReturn=null;
  syncStandCards();
  if(isSurfaceDraft())draft={...draft,valid:draft.mode==='store'||(!draft.childDrag||draft.childDrag.snapped)&&canAttachTV(draft.proposal,state)};
  if(draft?.proposal.typeId==='tv-stand'&&draft.valid){const next={...state,instances:state.instances.map(i=>i.id===draft.id?draft.proposal:i)},child=televisionAfterParent(television,next);if(child.placed&&!canAttachTV(child,next))draft={...draft,valid:false};}
  if(isClockDraft()){
    const parents=isWindowDraft()?windowItems.map(p=>p.id===draft.id?draft.proposal:p):windowItems;
    const clock=isWindowDraft()||isPictureDraft()?wallClock:draft.proposal;
    const nextChild=isWindowDraft()&&!draft.proposal.placed&&curtain.parentInstanceId===draft.id?emptyCurtain():curtain;
    const pictureOverlap=pictureConflicts(isPictureDraft()?draft.proposal:picture,parents,clock,nextChild);
    const overlap=pictureOverlap||(isWindowDraft()?parents.some(p=>p.id!==draft.id&&wallItemsOverlap(draft.proposal,p))||wallItemsOverlap(draft.proposal,wallClock):parents.some(p=>wallItemsOverlap(p,draft.proposal)));
    const childOK=!nextChild.placed||canAttachCurtain(nextChild,parents,state.room,clock);
    draft={...draft,valid:(draft.mode==='store'||draft.proposal.placed&&!draft.pointerOutside&&validWallItem(draft.proposal,state.room)&&!overlap)&&childOK};
  }
  if(isCurtainDraft())draft={...draft,valid:draft.mode==='store'||(!draft.childDrag||draft.childDrag.snapped)&&canAttachCurtain(draft.proposal,windowItems,state.room,wallClock)&&!pictureConflicts(picture,windowItems,wallClock,draft.proposal)};
  syncWindowCards();
  for(const button of editor.querySelectorAll('button'))button.disabled=false;
  for(const item of state.instances) {
    const button=inventory.querySelector(`[data-instance-id="${item.id}"]`);
    if(!button) continue;
    button.hidden=!owns(item.typeId);
    button.disabled=item.typeId==='floor-lamp'&&lampSpriteStatus()!=='ready'||item.typeId==='chest-of-drawers'&&chestSpriteStatus()!=='ready'||item.typeId==='tv-stand'&&tvSpriteStatus()!=='ready'||item.typeId==='plant'&&plantSpriteStatus()!=='ready'||item.typeId==='sofa'&&sofaSpriteStatus()!=='ready'||(!compactMode&&item.placed)||item.typeId==='round-table'&&roundTableSpriteStatus()!=='ready';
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
  {const button=inventory.querySelector('[data-instance-id="framed-picture"]');button.hidden=!owns(PICTURE_ID);button.disabled=pictureSpriteStatus('left')!=='ready'||pictureSpriteStatus('right')!=='ready';button.classList.toggle('selected',isPictureDraft());button.querySelector('small').textContent=button.disabled?'よみこみちゅう':picture.placed?'なおせるよ':'かべに おく';}
  if(wallClockAMode){
    const button=inventory.querySelector(`[data-instance-id="${WALL_CLOCK_ID}"]`);
    button.hidden=!owns(WALL_CLOCK_ID);
    button.disabled=wallClockSpriteStatus('left')!=='ready'||wallClockSpriteStatus('right')!=='ready';
    button.classList.toggle('selected',isClockDraft()&&!isWindowDraft()&&!isPictureDraft());
    button.querySelector('small').textContent=button.disabled?'よみこみちゅう':wallClock.placed?'なおせるよ':'かべに おく';
  }
  for(const button of inventory.querySelectorAll('[data-type="window"]')){
    button.hidden=!owns(WINDOW_ID);button.disabled=windowSpriteStatus('left')!=='ready'||windowSpriteStatus('right')!=='ready';button.classList.toggle('selected',isWindowDraft()&&draft.id===button.dataset.instanceId);button.querySelector('small').textContent='かべに おく';
  }
  const curtainButton=inventory.querySelector('[data-type="curtain"]');
  if(curtainButton){curtainButton.hidden=!owns(CURTAIN_ID);curtainButton.disabled=curtainSpriteStatus('left')!=='ready'||curtainSpriteStatus('right')!=='ready';curtainButton.classList.toggle('selected',isCurtainDraft());}
  const tvButton=inventory.querySelector('[data-type=tv]');if(tvButton){tvButton.hidden=!owns(TV_ID);tvButton.disabled=tvSpriteStatus()!=='ready';tvButton.classList.toggle('selected',isSurfaceDraft());}
  editor.hidden=!(draft&&editorReady&&(!draft.direct||draft.assist)&&!draft.dragging);
  app.classList.toggle('has-draft',!editor.hidden);
  app.classList.toggle('placement-controls',!editor.hidden);
  app.classList.toggle('inventory-suspended',Boolean(draft&&inventoryReturn));
  document.querySelector('#confirm-button').hidden=Boolean(draft?.direct&&!draft.assist);
  document.querySelector('#confirm-button').style.display=draft?.direct&&!draft.assist?'none':'';
  if(draft) {
    const item=draft.proposal,type=isSurfaceDraft()?{name:'テレビ'}:isCurtainDraft()?{name:'カーテン'}:isRugDraft()?{name:'まるラグ'}:isClockDraft()?{name:isPictureDraft()?'壁掛け絵':isWindowDraft()?'まど':'かべどけい'}:FURNITURE_TYPES[item.typeId];
    document.querySelector('#cancel-button').textContent='× やめる';
    document.querySelector('#editor-name').textContent=type.name;
    document.querySelector('#editor-position').textContent=isSurfaceDraft()?(draft.mode==='store'?'しまう？':draft.valid?'ここで いいかな？':'テレビだいを えらんでね'):isCurtainDraft()?(draft.mode==='store'?'しまう？':draft.valid?'ここで いいかな？':windowItems.some(p=>p.placed)?'まどを えらんでね':'まどを おいてね'):draft.mode==='store'?'しまう？':
      !(isRugDraft()?Number.isInteger(item.centerX)&&Number.isInteger(item.centerY):isClockDraft()?Number.isInteger(item.position)&&Number.isInteger(item.height):Number.isInteger(item.x)&&Number.isInteger(item.y))?isClockDraft()?'かべに おいてね':'ゆかに おいてね':
        draft.valid?'ここで いいかな？':'ここには おけないよ';
    if(draft.direct)document.querySelector('#editor-position').textContent='ボタンでも そうさできるよ';
    document.querySelector('#confirm-button').disabled=!draft.valid;
    document.querySelector('#rotate-button').disabled=draft.mode==='store'||rotationDisabled()||isRugDraft()||((isCurtainDraft()||isSurfaceDraft())&&!draft.direct);
    document.querySelector('#rotate-button').textContent=draft.direct&&(isCurtainDraft()||isSurfaceDraft())?'↔ つけかえる':isClockDraft()?'↔ かべを かえる':'⤵ まわす';
    document.querySelector('#store-button').disabled=draft.mode==='store';
  }
  compactUI?.sync({hasDraft:Boolean(draft),direct:Boolean(draft?.direct),assist:Boolean(draft?.assist),busy:savePending||Boolean(draft?.dragging),menuOpen:app.classList.contains('menu-open')});
  storageDrop.setBusy(savePending||persistenceBlocked);
 syncUndoButton();
  if(savePending)for(const b of editor.querySelectorAll('button'))b.disabled=true;
  if(persistenceBlocked&&draft)for(const id of ['confirm-button','rotate-button','store-button'])document.getElementById(id).disabled=true;
  const selectedType=draft?(isSurfaceDraft()?'tv':isCurtainDraft()?'curtain':isRugDraft()?'round-rug':isClockDraft()?(isPictureDraft()?'framed-picture':isWindowDraft()?'window':'wall-clock'):draft.proposal.typeId):null;
  inventoryPresentation?.sync({placedIds:[...state.instances,...windowItems,curtain,television,roundRug,wallClock,picture].filter(i=>i.placed).map(i=>i.id),selected:draft?{type:selectedType,name:document.querySelector('#editor-name').textContent}:null});
  draw();publish();
  if(restoreInventory){setMenuOpen(restoreInventory.open);const sc=inventory.closest('.inventory-scroll');if(sc)sc.scrollTop=restoreInventory.scrollTop;}
}

function bindInventoryCard(button,createDraft,kind,message) {
  const select=()=>{
    if(savePending||persistenceBlocked){say('きろくを かくにんしてね');return false;}
    if(button.disabled||draft||!owns(button.dataset.type))return false;
    shop?.close();
    if(app.classList.contains('menu-open'))inventoryReturn={open:true,scrollTop:inventory.closest('.inventory-scroll')?.scrollTop??0,category:document.querySelector('#furniture-panel .catalog-tabs [aria-pressed=true]')?.dataset.catalogCategory};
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

function makeFloorCard(item) {
  const type=FURNITURE_TYPES[item.typeId],button=document.createElement('button');
  button.type='button';button.className='furniture-card';button.dataset.instanceId=item.id;button.dataset.type=item.typeId;
  button.setAttribute('aria-label',`${type.name}${item.typeId==='tv-stand'?' '+item.id.split('-').at(-1):''}を えらぶ`);
  const image=item.typeId==='round-table'?ROUND_TABLE_A_URL:inventoryImageFor[item.typeId];
  button.innerHTML=`<span class="icon" aria-hidden="true">${image?`<img src="${image.href}" alt="">`:iconFor[item.typeId]}</span><span class="info"><span>${type.name}</span><small>おけるよ</small></span>`;
  bindInventoryCard(button,()=>startDraft(state,item.id),'inventory',`${type.name}を ゆかへ うごかしてね`);
  inventory.append(button);
}
for(const item of state.instances)makeFloorCard(item);
function syncStandCards(){for(const item of state.instances.filter(i=>i.typeId==='tv-stand'))if(!inventory.querySelector(`[data-instance-id="${item.id}"]`))makeFloorCard(item);}
if(roundRugAMode){
  const button=document.createElement('button');button.type='button';button.className='furniture-card';
  button.dataset.instanceId=ROUND_RUG_ID;button.dataset.type=ROUND_RUG_ID;
  button.setAttribute('aria-label','まるラグを えらぶ');
  button.innerHTML=`<span class="icon" aria-hidden="true"><img src="${ROUND_RUG_A_URL.href}" alt=""></span><span class="info"><span>まるラグ</span><small>おけるよ</small></span>`;
  bindInventoryCard(button,()=>startRoundRugDraft(roundRug,state.room),'inventory-rug','まるラグを ゆかへ うごかしてね');inventory.append(button);
}
{const button=document.createElement('button');button.type='button';button.className='furniture-card';button.dataset.instanceId=PICTURE_ID;button.dataset.type=PICTURE_ID;button.setAttribute('aria-label','壁掛け絵を えらぶ');button.innerHTML=`<span class="icon" aria-hidden="true"><img src="${PICTURE_THUMBNAIL_URL.href}" alt=""></span><span class="info"><span>壁掛け絵</span><small>かべに おく</small></span>`;bindInventoryCard(button,()=>startWallClockDraft(picture,state.room),'inventory-picture','壁掛け絵を かべへ うごかしてね');inventory.append(button);}
if(wallClockAMode){
  const button=document.createElement('button');button.type='button';button.className='furniture-card';
  button.dataset.instanceId=WALL_CLOCK_ID;button.dataset.type=WALL_CLOCK_ID;
  button.setAttribute('aria-label','かべどけいを えらぶ');
  button.innerHTML=`<span class="icon" aria-hidden="true"><img src="${WALL_CLOCK_LEFT_A_URL.href}" alt=""></span><span class="info"><span>かべどけい</span><small>おけるよ</small></span>`;
  bindInventoryCard(button,()=>startWallClockDraft(wallClock,state.room),'inventory-clock','かべどけいを かべへ うごかしてね');inventory.append(button);
}

function syncWindowCards(){
 for(const item of windowItems){
  if(inventory.querySelector(`[data-instance-id="${item.id}"]`))continue;
  const button=document.createElement('button');button.type='button';button.className='furniture-card';button.dataset.instanceId=item.id;button.dataset.type=WINDOW_ID;button.setAttribute('aria-label',`まど ${item.id.split('-').at(-1)}を えらぶ`);
  button.innerHTML=`<span class="icon" aria-hidden="true"><img src="${WINDOW_THUMBNAIL_URL.href}" alt=""></span><span class="info"><span>まど</span><small>かべに おく</small></span>`;
  bindInventoryCard(button,()=>{windowItem=windowItems.find(p=>p.id===item.id);return startWallClockDraft(windowItem,state.room)},'inventory-window','まどを かべへ うごかしてね');inventory.append(button);
 }
}
syncWindowCards();

{
 const b=document.createElement('button');b.type='button';b.className='furniture-card';b.dataset.instanceId=CURTAIN_INSTANCE_ID;b.dataset.type=CURTAIN_ID;b.setAttribute('aria-label','カーテンを えらぶ');
 b.innerHTML=`<span class="icon" aria-hidden="true"><img src="${CURTAIN_THUMBNAIL_URL.href}" alt=""></span><span class="info"><span>カーテン</span><small>まどに つける</small></span>`;
 bindInventoryCard(b,()=>startCurtainDraft(curtain),'inventory-curtain','まどを えらんでね');inventory.append(b);
}

{const button=document.createElement('button');button.type='button';button.className='furniture-card';button.dataset.instanceId=TV_INSTANCE_ID;button.dataset.type=TV_ID;button.setAttribute('aria-label','テレビを えらぶ');button.innerHTML=`<span class="icon" aria-hidden="true"><img src="${TV_THUMBNAIL_URL.href}" alt=""></span><span class="info"><span>テレビ</span><small>テレビだいに おく</small></span>`;bindInventoryCard(button,()=>startTVDraft(television),'inventory-tv','テレビだいを えらんでね');inventory.append(button);}

function localPoint(event) {
  const rect=canvas.getBoundingClientRect();
  return {x:event.clientX-rect.left,y:event.clientY-rect.top,
    inside:event.clientX>=rect.left&&event.clientX<rect.right&&event.clientY>=rect.top&&event.clientY<rect.bottom};
}

function positionAtPointer(event) {
  if(isSurfaceDraft()){const p=localPoint(event),id=p.inside?hitFurniture(hitRegions.filter(h=>state.instances.some(i=>i.id===h.id&&i.typeId==='tv-stand')),p.x,p.y):null,target=state.instances.find(i=>i.id===id);draft=target?attachTVDraft(draft,target,state):{...draft,proposal:emptyTV(),mode:'attach',valid:false};say(draft.valid?'✓ ここに おくよ':'テレビだいを えらんでね');refresh();return;}
  if(isCurtainDraft()){
    const p=localPoint(event),target=p.inside&&owns(WINDOW_ID)?[...windowItems].reverse().find(w=>windowHit(metrics,w,p.x,p.y)):null;
    draft=target?attachCurtainDraft(draft,target,windowItems,state.room,wallClock):{...draft,mode:'attach',proposal:emptyCurtain(),valid:false};
    say(draft.valid?'✓ ここに つけるよ':windowItems.some(p=>p.placed)?'まどを えらんでね':'まどを おいてね');refresh();return;
  }
  if(isClockDraft()){
    const point=localPoint(event),wall=point.inside?wallAtPoint(metrics,point.x,point.y):null;
    if(wall){const coordinates=wallCoordinates(metrics,wall,point.x,point.y);
      draft=moveWallClockDraft(draft,state.room,wall,Math.round(coordinates.position),Math.round(coordinates.height));
    }
    else{draft={...draft,valid:false,pointerOutside:true};}
    refresh();say(draft.valid?'✓ ここに おけるよ':'× ここには おけないよ');return;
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

// Phase25-A: direct placed-object gestures arbitrate before legacy inventory editing.
// A selected object is represented by the existing draft, never by changed committed state.

// The existing operation envelope is now recorded centrally for all confirm paths.
function roomSnapshot(){return structuredClone({state,television,windowItems,curtain,roundRug,wallClock,picture,interior,ownership:{itemIds:[...owned].sort(),windowQuantity,standQuantity}});}
function clearDirectSelection(){
 if(savePending)return;
 if(draft?.direct){draft=null;editorReady=false;say('');refresh();}
}
function currentTarget(event,ignored=new Set()){
 const p=localPoint(event);
 return p.inside?hitRoomTarget(hitRegions.filter(h=>!ignored.has(h.id)),metrics,roundRug,roundRugAMode&&!ignored.has(roundRug.id)&&roundRugSpriteStatus()==='ready',p.x,p.y,wallClockAMode&&!ignored.has(wallClock.id)?wallClock:null,windowItems.filter(w=>!ignored.has(w.id)),ignored.has(curtain.id)?null:curtain,ignored.has(picture.id)?null:picture):null;
}
function selectDirect(target){
 if(target.kind==='surface-attachment'||target.kind==='attachment'){
  if(draft?.direct&&draft.id===target.id)return;
  draft={...(target.kind==='attachment'?startCurtainDraft(curtain):startTVDraft(television)),direct:true};
  editorReady=true;setMenuOpen(false);refresh();say(isCurtainDraft()?'カーテンを えらんだよ':'テレビを えらんだよ');return;
 }
 if(draft?.id===target.id&&draft.direct)return;
 const wall=target.kind==='wall-decoration',rug=target.kind==='floor-decoration';
 if(wall&&target.id!==WALL_CLOCK_ID&&target.id!==PICTURE_ID)windowItem=windowItems.find(i=>i.id===target.id);
 draft=rug?startRoundRugDraft(roundRug,state.room):wall?startWallClockDraft(wallRecord(target.id),state.room):startDraft(state,target.id);
 draft={...draft,direct:true};editorReady=true;setMenuOpen(false);refresh();say('えらんだよ。ドラッグで うごかす');
}
async function finishDirect(kind,target){
 if(!draft?.direct||savePending||persistenceBlocked)return;
 refresh(); // includes parent/child collision constraints.
 if(!draft.valid){selectOriginal(target);say('もとに もどしたよ');return;}
 const proposal=structuredClone(draft.proposal);
 if((isCurtainDraft()||isSurfaceDraft())?sameChildPlacement(proposal,draft.before):JSON.stringify(proposal)===JSON.stringify(draft.before)){selectOriginal(target);return;}
 await confirmPlacement({kind,targetId:target.id});
 if(!draft){
  // Retain selection after a successful operation, including its existing storage controls.
  if(kind==='store'){editorReady=false;refresh();storageDrop.complete();}
  else selectDirect(target);
 }else{selectOriginal(target);}
}
function selectOriginal(target){if(savePending)return;draft=null;selectDirect(target);}
function syncInteriorControls(){
 const visible=Boolean(draft||app.classList.contains('menu-open')||interiorUI?.isOpen());
 storageDrop.setVisible(visible);undoButton.setVisible(visible||completedOperations.length>0);
}
function syncUndoButton(){
 syncInteriorControls();
 undoButton.sync({available:completedOperations.length>0,blocked:persistenceBlocked,busy:savePending||undoPending||persistenceBlocked||Boolean(gestures.active)||gestures.phase==='Cancelling'||Boolean(activeDrag)||Boolean(draft&&(!draft.direct||draft.dragging))||Boolean(shop?.isPending())||Boolean(shop?.isMaterialOpen())||Boolean(interiorUI?.isOpen())});
}
async function undoEdit(){
 if(savePending||undoPending||persistenceBlocked||gestures.active||gestures.phase==='Cancelling'||activeDrag||draft&&(!draft.direct||draft.dragging)||shop?.isPending()||shop?.isMaterialOpen()||interiorUI?.isOpen())return;
 const entry=completedOperations.at(-1);if(!entry)return;
 undoPending=true;savePending=true;refresh();
 try{
  const latest=await roomStorage.readLatest();
  if(latest.revision!==roomStorage.revision)throw Object.assign(Error('PLACEMENT_CONFLICT'),{code:'PLACEMENT_CONFLICT'});
  const current=roomSnapshot(),next=restoreEdit(current,entry),economy=await readEconomy();
  if(!next||!validEditScene(next,economy.inventory,entry)){
   editHistory.clear();say('おへやが かわったので、もどせないよ');return;
  }
  if(!await ensureInteriorLoaded(next.interior))throw Error('INTERIOR_IMAGE_UNAVAILABLE');
  const room=next.state.room;
  if(!saveInterior(previewStorage,next.interior)||!savePicture(previewStorage,next.picture,room)||!saveRoom(next.state,previewStorage)||!saveWindows(previewStorage,next.windowItems,room)||!saveWallClock(previewStorage,next.wallClock,room)||!saveRoundRug(previewStorage,next.roundRug,room)||!saveCurtain(previewStorage,next.curtain)||!saveTV(previewStorage,next.television))throw Error('UNDO_STAGE_FAILED');
  await roomStorage.persist();
  state=next.state;windowItems=next.windowItems;windowItem=windowItems.find(w=>w.id===windowItem?.id)??windowItems[0];
  curtain=next.curtain;television=next.television;roundRug=next.roundRug;wallClock=next.wallClock;picture=next.picture;interior=next.interior;interiorPreview=null;
  editHistory.consume(entry);draft=null;activeDrag=null;editorReady=false;storageDrop.end();continueCatFurnitureEditing();undoButton.complete();say('もどしたよ');
 }catch(error){
  roomStorage.rollback();
  if(['PLACEMENT_CONFLICT','PLACEMENT_CORRUPT'].includes(error.code)){editHistory.clear();persistenceBlocked=true;showPersistenceWarning('ほかの がめんで かわったよ。よみなおしてね');}
  say('きろく できなかったよ。もういちど ためしてね');
 }finally{undoPending=false;savePending=false;refresh();}
}
function storageThumbnail(){
 return isCurtainDraft()?CURTAIN_THUMBNAIL_URL:isSurfaceDraft()?TV_THUMBNAIL_URL:isRugDraft()?ROUND_RUG_A_URL:isClockDraft()?(isPictureDraft()?PICTURE_THUMBNAIL_URL:isWindowDraft()?WINDOW_THUMBNAIL_URL:WALL_CLOCK_LEFT_A_URL):draft?.proposal.typeId==='round-table'?ROUND_TABLE_A_URL:inventoryImageFor[draft?.proposal.typeId];
}
function moveDirectChild(active,event,overStorage=false){
 const point=localPoint(event),start=active.childGeometry;
 if(!start){draft={...active.before,valid:false,direct:true,dragging:true};refresh();return;}
 const floating=floatingChildGeometry(start,point),targets=childAttachmentTargets({draft:active.before,metrics,state,windows:windowItems,clock:wallClock,picture});
 const topId=hitFurniture(hitRegions.filter(h=>h.id!==active.before.id),point.x,point.y),stand=state.instances.find(p=>p.id===topId&&p.typeId==='tv-stand');
 const blocked=!!topId&&!(active.before.kind==='surface-attachment'&&stand);
 const candidate=!overStorage&&point.inside?chooseChildTarget(targets,point,floating.anchor,{blocked,parentId:stand?.id??null}):null;
 const motion={kind:start.kind,rect:floating.rect,wall:start.wall,rotation:start.rotation,snapped:Boolean(candidate),overStorage,guides:targets.map(t=>({parentId:t.parentId,valid:t.valid,points:t.points}))};
 draft={...(candidate?.draft??active.before),direct:true,dragging:true,mode:'attach',valid:Boolean(candidate),childDrag:motion};
 refresh();if(!overStorage)say(candidate?'ここで はなすと つくよ':'わくの うえに はなしてね');
}
function storedProposal(original){
 if(original.kind==='surface-attachment')return storeTVDraft(original);
 if(original.kind==='attachment')return storeCurtainDraft(original);
 if(original.kind==='floor-decoration')return storeRoundRugDraft(original);
 if(original.kind==='wall-decoration')return storeWallClockDraft(original);
 return storeDraft(original);
}
async function storeDirect(active){
 if(savePending||persistenceBlocked||!active.before?.before.placed)return;
 draft={...storedProposal(active.before),direct:true,storagePoint:active.storagePoint??storageOrigin(active.before)};
 await finishDirect('store',active.target);
}
function rotateDirect(target){
 if(!draft?.direct||rotationDisabled()||isRugDraft()||isClockDraft()||isCurtainDraft()||isSurfaceDraft())return;
 const original=draft;draft={...rotateDraft(state,draft),direct:true};refresh();
 if(!draft.valid){draft=original;refresh();say('× ここでは まわせないよ');return;}
 void finishDirect('rotate',target);
}
const gestures=createGestureMachine({
 select:selectDirect,
 start(active){if(!draft?.direct)return;active.before=structuredClone(draft);active.scene=roomSnapshot();active.storageAnchor=draftAnchor(active.before);active.storagePoint=storageOrigin(active.before);if(isCurtainDraft()||isSurfaceDraft())active.childGeometry=beginChildDrag({draft,metrics,state,windows:windowItems,pointer:localPoint(active.start)});draft={...draft,assist:false,dragging:true};},
 move(active,event){
  if(!draft?.direct||!active.before)return;
  if(markOutside(active,event))return;
  if(draft.outsidePending)draft={...active.before,direct:true,dragging:true};
  storageDrop.drag(event,storageThumbnail());
  if(resolveRoomDrop({dragging:true,point:event,storageRect:storageDrop.rect(),placementValid:false})==='storage'){if(active.childGeometry)moveDirectChild(active,event,true);else{draft={...active.before,direct:true,dragging:true};refresh();}say('はこの うえで はなすと しまえるよ');return;}
  if(isCurtainDraft()||isSurfaceDraft()){moveDirectChild(active,event);return;}
  const original=active.before,p=localPoint(event),start=localPoint(active.start),dx=event.clientX-active.start.clientX,dy=event.clientY-active.start.clientY;
  if(!p.inside){draft={...draft,valid:false,pointerOutside:true};refresh();return;}
  if(isClockDraft()){
   const item=original.proposal,anchorX=metrics.originX+(item.wall==='left'?-1:1)*item.position*metrics.halfW,
    anchorY=metrics.originY+item.position*metrics.halfH-item.height*2*metrics.halfH,
    anchor={x:p.x-(start.x-anchorX),y:p.y-(start.y-anchorY)},wall=wallAtPoint(metrics,anchor.x,anchor.y);
   if(!wall){draft={...draft,valid:false,pointerOutside:true};refresh();return;}
   const to=wallCoordinates(metrics,wall,anchor.x,anchor.y);
   draft=moveWallClockDraft(original,state.room,wall,Math.round(to.position),Math.round(to.height));
  }else{
   const sx=dx/metrics.halfW,sy=dy/metrics.halfH,x=Math.round((sx+sy)/2),y=Math.round((sy-sx)/2);
   draft=isRugDraft()?moveRoundRugDraft(original,state.room,original.proposal.centerX+x,original.proposal.centerY+y):moveDraft(state,original,original.proposal.x+x,original.proposal.y+y);
  }
  draft={...draft,direct:true,dragging:true};refresh();say(draft.valid?'✓ ここに おけるよ':'× ここには おけないよ');
 },
 drop(active,event){
  if(active.moved&&draft?.outsidePending&&waterPoint(event,{dragging:true})){storageDrop.end();void storeDirect(active);return;}
  const destination=resolveRoomDrop({dragging:active.moved,point:event,storageRect:storageDrop.rect(),placementValid:draft?.valid});
  storageDrop.end();
  if(destination==='storage'){void storeDirect(active);return;}
  if(isCurtainDraft()||isSurfaceDraft()){void finishDirect('reattach',active.target);return;}
  void finishDirect('move',active.target);
 },
 rotate:rotateDirect,
 cancel(active){storageDrop.end();if(!savePending&&draft?.direct){selectOriginal(active.target);say('もとに もどしたよ');}},
});
// Pointer state has one owner. No native dblclick handler performs a second rotation.
function catTapTarget(event){
 if(!catAutonomyMode||catEditorActive||!catAutonomySample?.cat.placed)return null;
 const p=localPoint(event);return p.inside&&catAudioHit.hit(p.x,p.y,index=>Boolean(hitFurniture(hitRegions.slice(index),p.x,p.y)))?'cat:'+catAutonomySample.sessionId:null;
}
const catTaps=createCatTapGesture({hit:catTapTarget,canPair:()=>!catAutonomySample?.temporaryAction&&!catAutonomySample?.manualRollPending,requestRoll:()=>catAutonomyControl?.requestRoll?.()});
window.addEventListener('pointerdown',event=>{
 if(marginPress&&event.pointerId!==marginPress.pointerId)marginPress=null;
 if(event.target.closest?.('button,a,input,textarea,select')){gestures.clearTap();catTaps.clearTap();}
 if(catTaps.active){catTaps.down(event,null);if(event.target!==canvas){event.preventDefault();event.stopImmediatePropagation();}}
 if(gestures.active&&event.pointerId!==gestures.active.pointerId){roomAudio.cancelCanvas();gestures.down(event,null);}
},true);
canvas.addEventListener('pointerdown',event=>{
 if(event.pointerType==='mouse'&&event.button!==0)return;
 if(savePending||persistenceBlocked){event.preventDefault();event.stopImmediatePropagation();return;}
 const catTarget=catTapTarget(event);
 if(catTarget){gestures.clearTap();roomAudio.cancelCanvas();catTaps.down(event,catTarget);canvas.focus({preventScroll:true});canvas.setPointerCapture?.(event.pointerId);event.preventDefault();event.stopImmediatePropagation();return;}
 catTaps.clearTap();
 if(waterPoint(event)){marginPress={pointerId:event.pointerId,x:event.clientX,y:event.clientY,time:event.timeStamp,draft};roomAudio.cancelCanvas();gestures.clearTap();canvas.setPointerCapture?.(event.pointerId);event.preventDefault();event.stopImmediatePropagation();return;}
 if(draft&&!draft.direct)return; // existing inventory/attachment workflow remains available.
 const target=currentTarget(event);
 const audioPoint=localPoint(event),catTapped=catAudioHit.hit(audioPoint.x,audioPoint.y,index=>Boolean(hitFurniture(hitRegions.slice(index),audioPoint.x,audioPoint.y)));
 const spoken=catTapped?null:target?{id:target.id,text:productAudio(target.id.startsWith('window-')?'window':target.id==='round-rug'?'round-rug':target.id==='wall-clock'?'wall-clock':target.id==='framed-picture'?'framed-picture':target.id==='curtain-1'?'curtain':target.id==='tv-1'?'tv':state.instances.find(i=>i.id===target.id)?.typeId)}:null;
 if(spoken){const item=state.instances.find(i=>i.id===target?.id);spoken.rotatable=!catTapped&&Boolean(item)&&FURNITURE_TYPES[item.typeId]?.rotatable!==false;}
 if(spoken?.text)roomAudio.beginCanvas(event,spoken);else roomAudio.cancelCanvas();
 if(!target){gestures.clearTap();clearDirectSelection();event.preventDefault();event.stopImmediatePropagation();return;}
 canvas.focus({preventScroll:true});
 const handled=gestures.down(event,target);
 if(handled){event.preventDefault();event.stopImmediatePropagation();if(gestures.active)canvas.setPointerCapture?.(event.pointerId);}
},true);
window.addEventListener('pointermove',event=>{if(catTaps.move(event)){event.preventDefault();event.stopImmediatePropagation();return;}roomAudio.moveCanvas(event);if(gestures.move(event)){event.preventDefault();event.stopImmediatePropagation();}}, {capture:true,passive:false});
window.addEventListener('pointerup',event=>{if(marginPress){const press=marginPress;marginPress=null;if(press.pointerId===event.pointerId&&press.draft===draft&&event.timeStamp-press.time<=300&&Math.hypot(event.clientX-press.x,event.clientY-press.y)<8&&waterPoint(event))void confirmCurrent({silentSelection:true});event.preventDefault();event.stopImmediatePropagation();return;}if(catTaps.up(event)){event.preventDefault();event.stopImmediatePropagation();return;}const handled=gestures.up(event);roomAudio.endCanvas(event);if(handled){syncUndoButton();event.preventDefault();event.stopImmediatePropagation();}},true);
window.addEventListener('pointercancel',event=>{marginPress=null;if(catTaps.active){catTaps.cancel(event);event.stopImmediatePropagation();return;}if(gestures.active||gestures.phase==='Cancelling'){gestures.abandon(event);event.stopImmediatePropagation();}},true);
canvas.addEventListener('lostpointercapture',()=>{if(catTaps.active)catTaps.reset();if(gestures.active){roomAudio.cancelCanvas();gestures.reset();}});
window.addEventListener('blur',()=>{cancelLegacyStorage();marginPress=null;catTaps.reset();gestures.reset();});
window.addEventListener('pagehide',()=>{cancelLegacyStorage();marginPress=null;storageFeedback.clear();catTaps.reset();gestures.reset();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelLegacyStorage();marginPress=null;catTaps.reset();gestures.reset();}});
canvas.addEventListener('contextmenu',event=>event.preventDefault());
canvas.style.webkitTouchCallout='none';

canvas.addEventListener('pointerdown',event=>{
  if(event.pointerType==='mouse'&&event.button!==0) return;
  if(savePending||persistenceBlocked)return;
  // Cat input is arbitrated by the capture listener before this furniture-only gate.
  if(!furnitureInputAllowed(compactMode,Boolean(draft),app.classList.contains('menu-open')))return;
  event.preventDefault();
  const point=localPoint(event);
  if(isCurtainDraft()||isSurfaceDraft()){
    if(draft.mode==='store')return;
    activeDrag={pointerId:event.pointerId,kind:'attachment',startX:event.clientX,startY:event.clientY,moved:false};
    positionAtPointer(event);canvas.setPointerCapture?.(event.pointerId);refresh();return;
  }
  if(!draft) {
    const target=hitRoomTarget(hitRegions,metrics,roundRug,
      roundRugAMode&&roundRugSpriteStatus()==='ready',point.x,point.y,wallClockAMode?wallClock:null,windowItems,curtain,picture);
    if(!target)return;
    if(target.kind==='surface-attachment'){if(!owns(TV_ID))return;draft=startTVDraft(television);editorReady=true;say('テレビを しまう？');refresh();return;}
    if(target.kind==='attachment'){
      if(!owns(CURTAIN_ID))return;draft=startCurtainDraft(curtain);editorReady=true;say('まどを えらぶ？ しまう？');refresh();return;
    }
    const type=target.kind==='floor-decoration'?ROUND_RUG_ID:target.kind==='wall-decoration'?(windowItems.some(p=>p.id===target.id)?WINDOW_ID:target.id===PICTURE_ID?PICTURE_ID:WALL_CLOCK_ID):state.instances.find(i=>i.id===target.id)?.typeId;
    if(!owns(type))return;
    if(target.kind==='wall-decoration'&&target.id!==WALL_CLOCK_ID&&target.id!==PICTURE_ID)windowItem=windowItems.find(p=>p.id===target.id);
    const rugHit=target.kind==='floor-decoration',clockHit=target.kind==='wall-decoration';
    draft=rugHit?startRoundRugDraft(roundRug,state.room):clockHit?startWallClockDraft(wallRecord(target.id),state.room):startDraft(state,target.id);
    editorReady=false;
    activeDrag={pointerId:event.pointerId,kind:rugHit?'existing-rug':clockHit?'existing-clock':'existing',startX:event.clientX,startY:event.clientY,
      x:rugHit?draft.proposal.centerX:clockHit?draft.proposal.position:draft.proposal.x,
      y:rugHit?draft.proposal.centerY:clockHit?draft.proposal.height:draft.proposal.y,moved:false};
    say(clockHit?'うごかす？ かべを かえる？ しまう？':'うごかす？ まわす？ しまう？');
  } else if(draft.mode!=='store') {
    if(isRugDraft()&&draft.before.placed&&!pointInRoundRug(metrics,draft.proposal,point.x,point.y))return;
    if(isClockDraft()&&draft.before.placed&&!wallHit(metrics,draft.proposal,point.x,point.y))return;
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
  if(!drag.before){drag.before=structuredClone(draft);drag.start={clientX:drag.startX,clientY:drag.startY};drag.storageAnchor=draftAnchor(draft);}
  if(Math.hypot(event.clientX-drag.startX,event.clientY-drag.startY)>5) drag.moved=true;
  if(!drag.moved&&['existing','existing-rug','existing-clock'].includes(drag.kind)) return;
  if(drag.moved){storageDrop.drag(event,storageThumbnail());if(resolveRoomDrop({dragging:true,point:event,storageRect:storageDrop.rect(),placementValid:false})==='storage'){draft={...drag.before,dragging:true,boxPending:true,storagePoint:storageOrigin(drag.before)};refresh();return;}if(markOutside(drag,event))return;}
  if(draft.outsidePending||draft.boxPending)draft={...drag.before};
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
  if(draft?.outsidePending&&waterPoint(event,{dragging:true})||draft?.boxPending&&resolveRoomDrop({dragging:true,point:event,storageRect:storageDrop.rect(),placementValid:false})==='storage'){activeDrag=null;storageDrop.end();void storeCurrent();return;}
  storageDrop.end();activeDrag=null;
  if(draft) {editorReady=true;setMenuOpen(false);}
  if(draft&&!draft.valid) say('× ここには おけないよ');
  refresh();
});
window.addEventListener('pointercancel',event=>{
  if(!activeDrag||event.pointerId!==activeDrag.pointerId) return;
  storageDrop.end();if(draft?.outsidePending||draft?.boxPending)draft={...activeDrag.before};
  activeDrag=null;
  if(draft) {editorReady=true;setMenuOpen(false);}
  say(draft?.before.placed?'つづけるか もどしてね':'つづけるか やめてね');refresh();
});

document.querySelector('#rotate-button').addEventListener('click',()=>{
  if(savePending||!draft||rotationDisabled()||isRugDraft()) return;
  if(isCurtainDraft()||isSurfaceDraft()){
   if(!draft.direct)return;
   roomAudio.action('attach');
   gestures.clearTap();draft={...draft,direct:false};say(isCurtainDraft()?'つける まどを えらんでね':'テレビだいを えらんでね');refresh();return;
  }
  if(draft.direct&&!isClockDraft()){gestures.clearTap();rotateDirect({kind:'furniture',id:draft.id});return;}
  if(draft.direct)draft={...draft,direct:false};
  draft=isClockDraft()?switchWallClockDraft(draft,state.room):rotateDraft(state,draft);
  roomAudio.action(isClockDraft()?'changeWall':'rotate');
  say(draft.valid?isClockDraft()?'✓ かべを かえたよ':'✓ まわしたよ':'× ここでは まわせないよ');refresh();
});
function requestStorage(){
  if(savePending||!draft) return;
  if(draft.direct){gestures.clearTap();draft={...draft,direct:false};}
  if(!draft.before.placed) {draft=null;continueCatFurnitureEditing();say('もとに もどしたよ');refresh();return;}
  const effectPoint=storageOrigin(draft);
  draft=isSurfaceDraft()?storeTVDraft(draft):isCurtainDraft()?storeCurtainDraft(draft):isRugDraft()?storeRoundRugDraft(draft):isClockDraft()?storeWallClockDraft(draft):storeDraft(draft);draft={...draft,storagePoint:effectPoint};editorReady=true;say('しまう？');refresh();
}
document.querySelector('#store-button').addEventListener('click',requestStorage);
document.querySelector('#cancel-button').addEventListener('click',()=>{
  if(savePending||!draft) return;
  gestures.reset();
  if(draft?.direct){clearDirectSelection();say('とじたよ');return;}
  const wasPlaced=draft.before.placed;
  state=cancelDraft(state);draft=null;activeDrag=null;continueCatFurnitureEditing();
  say(wasPlaced?'もどしたよ':'やめたよ');refresh();
});
async function confirmPlacement({kind=null,targetId=null,announce=false}={}){
 if(savePending||persistenceBlocked||!draft||!draft.valid)return;
 const type=isSurfaceDraft()?TV_ID:isCurtainDraft()?CURTAIN_ID:isRugDraft()?ROUND_RUG_ID:isClockDraft()?(isPictureDraft()?PICTURE_ID:isWindowDraft()?WINDOW_ID:WALL_CLOCK_ID):draft.proposal.typeId;
 const tvMode=isSurfaceDraft(),curtainMode=isCurtainDraft(),rugMode=isRugDraft(),clockMode=isClockDraft(),windowMode=isWindowDraft(),pictureMode=isPictureDraft(),next=tvMode||curtainMode?{...draft.proposal}:rugMode?commitRoundRugDraft(draft,state.room):clockMode?commitWallClockDraft(draft,state.room):commitDraft(state,draft);
 if(!next)return;
 if(sameRecord(draft.before,draft.proposal)){const stored=draft.mode==='store';draft=null;activeDrag=null;editorReady=false;refresh();if(announce&&!stored)roomAudio.action('confirm');return;}
 const beforeEdit=roomSnapshot(),editTarget=targetId??draft.id,editKind=kind??(draft.mode==='store'?'store':!draft.before.placed?'place':tvMode||curtainMode?'reattach':draft.before.rotation!==draft.proposal.rotation?'rotate':'move');
 const stored=draft.mode==='store',effectPoint=draft.storagePoint??storageOrigin(draft);savePending=true;refresh();
 try{
  const ownership=await readEconomy();if(!ownership.inventory.some(i=>i.itemId===type))throw Object.assign(Error('NOT_OWNED'),{code:'NOT_OWNED'});
  let parentResult=null,surfaceResult=null;
  if(tvMode&&next.placed&&(!ownership.inventory.some(i=>i.itemId==='tv-stand')||!canAttachTV(next,state)))throw Error('INVALID_SURFACE_ATTACHMENT');
  if(type==='tv-stand'&&Number(draft.id.split('-').at(-1))>(ownership.inventory.find(i=>i.itemId==='tv-stand')?.quantity??0))throw Error('NOT_OWNED');
  if(curtainMode&&next.placed&&(!ownership.inventory.some(i=>i.itemId===WINDOW_ID)||!canAttachCurtain(next,windowItems,state.room,wallClock)))throw Error('INVALID_ATTACHMENT');
  if(windowMode){parentResult=stageWindowWithCurtain(previewStorage,next,curtain,state.room,wallClock,windowItems);if(!parentResult)throw Error('INVALID_PARENT_CHANGE');}
  if(pictureConflicts(pictureMode?next:picture,windowMode?windowItems.map(w=>w.id===next.id?next:w):windowItems,clockMode&&!windowMode&&!pictureMode?next:wallClock,curtainMode?next:windowMode?parentResult.curtain:curtain))throw Error('PICTURE_OVERLAP');
  const staged=pictureMode?savePicture(previewStorage,next,state.room):tvMode?saveTV(previewStorage,next):curtainMode?saveCurtain(previewStorage,next):rugMode?saveRoundRug(rugStorage,next,state.room):clockMode?(windowMode?Boolean(parentResult):saveWallClock(previewStorage,next,state.room)):Boolean(surfaceResult=stageSurfaceChange(previewStorage,next,television,saveRoom));
  if(!staged)throw Error('PLACEMENT_INVALID');await roomStorage.persist();
  if(pictureMode)picture=next;else if(tvMode)television=next;else if(curtainMode)curtain=next;else if(rugMode)roundRug=next;else if(clockMode){if(windowMode){windowItem=next;windowItems=parentResult.windows;curtain=parentResult.curtain;}else wallClock=next;}else {state=next;television=surfaceResult;}
  editHistory.record(editKind,editTarget,beforeEdit,roomSnapshot());
  if(stored){roomAudio.action('store');storageFeedback.show(effectPoint);}else if(editKind==='rotate'&&kind==='rotate')roomAudio.action('rotate');else if(announce)roomAudio.action('confirm');
  draft=null;activeDrag=null;continueCatFurnitureEditing();say(`✓ ${stored?'しまったよ':'おいたよ'}`);
 }catch(error){roomStorage.rollback();if(error.code==='PLACEMENT_CONFLICT'||error.code==='PLACEMENT_CORRUPT'){persistenceBlocked=true;showPersistenceWarning('ほかの がめんで かわったよ。よみなおしてね');}say('きろく できなかったよ。まだ ほぞんしていないよ');}
 finally{savePending=false;refresh();}
}
document.querySelector('#confirm-button').addEventListener('click',()=>void confirmCurrent());

window.addEventListener('keydown',event=>{
  if(catWalkDemoMode&&!draft&&event.key.toLowerCase()==='r'&&!event.target?.closest?.('input,textarea,[contenteditable]')){
    event.preventDefault();replayCatWalk();return;
  }
  if(savePending||!draft) return;
  // Native compact buttons own Enter/Space; Canvas shortcuts must not confirm a focused rotate/cancel button.
  if(compactMode&&event.key!=='Escape'&&event.target?.closest?.('button,a,input,textarea,[contenteditable]'))return;
  if(event.key==='Escape') {event.preventDefault();document.querySelector('#cancel-button').click();}
  else if(event.key.toLowerCase()==='r'&&!isRugDraft()&&!isCurtainDraft()&&!isSurfaceDraft()) {event.preventDefault();document.querySelector('#rotate-button').click();}
  else if(event.key==='Enter'&&draft.direct){event.preventDefault();clearDirectSelection();}
  else if(event.key==='Enter'&&draft.valid) {event.preventDefault();document.querySelector('#confirm-button').click();}
  else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(event.key)&&draft.mode!=='store'&&!isCurtainDraft()&&!isSurfaceDraft()) {
    event.preventDefault();
    if(draft.direct){gestures.clearTap();draft={...draft,direct:false};}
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

inventoryPresentation=createInventoryPresentation({app,inventory,status,menuClose,getCurrent:()=>interior,onMaterial:id=>interiorUI?.open(id)});
shop=createShop({app,onAudio:(kind,id)=>roomAudio.shop(kind,id),interiors:{getCurrent:()=>structuredClone(interior),load:ensureInteriorLoaded,preview(choice){interiorPreview=choice;draw();},apply:applyInterior,onState:()=>syncUndoButton()},images:{...inventoryImageFor,'round-table':ROUND_TABLE_A_URL,[ROUND_RUG_ID]:ROUND_RUG_A_URL,[WALL_CLOCK_ID]:WALL_CLOCK_LEFT_A_URL,[PICTURE_ID]:PICTURE_THUMBNAIL_URL,[WINDOW_ID]:WINDOW_THUMBNAIL_URL,[CURTAIN_ID]:CURTAIN_THUMBNAIL_URL},hasDraft:()=>Boolean(draft),closeFurniture:()=>setMenuOpen(false),onOwnership:(ids,inventory)=>{owned=ids;inventoryPresentation?.syncMaterials(inventory);standQuantity=inventory.find(p=>p.itemId==='tv-stand')?.quantity??0;state=extendTVStands(state,standQuantity);windowQuantity=inventory.find(p=>p.itemId===WINDOW_ID)?.quantity??0;windowItems=extendWindows(windowItems,windowQuantity);refresh();publish();},observe:()=>{publish();setTimeout(syncUndoButton,0)}});
async function ensureInteriorLoaded(choice){const p=interiorMaterials(choice);return(await Promise.all([p.floor,p.wall].map(id=>ensureMaterialImage(id)))).every(Boolean);}
async function applyInterior(choice){
 if(savePending||undoPending||persistenceBlocked||draft||gestures.active||activeDrag)throw Error('EDITOR_BUSY');
 if(!validInterior(choice))throw Error('INVALID_INTERIOR');
 const before=roomSnapshot();savePending=true;refresh();
 try{
  const economy=await readEconomy();if(!ownsInteriorChoice(choice,economy.inventory))throw Error('INTERIOR_NOT_OWNED');
  if(!await ensureInteriorLoaded(choice))throw Error('INTERIOR_IMAGE_UNAVAILABLE');
  const latest=await roomStorage.readLatest();if(latest.revision!==roomStorage.revision)throw Object.assign(Error('PLACEMENT_CONFLICT'),{code:'PLACEMENT_CONFLICT'});
  if(sameRecord(interior,choice)){interiorPreview=null;return;}
  if(!saveInterior(previewStorage,choice))throw Error('INTERIOR_STAGE_FAILED');
  await roomStorage.persist();interior=structuredClone(choice);interiorPreview=null;
  editHistory.record('interior','room-interior',before,roomSnapshot());say('ないそうを かえたよ');
 }catch(error){roomStorage.rollback();interiorPreview=null;if(['PLACEMENT_CONFLICT','PLACEMENT_CORRUPT'].includes(error.code)){persistenceBlocked=true;showPersistenceWarning('ほかの がめんで かわったよ。よみなおしてね');}throw error;}
 finally{savePending=false;refresh();}
}
interiorUI=createInteriorUI({app,getCurrent:()=>structuredClone(interior),canOpen:()=>!savePending&&!undoPending&&!persistenceBlocked&&!gestures.active&&!activeDrag&&(!draft||draft.direct&&!draft.dragging)&&!shop?.isPending(),beforeOpen(){clearDirectSelection();shop?.close();setMenuOpen(false);},load:ensureInteriorLoaded,preview(choice){interiorPreview=choice;draw();},apply:applyInterior,onState:()=>syncUndoButton(),onShop:category=>shop?.openCategory(category),onClose:returnToMenu=>{if(returnToMenu)setMenuOpen(true);}});
document.querySelector('.home-button').innerHTML=uiIcon('home');
createRoomAudioToggle({app,audio:roomAudio});
for(const coin of document.querySelectorAll('.coin-icon'))coin.innerHTML=uiIcon('coin');
void ensureInteriorLoaded(interior).then(ok=>{draw();if(!ok)say('ないそうの がぞうを よみこめないよ');});
function publish(){}
function showPersistenceWarning(text){let banner=document.querySelector('#persistence-warning');if(!banner){banner=document.createElement('div');banner.id='persistence-warning';banner.className='integration-warning';banner.setAttribute('role','alert');app.append(banner);}banner.textContent=text;}
if(persistenceBlocked)showPersistenceWarning('きろくを かくにん中。へんこうは おやすみだよ');
for(const homeLink of document.querySelectorAll('.home-button,.portrait-home-button')){
 homeLink.href=new URL('./../../../index.html',import.meta.url).href;
 homeLink.addEventListener('click',event=>{if(savePending||shop?.isPending()||interiorUI?.isPending()){event.preventDefault();say('ほぞんを かくにん中だよ');document.querySelector('#portrait-home-status').textContent='ほぞんを かくにん中だよ';return;}if(draft)document.querySelector('#cancel-button').click();shop?.close();});
}
window.addEventListener('beforeunload',event=>{if(savePending||shop?.isPending()||interiorUI?.isPending()){event.preventDefault();event.returnValue='';}});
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
loadPictureSprites(()=>{refresh();if(pictureSpriteStatus('left')==='failed'||pictureSpriteStatus('right')==='failed')say('× 壁掛け絵の がぞうを よみこめないよ')});
if(wallClockAMode) loadWallClockSprites(()=>{refresh();if(wallClockSpriteStatus('left')==='failed'||wallClockSpriteStatus('right')==='failed')say('× かべどけいの がぞうを よみこめないよ')});
loadLampSprite(()=>{refresh();if(lampSpriteStatus()==='failed')say('× フロアランプの がぞうを よみこめないよ')});
loadChestSprites(()=>{refresh();if(chestSpriteStatus()==='failed')say('× タンスの がぞうを よみこめないよ')});
loadSofaSprites(()=>{refresh();if(sofaSpriteStatus()==='failed')say('× ソファを よみこめないよ')});
loadCurtainSprites(()=>{refresh();if(curtainSpriteStatus('left')==='failed'||curtainSpriteStatus('right')==='failed')say('× カーテンを よみこめないよ')});
loadWindowSprites(()=>{refresh();if(windowSpriteStatus('left')==='failed'||windowSpriteStatus('right')==='failed')say('× まどの がぞうを よみこめないよ')});
if(catAutonomyMode)startCatAutonomyPreview({getState:()=>state,getRug:()=>roundRug,isEditing:()=>catEditorActive,
  spawnVisible:point=>{
    const fraction=seatedCatVisibility(metrics,state,point,{television,bedV2Mode,furnitureV2Mode,bookshelfV9Mode,bookshelfIllustratedBBooksMode,
      deskV4Mode,deskStyleCMode,deskIllustratedBBooksMode,chairV3Mode,chairV4Mode,chairIllustratedAMode});
    return fraction!==null&&fraction>=.70;
  },
  subscribeEditing:notify=>{catEditorListeners.add(notify);return ()=>catEditorListeners.delete(notify);},
  onSample:sample=>{catAutonomySample=sample;draw();},status:catBehaviorStatus,
  seed:Number(params.get('cat-autonomy-seed')??1),tempo:params.get('cat-autonomy-tempo')}).then(control=>{catAutonomyControl=control;});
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

loadPlantSprites(()=>{refresh();if(plantSpriteStatus()==='failed')say('× しょくぶつを よみこめないよ')});

loadTVSprites(()=>{refresh();if(tvSpriteStatus()==='failed')say('× テレビを よみこめないよ')});
