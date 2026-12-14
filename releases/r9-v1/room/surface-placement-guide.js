import {gridToScreen} from './coordinates.js';
// A contact rectangle in the parent's local axes, projected at its placement
// point height. Rendering callers choose the child footprint, not floor cells
// or the whole available tabletop. This does not change placement/collision.
export function surfaceContactPolygon(metrics,placement,footprint){
 if(!placement||!footprint||!Number.isFinite(placement.col)||!Number.isFinite(placement.row)||!Number.isFinite(placement.height)||!Number.isFinite(footprint.width)||!Number.isFinite(footprint.depth)||footprint.width<=0||footprint.depth<=0||![0,90,180,270].includes(placement.rotation))return [];
 const w=footprint.width/2,d=footprint.depth/2;
 return[[-w,-d],[w,-d],[w,d],[-w,d]].map(([u,v])=>{const a=placement.rotation,[x,y]=a===0?[u,v]:a===90?[-v,u]:a===180?[-u,-v]:[v,-u];return gridToScreen(metrics,placement.col+x,placement.row+y,placement.height);});
}
