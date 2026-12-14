import {lampSpriteFor,lampDrawRect} from './floor-lamp-sprite.js';
import {chestSpriteFor,chestDrawRect} from './chest-of-drawers-sprite.js';
import {tvSprite,tvStandDrawRect,tvDrawRect} from './tv-sprites.js';
import {surfaceContactPolygon} from './surface-placement-guide.js';
import {TV_SIZE,tvParent,surfacePlacement,canAttachTV} from './surface-attachment.js';
import {plantSpriteFor,plantDrawRect} from './plant-sprite.js';
import {sofaSpriteFor,sofaDrawRect} from './sofa-sprite.js';
import {curtainSprite,curtainDrawRect,curtainHit} from './curtain-sprite.js';
import {curtainParent,canAttachCurtain} from './curtain-attachment.js';
import {windowSprite,windowDrawRect,windowHit} from './window-sprite.js';
import {wallPolygon} from './wall-decoration-c.js';
import {orderSceneEntries} from './scene-depth-c.js';
import {gridToScreen,footprintPolygon,pointInPolygon} from './coordinates.js';
import {furnitureView} from './furniture.js';
import {getTheme} from './theme.js';
import {ROOM_C_MATERIALS,materialImage} from './materials-c.js';
import {bedSpriteFor,bedV2DrawRect} from './bed-sprites-c.js';
import {furnitureSpriteFor,furnitureSpriteFlipX,furnitureV2DrawRect,furnitureV2Hit} from './furniture-sprites-c.js';
import {bookshelfV9SpriteFor,bookshelfV9DrawRect} from './bookshelf-v9-sprites-c.js';
import {bookshelfIllustratedBBooksSpriteFor} from './bookshelf-illustrated-b-books-sprites-c.js';
import {deskV4SpriteFor,deskStyleCSpriteFor,deskIllustratedBBooksSpriteFor,deskV4DrawRect} from './desk-v4-sprites-c.js';
import {chairV3SpriteFor,chairV3DrawRect} from './chair-v3-sprites-c.js';
import {chairV4SpriteFor,chairV4DrawRect} from './chair-v4-sprites-c.js';
import {chairIllustratedASpriteFor} from './chair-illustrated-a-sprites-c.js';
import {roundTableSpriteFor,roundTableDrawRect} from './round-table-sprites-c.js';
import {roundRugSprite,roundRugDrawRect,pointInRoundRug} from './round-rug-sprite-c.js';
import {ROUND_RUG_RADIUS} from './floor-decoration-c.js';
import {pictureSprite,pictureDrawRect,pictureHit} from './framed-picture-sprite.js';
import {wallClockSprite,wallClockDrawRect,wallClockHit} from './wall-clock-sprite-c.js';
import {WALL_CLOCK_RADIUS,wallClockCenter} from './wall-decoration-c.js';
import {catSpriteFor,catDrawRect,catDrawRectAtAnchor} from './cat-c.js';
import {catCurledSleepBreatheSpriteFor,catCurledSleepBreatheDrawRect} from './cat-curled-sleep-breathe-c.js';
import {catSitTailWagSpriteFor,catSitTailWagDrawRect} from './cat-sit-tail-wag-c.js';
import {catLieTailWagSpriteFor,catLieTailWagDrawRect} from './cat-lie-tail-wag-c.js';

function polygon(ctx,points,fill,stroke=null,width=1) {
  ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
  for(const p of points.slice(1)) ctx.lineTo(p.x,p.y);
  ctx.closePath();ctx.fillStyle=fill;ctx.fill();
  if(stroke) {ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}

function line(ctx,a,b,color,width=1) {
  ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.lineCap='round';ctx.stroke();
}

function texturedSurface(ctx,points,image,origin,axisX,axisY,fallback) {
  polygon(ctx,points,fallback);
  if(!image?.width||!image?.height) return; // Image load failure keeps the room usable.
  ctx.save();
  ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);
  for(const p of points.slice(1)) ctx.lineTo(p.x,p.y);
  ctx.closePath();ctx.clip();
  ctx.translate(origin.x,origin.y);
  ctx.transform(axisX.x/image.width,axisX.y/image.width,
    axisY.x/image.height,axisY.y/image.height,0,0);
  ctx.drawImage(image,0,0);
  ctx.restore();
}

