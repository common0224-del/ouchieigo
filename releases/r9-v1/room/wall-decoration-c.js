import {gridToScreen,pointInPolygon} from './coordinates.js';

export const WALL_CLOCK_ID='wall-clock';
export const WALL_CLOCK_STORAGE_KEY='wall-clock-decoration-v1';
export const WALL_CLOCK_RADIUS=.5;
export function emptyWallClock(){return {id:WALL_CLOCK_ID,kind:'wall-decoration',placed:false,wall:'left',position:null,height:null}}
export function validWallClock(clock,room){
  if(!clock||clock.id!==WALL_CLOCK_ID||clock.kind!=='wall-decoration'||typeof clock.placed!=='boolean'||!['left','right'].includes(clock.wall))return false;
  if(!clock.placed)return clock.position===null&&clock.height===null;
  const length=clock.wall==='left'?room.rows:room.cols;
  return Number.isInteger(clock.position)&&clock.position>=1&&clock.position<=length-1&&
    Number.isInteger(clock.height)&&clock.height>=1&&clock.height<=room.wallHeight-1;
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
  return {kind:'wall-decoration',id:WALL_CLOCK_ID,before:{...clock},proposal:{...clock},
    mode:clock.placed?'edit':'place',valid:clock.placed&&validWallClock(clock,room)};
}
export function moveWallClockDraft(draft,room,wall,position,height){
  const proposal={...draft.proposal,placed:true,wall,position,height};
  return {...draft,proposal,mode:'move',valid:validWallClock(proposal,room)};
}
export function switchWallClockDraft(draft,room){
  const wall=draft.proposal.wall==='left'?'right':'left';
  const length=wall==='left'?room.rows:room.cols;
  const position=Math.min(length-1,Math.max(1,draft.proposal.position??Math.round(length/2)));
  return moveWallClockDraft(draft,room,wall,position,draft.proposal.height??2);
}
export function storeWallClockDraft(draft){return {...draft,mode:'store',valid:true,proposal:emptyWallClock()}}
export function commitWallClockDraft(draft,room){return draft?.valid&&validWallClock(draft.proposal,room)?{...draft.proposal}:null}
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
