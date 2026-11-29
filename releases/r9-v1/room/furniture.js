import {ROOM_COLUMNS,ROOM_ROWS,WALL_HEIGHT} from './coordinates.js';

export const FURNITURE_TYPES=Object.freeze({
  bed:{name:'ベッド',width:2,depth:3,height:1,asset:{kind:'canvas',renderer:'bed'},color:'#a7c8f0',design:'classic',smallObjectPoints:[],catUsePoints:[],catWalkable:false},
  desk:{name:'つくえ',width:2,depth:1,height:2,asset:{kind:'canvas',renderer:'desk'},color:'#e8ad79',design:'classic',smallObjectPoints:[],catUsePoints:[],catWalkable:false},
  chair:{name:'いす',width:1,depth:1,height:1,asset:{kind:'canvas',renderer:'chair'},color:'#f2b5b5',design:'classic',smallObjectPoints:[],catUsePoints:[],catWalkable:false},
  bookshelf:{name:'ほんだな',width:2,depth:1,height:4,asset:{kind:'canvas',renderer:'bookshelf'},color:'#d6ae81',design:'classic',smallObjectPoints:[],catUsePoints:[],catWalkable:false},
  'round-table':{name:'まるテーブル',width:2,depth:2,height:1,asset:{kind:'webp',renderer:'round-table'},color:'#e6b77e',design:'illustrated-a',smallObjectPoints:[],catUsePoints:[],catWalkable:false},
});

export const INITIAL_INVENTORY=Object.freeze([
  ['bed-1','bed'],['desk-1','desk'],['chair-1','chair'],['bookshelf-1','bookshelf'],
]);

export function createInstance(id,typeId) {
  if(!Object.hasOwn(FURNITURE_TYPES,typeId)) throw new Error(`Unknown furniture: ${typeId}`);
  return {id,typeId,placed:false,x:null,y:null,rotation:0,appearance:{color:'default',design:'default'}};
}

export function createInitialState() {
  return {version:1,room:{cols:ROOM_COLUMNS,rows:ROOM_ROWS,wallHeight:WALL_HEIGHT,themeId:'pastel-playroom'},
    instances:INITIAL_INVENTORY.map(([id,typeId])=>createInstance(id,typeId))};
}

export function dimensions(instance) {
  const type=FURNITURE_TYPES[instance.typeId];
  if(!Object.hasOwn(FURNITURE_TYPES,instance.typeId)) throw new Error(`Unknown furniture: ${instance.typeId}`);
  return instance.rotation%180===0 ? {width:type.width,depth:type.depth} : {width:type.depth,depth:type.width};
}

export function furnitureView(instance) {
  const type=FURNITURE_TYPES[instance.typeId];
  return {...instance,name:type.name,...dimensions(instance),height:type.height,asset:type.asset,
    defaultColor:type.color,smallObjectPoints:type.smallObjectPoints,catUsePoints:type.catUsePoints,
    catWalkable:type.catWalkable};
}