function drawWalls(ctx,m,wallMaterialId=ROOM_C_MATERIALS.leftWallpaperId) {
  const o=gridToScreen(m,0,0),left=gridToScreen(m,0,m.rows),right=gridToScreen(m,m.cols,0);
  const lift=p=>({x:p.x,y:p.y-m.wallPixels});
  const top=lift(o),leftTop=lift(left),rightTop=lift(right),down={x:0,y:m.wallPixels};
  texturedSurface(ctx,[leftTop,top,o,left],materialImage(wallMaterialId),
    top,{x:leftTop.x-top.x,y:leftTop.y-top.y},down,'#fffaf3');
  texturedSurface(ctx,[top,rightTop,right,o],materialImage(wallMaterialId),
    top,{x:rightTop.x-top.x,y:rightTop.y-top.y},down,'#f9f7f4');
  ctx.save();ctx.globalAlpha=.11;
  polygon(ctx,[top,rightTop,right,o],'#a6a1a1');
  ctx.restore();
  const rim=Math.max(4,m.halfW*.17),baseboard=Math.max(4,m.halfW*.20);
  line(ctx,leftTop,top,'#d3c9bc',rim+3);line(ctx,top,rightTop,'#d3c9bc',rim+3);
  line(ctx,leftTop,top,'#f7f3eb',rim);line(ctx,top,rightTop,'#f7f3eb',rim);
  line(ctx,leftTop,left,'#d2c9be',Math.max(4,m.halfW*.14));
  line(ctx,leftTop,left,'#f8f5ef',Math.max(3,m.halfW*.10));
  line(ctx,rightTop,right,'#d0c7bc',Math.max(4,m.halfW*.14));
  line(ctx,rightTop,right,'#f8f5ef',Math.max(3,m.halfW*.10));
  line(ctx,left,o,'#d2c7b8',baseboard+3);
  line(ctx,o,right,'#d2c7b8',baseboard+3);
  line(ctx,left,o,'#faf8f2',baseboard);
  line(ctx,o,right,'#faf8f2',baseboard);
  line(ctx,left,o,'#fcfaf5',Math.max(1,m.halfW*.035));
  line(ctx,o,right,'#fcfaf5',Math.max(1,m.halfW*.035));
  line(ctx,top,o,'#d9cfc3',Math.max(1,m.halfW*.035));
}

// Color-only finish selection; the standard branch retains the original paint constants exactly.
const FLOOR_FINISHES=Object.freeze({
 'interior-floor-warm':{side:'#beb4a3',shadow:'#a79c8d',rim:'#f7f3ec',base:'#e8e2d8',light:'#faf7f1',shade:'#d5cfc4'},
 'interior-floor-light':{side:'#8f6747',shadow:'#77543e',rim:'#c6a381',base:'#a17a57',light:'#d0b396',shade:'#956e4e'},
 'interior-floor-beige':{side:'#9f9a93',shadow:'#85817a',rim:'#dfd9d1',base:'#bdb9b3',light:'#e2ded8',shade:'#aca8a2'}
});
function drawFloor(ctx,m,draft,floorMaterialId=ROOM_C_MATERIALS.floorMaterialId) {
  const finish=FLOOR_FINISHES[floorMaterialId]??{side:'#c98f5d',shadow:'#aa744f',rim:'#fbe5bd',base:'#f5d7a9',light:'#fff9e9',shade:'#d5a36d'};
  const o=gridToScreen(m,0,0),a=gridToScreen(m,m.cols,0),
    b=gridToScreen(m,m.cols,m.rows),c=gridToScreen(m,0,m.rows);
  const thick=Math.max(5,m.halfH*.48);
  // Side faces precede the top so the outer wood rim has an unbroken silhouette.
  polygon(ctx,[a,b,{x:b.x,y:b.y+thick},{x:a.x,y:a.y+thick}],finish.side);
  polygon(ctx,[b,c,{x:c.x,y:c.y+thick},{x:b.x,y:b.y+thick}],finish.shadow);
  texturedSurface(ctx,[o,a,b,c],materialImage(floorMaterialId),
    o,{x:a.x-o.x,y:a.y-o.y},{x:c.x-o.x,y:c.y-o.y},finish.base);
  ctx.save();ctx.globalAlpha=.16;
  const warmth=ctx.createLinearGradient(o.x,o.y,b.x,b.y);
  warmth.addColorStop(0,finish.light);warmth.addColorStop(1,finish.shade);
  polygon(ctx,[o,a,b,c],warmth);
  ctx.restore();
  line(ctx,a,b,finish.rim,Math.max(1,m.halfW*.04));
  line(ctx,b,c,finish.rim,Math.max(1,m.halfW*.04));
  if(draft) {
    for(let row=0;row<m.rows;row++) for(let col=0;col<m.cols;col++) {
      const cell=footprintPolygon(m,col,row,1,1);
      polygon(ctx,cell,'rgba(255,255,255,.025)','rgba(117,88,64,.22)',Math.max(.65,m.halfW*.018));
    }
  }
}

function drawPrism(ctx,m,item,height,topColor,leftColor,rightColor) {
  const base=footprintPolygon(m,item.x,item.y,item.width,item.depth);
  const top=footprintPolygon(m,item.x,item.y,item.width,item.depth,height);
  polygon(ctx,[top[1],top[2],base[2],base[1]],rightColor,'#9c755e',1);
  polygon(ctx,[top[2],top[3],base[3],base[2]],leftColor,'#9c755e',1);
  polygon(ctx,top,topColor,'#947567',1.5);
  return {base,top};
}

function drawBed(ctx,m,item) {
  const {top}=drawPrism(ctx,m,item,.62,'#a8caf1','#89a9d2','#7796c0');
  const pad=footprintPolygon(m,item.x+.12,item.y+.12,item.width-.24,item.depth-.24,.68);
  polygon(ctx,pad,'#fffaf5','#d6a4a6',1.3);
  const turn=item.rotation/90;
  const blanket=turn%2===0
    ?footprintPolygon(m,item.x+.1,item.y+item.depth*.48,item.width-.2,item.depth*.42,.72)
    :footprintPolygon(m,item.x+item.width*.48,item.y+.1,item.width*.42,item.depth-.2,.72);
  polygon(ctx,blanket,'#f7b6c8','#d98aa8',1.2);
  const pillows=[
    [item.x+.32,item.y+.24,item.width-.64,.55],
    [item.x+item.width-.79,item.y+.32,.55,item.depth-.64],
    [item.x+.32,item.y+item.depth-.79,item.width-.64,.55],
    [item.x+.24,item.y+.32,.55,item.depth-.64],
  ];
  const pillow=footprintPolygon(m,...pillows[turn],.74);
  polygon(ctx,pillow,'#fffdf2','#c8b6ae',1);
  line(ctx,top[3],top[2],'#e6f3ff',1.5);
}

