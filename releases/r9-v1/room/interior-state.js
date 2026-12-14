import{FLOOR_OPTIONS,WALL_OPTIONS,interiorOption,ownsInterior}from'./interior-catalog.js';
export const INTERIOR_STORAGE_KEY='room-interior-v1';
export const defaultInterior=()=>({version:1,floorId:'floor-standard',wallId:'wall-standard'});
export const validInterior=i=>Boolean(i&&i.version===1&&FLOOR_OPTIONS.some(p=>p.id===i.floorId)&&WALL_OPTIONS.some(p=>p.id===i.wallId)&&Object.keys(i).length===3);
export const ownsInteriorChoice=(i,inventory)=>validInterior(i)&&ownsInterior(i.floorId,inventory)&&ownsInterior(i.wallId,inventory);
export function loadInterior(storage,inventory){try{const raw=storage.getItem(INTERIOR_STORAGE_KEY);if(raw===null)return{interior:defaultInterior(),recovered:false};const i=JSON.parse(raw);return ownsInteriorChoice(i,inventory)?{interior:i,recovered:false}:{interior:defaultInterior(),recovered:true};}catch{return{interior:defaultInterior(),recovered:true}}}
export function saveInterior(storage,i){if(!validInterior(i))return false;try{storage.setItem(INTERIOR_STORAGE_KEY,JSON.stringify(i));return true}catch{return false}}
export function interiorMaterials(i){if(!validInterior(i))i=defaultInterior();return{floor:interiorOption(i.floorId).materialId,wall:interiorOption(i.wallId).materialId};}
