// Transient child-drag geometry; durable identity/attachment rules stay in their existing modules.
import{pictureConflicts}from'./framed-picture.js';
import{gridToScreen,pointInPolygon}from'./coordinates.js';
import{wallClockCenter}from'./wall-decoration-c.js';
import{surfaceContactPolygon}from'./surface-placement-guide.js';
import{curtainParent,canAttachCurtain,attachCurtainDraft}from'./curtain-attachment.js';
import{surfacePlacement,canAttachTV,attachTVDraft}from'./surface-attachment.js';
import{curtainSprite,curtainDrawRect}from'./curtain-sprite.js';
import{tvSprite,tvDrawRect}from'./tv-sprites.js';
export const ATTACH_SNAP_MARGIN=6; // CSS pixels near the visible guide.
export function sameChildPlacement(a,b){return a?.id===b?.id&&a?.kind===b?.kind&&a?.placed===b?.placed&&a?.parentInstanceId===b?.parentInstanceId&&a?.pointId===b?.pointId;}
export function beginChildDrag({draft,metrics,state,windows,pointer}){
 let rect,anchor,wall=null,rotation=0;
 if(draft.kind==='attachment'){
  const parent=curtainParent(draft.before,windows),image=parent&&curtainSprite(parent.wall);if(!image)return null;
  rect=curtainDrawRect(metrics,parent,image);anchor=wallClockCenter(metrics,parent);wall=parent.wall;
 }else if(draft.kind==='surface-attachment'){
  const placement=surfacePlacement(draft.before,state),sprite=placement&&tvSprite('tv',placement.rotation);if(!sprite)return null;
  rect=tvDrawRect(metrics,draft.before,state,sprite.image);anchor=gridToScreen(metrics,placement.col,placement.row,placement.height);rotation=placement.rotation;
 }else return null;
 return{kind:draft.kind,rect,grabX:pointer.x-rect.x,grabY:pointer.y-rect.y,anchorX:anchor.x-rect.x,anchorY:anchor.y-rect.y,wall,rotation};
}
export function floatingChildGeometry(start,pointer){const rect={...start.rect,x:pointer.x-start.grabX,y:pointer.y-start.grabY};return{rect,anchor:{x:rect.x+start.anchorX,y:rect.y+start.anchorY}};}
export function childAttachmentTargets({draft,metrics,state,windows,clock,picture=null,otherCurtains=[],otherTVs=[]}){
 if(draft.kind==='attachment')return windows.filter(p=>p.placed).map(parent=>{
  const at=(position,height)=>parent.wall==='left'?gridToScreen(metrics,0,position,height):gridToScreen(metrics,position,0,height),next=attachCurtainDraft(draft,parent,windows,state.room,clock);
  const valid=canAttachCurtain(next.proposal,windows,state.room,clock,otherCurtains)&&!pictureConflicts(picture,windows,clock,next.proposal);
  return{parentId:parent.id,valid,draft:{...next,valid},anchor:wallClockCenter(metrics,parent),points:[at(parent.position-1.5,parent.height-1),at(parent.position+1.5,parent.height-1),at(parent.position+1.5,parent.height+1),at(parent.position-1.5,parent.height+1)]};
 });
 if(draft.kind==='surface-attachment')return state.instances.filter(p=>p.placed&&p.typeId==='tv-stand').map(parent=>{
  const next=attachTVDraft(draft,parent,state),placement=surfacePlacement(next.proposal,state),valid=canAttachTV(next.proposal,state,otherTVs);
  return{parentId:parent.id,valid,draft:{...next,valid},anchor:placement?gridToScreen(metrics,placement.col,placement.row,placement.height):null,points:placement?surfaceContactPolygon(metrics,placement,placement.point.bounds):[]};
 });
 return[];
}
function nearPolygon(point,polygon,margin){
 if(pointInPolygon(point,polygon))return true;
 return polygon.some((a,i)=>{const b=polygon[(i+1)%polygon.length],dx=b.x-a.x,dy=b.y-a.y,t=Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.y-a.y)*dy)/(dx*dx+dy*dy||1)));return Math.hypot(point.x-a.x-t*dx,point.y-a.y-t*dy)<=margin;});
}
export function chooseChildTarget(targets,pointer,anchor,{blocked=false,parentId=null}={}){
 if(blocked)return null;
 return targets.filter(t=>t.valid&&t.anchor&&t.points.length>=3&&(!parentId||t.parentId===parentId)&&(nearPolygon(pointer,t.points,ATTACH_SNAP_MARGIN)||nearPolygon(anchor,t.points,ATTACH_SNAP_MARGIN)))
  .sort((a,b)=>Math.hypot(anchor.x-a.anchor.x,anchor.y-a.anchor.y)-Math.hypot(anchor.x-b.anchor.x,anchor.y-b.anchor.y))[0]??null;
}
