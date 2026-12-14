import {FURNITURE_TYPES,dimensions} from './furniture.js';
import {ROUND_RUG_RADIUS} from './floor-decoration-c.js';
import {CAT_AUTONOMY_RULES} from './cat-autonomy-rules-c.js';
const floorTypes=new Set(['rug','round-rug','carpet','floor-mat']);
export function catFloorDecoration(item){return item.kind==='floor-decoration'||floorTypes.has(item.typeId);}
// Local floor projections in tiles: [left, back, right, front]. They include
// structural overhang, never tall backrests or an image's transparent canvas.
export const CAT_FURNITURE_COLLISION=Object.freeze({
  bed:{overhang:[.06,.08,.06,.10],futureLanding:true,feature:'mattress/frame'},
  desk:{overhang:[.08,.05,.08,.08],futureLanding:true,feature:'desktop'},
  chair:{overhang:[.035,.04,.035,.055],futureLanding:true,feature:'seat/legs'},
  'chest-of-drawers':{overhang:[0,0,0,0],futureLanding:false,feature:'resized 1x1 body; no structural overhang'},
  bookshelf:{overhang:[.02,.025,.02,.04],futureLanding:false,feature:'plinth/shelves'},
  'round-table':{overhang:[.05,.05,.05,.05],futureLanding:true,feature:'tabletop (conservative square)'},
});
export function catFurnitureBlocker(item){
  if(!item.placed||catFloorDecoration(item)||item.kind==='wall-decoration')return null;
  const known=Object.hasOwn(FURNITURE_TYPES,item.typeId),type=FURNITURE_TYPES[item.typeId];
  const size=known?dimensions(item):{width:item.width,depth:item.depth};
  if(!Number.isFinite(item.x)||!Number.isFinite(item.y)||!Number.isFinite(size.width)||!Number.isFinite(size.depth)||size.width<=0||size.depth<=0||
    ![0,90,180,270].includes(item.rotation??0))return {id:item.id,invalid:true};
  const profile=CAT_FURNITURE_COLLISION[item.typeId];
  const edges=profile?.overhang??[.08,.08,.08,.08];
  const turn=(item.rotation??0)/90;
  const [left,back,right,front]=edges.map((_,i)=>edges[(i-turn+4)%4]);
  return {id:item.id,typeId:item.typeId,rotation:item.rotation??0,
    x:item.x-left,y:item.y-back,width:size.width+left+right,depth:size.depth+back+front,
    occupancy:{x:item.x,y:item.y,width:size.width,depth:size.depth},
    // The tabletop/frame may fill its rectangular corners. Preserve the whole
    // projection; the original margin and overhang overlap rather than stack.
    regions:[{x:item.x,y:item.y,width:size.width,depth:size.depth},
      {x:item.x-left,y:item.y-back,width:size.width+left+right,depth:size.depth+back+front,margin:0}],
    floorPassable:false,topSurface:{id:`furniture:${item.id}`,height:type?.height??null,
      futureLandingCandidate:profile?.futureLanding??false,enabled:false,requiredActions:['jumpUp','jumpDown']}};
}
export function catLayoutSignature(state){
  // Watch only layout inputs each frame. Expanded projections are rebuilt once
  // per layout revision, rather than serialized/reallocated at animation cadence.
  const inputs=state.instances.filter(i=>i.placed&&!catFloorDecoration(i)&&i.kind!=='wall-decoration')
    .map(i=>[i.id,i.typeId,i.x,i.y,i.rotation??0,i.width??null,i.depth??null])
    .sort((a,b)=>String(a[0]).localeCompare(String(b[0])));
  return JSON.stringify([state.room.cols,state.room.rows,inputs]);
}
export function createCatNavigation(state,rules=CAT_AUTONOMY_RULES,spawnVisible=null){
  const blocks=state.instances.map(catFurnitureBlocker).filter(Boolean);
  return {cols:state.room.cols,rows:state.room.rows,spawnVisible,blocks,regions:blocks.flatMap(b=>b.regions??[b]),invalid:blocks.some(b=>b.invalid),rules,signature:catLayoutSignature(state)};
}
export function catPositionSafe(nav,position,posture='sitting'){
  const half=nav.rules.body[posture];
  if(!half||nav.invalid)return false;
  const {col,row}=position;
  if(!Number.isFinite(col)||!Number.isFinite(row)||col-half.col<0||row-half.row<0||col+half.col>nav.cols||row+half.row>nav.rows)return false;
  const margin=nav.rules.furnitureMargin;
  return !nav.regions.some(b=>col+half.col>b.x-(b.margin??margin)+1e-9&&col-half.col<b.x+b.width+(b.margin??margin)-1e-9&&
    row+half.row>b.y-(b.margin??margin)+1e-9&&row-half.row<b.y+b.depth+(b.margin??margin)-1e-9);
}
// Axis-aligned sweep of the union of all walking frames' conservative floor envelope.
export function catSegmentSafe(nav,from,to){
  if(Math.abs(from.col-to.col)>1e-9&&Math.abs(from.row-to.row)>1e-9)return false;
  if(!catPositionSafe(nav,from,'walking')||!catPositionSafe(nav,to,'walking'))return false;
  const h=nav.rules.body.walking,m=nav.rules.furnitureMargin;
  const x0=Math.min(from.col,to.col)-h.col,x1=Math.max(from.col,to.col)+h.col;
  const y0=Math.min(from.row,to.row)-h.row,y1=Math.max(from.row,to.row)+h.row;
  return !nav.regions.some(b=>x1>b.x-(b.margin??m)+1e-9&&x0<b.x+b.width+(b.margin??m)-1e-9&&y1>b.y-(b.margin??m)+1e-9&&y0<b.y+b.depth+(b.margin??m)-1e-9);
}
export function catReachablePaths(nav,from,maxSteps=4,{step=1,maxNodes=Infinity}={}){
  if(!Number.isFinite(step)||step<=0||step>1||maxNodes<1)return [];
  const key=p=>`${p.col},${p.row}`,seen=new Set([key(from)]),queue=[{point:from,path:[]}],result=[];
  if(!catPositionSafe(nav,from,'walking'))return result;
  for(let i=0;i<queue.length;i++){
    const {point,path}=queue[i];if(path.length===maxSteps||seen.size>=maxNodes)continue;
    for(const [dc,dr] of [[1,0],[0,1],[-1,0],[0,-1]]){
      const next={col:dc?Number((point.col+dc*step).toFixed(6)):point.col,row:dr?Number((point.row+dr*step).toFixed(6)):point.row};
      if(seen.has(key(next))||!catSegmentSafe(nav,point,next))continue;
      seen.add(key(next));const route=[...path,next];queue.push({point:next,path:route});
      if(catPositionSafe(nav,next,'sitting'))result.push(route);
    }
  }
  return result;
}
export function initialCatSafePosition(nav,preferred={col:2.5,row:4.5}){
  const candidates=[];
  for(let row=.5;row<nav.rows;row++)for(let col=.5;col<nav.cols;col++){
    const point={col,row};if(catPositionSafe(nav,point,'sitting')&&(!nav.spawnVisible||nav.spawnVisible(point)))candidates.push(point);
  }
  // Prefer a point where walking and resting are both possible; only before first render.
  const score=p=>Math.hypot(p.col-preferred.col,p.row-preferred.row)+(catPositionSafe(nav,p,'walking')?0:100);
  return candidates.sort((a,b)=>score(a)-score(b))[0]??null;
}
export function catFloorSurface(position,rug=null,instances=[]){
  const onRound=rug?.placed&&Math.hypot(position.col-rug.centerX,position.row-rug.centerY)<=ROUND_RUG_RADIUS;
  const under=instances.find(i=>i.placed&&catFloorDecoration(i)&&position.col>=i.x&&position.row>=i.y&&position.col<i.x+i.width&&position.row<i.y+i.depth);
  return {surfaceId:'floor',surfaceKind:onRound||under?'rug':'floor',decorationId:onRound?rug.id:under?.id??null,height:0};
}

