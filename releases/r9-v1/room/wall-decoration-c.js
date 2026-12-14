import {gridToScreen,pointInPolygon} from './coordinates.js';

export const WALL_CLOCK_ID='wall-clock';
export const WALL_CLOCK_STORAGE_KEY='wall-clock-decoration-v1';
export const WALL_CLOCK_RADIUS=.5;
export function emptyWallClock(){return {id:WALL_CLOCK_ID,kind:'wall-decoration',placed:false,wall:'left',position:null,height:null}}
export const WINDOW_ID='window';
export const WINDOW_INSTANCE_ID='window-1';
export const WINDOW_STORAGE_KEY='window-decoration-v1';
export const WALL_ITEM_SIZES=Object.freeze({'wall-clock':{width:1,height:1},'window-1':{width:3,height:2},'framed-picture':{width:2,height:1}});
export function emptyWindow(){return {id:WINDOW_INSTANCE_ID,typeId:WINDOW_ID,kind:'wall-decoration',placed:false,wall:'left',position:null,height:null}}
export function validWallItem(item,room){
 const size=WALL_ITEM_SIZES[item?.id]??(item?.typeId==='window'&&/^window-[1-9]\d*$/.test(item.id)?WALL_ITEM_SIZES['window-1']:null);
 if(!size||item.kind!=='wall-decoration'||typeof item.placed!=='boolean'||!['left','right'].includes(item.wall)||item.id!=='wall-clock'&&item.typeId!==WINDOW_ID&&!(item.id==='framed-picture'&&item.typeId==='framed-picture'))return false;
 if(!item.placed)return item.position===null&&item.height===null;
 const length=item.wall==='left'?room.rows:room.cols;
 return Number.isInteger(item.position)&&Number.isInteger(item.height)&&item.position-size.width/2>=0&&item.position+size.width/2<=length&&item.height-size.height/2>=0&&item.height+size.height/2<=room.wallHeight;
}
export function wallItemsOverlap(a,b){
 if(!a?.placed||!b?.placed||a.id===b.id||a.wall!==b.wall)return false;
 const x=a.typeId==='window'?WALL_ITEM_SIZES['window-1']:WALL_ITEM_SIZES[a.id],y=b.typeId==='window'?WALL_ITEM_SIZES['window-1']:WALL_ITEM_SIZES[b.id];
 return Boolean(x&&y&&Math.abs(a.position-b.position)<(x.width+y.width)/2&&Math.abs(a.height-b.height)<(x.height+y.height)/2);
}
export function validWallClock(clock,room){return clock?.id===WALL_CLOCK_ID&&validWallItem(clock,room)}
export function loadWindow(storage,room){
 try{const raw=storage.getItem(WINDOW_STORAGE_KEY);if(raw===null)return {window:emptyWindow(),recovered:false};const item=JSON.parse(raw);return item?.id===WINDOW_INSTANCE_ID&&validWallItem(item,room)?{window:item,recovered:false}:{window:emptyWindow(),recovered:true};}
 catch{return {window:emptyWindow(),recovered:true}}
}
export function saveWindow(storage,item,room){
 if(item?.id!==WINDOW_INSTANCE_ID||!validWallItem(item,room))return false;
 try{storage.setItem(WINDOW_STORAGE_KEY,JSON.stringify(item));return true}catch{return false}
}
export function wallClockCenter(metrics,clock){
  return clock.wall==='left'?gridToScreen(metrics,0,clock.position,clock.height):gridToScreen(metrics,clock.position,0,clock.height);
}
export function wallPolygon(metrics,wall){
  const length=wall==='left'?metrics.rows:metrics.cols;
  const p=(position,height)=>wall==='left'?gridToScreen(metrics,0,position,height):gridToScreen(metrics,position,0,height);
  return [p(0,0),p(length,0),p(length,metrics.wallHeight),p(0,metrics.wallHeight)];
}
export function wallAtPoint(metrics,x,y){
  const point={x,y};
  return ['left','right'].find(wall=>pointInPolygon(point,wallPolygon(metrics,wall)))??null;
}
export function wallCoordinates(metrics,wall,x,y){
  const position=wall==='left'?(metrics.originX-x)/metrics.halfW:(x-metrics.originX)/metrics.halfW;
  const height=(metrics.originY+position*metrics.halfH-y)/(2*metrics.halfH);
  return {position,height};
}
export function startWallClockDraft(clock,room){
  return {kind:'wall-decoration',id:clock.id,before:{...clock},proposal:{...clock},
    mode:clock.placed?'edit':'place',valid:clock.placed&&validWallItem(clock,room)};
}
export function moveWallClockDraft(draft,room,wall,position,height){
  const proposal={...draft.proposal,placed:true,wall,position,height};
  return {...draft,proposal,pointerOutside:false,mode:'move',valid:validWallItem(proposal,room)};
}
export function switchWallClockDraft(draft,room){
  const wall=draft.proposal.wall==='left'?'right':'left';
  const length=wall==='left'?room.rows:room.cols;
  const margin=(WALL_ITEM_SIZES[draft.id]??WALL_ITEM_SIZES[draft.proposal.typeId==='window'?'window-1':'wall-clock']).width/2;
  const position=Math.min(Math.floor(length-margin),Math.max(Math.ceil(margin),draft.proposal.position??Math.round(length/2)));
  return moveWallClockDraft(draft,room,wall,position,draft.proposal.height??2);
}
export function storeWallClockDraft(draft){if(draft.id==='framed-picture')return {...draft,mode:'store',valid:true,proposal:{...draft.proposal,placed:false,position:null,height:null}};return {...draft,mode:'store',valid:true,proposal:draft.proposal.typeId==='window'?{...emptyWindow(),id:draft.id}:emptyWallClock()}}
export function commitWallClockDraft(draft,room){return draft?.valid&&validWallItem(draft.proposal,room)?{...draft.proposal}:null}
export function loadWallClock(storage,room){
  try{const raw=storage.getItem(WALL_CLOCK_STORAGE_KEY);
    if(raw===null)return {clock:emptyWallClock(),recovered:false};
    const parsed=JSON.parse(raw);
    return validWallClock(parsed,room)?{clock:{...parsed},recovered:false}:{clock:emptyWallClock(),recovered:true};
  }catch{return {clock:emptyWallClock(),recovered:true}}
}
export function saveWallClock(storage,clock,room){
  if(!validWallClock(clock,room))return false;
  try{storage.setItem(WALL_CLOCK_STORAGE_KEY,JSON.stringify(clock));return true}catch{return false}
}
