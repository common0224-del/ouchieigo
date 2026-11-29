// Preview-only visual mapping. IDs are separate from the v1 save-data themeId.
export const ROOM_C_MATERIALS=Object.freeze({
  themeId:'casual-game-c-v1',
  floorMaterialId:'natural-wood-c-v1',
  leftWallpaperId:'soft-white-c-v1',
  rightWallpaperId:'soft-white-c-v1',
});
export const C_FLOOR_GRID_V2_ID='natural-wood-grid-c-v2';

const materialFiles=Object.freeze({
  'natural-wood-c-v1':new URL('./room-assets-c/floor-natural-wood-c-v1.webp',import.meta.url),
  [C_FLOOR_GRID_V2_ID]:new URL('./room-assets-c/floor-natural-wood-grid-c-v2.webp',import.meta.url),
  'soft-white-c-v1':new URL('./room-assets-c/wall-white-c-v1.webp',import.meta.url),
});
const images=new Map();

export function materialUrl(id) { return materialFiles[id]||null; }
export function materialImage(id) { return images.get(id)||null; }

export function loadCMaterials(onChange=()=>{},floorMaterialId=ROOM_C_MATERIALS.floorMaterialId) {
  if(typeof Image==='undefined') return Promise.resolve();
  const ids=[floorMaterialId,ROOM_C_MATERIALS.leftWallpaperId];
  return Promise.all(ids.map(id=>new Promise(resolve=>{
    const url=materialFiles[id];
    if(!url){resolve(false);return;}
    const image=new Image();
    image.onload=()=>{images.set(id,image);onChange();resolve(true);};
    image.onerror=()=>{images.delete(id);onChange();resolve(false);};
    image.src=url.href;
  })));
}

// Offline Canvas preview uses this hook without changing browser loading behavior.
export function setCMaterialImageForPreview(id,image) {
  if(!materialFiles[id]) throw new Error(`Unknown C material: ${id}`);
  images.set(id,image);
}
