import {importedBehaviors} from './cat-candidates/imported-behaviors/manifest.js';

export function importedBehaviorFor(id, entries=importedBehaviors){
  const candidate=entries.find(entry=>entry.id===id)?.candidate;
  return candidate?.preview?candidate:null;
}

export function importedDemoBehaviors(entries=importedBehaviors){
  return entries.flatMap(({adopted})=>adopted?.demo?[adopted]:[]);
}

export function importedBehaviorDuration(behavior){
  return (behavior.timeline?.map(step=>step.ms)??behavior.frameMs).reduce((a,b)=>a+b,0);
}

export function importedBehaviorFrameAt(behavior,elapsed){
  const duration=importedBehaviorDuration(behavior);
  const time=Math.max(0,elapsed);
  let remaining=behavior.loop?time%duration:Math.min(time,duration-1);
  if(!behavior.timeline)return remaining<behavior.frameMs[0]?0:1;
  for(const {frame,ms} of behavior.timeline){
    if(remaining<ms)return frame;
    remaining-=ms;
  }
}

const loaded=new Map();

export async function loadImportedBehaviorFrames(behavior){
  const images=await Promise.all(behavior.files.map(file=>new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>resolve(image);
    image.onerror=()=>resolve(null);
    image.src=new URL(file,import.meta.url).href;
  })));
  if(!images.every(Boolean))return false;
  loaded.set(behavior.revision,images);
  return true;
}

export function importedBehaviorSprite(sample){
  if(!sample?.importedBehavior)return null;
  const {importedBehavior:behavior,importedFrameIndex}=sample;
  if(importedFrameIndex==null)return null;
  const image=loaded.get(behavior.revision)?.[importedFrameIndex];
  return image?{image,layout:behavior.layout}:null;
}
