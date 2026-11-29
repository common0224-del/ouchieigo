// Trial prices only. This is the single price source for the private shop.
export const TRIAL_PRICE=10;
export const PRODUCTS=Object.freeze([
 ['bed','ベッド'],['desk','つくえ'],['chair','いす'],['bookshelf','ほんだな'],['round-table','まるテーブル'],['round-rug','まるラグ'],['wall-clock','かべどけい']
].map(([id,name])=>Object.freeze({id,name,category:'furniture',ownership:'permanent',roomItemId:id,price:TRIAL_PRICE})));
// Phase 2 deliberately requires the free starter bed to remain non-purchasable.
// Its shop reference price is PRODUCTS.price; a bed purchase never occurs.
export const SHOP_CATALOG=Object.freeze(PRODUCTS.map(p=>Object.freeze({id:p.id,category:p.category,ownership:p.ownership,roomItemId:p.roomItemId,price:p.id==='bed'?null:p.price,purchasable:p.id!=='bed'})));
