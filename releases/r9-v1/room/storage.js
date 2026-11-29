import {createInitialState,FURNITURE_TYPES} from './furniture.js';
import {canPlace} from './placement.js';

export const STORAGE_KEY='ouchieigo-my-room-phase1-v1';
const safeString=value=>typeof value==='string'&&value.length>0&&value.length<=64;

export function validateSave(raw) {
  const base=createInitialState();
  if(!raw||raw.version!==1||!raw.room||!Array.isArray(raw.instances)) return null;
  if(raw.room.cols!==base.room.cols||raw.room.rows!==base.room.rows||raw.room.wallHeight!==base.room.wallHeight||
    !safeString(raw.room.themeId)||raw.instances.length<4||raw.instances.length>100) return null;
  const seen=new Set(),instances=[];
  for(const item of raw.instances) {
    if(!item||!safeString(item.id)||!Object.hasOwn(FURNITURE_TYPES,item.typeId)||seen.has(item.id)||
      typeof item.placed!=='boolean'||![0,90,180,270].includes(item.rotation)||
      !item.appearance||!safeString(item.appearance.color)||!safeString(item.appearance.design)) return null;
    if(item.placed && (!Number.isInteger(item.x)||!Number.isInteger(item.y))) return null;
    if(!item.placed && (item.x!==null||item.y!==null)) return null;
    seen.add(item.id);
    instances.push({id:item.id,typeId:item.typeId,placed:item.placed,x:item.x,y:item.y,
      rotation:item.rotation,appearance:{color:item.appearance.color,design:item.appearance.design}});
  }
  if(base.instances.some(item=>!seen.has(item.id))) return null;
  const state={version:1,room:{cols:raw.room.cols,rows:raw.room.rows,
    wallHeight:raw.room.wallHeight,themeId:raw.room.themeId},instances};
  if(instances.some(item=>item.placed&&!canPlace(state,item))) return null;
  return state;
}

export function loadRoom(storage) {
  try {
    storage??=globalThis.localStorage;
    const text=storage.getItem(STORAGE_KEY);
    if(text===null) return {state:createInitialState(),recovered:false};
    const state=validateSave(JSON.parse(text));
    return state?{state,recovered:false}:{state:createInitialState(),recovered:true};
  } catch (_) { return {state:createInitialState(),recovered:true}; }
}

export function saveRoom(state,storage) {
  try {
    storage??=globalThis.localStorage;
    const clean=validateSave(state);
    if(!clean) return false;
    storage.setItem(STORAGE_KEY,JSON.stringify(clean));
    return true;
  } catch (_) { return false; }
}
