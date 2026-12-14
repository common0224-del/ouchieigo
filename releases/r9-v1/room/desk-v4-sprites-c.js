import {gridToScreen} from './coordinates.js';
import {DESK_ART_VERSION,DESK_ADOPTED_FILES,DESK_ADOPTED_LAYOUTS} from './desk-adoption-v1/desk-assets-c.js';
export {DESK_ART_VERSION} from './desk-adoption-v1/desk-assets-c.js';

// Retain the legacy C comparison families and their 1020×1600 source canvases.
// The adopted repaired family carries its own per-image projection layout.
export const DESK_V4_FILES=Object.freeze(Object.fromEntries([0,90,180,270].map(angle=>
  [angle,new URL(`./furniture-candidates/desk/desk-direction-${angle}-v4-panel-legs-2p5-candidate.webp`,import.meta.url)])));
export const DESK_STYLE_C_FILES=Object.freeze(Object.fromEntries([0,90,180,270].map(angle=>
  [angle,new URL(`./furniture-candidates/desk/desk-direction-${angle}-v4-panel-legs-2p5-style-c-warm-soft-cg-candidate.webp`,import.meta.url)])));
export const DESK_ILLUSTRATED_B_BOOKS_FILES=Object.freeze(Object.fromEntries([0,90,180,270].map(angle=>
  [angle,new URL(`./furniture-candidates/desk/desk-direction-${angle}-v4-panel-legs-2p5-illustrated-b-three-books-adopted.webp`,import.meta.url)])));
// Preserve the old export for historical asset comparisons. Normal loading uses CURRENT.
export const DESK_CURRENT_FILES=['repair-v2','redesign-v1'].includes(DESK_ART_VERSION)?DESK_ADOPTED_FILES:DESK_ILLUSTRATED_B_BOOKS_FILES;
const imageLayouts=new WeakMap();
const originX=Object.freeze({0:320,90:620,180:320,270:620});
const originY=1100,sourceHalfW=300;
const sprites=new Map();
let loading=null,status='idle';
const styleCSprites=new Map();
let styleCLoading=null,styleCStatus='idle';
const illustratedBooksSprites=new Map();
let illustratedBooksLoading=null,illustratedBooksStatus='idle';
export const deskV4SpriteFor=rotation=>sprites.get(rotation)||null;
export const deskV4SpriteStatus=()=>status;
export const deskStyleCSpriteFor=rotation=>styleCSprites.get(rotation)||null;
export const deskStyleCSpriteStatus=()=>styleCStatus;
export const deskIllustratedBBooksSpriteFor=rotation=>illustratedBooksSprites.get(rotation)||deskStyleCSpriteFor(rotation)||deskV4SpriteFor(rotation);
export const deskIllustratedBBooksSpriteStatus=()=>illustratedBooksStatus;
export function deskV4DrawRect(metrics,item,image){
  const layout=imageLayouts.get(image);
  if(layout){const p=gridToScreen(metrics,item.x,item.y),s=metrics.halfW/layout.sourceHalfW;
    return {x:p.x-layout.anchor[0]*s,y:p.y-layout.anchor[1]*s,width:image.width*s,height:image.height*s};}
  const anchor=gridToScreen(metrics,item.x,item.y),scale=metrics.halfW/sourceHalfW;
  return {x:anchor.x-originX[item.rotation]*scale,y:anchor.y-originY*scale,
    width:image.width*scale,height:image.height*scale};
}
function makeSprite(image,canvasFactory){
  const canvas=canvasFactory(image.width,image.height);canvas.width=image.width;canvas.height=image.height;
  const pixels=canvas.getContext('2d',{willReadFrequently:true});pixels.drawImage(image,0,0);
  const rgba=pixels.getImageData(0,0,image.width,image.height).data;
  const alpha=new Uint8Array(image.width*image.height);
  for(let i=0;i<alpha.length;i++)alpha[i]=rgba[4*i+3];
  return {image,alpha,width:image.width,height:image.height};
}
export function loadDeskV4Sprites(onChange=()=>{}){
  if(typeof Image==='undefined')return Promise.resolve([]);
  if(loading)return loading;
  status='loading';
  loading=Promise.all(Object.entries(DESK_V4_FILES).map(([angle,url])=>new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{try{sprites.set(Number(angle),makeSprite(image,()=>document.createElement('canvas')));resolve(true)}
      catch{sprites.delete(Number(angle));resolve(false)}onChange()};
    image.onerror=()=>{sprites.delete(Number(angle));onChange();resolve(false)};
    image.src=url.href;
  }))).then(result=>{status=result.every(Boolean)?'ready':'partial';return result});
  return loading;
}
export function loadDeskStyleCSprites(onChange=()=>{}){
  if(typeof Image==='undefined')return Promise.resolve([]);
  if(styleCLoading)return styleCLoading;
  styleCStatus='loading';
  styleCLoading=Promise.all(Object.entries(DESK_STYLE_C_FILES).map(([angle,url])=>new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{try{styleCSprites.set(Number(angle),makeSprite(image,()=>document.createElement('canvas')));resolve(true)}
      catch{styleCSprites.delete(Number(angle));resolve(false)}onChange()};
    image.onerror=()=>{styleCSprites.delete(Number(angle));onChange();resolve(false)};
    image.src=url.href;
  }))).then(result=>{styleCStatus=result.every(Boolean)?'ready':'partial';return result});
  return styleCLoading;
}
export function loadDeskIllustratedBBooksSprites(onChange=()=>{}){
  if(typeof Image==='undefined')return Promise.resolve([]);
  if(illustratedBooksLoading)return illustratedBooksLoading;
  illustratedBooksStatus='loading';
  illustratedBooksLoading=Promise.all(Object.entries(DESK_CURRENT_FILES).map(([angle,url])=>new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{try{const sprite=makeSprite(image,()=>document.createElement('canvas'));
      if(['repair-v2','redesign-v1'].includes(DESK_ART_VERSION))imageLayouts.set(image,DESK_ADOPTED_LAYOUTS[angle]);
      illustratedBooksSprites.set(Number(angle),sprite);resolve(true)}
      catch{illustratedBooksSprites.delete(Number(angle));resolve(false)}onChange()};
    image.onerror=()=>{illustratedBooksSprites.delete(Number(angle));onChange();resolve(false)};
    image.src=url.href;
  }))).then(result=>{illustratedBooksStatus=result.every(Boolean)?'ready':'partial';return result});
  return illustratedBooksLoading;
}
// Static-test hook. The production loader never mutates saved furniture state.
export function setDeskV4SpriteForPreview(angle,image,canvasFactory){
  if(!DESK_V4_FILES[angle])throw new Error(`Unknown desk v4 direction ${angle}`);
  sprites.set(angle,makeSprite(image,canvasFactory));
}
export function setDeskStyleCSpriteForPreview(angle,image,canvasFactory){
  if(!DESK_STYLE_C_FILES[angle])throw new Error(`Unknown desk style C direction ${angle}`);
  styleCSprites.set(angle,makeSprite(image,canvasFactory));
}
export function setDeskIllustratedBBooksSpriteForPreview(angle,image,canvasFactory){
  if(!DESK_ILLUSTRATED_B_BOOKS_FILES[angle])throw new Error(`Unknown illustrated desk direction ${angle}`);
  illustratedBooksSprites.set(angle,makeSprite(image,canvasFactory));
}
export function clearDeskV4SpritesForPreview(){sprites.clear()}
export function clearDeskStyleCSpritesForPreview(){styleCSprites.clear()}
export function clearDeskIllustratedBBooksSpritesForPreview(){illustratedBooksSprites.clear()}
