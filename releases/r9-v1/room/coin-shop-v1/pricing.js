import{FURNITURE_TYPES}from'../furniture.js';
import{WALL_ITEM_SIZES}from'../wall-decoration-c.js';
export const COINS_PER_CELL=10;
export const FIXED_PRICE=10;
// User explicitly deferred the rug repricing; retain its existing 10-coin reference price.
export const RUG_PRICE_PENDING=true;
export function pricingFor(id){
 if(['floor-standard','wall-standard'].includes(id))return{price:0,basis:'free-standard',cells:null};
 if(['tv','curtain'].includes(id))return{price:FIXED_PRICE,basis:'child-exception',cells:null};
 if(/^(floor-(warm|light|beige)|wall-(warm|greige|mist))$/.test(id))return{price:FIXED_PRICE,basis:'material-exception',cells:null};
 if(id==='round-rug')return{price:FIXED_PRICE,basis:'deferred-existing-rug-price',cells:null};
 const floor=FURNITURE_TYPES[id],wall=WALL_ITEM_SIZES[id==='window'?'window-1':id],width=floor?.width??wall?.width,depth=floor?.depth??wall?.height;
 if(!Number.isInteger(width)||!Number.isInteger(depth))throw Error('UNKNOWN_PRICE_FOOTPRINT:'+id);
 return{width,depth,cells:width*depth,price:width*depth*COINS_PER_CELL,basis:'logical-footprint'};
}
export const priceFor=id=>pricingFor(id).price;
// Approved old fixed-price receipts remain valid; arbitrary historical prices do not.
export function validHistoricalPrice(product,unitPrice){if(unitPrice===product.price)return true;try{return product.id!=='bed'&&product.purchasable&&unitPrice===10&&product.price===priceFor(product.id);}catch{return false;}}
export function approvedPriceUpgrade(old,next){if(!next)return false;if(old.id==='bed')return old.price===null&&!old.purchasable&&next.price===priceFor('bed')&&next.purchasable;try{return old.purchasable&&next.purchasable&&old.price===10&&next.price===priceFor(old.id);}catch{return false;}}
