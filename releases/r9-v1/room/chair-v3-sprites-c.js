import {gridToScreen} from './coordinates.js';

// Private C comparison only; the approved 0° bitmap is loaded unchanged.
export const CHAIR_V3_FILES=Object.freeze(Object.fromEntries([0,90,180,270].map(angle=>
  [angle,new URL(`./furniture-candidates/chair/chair-direction-${angle}-v3-candidate.webp`,import.meta.url)])));
const sprites=new Map();
let loading=null,status='idle';
export const chairV3SpriteFor=rotation=>sprites.get(rotation)||null;
export const chairV3SpriteStatus=()=>status;
export function chairV3DrawRect(metrics,item,image){
  const anchor=gridToScreen(metrics,item.x,item.y),scale=metrics.halfW/300;
  return {x:anchor.x-512*scale,y:anchor.y-850*scale,width:image.width*scale,height:image.height*scale};
}
function makeSprite(image,canvasFactory){
  const canvas=canvasFactory(image.width,image.height);canvas.width=image.width;canvas.height=image.height;
  const pixels=canvas.getContext('2d',{willReadFrequently:true});pixels.drawImage(image,0,0);
  const rgba=pixels.getImageData(0,0,image.width,image.height).data;
  const alpha=new Uint8Array(image.width*image.height);
  for(let i=0;i<alpha.length;i++)alpha[i]=rgba[4*i+3];
  return {image,alpha,width:image.width,height:image.height};
}
export function loadChairV3Sprites(onChange=()=>{}){
  if(typeof Image==='undefined')return Promise.resolve([]);
  if(loading)return loading;
  status='loading';
  loading=Promise.all(Object.entries(CHAIR_V3_FILES).map(([angle,url])=>new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{try{sprites.set(Number(angle),makeSprite(image,()=>document.createElement('canvas')));resolve(true)}
      catch{sprites.delete(Number(angle));resolve(false)}onChange()};
    image.onerror=()=>{sprites.delete(Number(angle));onChange();resolve(false)};
    image.src=url.href;
  }))).then(result=>{status=result.every(Boolean)?'ready':'partial';return result});
  return loading;
}
export function setChairV3SpriteForPreview(angle,image,canvasFactory){
  if(!CHAIR_V3_FILES[angle])throw new Error(`Unknown chair v3 direction ${angle}`);
  sprites.set(angle,makeSprite(image,canvasFactory));
}
export function clearChairV3SpritesForPreview(){sprites.clear()}
