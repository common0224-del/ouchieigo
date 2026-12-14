import {gridToScreen} from './coordinates.js';
export const PLANT_SOURCE=Object.freeze({width:512,height:512,halfW:215,anchorX:248,anchorY:490});
export const PLANT_FILE=new URL('./plant-assets/plant.webp',import.meta.url);
export const PLANT_THUMBNAIL_URL=new URL('./plant-assets/plant-thumbnail.webp',import.meta.url);
let sprite=null,status='loading',loading=null;
export const plantSpriteFor=()=>sprite;
export const plantSpriteStatus=()=>status;
export function plantDrawRect(m,item,image){const center=gridToScreen(m,item.x+item.width/2,item.y+item.depth/2),scale=m.halfW/PLANT_SOURCE.halfW;return{x:center.x-PLANT_SOURCE.anchorX*scale,y:center.y-PLANT_SOURCE.anchorY*scale,width:image.width*scale,height:image.height*scale};}
export function loadPlantSprites(onChange=()=>{}){if(loading)return loading;if(typeof Image==='undefined')return Promise.resolve(false);loading=new Promise(resolve=>{const image=new Image();image.onload=()=>{try{const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0);const rgba=ctx.getImageData(0,0,image.width,image.height).data,alpha=new Uint8Array(image.width*image.height);for(let i=0;i<alpha.length;i++)alpha[i]=rgba[i*4+3];sprite={image,alpha,width:image.width,height:image.height};status='ready';}catch{status='failed';}onChange();resolve(status==='ready');};image.onerror=()=>{status='failed';onChange();resolve(false);};image.src=PLANT_FILE.href;});return loading;}
