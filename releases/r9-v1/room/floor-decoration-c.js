// Floor decorations never enter furniture.instances or occupiedCells.
export const ROUND_RUG_ID='round-rug';
export const ROUND_RUG_RADIUS=2;
export const ROUND_RUG_STORAGE_KEY='round-rug-floor-decoration-v1';
export function emptyRoundRug(){return {id:ROUND_RUG_ID,kind:'floor-decoration',placed:false,centerX:null,centerY:null,rotation:0}}
export function validRoundRug(rug,room){
  if(!rug||rug.id!==ROUND_RUG_ID||rug.kind!=='floor-decoration'||typeof rug.placed!=='boolean'||rug.rotation!==0)return false;
  if(!rug.placed)return rug.centerX===null&&rug.centerY===null;
  return Number.isInteger(rug.centerX)&&Number.isInteger(rug.centerY)&&
    rug.centerX>=ROUND_RUG_RADIUS&&rug.centerX<=room.cols-ROUND_RUG_RADIUS&&
    rug.centerY>=ROUND_RUG_RADIUS&&rug.centerY<=room.rows-ROUND_RUG_RADIUS;
}
export function roundRugCenters(room){
  const result=[];
  for(let y=ROUND_RUG_RADIUS;y<=room.rows-ROUND_RUG_RADIUS;y++)
    for(let x=ROUND_RUG_RADIUS;x<=room.cols-ROUND_RUG_RADIUS;x++)result.push({x,y});
  return result;
}
export function startRoundRugDraft(rug,room){
  const before={...rug};return {kind:'floor-decoration',id:ROUND_RUG_ID,before,proposal:{...rug},
    mode:rug.placed?'edit':'place',valid:rug.placed&&validRoundRug(rug,room)};
}
export function moveRoundRugDraft(draft,room,centerX,centerY){
  const proposal={...draft.proposal,placed:true,centerX,centerY};
  return {...draft,proposal,mode:'move',valid:validRoundRug(proposal,room)};
}
export function storeRoundRugDraft(draft){
  return {...draft,mode:'store',valid:true,proposal:emptyRoundRug()};
}
export function commitRoundRugDraft(draft,room){
  return draft?.valid&&validRoundRug(draft.proposal,room)?{...draft.proposal}:null;
}
export function loadRoundRug(storage,room){
  try{const raw=storage.getItem(ROUND_RUG_STORAGE_KEY);
    if(raw===null)return {rug:emptyRoundRug(),recovered:false};
    const parsed=JSON.parse(raw);
    return validRoundRug(parsed,room)?{rug:{...parsed},recovered:false}:{rug:emptyRoundRug(),recovered:true};
  }catch{return {rug:emptyRoundRug(),recovered:true}}
}
export function saveRoundRug(storage,rug,room){
  if(!validRoundRug(rug,room))return false;
  try{storage.setItem(ROUND_RUG_STORAGE_KEY,JSON.stringify(rug));return true}catch{return false}
}
