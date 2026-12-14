import {wallClockCenter} from './wall-decoration-c.js';

import {PICTURE_FILES,PICTURE_LAYOUT} from './framed-picture-assets/asset-config.js';
export const PICTURE_THUMBNAIL_URL=PICTURE_FILES.left;
const WALL_CLOCK_LEFT_A_URL=PICTURE_FILES.left,WALL_CLOCK_RIGHT_A_URL=PICTURE_FILES.right;
const WALL_CLOCK_SOURCE={halfW:PICTURE_LAYOUT.sourceHalfW,centerX:PICTURE_LAYOUT.anchor[0],centerY:PICTURE_LAYOUT.anchor[1]};
const images={left:null,right:null},masks={left:null,right:null},statuses={left:'idle',right:'idle'};
let loading=null;
export const pictureSprite=wall=>images[wall]??null;
export const pictureSpriteStatus=wall=>statuses[wall]??'failed';
export function pictureDrawRect(metrics,clock,sprite=pictureSprite(clock.wall)){
  if(!sprite)return null;
  const center=wallClockCenter(metrics,clock),scale=metrics.halfW/WALL_CLOCK_SOURCE.halfW;
  return {x:center.x-PICTURE_LAYOUT.anchors[clock.wall][0]*scale,y:center.y-PICTURE_LAYOUT.anchors[clock.wall][1]*scale,
    width:sprite.width*scale,height:sprite.height*scale};
}
export function pictureHit(metrics,clock,x,y){
  if(!clock?.placed)return false;
  const mask=masks[clock.wall],sprite=pictureSprite(clock.wall);
  if(!mask||!sprite)return false;
  const rect=pictureDrawRect(metrics,clock,sprite);
  if(x<rect.x||y<rect.y||x>=rect.x+rect.width||y>=rect.y+rect.height)return false;
  const px=Math.floor((x-rect.x)/rect.width*sprite.width),py=Math.floor((y-rect.y)/rect.height*sprite.height);
  return mask[py*sprite.width+px]>64;
}
export function loadPictureSprites(onChange=()=>{}){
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
    asset.src=(wall==='left'?WALL_CLOCK_LEFT_A_URL:WALL_CLOCK_RIGHT_A_URL).href;
  }))).then(results=>results.every(Boolean));
  return loading;
}
export function setPictureSpriteForPreview(wall,asset,alpha){images[wall]=asset;masks[wall]=alpha;statuses[wall]=asset?'ready':'idle'}
