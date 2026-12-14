import {gridToScreen} from './coordinates.js';

export const BOOKSHELF_V9_FILES=Object.freeze(Object.fromEntries([0,90,180,270].map(angle=>
  [angle,new URL(`./furniture-candidates/bookshelf/bookshelf-direction-${angle}-v9-candidate.webp`,import.meta.url)])));
export const BOOKSHELF_V9_MODEL_ID='straight-wood-v9';
const sourceOriginX=Object.freeze({0:470,90:470,180:470,270:470});
const sourceOriginY=1102.5,sourceHalfW=500;
// Adopted art may use its own projection scale; legacy v9 images retain theirs.
const imageLayouts=new WeakMap();
export function registerBookshelfImageLayout(image,layout){imageLayouts.set(image,layout);}
const sprites=new Map();
let loading=null,status='idle';
export const bookshelfV9SpriteFor=rotation=>sprites.get(rotation)||null;
export const bookshelfV9SpriteStatus=()=>status;
export function bookshelfV9DrawRect(metrics,item,image){
  const layout=imageLayouts.get(image);
  if(layout){const anchor=gridToScreen(metrics,item.x,item.y),scale=metrics.halfW/layout.sourceHalfW;
    return {x:anchor.x-layout.anchor[0]*scale,y:anchor.y-layout.anchor[1]*scale,width:image.width*scale,height:image.height*scale};}
  const anchor=gridToScreen(metrics,item.x,item.y),scale=metrics.halfW/sourceHalfW;
  return {x:anchor.x-sourceOriginX[item.rotation]*scale,
    y:anchor.y-sourceOriginY*scale,width:image.width*scale,height:image.height*scale};
}
function makeSprite(image,canvasFactory){
  const canvas=canvasFactory(image.width,image.height);canvas.width=image.width;canvas.height=image.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);
  const pixels=ctx.getImageData(0,0,image.width,image.height).data;
  const alpha=new Uint8Array(image.width*image.height);
  for(let i=0;i<alpha.length;i++)alpha[i]=pixels[4*i+3];
  return {image,alpha,width:image.width,height:image.height};
}
export function loadBookshelfV9Sprites(onChange=()=>{}){
  if(typeof Image==='undefined')return Promise.resolve([]);
  if(loading)return loading;
  status='loading';
  loading=Promise.all(Object.entries(BOOKSHELF_V9_FILES).map(([angle,url])=>new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{try{sprites.set(Number(angle),makeSprite(image,()=>document.createElement('canvas')));resolve(true)}
      catch{sprites.delete(Number(angle));resolve(false)}onChange()};
    image.onerror=()=>{sprites.delete(Number(angle));onChange();resolve(false)};
    image.src=url.href;
  }))).then(results=>{status=results.every(Boolean)?'ready':'partial';return results});
  return loading;
}
// Static-test hook; no browser loading or saved-state mutation.
export function setBookshelfV9SpriteForPreview(angle,image,canvasFactory){
  if(!BOOKSHELF_V9_FILES[angle])throw new Error(`Unknown v9 direction ${angle}`);
  sprites.set(angle,makeSprite(image,canvasFactory));
}
export function clearBookshelfV9SpritesForPreview(){sprites.clear()}
