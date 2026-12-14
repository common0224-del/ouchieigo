import {CHAIR_ART_VERSION,CHAIR_ADOPTED_FILES,CHAIR_ADOPTED_LAYOUTS} from './chair-adoption-v2/chair-assets-c.js';
import {registerChairImageLayout} from './chair-v4-sprites-c.js';
export {CHAIR_ART_VERSION} from './chair-adoption-v2/chair-assets-c.js';
// Private C chair set. Each missing direction falls back to v4.
export const CHAIR_ILLUSTRATED_A_FILES=Object.freeze(Object.fromEntries([0,90,180,270].map(angle=>
  [angle,new URL(`./furniture-candidates/chair/chair-direction-${angle}-design-structure-a-candidate.webp`,import.meta.url)])));
export const CHAIR_CURRENT_FILES=['repair-v2','redesign-v1'].includes(CHAIR_ART_VERSION)?CHAIR_ADOPTED_FILES:CHAIR_ILLUSTRATED_A_FILES;
const sprites=new Map();
let loading=null,status='idle';
export const chairIllustratedASpriteFor=angle=>sprites.get(angle)||null;
export const chairIllustratedASpriteStatus=()=>status;
function makeSprite(image,canvasFactory){
  const canvas=canvasFactory(image.width,image.height);canvas.width=image.width;canvas.height=image.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);
  const rgba=ctx.getImageData(0,0,image.width,image.height).data;
  const alpha=new Uint8Array(image.width*image.height);
  for(let i=0;i<alpha.length;i++)alpha[i]=rgba[4*i+3];
  return {image,alpha,width:image.width,height:image.height};
}
export function loadChairIllustratedASprites(onChange=()=>{}){
  if(typeof Image==='undefined')return Promise.resolve([]);
  if(loading)return loading;
  status='loading';
  loading=Promise.all(Object.entries(CHAIR_CURRENT_FILES).map(([angle,url])=>new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{try{const sprite=makeSprite(image,()=>document.createElement('canvas'));
      if(['repair-v2','redesign-v1'].includes(CHAIR_ART_VERSION))registerChairImageLayout(image,CHAIR_ADOPTED_LAYOUTS[angle]);
      sprites.set(Number(angle),sprite);resolve(true)}
      catch{sprites.delete(Number(angle));resolve(false)}onChange()};
    image.onerror=()=>{sprites.delete(Number(angle));onChange();resolve(false)};
    image.src=url.href;
  }))).then(results=>{status=results.every(Boolean)?'ready':'partial';return results});
  return loading;
}
export function setChairIllustratedASpriteForPreview(angle,image,canvasFactory){
  if(!CHAIR_ILLUSTRATED_A_FILES[angle])throw new Error(`Unknown chair direction ${angle}`);
  sprites.set(angle,makeSprite(image,canvasFactory));
}
export function clearChairIllustratedASpritesForPreview(){sprites.clear()}
