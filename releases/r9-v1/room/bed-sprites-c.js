import {BED_REDESIGN_VIEWS,BED_REDESIGN_FILES} from './bed-redesign-assets/bed-art.js';
import {footprintPolygon,gridToScreen} from './coordinates.js';
import {BED_ADOPTED_FILES,BED_ADOPTED_VIEWS} from './bed-adoption-v1/bed-assets-c.js';

// C-preview only. Placement and saved furniture data remain independent of art.
export const BED_LEGACY_V2_FILES=Object.freeze({
  0:new URL('./furniture-candidates/bed/bed-direction-0-v2.webp',import.meta.url),
  90:new URL('./furniture-candidates/bed/bed-direction-90-v2.webp',import.meta.url),
  180:new URL('./furniture-candidates/bed/bed-direction-180-v2.webp',import.meta.url),
  270:new URL('./furniture-candidates/bed/bed-direction-270-v2.webp',import.meta.url),
});

// The four assets have different transparent canvas widths. Size is anchored to
// the projected footprint, never to the raw image width or hitbox dimensions.
export const BED_LEGACY_V2_DISPLAY=Object.freeze(Object.fromEntries(
  [0,90,180,270].map(angle=>[angle,Object.freeze({widthFactor:1.055,bottomOffsetHalfH:.1})])));
// Rollback requires only setting this selector to 'legacy-v2'; image files are retained.
export const BED_ART_VERSION='redesign-v3';
export const BED_V2_FILES=BED_ART_VERSION==='redesign-v3'?BED_REDESIGN_FILES:BED_ART_VERSION==='redesign-v3'?BED_REDESIGN_FILES:BED_ART_VERSION==='redesign-v3'?BED_REDESIGN_FILES:BED_ART_VERSION==='repair-v1'?BED_ADOPTED_FILES:BED_LEGACY_V2_FILES;
export const BED_V2_DISPLAY=BED_ART_VERSION==='redesign-v3'?BED_REDESIGN_VIEWS:BED_ART_VERSION==='redesign-v3'?BED_REDESIGN_VIEWS:BED_ART_VERSION==='redesign-v3'?BED_REDESIGN_VIEWS:BED_ART_VERSION==='repair-v1'?BED_ADOPTED_VIEWS:BED_LEGACY_V2_DISPLAY;
const sprites=new Map();
let loading=null;

function makeSprite(image,canvasFactory) {
  const canvas=canvasFactory(image.width,image.height);
  canvas.width=image.width;canvas.height=image.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0);
  const rgba=ctx.getImageData(0,0,image.width,image.height).data;
  const alpha=new Uint8Array(image.width*image.height);
  for(let i=0;i<alpha.length;i++)alpha[i]=rgba[i*4+3];
  return {image,alpha,width:image.width,height:image.height};
}

export function bedSpriteFor(rotation) {return sprites.get(rotation)||null;}

export function loadBedV2Sprites(onChange=()=>{}) {
  if(typeof Image==='undefined')return Promise.resolve([]);
  if(loading)return loading;
  loading=Promise.all(Object.entries(BED_V2_FILES).map(([angle,url])=>new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{
      try {sprites.set(Number(angle),makeSprite(image,()=>document.createElement('canvas')));resolve(true);}
      catch {sprites.delete(Number(angle));resolve(false);}
      onChange();
    };
    image.onerror=()=>{sprites.delete(Number(angle));onChange();resolve(false);};
    image.src=url.href;
  })));
  return loading;
}

// Offline test hook; does not load an image or change the normal prototype.
export function setBedV2SpriteForPreview(angle,image,canvasFactory) {
  if(!Object.hasOwn(BED_V2_FILES,angle))throw new Error(`Unknown bed rotation ${angle}`);
  sprites.set(angle,makeSprite(image,canvasFactory));
}
export function clearBedV2SpritesForPreview() {sprites.clear();}

export function bedV2DrawRect(metrics,item,image) {
  const config=BED_V2_DISPLAY[item.rotation];
  if(config.sourceHalfW){
    const p=gridToScreen(metrics,item.x,item.y),s=metrics.halfW/config.sourceHalfW;
    return {x:p.x-config.anchor[0]*s,y:p.y-config.anchor[1]*s,width:config.width*s,height:config.height*s};
  }
  const points=footprintPolygon(metrics,item.x,item.y,item.width,item.depth);
  const minX=Math.min(...points.map(p=>p.x)),maxX=Math.max(...points.map(p=>p.x));
  const maxY=Math.max(...points.map(p=>p.y));
  const width=(maxX-minX)*config.widthFactor,height=width*image.height/image.width;
  return {x:(minX+maxX-width)/2,y:maxY-height+metrics.halfH*config.bottomOffsetHalfH,width,height};
}

export function bedV2Hit(sprite,rect,x,y,threshold=64) {
  if(x<rect.x||y<rect.y||x>=rect.x+rect.width||y>=rect.y+rect.height)return false;
  const sx=Math.floor((x-rect.x)/rect.width*sprite.width);
  const sy=Math.floor((y-rect.y)/rect.height*sprite.height);
  return sprite.alpha[sy*sprite.width+sx]>=threshold;
}
