import {saveWindows} from './window-records.js';
import {validWallItem,saveWindow,WINDOW_INSTANCE_ID} from './wall-decoration-c.js';
export const CURTAIN_ID='curtain',CURTAIN_INSTANCE_ID='curtain-1',CURTAIN_STORAGE_KEY='curtain-attachment-v1';
export const CURTAIN_BOUNDS=Object.freeze({halfWidth:1.8,top:1.22,bottom:-1.15});
export function emptyCurtain(){return{id:CURTAIN_INSTANCE_ID,typeId:CURTAIN_ID,kind:'attachment',placed:false,parentInstanceId:null};}
export function validCurtain(c){return Boolean(c&&c.id===CURTAIN_INSTANCE_ID&&c.typeId===CURTAIN_ID&&c.kind==='attachment'&&typeof c.placed==='boolean'&&(c.placed?typeof c.parentInstanceId==='string'&&c.parentInstanceId.length>0&&c.parentInstanceId!==c.id:c.parentInstanceId===null)&&!['wall','position','height','x','y'].some(k=>Object.hasOwn(c,k)));}
export function curtainParent(c,parents){return c?.placed?parents.find(p=>p?.id===c.parentInstanceId&&p?.typeId==='window'&&p.placed)??null:null;}
export function curtainPlacement(c,parents){const parent=curtainParent(c,parents);return parent?{...parent,bounds:{left:parent.position-CURTAIN_BOUNDS.halfWidth,right:parent.position+CURTAIN_BOUNDS.halfWidth,bottom:parent.height+CURTAIN_BOUNDS.bottom,top:parent.height+CURTAIN_BOUNDS.top}}:null;}
export function canAttachCurtain(c,parents,room,clock=null,others=[]){
 if(!validCurtain(c)||!c.placed)return false;
 const p=curtainPlacement(c,parents);if(!p||!validWallItem({...p,id:WINDOW_INSTANCE_ID},room))return false;
 const b=p.bounds,length=p.wall==='left'?room.rows:room.cols;
 if(b.left<0||b.right>length||b.bottom<0||b.top>room.wallHeight)return false;
 if(parents.some(q=>q.id!==p.id&&q.placed&&q.wall===p.wall&&b.left<q.position+1.5&&b.right>q.position-1.5&&b.bottom<q.height+1&&b.top>q.height-1))return false;
 if(others.some(x=>x.placed&&x.id!==c.id&&x.parentInstanceId===c.parentInstanceId))return false;
 return !(clock?.placed&&clock.wall===p.wall&&b.left<clock.position+.5&&b.right>clock.position-.5&&b.bottom<clock.height+.5&&b.top>clock.height-.5);
}
export function recoverCurtain(storage,parents,room,clock=null){
 let c=emptyCurtain(),recovered=false;
 try{const raw=storage.getItem(CURTAIN_STORAGE_KEY);if(raw!==null){const item=JSON.parse(raw);if(!validCurtain(item))recovered=true;else c=item;}}catch{recovered=true;}
 if(c.placed&&!canAttachCurtain(c,parents,room,clock)){c=emptyCurtain();recovered=true;}
 return{curtain:c,recovered};
}
export function saveCurtain(storage,c){if(!validCurtain(c))return false;try{storage.setItem(CURTAIN_STORAGE_KEY,JSON.stringify(c));return true;}catch{return false;}}
export function startCurtainDraft(c){return{kind:'attachment',id:c.id,before:{...c},proposal:{...c},mode:c.placed?'edit':'place',valid:c.placed};}
export function attachCurtainDraft(d,parent,parents,room,clock=null){const proposal={...emptyCurtain(),placed:true,parentInstanceId:parent?.id??''};return{...d,proposal,mode:'attach',valid:canAttachCurtain(proposal,parents,room,clock)};}
export function storeCurtainDraft(d){return{...d,mode:'store',proposal:emptyCurtain(),valid:true};}
// Stage both records; caller invokes the existing single document transaction once.
export function stageWindowWithCurtain(storage,parent,child,room,clock=null,parents=[parent]){
 if(!parent||!validCurtain(child)||!Array.isArray(parents)||parents.some(p=>!p))return null;
 const windows=parents.map(p=>p.id===parent.id?parent:p);
 const curtain=!parent.placed&&child.parentInstanceId===parent.id?emptyCurtain():child;
 if(!validWallItem(parent,room)||curtain.placed&&!canAttachCurtain(curtain,windows,room,clock))return null;
 if(!saveWindows(storage,windows,room)||!saveCurtain(storage,curtain))return null;
 return{window:parent,windows,curtain};
}