function facingEdge(rotation) { return [[2,3],[1,2],[0,1],[3,0]][rotation/90]; }

function drawDesk(ctx,m,item) {
  const base=footprintPolygon(m,item.x,item.y,item.width,item.depth);
  const top=footprintPolygon(m,item.x,item.y,item.width,item.depth,1.42);
  for(let i=0;i<4;i++) line(ctx,base[i],top[i],'#a8734c',Math.max(4,m.halfW*.13));
  polygon(ctx,footprintPolygon(m,item.x,item.y,item.width,item.depth,1.55),'#f8c893','#a8744f',1.7);
  const [a,b]=facingEdge(item.rotation),drop=Math.max(4,m.halfH*.25);
  polygon(ctx,[top[a],top[b],{x:top[b].x,y:top[b].y+drop},
    {x:top[a].x,y:top[a].y+drop}],'#d79a68','#9b6a48',1);
  const knob={x:(top[a].x+top[b].x)/2,y:(top[a].y+top[b].y)/2+3};
  ctx.fillStyle='#fff6d8';ctx.beginPath();ctx.arc(knob.x,knob.y,Math.max(2,m.halfW*.06),0,Math.PI*2);ctx.fill();
}

function drawChair(ctx,m,item) {
  const base=footprintPolygon(m,item.x,item.y,item.width,item.depth);
  const seat=footprintPolygon(m,item.x+.08,item.y+.08,item.width-.16,item.depth-.16,.52);
  for(let i=0;i<4;i++) line(ctx,base[i],seat[i],'#a9615b',Math.max(3,m.halfW*.1));
  polygon(ctx,seat,'#f7bdba','#bb7770',1.3);
  const corners=[[item.x+.08,item.y+.08],[item.x+item.width-.08,item.y+.08],
    [item.x+item.width-.08,item.y+item.depth-.08],[item.x+.08,item.y+item.depth-.08]];
  const [a,b]=[[0,1],[1,2],[2,3],[3,0]][item.rotation/90];
  const backA=gridToScreen(m,...corners[a],.52),backB=gridToScreen(m,...corners[b],.52);
  const highA=gridToScreen(m,...corners[a],1.45),highB=gridToScreen(m,...corners[b],1.45);
  polygon(ctx,[highA,highB,backB,backA],'#e89a99','#a65d64',1.5);
  line(ctx,highA,highB,'#fff0e9',2);
}

function drawBookshelf(ctx,m,item) {
  const {base,top}=drawPrism(ctx,m,item,3.35,'#e9bd8f','#bd835c','#a86e4e');
  const [aIndex,bIndex]=facingEdge(item.rotation);
  const front=[top[aIndex],top[bIndex],base[bIndex],base[aIndex]];
  polygon(ctx,front,'#d69a6f','#8c5e49',1.2);
  for(let level=1;level<=3;level++) {
    const t=level/4;
    const a={x:top[aIndex].x+(base[aIndex].x-top[aIndex].x)*t,y:top[aIndex].y+(base[aIndex].y-top[aIndex].y)*t};
    const b={x:top[bIndex].x+(base[bIndex].x-top[bIndex].x)*t,y:top[bIndex].y+(base[bIndex].y-top[bIndex].y)*t};
    line(ctx,a,b,'#8f573d',Math.max(2,m.halfW*.07));
    for(let n=1;n<5;n++) {
      const u=n/5,p={x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u};
      line(ctx,{x:p.x,y:p.y-2},{x:p.x,y:p.y-m.halfH*.27},['#e86f76','#75add4','#f6d377','#89c38e'][n-1],Math.max(2,m.halfW*.055));
    }
  }
}

function convexHull(points) {
  const sorted=[...points].sort((a,b)=>a.x-b.x||a.y-b.y);
  const cross=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  const half=values=>{
    const result=[];
    for(const point of values) {
      while(result.length>1&&cross(result.at(-2),result.at(-1),point)<=0) result.pop();
      result.push(point);
    }
    return result;
  };
  return [...half(sorted).slice(0,-1),...half([...sorted].reverse()).slice(0,-1)];
}

function boundsFor(m,item,artTopHeight) {
  const points=[...footprintPolygon(m,item.x,item.y,item.width,item.depth),
    ...footprintPolygon(m,item.x,item.y,item.width,item.depth,artTopHeight??(item.height===4?3.35:item.height===2.5?2.5:item.height===2?1.55:item.height===1&&item.typeId==='chair'?1.45:.8))];
  return {minX:Math.min(...points.map(p=>p.x)),maxX:Math.max(...points.map(p=>p.x)),
    minY:Math.min(...points.map(p=>p.y)),maxY:Math.max(...points.map(p=>p.y)),outline:convexHull(points)};
}

