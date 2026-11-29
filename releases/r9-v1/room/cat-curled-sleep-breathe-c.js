import {catDrawRectAtAnchor} from './cat-c.js';

export const CAT_CURLED_SLEEP_BREATHE_FRAME_MS=800;
export const CAT_CURLED_SLEEP_BREATHE_FILES=Object.freeze([1,2].map(frame=>
  new URL(`./cat-candidates/curled-sleep-breathe-adopted-v1/cat-curled-sleep-breathe-${frame}-v1.webp`,import.meta.url)));
export const CAT_CURLED_SLEEP_BREATHE_CYCLE_MS=CAT_CURLED_SLEEP_BREATHE_FRAME_MS*CAT_CURLED_SLEEP_BREATHE_FILES.length;

let frames=[];
export async function loadCatCurledSleepBreatheFrames(){
  frames=await Promise.all(CAT_CURLED_SLEEP_BREATHE_FILES.map(url=>new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>resolve(image);
    image.onerror=()=>resolve(null);
    image.src=url.href;
  })));
  return frames.every(Boolean);
}

export function catCurledSleepBreatheSpriteFor(frameIndex){
  return frames[frameIndex]??null;
}

export function catCurledSleepBreatheFrameAt(elapsed){
  return Math.floor(elapsed%CAT_CURLED_SLEEP_BREATHE_CYCLE_MS/CAT_CURLED_SLEEP_BREATHE_FRAME_MS);
}

export function catCurledSleepBreatheDrawRect(metrics,cat,image){
  // Fit both source panels to the current curled pose at the same floor point.
  return catDrawRectAtAnchor(metrics,cat,image,{scale:.39,x:546,y:569});
}
