import {dimensions,FURNITURE_TYPES} from './furniture.js';

export function occupiedCells(instance) {
  if(!instance.placed || !Number.isInteger(instance.x) || !Number.isInteger(instance.y)) return [];
  const {width,depth}=dimensions(instance),cells=[];
  for(let y=instance.y;y<instance.y+depth;y++) for(let x=instance.x;x<instance.x+width;x++) cells.push(`${x},${y}`);
  return cells;
}

export function canPlace(state,instance) {
  if(!instance.placed) return false;
  if(!Number.isInteger(instance.x)||!Number.isInteger(instance.y)||![0,90,180,270].includes(instance.rotation)) return false;
  const {width,depth}=dimensions(instance),{cols,rows}=state.room;
  if(instance.x<0||instance.y<0||instance.x+width>cols||instance.y+depth>rows) return false;
  const mine=new Set(occupiedCells(instance));
  return !state.instances.some(other=>other.id!==instance.id&&other.placed&&occupiedCells(other).some(cell=>mine.has(cell)));
}

export function startDraft(state,id) {
  const original=state.instances.find(item=>item.id===id);
  if(!original) throw new Error(`Unknown instance: ${id}`);
  const proposal={...original,appearance:{...original.appearance}};
  return {id,before:{...original,appearance:{...original.appearance}},proposal,
    mode:original.placed?'edit':'place',valid:original.placed&&canPlace(state,original)};
}

export function moveDraft(state,draft,x,y) {
  const proposal={...draft.proposal,placed:true,x,y};
  return {...draft,proposal,mode:'move',valid:canPlace(state,proposal)};
}

export function rotateDraft(state,draft) {
  if(FURNITURE_TYPES[draft.proposal.typeId]?.rotatable===false)return draft;
  const proposal={...draft.proposal,rotation:(draft.proposal.rotation+90)%360};
  return {...draft,proposal,valid:proposal.placed&&canPlace(state,proposal)};
}

export function storeDraft(draft) {
  return {...draft,mode:'store',valid:true,proposal:{...draft.proposal,placed:false,x:null,y:null}};
}

export function commitDraft(state,draft) {
  if(!draft || !draft.valid || draft.proposal.id!==draft.id || !state.instances.some(item=>item.id===draft.id) ||
    (draft.proposal.placed&&!canPlace(state,draft.proposal))) return null;
  return {...state,instances:state.instances.map(item=>item.id===draft.id?{
    ...draft.proposal,appearance:{...draft.proposal.appearance}}:item)};
}

export function cancelDraft(state) { return state; }