function drawFurniture(ctx,m,item,t,ghost=false,options={}) {
  const view=furnitureView(item);
  if(view.typeId==='floor-lamp'){
    const sprite=lampSpriteFor(view.rotation);if(!sprite)return null;
    const rect=lampDrawRect(m,view,sprite.image);ctx.save();if(ghost)ctx.globalAlpha=.68;
    ctx.drawImage(sprite.image,rect.x,rect.y,rect.width,rect.height);ctx.restore();
    return {minX:rect.x,maxX:rect.x+rect.width,minY:rect.y,maxY:rect.y+rect.height,
      outline:[{x:rect.x,y:rect.y},{x:rect.x+rect.width,y:rect.y},{x:rect.x+rect.width,y:rect.y+rect.height},{x:rect.x,y:rect.y+rect.height}],sprite,rect,flipX:false};
  }
  if(view.typeId==='chest-of-drawers'){
    const sprite=chestSpriteFor(view.rotation);if(!sprite)return null;
    const rect=chestDrawRect(m,view,sprite.image);ctx.save();if(ghost)ctx.globalAlpha=.68;
    ctx.drawImage(sprite.image,rect.x,rect.y,rect.width,rect.height);ctx.restore();
    return {minX:rect.x,maxX:rect.x+rect.width,minY:rect.y,maxY:rect.y+rect.height,
      outline:[{x:rect.x,y:rect.y},{x:rect.x+rect.width,y:rect.y},{x:rect.x+rect.width,y:rect.y+rect.height},{x:rect.x,y:rect.y+rect.height}],sprite,rect,flipX:false};
  }
  const roundTable=view.typeId==='round-table',sofa=view.typeId==='sofa',plant=view.typeId==='plant',tvStand=view.typeId==='tv-stand';
  if(tvStand&&!tvSprite('tv-stand',view.rotation))return null;
  if(plant&&!plantSpriteFor())return null;
  if(sofa&&!sofaSpriteFor(view.rotation))return null;
  // A failed image load must not produce a rectangle hit target or stop other furniture.
  if(roundTable&&!roundTableSpriteFor(view.rotation))return null;
  const v9=options.bookshelfV9Mode&&view.typeId==='bookshelf';
  const deskV4=options.deskV4Mode&&view.typeId==='desk';
  const chairV3=options.chairV3Mode&&view.typeId==='chair';
  const chairV4=options.chairV4Mode&&view.typeId==='chair';
  const chairIllustratedA=options.chairIllustratedAMode&&view.typeId==='chair';
  const sprite=tvStand?tvSprite('tv-stand',view.rotation):plant?plantSpriteFor():sofa?sofaSpriteFor(view.rotation):roundTable?roundTableSpriteFor(view.rotation):chairIllustratedA?(chairIllustratedASpriteFor(view.rotation)||chairV4SpriteFor(view.rotation)):chairV4?chairV4SpriteFor(view.rotation):chairV3?chairV3SpriteFor(view.rotation):deskV4?(options.deskIllustratedBBooksMode?deskIllustratedBBooksSpriteFor(view.rotation):options.deskStyleCMode?deskStyleCSpriteFor(view.rotation):deskV4SpriteFor(view.rotation)):v9?(options.bookshelfIllustratedBBooksMode?bookshelfIllustratedBBooksSpriteFor(view.rotation):null)||bookshelfV9SpriteFor(view.rotation):options.furnitureV2Mode?furnitureSpriteFor(view.typeId,view.rotation):
    options.bedV2Mode&&view.typeId==='bed'?bedSpriteFor(view.rotation):null;
  const flipX=!tvStand&&!plant&&!sofa&&!v9&&!deskV4&&!chairV3&&!chairV4&&!chairIllustratedA&&options.furnitureV2Mode&&furnitureSpriteFlipX(view.typeId,view.rotation);
  const foot=footprintPolygon(m,view.x,view.y,view.width,view.depth);
  const middle=foot.reduce((p,q)=>({x:p.x+q.x/4,y:p.y+q.y/4}),{x:0,y:0});
  ctx.save();if(ghost) ctx.globalAlpha=.68;
  if(!(tvStand||plant||sofa||roundTable||chairIllustratedA||chairV4||chairV3||deskV4||v9||options.furnitureV2Mode||options.bedV2Mode&&view.typeId==='bed')) {
    ctx.fillStyle=t.shadow;ctx.beginPath();ctx.ellipse(middle.x,middle.y+2,
      Math.max(8,view.width*m.halfW*.65),Math.max(4,view.depth*m.halfH*.38),0,0,Math.PI*2);ctx.fill();
  }
  const rect=sprite?(tvStand?tvStandDrawRect(m,view,sprite.image):plant?plantDrawRect(m,view,sprite.image):sofa?sofaDrawRect(m,view,sprite.image):roundTable?roundTableDrawRect(m,view,sprite.image):chairIllustratedA||chairV4?chairV4DrawRect(m,view,sprite.image):chairV3?chairV3DrawRect(m,view,sprite.image):deskV4?deskV4DrawRect(m,view,sprite.image):v9?bookshelfV9DrawRect(m,view,sprite.image):options.furnitureV2Mode?
    furnitureV2DrawRect(m,view,sprite.image):bedV2DrawRect(m,view,sprite.image)):null;
  if(sprite) {
    if(flipX) {ctx.translate(rect.x+rect.width,rect.y);ctx.scale(-1,1);ctx.drawImage(sprite.image,0,0,rect.width,rect.height);}
    else ctx.drawImage(sprite.image,rect.x,rect.y,rect.width,rect.height);
  }
  else ({bed:drawBed,desk:drawDesk,chair:drawChair,bookshelf:drawBookshelf}[view.typeId])(ctx,m,view);
  ctx.restore();
  if(sprite) return {minX:rect.x,maxX:rect.x+rect.width,minY:rect.y,maxY:rect.y+rect.height,
    outline:[{x:rect.x,y:rect.y},{x:rect.x+rect.width,y:rect.y},
      {x:rect.x+rect.width,y:rect.y+rect.height},{x:rect.x,y:rect.y+rect.height}],sprite,rect,flipX};
  // Legacy procedural art has independent visual hit bounds; maximum envelopes do not resize it.
  return boundsFor(m,view,view.typeId==='chair'?1.45:view.typeId==='desk'&&!deskV4?1.55:undefined);
}

