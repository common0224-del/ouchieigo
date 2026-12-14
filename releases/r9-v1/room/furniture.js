import {ROOM_COLUMNS,ROOM_ROWS,WALL_HEIGHT} from './coordinates.js';

// Bed height is the maximum artwork envelope, not a mattress/landing height.
// Cat top surfaces remain disabled; any future landing surface needs its own calibration.
export const FURNITURE_TYPES=Object.freeze({
  bed:{name:'ベッド',width:2,depth:3,height:1.4,asset:{kind:'canvas',renderer:'bed'},color:'#a7c8f0',design:'classic',smallObjectPoints:[],catUsePoints:[],catWalkable:false},
  // Maximum desk/shelf envelope. Future tabletop slots must have a separately calibrated point.height.
  desk:{name:'つくえ',width:2,depth:1,height:2.5,asset:{kind:'canvas',renderer:'desk'},color:'#e8ad79',design:'classic',smallObjectPoints:[],catUsePoints:[],catWalkable:false},
  // Maximum outer envelope, not seat height. Any future seat surface needs independent calibration.
  chair:{name:'いす',width:1,depth:1,height:1.5,asset:{kind:'canvas',renderer:'chair'},color:'#f2b5b5',design:'classic',smallObjectPoints:[],catUsePoints:[],catWalkable:false},
  bookshelf:{name:'ほんだな',width:1,depth:1,height:2,asset:{kind:'canvas',renderer:'bookshelf'},color:'#d6ae81',design:'classic',smallObjectPoints:[],catUsePoints:[],catWalkable:false},
  'tv-stand':{name:'テレビだい',width:2,depth:1,height:.85,asset:{kind:'webp',renderer:'tv-stand'},color:'#dfac77',design:'illustrated',smallObjectPoints:[{id:'tv-center',localX:1,localY:.5,height:.85,bounds:{width:1.7,depth:.6},accepts:['tv']}],catUsePoints:[],catWalkable:false},
  plant:{name:'かんようしょくぶつ',width:1,depth:1,height:1.5,asset:{kind:'webp',renderer:'plant'},color:'#94aa58',design:'illustrated',smallObjectPoints:[],catUsePoints:[],catWalkable:false},
  sofa:{name:'ソファ',width:2,depth:1,height:1.2,asset:{kind:'webp',renderer:'sofa'},color:'#b4d4e7',design:'illustrated',smallObjectPoints:[],catUsePoints:[],catWalkable:false},
  'chest-of-drawers':{name:'タンス',width:1,depth:1,height:2,asset:{kind:'webp',renderer:'chest-of-drawers'},color:'#e2b481',design:'storybook',smallObjectPoints:[],catUsePoints:[],catWalkable:false},
  'floor-lamp':{name:'フロアランプ',width:1,depth:1,height:2.5,rotatable:false,asset:{kind:'webp',renderer:'floor-lamp'},color:'#e3bb89',design:'storybook',smallObjectPoints:[],catUsePoints:[],catWalkable:false},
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
