import {catDrawRectAtAnchor} from './cat-c.js';

export const CAT_SIT_TAIL_WAG_FRAME_MS=550;
export const CAT_SIT_TAIL_WAG_FILES=Object.freeze([1,2].map(frame=>
  new URL(`./cat-candidates/sit-tail-wag-adopted-v1/cat-sit-tail-wag-${frame}-v1.webp`,import.meta.url)));
export const CAT_SIT_TAIL_WAG_CYCLE_MS=CAT_SIT_TAIL_WAG_FRAME_MS*CAT_SIT_TAIL_WAG_FILES.length;

let frames=[];
export async function loadCatSitTailWagFrames(){
  frames=await Promise.all(CAT_SIT_TAIL_WAG_FILES.map(url=>new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>resolve(image);
    image.onerror=()=>resolve(null);
    image.src=url.href;
  })));
  return frames.every(Boolean);
}

export function catSitTailWagSpriteFor(frameIndex){
  return frames[frameIndex]??null;
}

export function catSitTailWagDrawRect(metrics,cat,image){
  // Match the current sit pose by visible height and nose-to-floor offset.
  return catDrawRectAtAnchor(metrics,cat,image,{scale:.453,x:453,y:699});
}
