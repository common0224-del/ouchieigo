import{GESTURE_LIMITS}from'./direct-gestures.js';
// The moving cat is identified by session, while distances remain CSS pixels.
export function createCatTapGesture({requestRoll,hit,canPair=()=>true},limits=GESTURE_LIMITS){
  let pressed=null,previous=null;const pointers=new Set();let blocked=false;
  const distance=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
  const reset=()=>{pressed=previous=null;pointers.clear();blocked=false;};
  return{get active(){return Boolean(pressed)||blocked;},clearTap(){previous=null;},reset,
    down(e,id){
      pointers.add(e.pointerId);if(pointers.size>1){pressed=previous=null;blocked=true;return true;}
      if(blocked||!id){previous=null;return false;}
      pressed={id,pointerId:e.pointerId,clientX:e.clientX,clientY:e.clientY,at:e.timeStamp,moved:false,eligible:canPair()};return true;
    },
    move(e){if(!pressed||pressed.pointerId!==e.pointerId)return blocked;
      if(distance(pressed,e)>=limits.drag){pressed.moved=true;previous=null;}return true;
    },
    up(e){pointers.delete(e.pointerId);if(blocked){if(!pointers.size)blocked=false;return true;}
      if(!pressed||pressed.pointerId!==e.pointerId)return false;
      this.move(e);const p=pressed;pressed=null;const last=previous;previous=null;
      if(!p.eligible||!canPair()||p.moved||e.timeStamp-p.at<0||e.timeStamp-p.at>limits.doubleTime||hit(e)!==p.id)return true;
      if(last&&last.id===p.id&&e.timeStamp-last.at>=0&&e.timeStamp-last.at<=limits.doubleTime&&distance(last,e)<=limits.doubleDistance)requestRoll();
      else previous={id:p.id,at:e.timeStamp,clientX:e.clientX,clientY:e.clientY};
      return true;
    },
    cancel(e){pointers.delete(e.pointerId);pressed=previous=null;if(!pointers.size)blocked=false;},
  };
}