export function drawRoom(ctx,m,state,draft=null,options={}) {
  const theme=getTheme('simple-white');
  ctx.clearRect(0,0,m.width,m.height);
  const sky=ctx.createLinearGradient(0,0,0,m.height);
  sky.addColorStop(0,'#f5fdff');sky.addColorStop(1,'#d9eff4');
  ctx.fillStyle=sky;ctx.fillRect(0,0,m.width,m.height);
  const shadow=gridToScreen(m,m.cols*.5,m.rows*.5);
  ctx.save();ctx.fillStyle='rgba(70,100,112,.12)';ctx.beginPath();
  ctx.ellipse(shadow.x,shadow.y+m.halfH*5,m.halfW*7,m.halfH*2.6,0,0,Math.PI*2);ctx.fill();ctx.restore();
  drawWalls(ctx,m,options.wallMaterialId);drawFloor(ctx,m,draft||options.rugDraft,options.floorMaterialId);
  const windows=(options.windows??[options.windowItem]).filter(Boolean).map(p=>options.windowDraft?.proposal.id===p.id?options.windowDraft.proposal:p);
  for(const windowItem of windows){
  const windowImage=windowItem?.placed?windowSprite(windowItem.wall):null;
  if(windowImage){
    const r=windowDrawRect(m,windowItem,windowImage),wall=wallPolygon(m,windowItem.wall);
    ctx.save();ctx.beginPath();wall.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();if(!options.windowDraft?.outsidePending)ctx.clip();
    if(options.windowDraft?.outsideDelta)ctx.translate(options.windowDraft.outsideDelta.x,options.windowDraft.outsideDelta.y);
    if(options.windowDraft?.id===windowItem.id)ctx.globalAlpha=.75;
    ctx.drawImage(windowImage,r.x,r.y,r.width,r.height);ctx.restore();
  }
  }
  const curtain=options.curtainDraft?.proposal??options.curtain;
  const curtainWindow=curtainParent(curtain,windows);
  const childMotion=options.childDrag;
  const curtainImage=curtainWindow&&!(childMotion?.kind==='attachment'&&!childMotion.snapped)?curtainSprite(curtainWindow.wall):null;
  if(curtainImage){
    const r=curtainDrawRect(m,curtainWindow,curtainImage),wall=wallPolygon(m,curtainWindow.wall);
    ctx.save();ctx.beginPath();wall.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();if(!options.curtainDraft?.outsidePending&&!options.windowDraft?.outsidePending)ctx.clip();
    const outside=options.curtainDraft?.outsideDelta??options.windowDraft?.outsideDelta;if(outside)ctx.translate(outside.x,outside.y);
    if(options.curtainDraft||options.windowDraft)ctx.globalAlpha=.75;
    ctx.drawImage(curtainImage,r.x,r.y,r.width,r.height);ctx.restore();
  }
  if(options.curtainDraft&&options.curtainDraft.mode!=='store'&&!childMotion&&(!options.curtainDraft.direct||options.curtainDraft.dragging))for(const p of windows.filter(w=>w.placed)){
    const at=(u,h)=>p.wall==='left'?gridToScreen(m,0,u,h):gridToScreen(m,u,0,h),target={...options.curtainDraft.proposal,placed:true,parentInstanceId:p.id};
    const allowed=canAttachCurtain(target,windows,state.room,options.wallClock);
    polygon(ctx,[at(p.position-1.5,p.height-1),at(p.position+1.5,p.height-1),at(p.position+1.5,p.height+1),at(p.position-1.5,p.height+1)],'rgba(129,217,157,.12)',allowed?'#298d69':'#ce6666',Math.max(3,m.halfW*.07));
  }
  const clock=options.clockDraft?.proposal??options.wallClock;
  const clockImage=clock?.placed?wallClockSprite(clock.wall):null;
  if(clockImage){
    const rect=wallClockDrawRect(m,clock,clockImage);
    ctx.save();if(options.clockDraft?.outsideDelta)ctx.translate(options.clockDraft.outsideDelta.x,options.clockDraft.outsideDelta.y);if(options.clockDraft)ctx.globalAlpha=.75;
    ctx.drawImage(clockImage,rect.x,rect.y,rect.width,rect.height);ctx.restore();
  }
  const picture=options.pictureDraft?.proposal??options.picture;
  const pictureImage=picture?.placed?pictureSprite(picture.wall):null;
  if(pictureImage){const rect=pictureDrawRect(m,picture,pictureImage);ctx.save();if(options.pictureDraft?.outsideDelta)ctx.translate(options.pictureDraft.outsideDelta.x,options.pictureDraft.outsideDelta.y);if(options.pictureDraft)ctx.globalAlpha=.75;ctx.drawImage(pictureImage,rect.x,rect.y,rect.width,rect.height);ctx.restore();}
  const rug=options.rugDraft?options.rugDraft.proposal:options.roundRug;
  const rugImage=roundRugSprite();
  if(rug?.placed&&rugImage){
    const rect=roundRugDrawRect(m,rug,rugImage);
    ctx.save();
    const floor=footprintPolygon(m,0,0,m.cols,m.rows);
    ctx.beginPath();ctx.moveTo(floor[0].x,floor[0].y);
    for(const p of floor.slice(1))ctx.lineTo(p.x,p.y);
    ctx.closePath();if(!options.rugDraft?.outsidePending)ctx.clip();
    if(options.rugDraft?.outsideDelta)ctx.translate(options.rugDraft.outsideDelta.x,options.rugDraft.outsideDelta.y);
    if(options.rugDraft)ctx.globalAlpha=.75;
    ctx.drawImage(rugImage,rect.x,rect.y,rect.width,rect.height);ctx.restore();
  }
  if(draft?.proposal.placed&&Number.isInteger(draft.proposal.x)&&Number.isInteger(draft.proposal.y)) {
    const {width,depth}=furnitureView(draft.proposal);
    for(let row=draft.proposal.y;row<draft.proposal.y+depth;row++)
      for(let col=draft.proposal.x;col<draft.proposal.x+width;col++) {
        if(col<0||row<0||col>=m.cols||row>=m.rows) continue;
        polygon(ctx,footprintPolygon(m,col,row,1,1),draft.valid?theme.valid:theme.invalid,
          draft.valid?theme.validLine:theme.invalidLine,2);
      }
  }
  const effectiveTV=options.tvDraft?.proposal??options.television;
  const parentPreview=draft?.proposal?.typeId==='tv-stand'?{...state,instances:state.instances.map(i=>i.id===draft.id?draft.proposal:i)}:state;
  function drawAttachedTV(parent,regions,ghost=false){
    if(childMotion?.kind==='surface-attachment'&&!childMotion.snapped)return;
    if(!effectiveTV?.placed||effectiveTV.parentInstanceId!==parent.id||!parent.placed)return;
    const derived=surfacePlacement(effectiveTV,parentPreview),sprite=derived&&tvSprite('tv',derived.rotation);
    if(!sprite)return;const rect=tvDrawRect(m,effectiveTV,parentPreview,sprite.image);if(!rect)return;
    ctx.save();if(options.tvDraft?.outsideDelta)ctx.translate(options.tvDraft.outsideDelta.x,options.tvDraft.outsideDelta.y);if(ghost||options.tvDraft)ctx.globalAlpha=.68;ctx.drawImage(sprite.image,rect.x,rect.y,rect.width,rect.height);ctx.restore();
    regions.push({id:effectiveTV.id,bounds:{minX:rect.x,maxX:rect.x+rect.width,minY:rect.y,maxY:rect.y+rect.height,rect,sprite,outline:[]}});
  }
  function drawSurfaceGuide(parent){
    if(!options.tvDraft||options.tvDraft.mode==='store'||childMotion||options.tvDraft.direct&&!options.tvDraft.dragging||parent.typeId!=='tv-stand'||!parent.placed)return;
    const candidate={...options.tvDraft.proposal,placed:true,parentInstanceId:parent.id,pointId:'tv-center'},placement=surfacePlacement(candidate,parentPreview);
    const points=surfaceContactPolygon(m,placement,TV_SIZE),valid=canAttachTV(candidate,parentPreview);
    if(points.length===4)polygon(ctx,points,valid?'rgba(100,200,140,.15)':'rgba(200,100,100,.1)',valid?'#298d69':'#ce6666',2);
  }
  const sorted=state.instances.filter(item=>item.placed&&item.id!==draft?.id)
    .map(item=>({item}));
  const lieTailWagImage=options.cat?.pose==='lie'&&Number.isInteger(options.catLieTailWagFrameIndex)
    ?catLieTailWagSpriteFor(options.catLieTailWagFrameIndex):null;
  const sitTailWagImage=options.cat?.pose==='sit'&&Number.isInteger(options.catSitTailWagFrameIndex)
    ?catSitTailWagSpriteFor(options.catSitTailWagFrameIndex):null;
  const curledSleepBreatheImage=options.cat?.pose==='curl'
    ?catCurledSleepBreatheSpriteFor(options.catCurledSleepBreatheFrameIndex):null;
  const catImage=options.cat?.placed
    ?options.importedCatSprite?.image??curledSleepBreatheImage??sitTailWagImage??lieTailWagImage??catSpriteFor(options.cat,options.catFrameIndex,options.catWalkStyle):null;
  if(catImage)sorted.push({cat:options.cat,action:options.catAction});
  const ordered=orderSceneEntries(sorted);
  const hitRegions=[];
  for(const entry of ordered) {
    if(entry.cat){
      const rect=options.importedCatSprite?catDrawRectAtAnchor(m,entry.cat,catImage,options.importedCatSprite.layout)
        :curledSleepBreatheImage?catCurledSleepBreatheDrawRect(m,entry.cat,catImage)
        :sitTailWagImage?catSitTailWagDrawRect(m,entry.cat,catImage)
        :lieTailWagImage?catLieTailWagDrawRect(m,entry.cat,catImage)
        :catDrawRect(m,entry.cat,catImage,options.catWalkStyle);
      ctx.drawImage(catImage,rect.x,rect.y,rect.width,rect.height);
      options.onAudioCat?.({image:catImage,rect,index:hitRegions.length});
      continue;
    }
    const item=entry.item,bounds=drawFurniture(ctx,m,item,theme,false,options);
    if(bounds)hitRegions.push({id:item.id,bounds});
    drawSurfaceGuide(item);
    drawAttachedTV(item,hitRegions);
  }
  if(draft?.proposal.placed&&Number.isInteger(draft.proposal.x)&&Number.isInteger(draft.proposal.y)){
    ctx.save();if(draft.outsideDelta)ctx.translate(draft.outsideDelta.x,draft.outsideDelta.y);
    const ghost=!draft.direct||Boolean(draft.dragging),bounds=drawFurniture(ctx,m,draft.proposal,theme,ghost,options);
    if(draft.direct&&bounds)hitRegions.push({id:draft.id,bounds});
    drawSurfaceGuide(draft.proposal);drawAttachedTV(draft.proposal,hitRegions,ghost);ctx.restore();
  }
  // The edit outline stays visible even when ordinary furniture covers the rug.
  if(options.rugDraft?.proposal.placed){
    const proposal=options.rugDraft.proposal,points=[];
    for(let i=0;i<96;i++){
      const angle=i*Math.PI*2/96;
      points.push(gridToScreen(m,proposal.centerX+ROUND_RUG_RADIUS*Math.cos(angle),
        proposal.centerY+ROUND_RUG_RADIUS*Math.sin(angle)));
    }
    polygon(ctx,points,'rgba(255,255,255,.03)',options.rugDraft.valid?'#298d69':'#ce6666',Math.max(2,m.halfW*.055));
  }
  if(options.clockDraft?.proposal.placed&&clockImage){
    const center=wallClockCenter(m,clock),points=[];
    for(let i=0;i<96;i++){
      const angle=i*Math.PI*2/96,u=WALL_CLOCK_RADIUS*Math.sin(angle),v=WALL_CLOCK_RADIUS*Math.cos(angle);
      points.push({x:center.x+u*m.halfW,y:center.y+u*(clock.wall==='left'?-m.halfH:m.halfH)-v*2*m.halfH});
    }
    polygon(ctx,points,'rgba(255,255,255,.03)',options.clockDraft.valid?'#298d69':'#ce6666',Math.max(2,m.halfW*.055));
  }
  if(options.pictureDraft?.proposal.placed){const item=options.pictureDraft.proposal,at=(u,z)=>item.wall==='left'?gridToScreen(m,0,u,z):gridToScreen(m,u,0,z);polygon(ctx,[at(item.position-1,item.height-.5),at(item.position+1,item.height-.5),at(item.position+1,item.height+.5),at(item.position-1,item.height+.5)],'rgba(255,255,255,.03)',options.pictureDraft.valid?'#298d69':'#ce6666',Math.max(2,m.halfW*.055));}
  if(options.windowDraft?.proposal.placed){
    const item=options.windowDraft.proposal,half=1.5,h=1,at=(p,z)=>item.wall==='left'?gridToScreen(m,0,p,z):gridToScreen(m,p,0,z);
    polygon(ctx,[at(item.position-half,item.height-h),at(item.position+half,item.height-h),at(item.position+half,item.height+h),at(item.position-half,item.height+h)],'rgba(255,255,255,.03)',options.windowDraft.valid?'#298d69':'#ce6666',Math.max(2,m.halfW*.055));
  }
  if(childMotion&&!childMotion.overStorage){
    for(const guide of childMotion.guides){
      if(guide.points.length<3)continue;
      ctx.save();ctx.setLineDash(guide.valid?[6,3]:[2,5]);
      polygon(ctx,guide.points,guide.valid?'rgba(129,217,157,.09)':'rgba(180,150,140,.04)',guide.valid?'#298d69':'#9c8177',2);
      ctx.setLineDash([]);const center=guide.points.reduce((p,q)=>({x:p.x+q.x/guide.points.length,y:p.y+q.y/guide.points.length}),{x:0,y:0});
      ctx.font='bold 16px system-ui';ctx.fillStyle=guide.valid?'#246e52':'#856d65';ctx.fillText(guide.valid?'✓':'×',center.x-5,center.y+5);ctx.restore();
    }
    if(!childMotion.snapped){
      const image=childMotion.kind==='attachment'?curtainSprite(childMotion.wall):tvSprite('tv',childMotion.rotation)?.image,r=childMotion.rect;
      if(image&&r){ctx.save();ctx.globalAlpha=.72;ctx.drawImage(image,r.x,r.y,r.width,r.height);ctx.restore();}
    }
  }
  if(options.selection){
    const selected=options.selection,item=selected.proposal;
    ctx.save();ctx.strokeStyle='#4d927b';ctx.lineWidth=2;ctx.setLineDash([4,3]);
    if(selected.kind==='floor-decoration'){
      ctx.beginPath();for(let i=0;i<=96;i++){const a=i*Math.PI/48,p=gridToScreen(m,item.centerX+ROUND_RUG_RADIUS*Math.cos(a),item.centerY+ROUND_RUG_RADIUS*Math.sin(a));if(i)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);}ctx.stroke();
    }else if(selected.kind==='wall-decoration'){
      const isPicture=item.typeId==='framed-picture',image=isPicture?pictureSprite(item.wall):item.typeId==='window'?windowSprite(item.wall):wallClockSprite(item.wall),r=image&&(isPicture?pictureDrawRect(m,item,image):item.typeId==='window'?windowDrawRect(m,item,image):wallClockDrawRect(m,item,image));if(r)selectionCorners(ctx,r);
    }else if(selected.kind==='attachment'||selected.kind==='surface-attachment'){
      const parent=selected.kind==='attachment'?curtainParent(item,windows):null,placement=selected.kind==='surface-attachment'?surfacePlacement(item,state):null;
      const image=parent?curtainSprite(parent.wall):placement?tvSprite('tv',placement.rotation)?.image:null;
      const r=image&&(parent?curtainDrawRect(m,parent,image):tvDrawRect(m,item,state,image));if(r)selectionCorners(ctx,r);
    }else if(item?.placed){const view=furnitureView(item);polygon(ctx,footprintPolygon(m,item.x,item.y,view.width,view.depth),'rgba(255,255,255,0)','#4d927b',2);}
    ctx.restore();
  }
  return hitRegions;
}
function selectionCorners(ctx,r){
 const n=Math.min(12,r.width*.15,r.height*.15);ctx.setLineDash([]);ctx.beginPath();
 for(const[x,y,dx,dy]of[[r.x,r.y,1,1],[r.x+r.width,r.y,-1,1],[r.x+r.width,r.y+r.height,-1,-1],[r.x,r.y+r.height,1,-1]]){ctx.moveTo(x+dx*n,y);ctx.lineTo(x,y);ctx.lineTo(x,y+dy*n);}ctx.stroke();
}