// Distance first; walking access breaks equal-distance ties, then row/col. Rugs
// share the floor plane and are neither penalized nor preferred over nearer floor.
export function catRespawnPosition(nav){
  const center={col:nav.cols/2,row:nav.rows/2},points=[];
  for(let row=.5;row<nav.rows;row++)for(let col=.5;col<nav.cols;col++){
    const point={col,row};if(!catPositionSafe(nav,point,'sitting')||nav.spawnVisible&&!nav.spawnVisible(point))continue;
    points.push({...point,distance:(col-center.col)**2+(row-center.row)**2,
      exit:catReachablePaths(nav,point,1).length>0});
  }
  points.sort((a,b)=>a.distance-b.distance||Number(b.exit)-Number(a.exit)||a.row-b.row||a.col-b.col);
  let chosen=points[0];
  // After visibility rejection, the nearest remaining seat can be trapped.
  // Prefer an escape-capable seat only within 1.5 tiles of that nearest distance.
  if(nav.spawnVisible&&chosen&&!chosen.exit){
    const mobile=points.find(p=>p.exit);
    if(mobile&&Math.sqrt(mobile.distance)<=Math.sqrt(chosen.distance)+1.5)chosen=mobile;
  }
  return chosen?{col:chosen.col,row:chosen.row}:null;
}
