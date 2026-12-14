import {footprintPolygon} from './coordinates.js';
import {BED_ART_VERSION,BED_V2_FILES,BED_V2_DISPLAY,bedSpriteFor,bedV2DrawRect,bedV2Hit,loadBedV2Sprites} from './bed-sprites-c.js';

// C-preview artwork only. Footprints and saved furniture data stay in furniture.js.
// A model can later supply another set of files without changing placement data.
export const FURNITURE_V2_MODELS=Object.freeze({
  bed:Object.freeze({modelId:BED_ART_VERSION==='redesign-v3'?'bed-redesign-v3':BED_ART_VERSION==='repair-v1'?'wood-bed-repair-v1':'baseline-v2',files:BED_V2_FILES}),
  ...Object.fromEntries(['desk','chair','bookshelf'].map(typeId=>[typeId,Object.freeze({
    modelId:'baseline-v2',files:Object.freeze(Object.fromEntries([0,90,180,270].map(angle=>
      [angle,new URL(`./furniture-candidates/${typeId}/${typeId}-direction-${angle}-v2.webp`,import.meta.url)]))),
  })])),
});

// Width is relative to the projected footprint, not the asset's transparent canvas.
// Bottom offset is measured in half-cell heights; the source images have tight alpha edges.
export const FURNITURE_V2_DISPLAY=Object.freeze({
  bed:BED_V2_DISPLAY,
  desk:Object.freeze(Object.fromEntries([0,90,180,270].map(angle=>[angle,Object.freeze({widthFactor:1.05,bottomOffsetHalfH:0})]))),
  chair:Object.freeze(Object.fromEntries([0,90,180,270].map(angle=>[angle,Object.freeze({widthFactor:.9,bottomOffsetHalfH:0})]))),
  bookshelf:Object.freeze(Object.fromEntries([0,90,180,270].map(angle=>[angle,Object.freeze({
    widthFactor:{0:.86,90:1.02,180:1,270:.86}[angle],bottomOffsetHalfH:0})]))),
});

// The generated desk/shelf file labels do not consistently follow the grid axes.
// Map visual directions to the unchanged logical rotations. A mirrored back keeps
// the shelf's 180° rear panel while aligning its long edge with the width axis.
export const FURNITURE_V2_ORIENTATION=Object.freeze({
  desk:Object.freeze({0:{sourceAngle:90},90:{sourceAngle:0},180:{sourceAngle:270},270:{sourceAngle:180}}),
  bookshelf:Object.freeze({0:{sourceAngle:90},90:{sourceAngle:0},180:{sourceAngle:180,flipX:true},270:{sourceAngle:270}}),
});

const sprites=new Map(),loads=new Map();
let bedLoadStatus='idle';
export function furnitureSpriteFor(typeId,rotation) {
  const sourceAngle=FURNITURE_V2_ORIENTATION[typeId]?.[rotation]?.sourceAngle??rotation;
  return typeId==='bed'?bedSpriteFor(rotation):sprites.get(typeId)?.get(sourceAngle)||null;
}
export function furnitureSpriteFlipX(typeId,rotation) {
  return FURNITURE_V2_ORIENTATION[typeId]?.[rotation]?.flipX===true;
}
export function furnitureSpriteStatus(typeId) {
  if(typeId==='bed')return [0,90,180,270].every(angle=>bedSpriteFor(angle))?'ready':bedLoadStatus;
  return loads.get(typeId)?.status||'idle';
}

function makeSprite(image,canvasFactory) {
  const canvas=canvasFactory(image.width,image.height);
  canvas.width=image.width;canvas.height=image.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0);
  const rgba=ctx.getImageData(0,0,image.width,image.height).data;
  const alpha=new Uint8Array(image.width*image.height);
  for(let i=0;i<alpha.length;i++) alpha[i]=rgba[i*4+3];
  return {image,alpha,width:image.width,height:image.height};
}

export function loadFurnitureV2Sprites(onChange=()=>{}) {
  if(typeof Image==='undefined')return Promise.resolve([]);
  return Promise.all(Object.keys(FURNITURE_V2_MODELS).map(typeId=>{
    if(typeId==='bed') {
      bedLoadStatus='loading';
      return loadBedV2Sprites(onChange).then(result=>{
        bedLoadStatus=result.every(Boolean)?'ready':'partial';
        return result;
      });
    }
    const cached=loads.get(typeId);
    if(cached)return cached.promise;
    const entry={status:'loading',promise:null};
    entry.promise=Promise.all(Object.entries(FURNITURE_V2_MODELS[typeId].files).map(([angle,url])=>new Promise(resolve=>{
      const image=new Image();
      image.onload=()=>{
        try {
          if(!sprites.has(typeId))sprites.set(typeId,new Map());
          sprites.get(typeId).set(Number(angle),makeSprite(image,()=>document.createElement('canvas')));
          resolve(true);
        } catch {sprites.get(typeId)?.delete(Number(angle));resolve(false);}
        onChange();
      };
      image.onerror=()=>{sprites.get(typeId)?.delete(Number(angle));onChange();resolve(false);};
      image.src=url.href;
    }))).then(result=>{entry.status=result.every(Boolean)?'ready':'partial';return result;});
    loads.set(typeId,entry);
    return entry.promise;
  }));
}

export function furnitureV2DrawRect(metrics,item,image) {
  if(item.typeId==='bed')return bedV2DrawRect(metrics,item,image);
  const config=FURNITURE_V2_DISPLAY[item.typeId]?.[item.rotation];
  if(!config)throw new Error(`Unknown furniture sprite: ${item.typeId} ${item.rotation}`);
  const points=footprintPolygon(metrics,item.x,item.y,item.width,item.depth);
  const minX=Math.min(...points.map(p=>p.x)),maxX=Math.max(...points.map(p=>p.x));
  const maxY=Math.max(...points.map(p=>p.y));
  const width=(maxX-minX)*config.widthFactor,height=width*image.height/image.width;
  return {x:(minX+maxX-width)/2,y:maxY-height+metrics.halfH*config.bottomOffsetHalfH,width,height};
}

export function furnitureV2Hit(sprite,rect,x,y,threshold=64,flipX=false) {
  if(!flipX)return bedV2Hit(sprite,rect,x,y,threshold);
  if(x<rect.x||y<rect.y||x>=rect.x+rect.width||y>=rect.y+rect.height)return false;
  const sx=sprite.width-1-Math.floor((x-rect.x)/rect.width*sprite.width);
  const sy=Math.floor((y-rect.y)/rect.height*sprite.height);
  return sprite.alpha[sy*sprite.width+sx]>=threshold;
}

// Offline test hook; normal browser loading and storage are unaffected.
export function setFurnitureV2SpriteForPreview(typeId,angle,image,canvasFactory) {
  if(typeId==='bed'||!FURNITURE_V2_MODELS[typeId]?.files[angle])throw new Error(`Unknown furniture sprite: ${typeId} ${angle}`);
  if(!sprites.has(typeId))sprites.set(typeId,new Map());
  sprites.get(typeId).set(angle,makeSprite(image,canvasFactory));
}
export function clearFurnitureV2SpritesForPreview() {sprites.clear();}
