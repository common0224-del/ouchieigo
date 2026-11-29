export const ROOM_COLUMNS=6;
export const ROOM_ROWS=8;
export const WALL_HEIGHT=4;

export function makeMetrics(width,height,room={cols:ROOM_COLUMNS,rows:ROOM_ROWS,wallHeight:WALL_HEIGHT}) {
  const {cols,rows,wallHeight}=room;
  const halfW=Math.max(1,Math.min((width-28)/(cols+rows+1), (height-20)/((cols+rows+wallHeight*2)*0.55)));
  const halfH=halfW*0.55;
  const wallPixels=wallHeight*halfH*2;
  const sceneHeight=wallPixels+(cols+rows)*halfH;
  return {width,height,cols,rows,wallHeight,halfW,halfH,wallPixels,
    originX:width/2+(rows-cols)*halfW/2,
    originY:(height-sceneHeight)/2+wallPixels};
}

export function gridToScreen(metrics,col,row,height=0) {
  return {x:metrics.originX+(col-row)*metrics.halfW,
    y:metrics.originY+(col+row)*metrics.halfH-height*metrics.halfH*2};
}

export function screenToGrid(metrics,x,y) {
  const sx=(x-metrics.originX)/metrics.halfW;
  const sy=(y-metrics.originY)/metrics.halfH;
  return {col:(sx+sy)/2,row:(sy-sx)/2};
}

export function cellAtPoint(metrics,x,y) {
  const {col,row}=screenToGrid(metrics,x,y);
  if(col<0 || row<0 || col>=metrics.cols || row>=metrics.rows) return null;
  return {x:Math.floor(col),y:Math.floor(row)};
}

export function footprintPolygon(metrics,x,y,width,depth,height=0) {
  return [gridToScreen(metrics,x,y,height),gridToScreen(metrics,x+width,y,height),
    gridToScreen(metrics,x+width,y+depth,height),gridToScreen(metrics,x,y+depth,height)];
}

export function pointInPolygon(point,polygon) {
  let inside=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
    const a=polygon[i],b=polygon[j];
    if((a.y>point.y)!==(b.y>point.y) && point.x<(b.x-a.x)*(point.y-a.y)/(b.y-a.y)+a.x) inside=!inside;
  }
  return inside;
}
