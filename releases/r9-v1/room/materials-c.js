import{INTERIOR_MATERIAL_FILES}from'./interior-catalog.js';
// Preview-only visual mapping. IDs are separate from the v1 save-data themeId.
export const ROOM_C_MATERIALS=Object.freeze({
  themeId:'casual-game-c-v1',
  floorMaterialId:'natural-wood-c-v1',
  leftWallpaperId:'soft-white-c-v1',
  rightWallpaperId:'soft-white-c-v1',
});
export const C_FLOOR_GRID_V2_ID='natural-wood-grid-c-v2';

const materialFiles=Object.freeze({...INTERIOR_MATERIAL_FILES,
  'natural-wood-c-v1':new URL('./room-assets-c/floor-natural-wood-c-v1.webp',import.meta.url),
  [C_FLOOR_GRID_V2_ID]:new URL('./room-assets-c/floor-natural-wood-grid-c-v2.webp',import.meta.url),
  'soft-white-c-v1':new URL('./room-assets-c/wall-white-c-v1.webp',import.meta.url),
});
const images=new Map();

export function materialUrl(id) { return materialFiles[id]||null; }
export function materialImage(id) { return images.get(id)||null; }

const loading=new Map();
export function ensureMaterialImage(id,onChange=()=>{}){
 if(images.has(id))return Promise.resolve(true);if(loading.has(id))return loading.get(id);if(typeof Image==='undefined'||!materialFiles[id])return Promise.resolve(false);
 const result=new Promise(resolve=>{const image=new Image();image.onload=()=>{images.set(id,image);loading.delete(id);onChange();resolve(true)};image.onerror=()=>{loading.delete(id);resolve(false)};image.src=materialFiles[id].href;});loading.set(id,result);return result;
}
export function loadCMaterials(onChange=()=>{},floorMaterialId=ROOM_C_MATERIALS.floorMaterialId){return Promise.all([floorMaterialId,ROOM_C_MATERIALS.leftWallpaperId].map(id=>ensureMaterialImage(id,onChange)));}

// Offline Canvas preview uses this hook without changing browser loading behavior.
export function setCMaterialImageForPreview(id,image) {
  if(!materialFiles[id]) throw new Error(`Unknown C material: ${id}`);
  images.set(id,image);
}