export function hitFurniture(regions,x,y) {
  return [...regions].reverse().find(({bounds})=>x>=bounds.minX&&x<=bounds.maxX&&y>=bounds.minY&&y<=bounds.maxY&&
    (bounds.sprite?furnitureV2Hit(bounds.sprite,bounds.rect,x,y,64,bounds.flipX):pointInPolygon({x,y},bounds.outline)))?.id||null;
}

// The rug is not furniture. In normal mode, only its exposed pixels are a
// fallback target after all visible furniture has had first refusal.
export function hitRoomTarget(regions,metrics,rug,rugReady,x,y,clock=null,windowItems=[],curtain=null,picture=null) {
  const id=hitFurniture(regions,x,y);
  if(id)return {kind:id==='tv-1'?'surface-attachment':'furniture',id};
  if(rugReady&&pointInRoundRug(metrics,rug,x,y))return {kind:'floor-decoration',id:rug.id};
  // Test frontmost opaque attachment pixels first; transparent pixels fall through.
  const windows=(Array.isArray(windowItems)?windowItems:[windowItems]).filter(Boolean);
  const parent=curtainParent(curtain,windows);
  if(parent&&curtainHit(metrics,parent,x,y))return {kind:'attachment',id:curtain.id};
  const target=[...windows].reverse().find(p=>windowHit(metrics,p,x,y));
  if(target)return {kind:'wall-decoration',id:target.id};
  if(pictureHit(metrics,picture,x,y))return {kind:'wall-decoration',id:picture.id};
  return wallClockHit(metrics,clock,x,y)?{kind:'wall-decoration',id:clock.id}:null;
}

