// Hand-authored floor-support approximation from the two unchanged roll sprites.
// This is a game contact proxy, not an inferred 3D mesh. Walking never uses it.
export const MANUAL_ROLL_CONTACT=Object.freeze({
  a:Object.freeze({col:-.26,row:.26}),b:Object.freeze({col:.23,row:-.23}),radius:.10,skin:.015,visualRoomHalf:.48,
});
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function pointSegmentSquared(p,a,b){const x=b.col-a.col,y=b.row-a.row,n=x*x+y*y,t=n?clamp(((p.col-a.col)*x+(p.row-a.row)*y)/n,0,1):0;return(p.col-a.col-t*x)**2+(p.row-a.row-t*y)**2;}
function pointRectSquared(p,r){const x=p.col-clamp(p.col,r.x,r.x+r.width),y=p.row-clamp(p.row,r.y,r.y+r.depth);return x*x+y*y;}
function segmentIntersectsRect(a,b,r){let lo=0,hi=1;for(const[p,d,min,max]of[[a.col,b.col-a.col,r.x,r.x+r.width],[a.row,b.row-a.row,r.y,r.y+r.depth]]){if(Math.abs(d)<1e-12){if(p<min||p>max)return false;continue;}let u=(min-p)/d,v=(max-p)/d;if(u>v)[u,v]=[v,u];lo=Math.max(lo,u);hi=Math.min(hi,v);if(lo>hi)return false;}return true;}
export function rollContactDistanceSquared(point,rect){const a={col:point.col+MANUAL_ROLL_CONTACT.a.col,row:point.row+MANUAL_ROLL_CONTACT.a.row},b={col:point.col+MANUAL_ROLL_CONTACT.b.col,row:point.row+MANUAL_ROLL_CONTACT.b.row};if(segmentIntersectsRect(a,b,rect))return 0;return Math.min(pointRectSquared(a,rect),pointRectSquared(b,rect),...[[rect.x,rect.y],[rect.x+rect.width,rect.y],[rect.x+rect.width,rect.y+rect.depth],[rect.x,rect.y+rect.depth]].map(([col,row])=>pointSegmentSquared({col,row},a,b)));}
export function manualCatRollClearance(nav,point){
  if(!nav||nav.invalid||!Number.isFinite(point?.col)||!Number.isFinite(point?.row))return{safe:false,reason:'invalid'};
  const h=MANUAL_ROLL_CONTACT.visualRoomHalf;
  if(point.col<h||point.row<h||point.col>nav.cols-h||point.row>nav.rows-h)return{safe:false,reason:'room-edge'};
  const radius=MANUAL_ROLL_CONTACT.radius+MANUAL_ROLL_CONTACT.skin;
  for(const block of nav.blocks){
    if(block.invalid)return{safe:false,reason:'invalid-furniture',blocker:block.id};
    // Keep the whole furniture ground body incl. structural overhang: no leg-only holes.
    if(rollContactDistanceSquared(point,block)<radius*radius-1e-9)return{safe:false,reason:'ground-contact',blocker:block.id};
    const q=block.occupancy;
    if(point.col>q.x&&point.col<q.x+q.width&&point.row>q.y&&point.row<q.y+q.depth)return{safe:false,reason:'inside-furniture',blocker:block.id};
  }
  return{safe:true,reason:'clear'};
}
export const manualCatRollSafe=(nav,point)=>manualCatRollClearance(nav,point).safe;
