import {gridToScreen,screenToGrid} from './coordinates.js';
import {ROUND_RUG_RADIUS} from './floor-decoration-c.js';
import {rugAssetURL} from './rug-adoption-v1/asset-config.js';
export const ROUND_RUG_A_URL=rugAssetURL();
export const ROUND_RUG_SOURCE=Object.freeze({width:512,height:320,halfW:87.68124086713189,centerX:256,centerY:160});
let image=null,loading=null,status='idle';
export const roundRugSprite=()=>image;
export const roundRugSpriteStatus=()=>status;
export function roundRugDrawRect(metrics,rug,sprite=image){
  const center=gridToScreen(metrics,rug.centerX,rug.centerY),scale=metrics.halfW/ROUND_RUG_SOURCE.halfW;
  return {x:center.x-ROUND_RUG_SOURCE.centerX*scale,y:center.y-ROUND_RUG_SOURCE.centerY*scale,
    width:sprite.width*scale,height:sprite.height*scale};
}
export function pointInRoundRug(metrics,rug,x,y){
  if(!rug?.placed)return false;
  const p=screenToGrid(metrics,x,y),dx=p.col-rug.centerX,dy=p.row-rug.centerY;
  return dx*dx+dy*dy<=ROUND_RUG_RADIUS*ROUND_RUG_RADIUS;
}
export function loadRoundRugSprite(onChange=()=>{}){
  if(typeof Image==='undefined')return Promise.resolve(false);
  if(loading)return loading;
  status='loading';
  loading=new Promise(resolve=>{
    const asset=new Image();
    asset.onload=()=>{image=asset;status='ready';onChange();resolve(true)};
    asset.onerror=()=>{image=null;status='failed';onChange();resolve(false)};
    asset.src=ROUND_RUG_A_URL.href;
  });return loading;
}
export function setRoundRugSpriteForPreview(asset){image=asset;status=asset?'ready':'idle'}
export function clearRoundRugSpriteForPreview(){image=null;loading=null;status='idle'}
