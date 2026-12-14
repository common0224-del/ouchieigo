// CSS-pixel geometry only; the room projection remains owned by coordinates.js.
export const OUTSIDE_MARGIN=12;
export function pointInRoom(p,polygon){let inside=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const a=polygon[i],b=polygon[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;}return inside;}
export function roomEdgeDistance(p,polygon){return Math.min(...polygon.map((a,i)=>{const b=polygon[(i+1)%polygon.length],x=b.x-a.x,y=b.y-a.y,n=x*x+y*y,t=n?Math.max(0,Math.min(1,((p.x-a.x)*x+(p.y-a.y)*y)/n)):0;return Math.hypot(p.x-a.x-t*x,p.y-a.y-t*y)}));}
export const clearOutside=(p,polygon,margin=OUTSIDE_MARGIN)=>Number.isFinite(p?.x)&&Number.isFinite(p?.y)&&polygon.length>=3&&!pointInRoom(p,polygon)&&roomEdgeDistance(p,polygon)>=margin;
export const outsideDrag=(pointer,anchor,polygon)=>clearOutside(pointer,polygon)&&clearOutside(anchor,polygon);
