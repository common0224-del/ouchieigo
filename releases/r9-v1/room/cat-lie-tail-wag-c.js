import {catDrawRectAtAnchor} from './cat-c.js';

export const CAT_LIE_TAIL_WAG_FRAME_MS=550;
export const CAT_LIE_TAIL_WAG_SOURCE_FILES=Object.freeze([1,2].map(frame=>
  new URL(`./cat-candidates/lie-tail-wag-adopted-v1/cat-lie-tail-wag-${frame}-v1.webp`,import.meta.url)));
export const CAT_LIE_TAIL_WAG_FILES=Object.freeze([1,2].map(frame=>
  new URL(`./cat-candidates/pose-normalization-v1/cat-lie-tail-wag-${frame}-normalized-v1.webp`,import.meta.url)));
export const CAT_LIE_TAIL_WAG_CYCLE_MS=CAT_LIE_TAIL_WAG_FRAME_MS*CAT_LIE_TAIL_WAG_FILES.length;

let frames=[];
export async function loadCatLieTailWagFrames(){
  frames=await Promise.all(CAT_LIE_TAIL_WAG_FILES.map(url=>new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>resolve(image);
    image.onerror=()=>resolve(null);
    image.src=url.href;
  })));
  return frames.every(Boolean);
}

export function catLieTailWagSpriteFor(frameIndex){
  return frames[frameIndex]??null;
}

export function catLieTailWagDrawRect(metrics,cat,image){
  // Both frames retain the same nose registration and use one floor contact anchor.
  return catDrawRectAtAnchor(metrics,cat,image,{scale:.46,x:550,y:655});
}
