import {TABLE_ART_VERSION,TABLE_ADOPTED_URL,TABLE_ADOPTED_SOURCE} from './table-adoption-v1/table-assets-c.js';
import {gridToScreen} from './coordinates.js';

// One approved, rotationally symmetric image is used for all four direction IDs.
export const ROUND_TABLE_A_URL=new URL('./furniture-candidates/new-items/round-table-0-a-grounded-candidate.webp',import.meta.url);
export const ROUND_TABLE_A_FILES=Object.freeze(Object.fromEntries([0,90,180,270].map(angle=>[angle,ROUND_TABLE_A_URL])));
// These are the drawing metrics and the (2,3) footprint anchor of the approved source canvas.
export const ROUND_TABLE_SOURCE=Object.freeze({width:1000,height:1024,halfW:250,anchorX:500,anchorY:487.5});
export const ROUND_TABLE_CURRENT_URL=['repair-v1','redesign-v1'].includes(TABLE_ART_VERSION)?TABLE_ADOPTED_URL:ROUND_TABLE_A_URL;
const imageLayouts=new WeakMap();
let sprite=null,loading=null,status='idle';
export const roundTableSpriteFor=angle=>Object.hasOwn(ROUND_TABLE_A_FILES,angle)?sprite:null;
export const roundTableSpriteStatus=()=>status;
export function roundTableDrawRect(metrics,item,image){
  const source=imageLayouts.get(image)??ROUND_TABLE_SOURCE;
  const anchor=gridToScreen(metrics,item.x,item.y),scale=metrics.halfW/source.halfW;
  return {x:anchor.x-source.anchorX*scale,y:anchor.y-source.anchorY*scale,
    width:image.width*scale,height:image.height*scale};
}
function makeSprite(image,canvasFactory){
  const canvas=canvasFactory(image.width,image.height);canvas.width=image.width;canvas.height=image.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);
  const rgba=ctx.getImageData(0,0,image.width,image.height).data,alpha=new Uint8Array(image.width*image.height);
  for(let i=0;i<alpha.length;i++)alpha[i]=rgba[i*4+3];
  return {image,alpha,width:image.width,height:image.height};
}
export function loadRoundTableASprite(onChange=()=>{}){
  if(typeof Image==='undefined')return Promise.resolve(false);
  if(loading)return loading;
  status='loading';
  loading=new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{try{if(['repair-v1','redesign-v1'].includes(TABLE_ART_VERSION))imageLayouts.set(image,TABLE_ADOPTED_SOURCE);sprite=makeSprite(image,()=>document.createElement('canvas'));status='ready';resolve(true)}
      catch{sprite=null;status='failed';resolve(false)}onChange()};
    image.onerror=()=>{sprite=null;status='failed';onChange();resolve(false)};
    image.src=ROUND_TABLE_CURRENT_URL.href;
  });
  return loading;
}
export function setRoundTableASpriteForPreview(image,canvasFactory){sprite=makeSprite(image,canvasFactory);status='ready'}
export function clearRoundTableASpriteForPreview(){sprite=null;loading=null;status='idle'}
