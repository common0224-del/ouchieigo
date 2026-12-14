import {validWallItem,wallItemsOverlap} from './wall-decoration-c.js';
import {curtainPlacement} from './curtain-attachment.js';
export const PICTURE_ID='framed-picture',PICTURE_STORAGE_KEY='framed-picture-decoration-v1';
export const emptyPicture=()=>({id:PICTURE_ID,typeId:PICTURE_ID,kind:'wall-decoration',placed:false,wall:'left',position:null,height:null});
export const validPicture=(p,room)=>p?.id===PICTURE_ID&&p.typeId===PICTURE_ID&&validWallItem(p,room);
export function loadPicture(storage,room){try{const raw=storage.getItem(PICTURE_STORAGE_KEY);if(raw===null)return{picture:emptyPicture(),recovered:false};const p=JSON.parse(raw);return validPicture(p,room)?{picture:p,recovered:false}:{picture:emptyPicture(),recovered:true}}catch{return{picture:emptyPicture(),recovered:true}}}
export function savePicture(storage,p,room){if(!validPicture(p,room))return false;try{storage.setItem(PICTURE_STORAGE_KEY,JSON.stringify(p));return true}catch{return false}}
export function pictureConflicts(p,windows,clock,curtain){
 if(!p?.placed)return false;
 if([...windows,clock].some(q=>wallItemsOverlap(p,q)))return true;
 const c=curtainPlacement(curtain,windows),b=c?.bounds;
 return Boolean(c&&c.wall===p.wall&&b.left<p.position+1&&b.right>p.position-1&&b.bottom<p.height+.5&&b.top>p.height-.5);
}