// Visibility is evaluated only for spawning, not as a floor collision test. The
// actual foreground alpha is rendered into a small crop of the seated cat.
export function seatedCatVisibility(m,state,position,options={},canvasFactory=null){
  const cat={...position,placed:true,pose:'sit',facing:'front'},image=catSpriteFor(cat);
  if(!image||!m)return null;
  const make=canvasFactory??((w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;});
  const rect=catDrawRect(m,cat,image),width=Math.max(1,Math.ceil(rect.width)),height=Math.max(1,Math.ceil(rect.height));
  const catCanvas=make(width,height),maskCanvas=make(width,height);
  const catCtx=catCanvas.getContext('2d',{willReadFrequently:true}),maskCtx=maskCanvas.getContext('2d',{willReadFrequently:true});
  catCtx.drawImage(image,0,0,rect.width,rect.height);
  maskCtx.translate(-rect.x,-rect.y);
  const ordered=orderSceneEntries([...state.instances.filter(i=>i.placed).map(item=>({item})),{cat}]);
  const at=ordered.findIndex(e=>e.cat);
  for(const entry of ordered.slice(at+1))drawFurniture(maskCtx,m,entry.item,getTheme('simple-white'),false,options);
  const a=catCtx.getImageData(0,0,width,height).data,b=maskCtx.getImageData(0,0,width,height).data;
  let total=0,visible=0;
  for(let i=3;i<a.length;i+=4){total+=a[i];visible+=a[i]*(1-b[i]/255);}
  return total?visible/total:0;
}
