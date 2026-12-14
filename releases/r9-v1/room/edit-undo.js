// Session-only placement deltas. Economy, learning, settings and cat state are never restored.
import{ownsInteriorChoice}from'./interior-state.js';
import{validPicture,pictureConflicts}from'./framed-picture.js';
import{validateSave}from'./storage.js';
import{validWindows}from'./window-records.js';
import{validWallClock,wallItemsOverlap}from'./wall-decoration-c.js';
import{validRoundRug}from'./floor-decoration-c.js';
import{validCurtain,canAttachCurtain}from'./curtain-attachment.js';
import{validTV,canAttachTV}from'./surface-attachment.js';
export const UNDO_LIMIT=20;
export const sameRecord=(a,b)=>{
 if(a===b)return true;if(!a||!b||typeof a!=='object'||typeof b!=='object')return false;
 const ak=Object.keys(a).sort(),bk=Object.keys(b).sort();return ak.length===bk.length&&ak.every((k,i)=>k===bk[i]&&sameRecord(a[k],b[k]));
};
function records(scene){return[...scene.state.instances.map(v=>({group:'floor',id:v.id,value:v})),...scene.windowItems.map(v=>({group:'window',id:v.id,value:v})),...(scene.interior?[{group:'interior',id:'room-interior',value:scene.interior}]:[]),...(scene.picture?[{group:'picture',id:scene.picture.id,value:scene.picture}]:[]),...['curtain','television','roundRug','wallClock'].map(group=>({group,id:scene[group]?.id,value:scene[group]}))];}
export function createEditHistory(){
 const entries=[];let sequence=0;
 return{entries,clear(){entries.length=0;},record(kind,targetId,before,after){
  const old=records(before),next=records(after),changes=[];
  for(const item of old){const other=next.find(v=>v.group===item.group&&v.id===item.id);if(!other)throw Error('EDIT_IDENTITY_CHANGED');if(!sameRecord(item.value,other.value))changes.push({group:item.group,id:item.id,before:structuredClone(item.value),after:structuredClone(other.value)});}
  if(!changes.length)return null;
  const entry=structuredClone({id:++sequence,kind,targetId,room:before.state.room,changes,before,after});
  entries.push(entry);if(entries.length>UNDO_LIMIT)entries.shift();return entry;
 },consume(entry){if(entries.at(-1)!==entry)throw Error('UNDO_HISTORY_CHANGED');entries.pop();}};
}
export function restoreEdit(current,entry){
 if(!entry?.changes?.length||!sameRecord(current.state.room,entry.room))return null;
 const next=structuredClone(current);
 for(const c of entry.changes){
  const list=c.group==='floor'?next.state.instances:c.group==='window'?next.windowItems:null;
  if(list){const index=list.findIndex(v=>v.id===c.id);if(index<0||!sameRecord(list[index],c.after))return null;list[index]=structuredClone(c.before);}
  else{if(!['curtain','television','roundRug','wallClock','picture','interior'].includes(c.group)||!sameRecord(next[c.group],c.after))return null;next[c.group]=structuredClone(c.before);}
 }
 return next;
}
export function validEditScene(scene,inventory,entry){
 const{state,windowItems,curtain,television,roundRug,wallClock}=scene,room=state.room,quantity=id=>inventory.find(v=>v.itemId===id)?.quantity??0;
 if(!validateSave(state)||!validWindows(windowItems,room)||!validCurtain(curtain)||!validTV(television)||!validRoundRug(roundRug,room)||!validWallClock(wallClock,room))return false;
 if(scene.interior&&!ownsInteriorChoice(scene.interior,inventory))return false;
 if(scene.picture&&(!validPicture(scene.picture,room)||scene.picture.placed&&!quantity('framed-picture')||pictureConflicts(scene.picture,windowItems,wallClock,curtain)))return false;
 if(windowItems.length>Math.max(1,quantity('window'))||windowItems.filter(v=>v.placed).length>quantity('window')||windowItems.some(v=>wallItemsOverlap(v,wallClock)))return false;
 for(const type of new Set(state.instances.map(v=>v.typeId)))if(state.instances.filter(v=>v.typeId===type&&v.placed).length>quantity(type))return false;
 if(curtain.placed&&(!quantity('curtain')||!canAttachCurtain(curtain,windowItems,room,wallClock)))return false;
 if(television.placed&&(!quantity('tv')||!canAttachTV(television,state)))return false;
 if(roundRug.placed&&!quantity('round-rug')||wallClock.placed&&!quantity('wall-clock'))return false;
 // Stored as well as placed targets must still be owned. No free restoration of lost ownership.
 for(const c of entry.changes){if(c.group==='interior'){if(!ownsInteriorChoice(scene.interior,inventory))return false;continue;}const type=c.group==='floor'?c.before.typeId:c.group==='window'?'window':c.group==='television'?'tv':c.group==='roundRug'?'round-rug':c.group==='wallClock'?'wall-clock':c.group==='picture'?'framed-picture':'curtain';if(!quantity(type))return false;}
 return true;
}
