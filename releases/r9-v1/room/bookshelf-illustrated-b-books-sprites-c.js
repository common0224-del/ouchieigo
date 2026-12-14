import {BOOKSHELF_ART_VERSION,BOOKSHELF_ADOPTED_FILES,BOOKSHELF_ADOPTED_LAYOUTS} from './bookshelf-adoption-v1/bookshelf-assets-c.js';
import {registerBookshelfImageLayout} from './bookshelf-v9-sprites-c.js';
export {BOOKSHELF_ART_VERSION} from './bookshelf-adoption-v1/bookshelf-assets-c.js';
// Private C sprite set. A failed load leaves the approved v9
// renderer available as a per-direction fallback.
export const BOOKSHELF_ILLUSTRATED_B_BOOKS_FILES=Object.freeze(Object.fromEntries([0,90,180,270].map(angle=>
  [angle,new URL(`./furniture-candidates/bookshelf/bookshelf-direction-${angle}-v9-illustrated-b-complete-three-shelves-candidate.webp`,import.meta.url)])));
export const BOOKSHELF_CURRENT_FILES=['repair-v1','redesign-v1'].includes(BOOKSHELF_ART_VERSION)?BOOKSHELF_ADOPTED_FILES:BOOKSHELF_ILLUSTRATED_B_BOOKS_FILES;
const sprites=new Map();
let loading=null,status='idle';
export const bookshelfIllustratedBBooksSpriteFor=angle=>sprites.get(angle)||null;
export const bookshelfIllustratedBBooksSpriteStatus=()=>status;
function makeSprite(image,canvasFactory){
  const canvas=canvasFactory(image.width,image.height);
  // document.createElement('canvas') ignores factory arguments and defaults to
  // 300×150. Match the source image before reading its full alpha mask.
  canvas.width=image.width;canvas.height=image.height;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  ctx.drawImage(image,0,0);
  const pixels=ctx.getImageData(0,0,image.width,image.height).data;
  const alpha=new Uint8Array(image.width*image.height);
  for(let i=0;i<alpha.length;i++)alpha[i]=pixels[4*i+3];
  return {image,alpha,width:image.width,height:image.height};
}
export function loadBookshelfIllustratedBBooksSprites(onChange=()=>{}){
  if(typeof Image==='undefined')return Promise.resolve([]);
  if(loading)return loading;
  status='loading';
  loading=Promise.all(Object.entries(BOOKSHELF_CURRENT_FILES).map(([angle,url])=>new Promise(resolve=>{
    const image=new Image();
    image.onload=()=>{try{const sprite=makeSprite(image,()=>document.createElement('canvas'));
      if(['repair-v1','redesign-v1'].includes(BOOKSHELF_ART_VERSION))registerBookshelfImageLayout(image,BOOKSHELF_ADOPTED_LAYOUTS[angle]);
      sprites.set(Number(angle),sprite);resolve(true)}
      catch{sprites.delete(Number(angle));resolve(false)}onChange()};
    image.onerror=()=>{sprites.delete(Number(angle));onChange();resolve(false)};
    image.src=url.href;
  }))).then(results=>{status=results.every(Boolean)?'ready':'partial';return results});
  return loading;
}
export function setBookshelfIllustratedBBooksSpriteForPreview(angle,image,canvasFactory){
  if(!BOOKSHELF_ILLUSTRATED_B_BOOKS_FILES[angle])throw new Error(`Unknown bookshelf direction ${angle}`);
  sprites.set(angle,makeSprite(image,canvasFactory));
}
export function clearBookshelfIllustratedBBooksSpritesForPreview(){sprites.clear()}
