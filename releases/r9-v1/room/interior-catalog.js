import{priceFor}from'./coin-shop-v1/pricing.js';
const variant=(kind,id,name,englishName,materialId,filename,standard=false)=>Object.freeze({id,kind,name,englishName,materialId,url:new URL(filename,import.meta.url),price:priceFor(id),standard});
export const FLOOR_OPTIONS=Object.freeze([
variant('floor','floor-standard','ナチュラルウッド','Natural wood','natural-wood-grid-c-v2','./room-assets-c/floor-natural-wood-grid-c-v2.webp',true),
variant('floor','floor-warm','ホワイトウッド','White wood','interior-floor-warm','./interior-assets/floor-warm.webp'),
variant('floor','floor-light','ダークウッド','Dark wood','interior-floor-light','./interior-assets/floor-light.webp'),
variant('floor','floor-beige','グレーウッド','Grey wood','interior-floor-beige','./interior-assets/floor-beige.webp')]);
export const WALL_OPTIONS=Object.freeze([
variant('wall','wall-standard','アイボリー','Ivory','soft-white-c-v1','./room-assets-c/wall-white-c-v1.webp',true),
variant('wall','wall-warm','パステルブルー','Pastel blue','interior-wall-warm','./interior-assets/wall-warm.webp'),
variant('wall','wall-greige','セージグリーン','Sage green','interior-wall-greige','./interior-assets/wall-greige.webp'),
variant('wall','wall-mist','パステルピンク','Pastel pink','interior-wall-mist','./interior-assets/wall-mist.webp')]);
export const INTERIOR_OPTIONS=Object.freeze([...FLOOR_OPTIONS,...WALL_OPTIONS]);
export const INTERIOR_PRODUCTS=Object.freeze(INTERIOR_OPTIONS.filter(p=>!p.standard).map(p=>Object.freeze({id:p.id,category:'interior',ownership:'permanent',roomItemId:null,price:p.price,purchasable:true})));
export const INTERIOR_MATERIAL_FILES=Object.freeze(Object.fromEntries(INTERIOR_OPTIONS.filter(p=>!p.standard).map(p=>[p.materialId,p.url])));
export const interiorOption=id=>INTERIOR_OPTIONS.find(p=>p.id===id)??null;
export function ownsInterior(id,inventory){const p=interiorOption(id);return Boolean(p&&(p.standard||(inventory instanceof Set?inventory.has(id):inventory?.some(i=>i.itemId===id&&i.quantity>0))));}
