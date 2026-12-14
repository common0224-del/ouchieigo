import {gridToScreen} from './coordinates.js';
import {surfacePlacement} from './surface-attachment.js';
export const TV_SOURCE=Object.freeze({width:512,height:512,halfW:240,anchorX:256,anchorY:390,topHeight:.85});
export const TV_THUMBNAIL_URL=new URL('./tv-assets/tv-thumbnail.webp',import.meta.url),TV_STAND_THUMBNAIL_URL=new URL('./tv-assets/tv-stand-thumbnail.webp',import.meta.url);
const sprites=new Map();let loading=null,failed=false;
export const tvSprite=(kind,rotation=0)=>sprites.get(kind+':'+rotation)??null;
export const tvSpriteStatus=()=>failed?'failed':sprites.size===8?'ready':'loading';
export function tvRectAt(m,center,image){const s=m.halfW/TV_SOURCE.halfW;return{x:center.x-TV_SOURCE.anchorX*s,y:center.y-TV_SOURCE.anchorY*s,width:image.width*s,height:image.height*s};}
export function tvStandDrawRect(m,item,image){return tvRectAt(m,gridToScreen(m,item.x+item.width/2,item.y+item.depth/2),image);}
export function tvDrawRect(m,t,state,image){const p=surfacePlacement(t,state);return p?tvRectAt(m,gridToScreen(m,p.col,p.row,p.height),image):null;}
export function loadTVSprites(onChange=()=>{}){if(loading)return loading;if(typeof Image==='undefined')return Promise.resolve(false);loading=Promise.all(['tv','tv-stand'].flatMap(kind=>[0,90,180,270].map(a=>new Promise(resolve=>{const image=new Image();image.onload=()=>{try{const c=document.createElement('canvas');c.width=image.width;c.height=image.height;const ctx=c.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);const rgba=ctx.getImageData(0,0,image.width,image.height).data,alpha=new Uint8Array(image.width*image.height);for(let i=0;i<alpha.length;i++)alpha[i]=rgba[i*4+3];sprites.set(kind+':'+a,{image,alpha,width:image.width,height:image.height});}catch{failed=true;}onChange();resolve(!failed);};image.onerror=()=>{failed=true;onChange();resolve(false);};image.src=new URL('./tv-assets/'+kind+'-'+a+'.webp',import.meta.url).href;})))).then(a=>a.every(Boolean));return loading;}
