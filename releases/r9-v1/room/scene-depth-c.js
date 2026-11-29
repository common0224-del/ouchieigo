import {furnitureView} from './furniture.js';
import {CAT_AUTONOMY_RULES} from './cat-autonomy-rules-c.js';

export function sceneFloorBounds(entry){
  if(entry.cat){
    const pose=entry.action??({walk:'walking',sit:'sitting',lie:'lying',curl:'sleeping'}[entry.cat.pose]??'sitting');
    const half=CAT_AUTONOMY_RULES.body[pose]??CAT_AUTONOMY_RULES.body.sitting;
    return {minCol:entry.cat.col-half.col,maxCol:entry.cat.col+half.col,minRow:entry.cat.row-half.row,maxRow:entry.cat.row+half.row};
  }
  const v=furnitureView(entry.item);
  return {minCol:v.x,maxCol:v.x+v.width,minRow:v.y,maxRow:v.y+v.depth};
}
// A non-overlapping floor interval establishes a hard painter relation. Diagonal
// separation in opposing axes is ambiguous, so use the contact-center fallback.
export function floorDepthRelation(a,b){
  const back=a.maxCol<=b.minCol||a.maxRow<=b.minRow;
  const front=a.minCol>=b.maxCol||a.minRow>=b.maxRow;
  return back===front?0:back?-1:1;
}
export function orderSceneEntries(entries){
  const nodes=entries.map((entry,index)=>{
    const floor=sceneFloorBounds(entry);
    return {entry,index,floor,key:(floor.minCol+floor.maxCol+floor.minRow+floor.maxRow)/2,edges:new Set(),incoming:0};
  });
  for(let i=0;i<nodes.length;i++)for(let j=i+1;j<nodes.length;j++){
    const rel=floorDepthRelation(nodes[i].floor,nodes[j].floor);if(!rel)continue;
    const from=rel<0?nodes[i]:nodes[j],to=rel<0?nodes[j]:nodes[i];from.edges.add(to);to.incoming++;
  }
  const remaining=new Set(nodes),result=[];
  const compare=(a,b)=>a.key-b.key||a.index-b.index;
  while(remaining.size){
    // Rare cyclic whole-sprite configurations use a stable floor-center fallback.
    const available=[...remaining].filter(n=>n.incoming===0);
    const chosen=(available.length?available:[...remaining]).sort(compare)[0];
    remaining.delete(chosen);result.push(chosen.entry);
    for(const next of chosen.edges)next.incoming--;
  }
  return result;
}
