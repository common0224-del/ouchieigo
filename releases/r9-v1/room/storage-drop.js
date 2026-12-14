import{storybookIcon}from'../runtime/storybook-icons.js';
// UI-only storage target. Placement transactions remain in runtime/room.js.
export const STORAGE_TARGET_SIZE=Object.freeze({width:88,height:80});
export function pointInStorageRect(point,rect){return !!rect&&point.clientX>=rect.left&&point.clientX<=rect.right&&point.clientY>=rect.top&&point.clientY<=rect.bottom;}
export function resolveRoomDrop({dragging,point,storageRect,placementValid}){
 if(!dragging)return'none';
 if(pointInStorageRect(point,storageRect))return'storage';
 return placementValid?'placement':'invalid';
}
function crosses(a,b,c,d){const cross=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);return cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0&&Math.max(Math.min(a.x,b.x),Math.min(c.x,d.x))<=Math.min(Math.max(a.x,b.x),Math.max(c.x,d.x))&&Math.max(Math.min(a.y,b.y),Math.min(c.y,d.y))<=Math.min(Math.max(a.y,b.y),Math.max(c.y,d.y));}
export function rectTouchesPolygon(rect,polygon){
 const r=[{x:rect.left,y:rect.top},{x:rect.right,y:rect.top},{x:rect.right,y:rect.bottom},{x:rect.left,y:rect.bottom}];
 if(polygon.some(p=>p.x>=rect.left&&p.x<=rect.right&&p.y>=rect.top&&p.y<=rect.bottom))return true;
 const inside=p=>{let yes=false;for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const a=polygon[i],b=polygon[j];if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)yes=!yes;}return yes;};
 return r.some(inside)||r.some((a,i)=>polygon.some((c,j)=>crosses(a,r[(i+1)%4],c,polygon[(j+1)%polygon.length])));
}
export function createStorageDrop({app,say,onActivate}){
 const button=document.createElement('button');button.type='button';button.id='storage-drop';button.className='storage-drop';button.hidden=true;button.setAttribute('aria-label','かぐを ドラッグして しまう');
 button.innerHTML=storybookIcon('box')+'<span>しまう</span>';
 const label=button.querySelector('span'),badge=document.createElement('div');badge.className='storage-drag-preview';badge.hidden=true;badge.setAttribute('aria-hidden','true');const image=document.createElement('img');image.alt='';badge.append(image);app.append(button,badge);
 let timer=null,busy=false,dragging=false,over=false,visible=false,effectVisible=false;
 function render(){button.classList.toggle('is-dragging',dragging);button.classList.toggle('is-over',over);button.disabled=busy||effectVisible&&!visible;button.style.pointerEvents=effectVisible&&!visible?'none':'';label.textContent=busy?'ほぞん中':over?'ここで はなす':'しまう';}
 button.addEventListener('click',()=>{if(!busy){if(onActivate)onActivate();else say('かぐを ドラッグして、はこの うえで はなしてね');}});
 return{
  rect:()=>{if(button.hidden)return null;const r=button.getBoundingClientRect();if(!dragging)return r;const a=app.getBoundingClientRect(),left=Math.max(a.left,Math.min(r.left,a.right-STORAGE_TARGET_SIZE.width)),bottom=Math.min(a.bottom,r.bottom);return{left,right:left+STORAGE_TARGET_SIZE.width,top:Math.max(a.top,bottom-STORAGE_TARGET_SIZE.height),bottom,width:STORAGE_TARGET_SIZE.width,height:Math.min(STORAGE_TARGET_SIZE.height,bottom-a.top)};},
  setEffectVisible(value){effectVisible=Boolean(value);button.hidden=!(visible||effectVisible);render();},
  setVisible(value){visible=Boolean(value);button.hidden=!(visible||effectVisible);render();},
  place(){button.hidden=!(visible||effectVisible);render();},
  drag(event,url){clearTimeout(timer);button.classList.remove('is-complete');dragging=true;over=pointInStorageRect(event,this.rect());render();
   const box=app.getBoundingClientRect();badge.hidden=!over;
   if(over&&url){if(image.src!==url.href)image.src=url.href;badge.style.left=Math.min(box.width-58,event.clientX-box.left+24)+'px';badge.style.top=Math.max(8,event.clientY-box.top-58)+'px';}
  },
  end(){dragging=false;over=false;badge.hidden=true;render();},
  setBusy(value){busy=value;render();},
  complete(){this.end();button.classList.add('is-complete');label.textContent='しまったよ';clearTimeout(timer);timer=setTimeout(()=>{button.classList.remove('is-complete');render();},700);},
 };
}
