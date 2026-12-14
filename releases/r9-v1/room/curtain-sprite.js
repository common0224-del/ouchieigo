import {wallClockCenter} from './wall-decoration-c.js';

export const CURTAIN_LEFT_URL=new URL('./curtain-redesign-assets/curtain-left.webp',import.meta.url);
export const CURTAIN_RIGHT_URL=new URL('./curtain-redesign-assets/curtain-right.webp',import.meta.url);
export const CURTAIN_THUMBNAIL_URL=new URL('./curtain-redesign-assets/curtain-thumbnail.webp',import.meta.url);
export const CURTAIN_SOURCE=Object.freeze({width:376,height:480,halfW:100,centerX:188,centerY:244});
const images={left:null,right:null},masks={left:null,right:null},statuses={left:'idle',right:'idle'};
let loading=null;
export const curtainSprite=wall=>images[wall]??null;
export const curtainSpriteStatus=wall=>statuses[wall]??'failed';
export function curtainDrawRect(metrics,clock,sprite=curtainSprite(clock.wall)){
  if(!sprite)return null;
  const center=wallClockCenter(metrics,clock),scale=metrics.halfW/CURTAIN_SOURCE.halfW;
  return {x:center.x-CURTAIN_SOURCE.centerX*scale,y:center.y-CURTAIN_SOURCE.centerY*scale,
    width:sprite.width*scale,height:sprite.height*scale};
}
export function curtainHit(metrics,clock,x,y){
  if(!clock?.placed)return false;
  const mask=masks[clock.wall],sprite=curtainSprite(clock.wall);
  if(!mask||!sprite)return false;
  const rect=curtainDrawRect(metrics,clock,sprite);
  if(x<rect.x||y<rect.y||x>=rect.x+rect.width||y>=rect.y+rect.height)return false;
  const px=Math.floor((x-rect.x)/rect.width*sprite.width),py=Math.floor((y-rect.y)/rect.height*sprite.height);
  return mask[py*sprite.width+px]>64;
}
export function loadCurtainSprites(onChange=()=>{}){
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
    asset.src=(wall==='left'?CURTAIN_LEFT_URL:CURTAIN_RIGHT_URL).href;
  }))).then(results=>results.every(Boolean));
  return loading;
}
export function setCurtainSpriteForPreview(wall,asset,alpha){images[wall]=asset;masks[wall]=alpha;statuses[wall]=asset?'ready':'idle'}
