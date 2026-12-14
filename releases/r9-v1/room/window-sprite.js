import {wallClockCenter} from './wall-decoration-c.js';

export const WINDOW_LEFT_URL=new URL('./window-redesign-assets/window-left.webp',import.meta.url);
export const WINDOW_RIGHT_URL=new URL('./window-redesign-assets/window-right.webp',import.meta.url);
export const WINDOW_THUMBNAIL_URL=new URL('./window-redesign-assets/window-thumbnail.webp',import.meta.url);
export const WINDOW_SOURCE=Object.freeze({width:376,height:478,halfW:120,centerX:188,centerY:239});
const images={left:null,right:null},masks={left:null,right:null},statuses={left:'idle',right:'idle'};
let loading=null;
export const windowSprite=wall=>images[wall]??null;
export const windowSpriteStatus=wall=>statuses[wall]??'failed';
export function windowDrawRect(metrics,clock,sprite=windowSprite(clock.wall)){
  if(!sprite)return null;
  const center=wallClockCenter(metrics,clock),scale=metrics.halfW/WINDOW_SOURCE.halfW;
  return {x:center.x-WINDOW_SOURCE.centerX*scale,y:center.y-WINDOW_SOURCE.centerY*scale,
    width:sprite.width*scale,height:sprite.height*scale};
}
export function windowHit(metrics,clock,x,y){
  if(!clock?.placed)return false;
  const mask=masks[clock.wall],sprite=windowSprite(clock.wall);
  if(!mask||!sprite)return false;
  const rect=windowDrawRect(metrics,clock,sprite);
  if(x<rect.x||y<rect.y||x>=rect.x+rect.width||y>=rect.y+rect.height)return false;
  const px=Math.floor((x-rect.x)/rect.width*sprite.width),py=Math.floor((y-rect.y)/rect.height*sprite.height);
  return mask[py*sprite.width+px]>64;
}
export function loadWindowSprites(onChange=()=>{}){
  if(typeof Image==='undefined')return Promise.resolve(false);
  if(loading)return loading;
  loading=Promise.all(['left','right'].map(wall=>new Promise(resolve=>{
    statuses[wall]='loading';const asset=new Image();
    asset.onload=()=>{
      try{
        const maskCanvas=document.createElement('canvas');maskCanvas.width=asset.width;maskCanvas.height=asset.height;
        const ctx=maskCanvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(asset,0,0);
        const rgba=ctx.getImageData(0,0,asset.width,asset.height).data;
        const alpha=new Uint8Array(asset.width*asset.height);
        for(let i=0;i<alpha.length;i++)alpha[i]=rgba[i*4+3];
        images[wall]=asset;masks[wall]=alpha;statuses[wall]='ready';onChange();resolve(true);
      }catch{statuses[wall]='failed';onChange();resolve(false)}
    };
    asset.onerror=()=>{statuses[wall]='failed';onChange();resolve(false)};
    asset.src=(wall==='left'?WINDOW_LEFT_URL:WINDOW_RIGHT_URL).href;
  }))).then(results=>results.every(Boolean));
  return loading;
}
export function setWindowSpriteForPreview(wall,asset,alpha){images[wall]=asset;masks[wall]=alpha;statuses[wall]=asset?'ready':'idle'}
