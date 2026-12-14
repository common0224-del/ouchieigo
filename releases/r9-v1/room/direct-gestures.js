// CSS-pixel gesture arbitration. Placement and persistence remain owned by room.js.
export const GESTURE_LIMITS=Object.freeze({drag:8,doubleTime:300,doubleDistance:12});
export function createGestureMachine(actions,limits=GESTURE_LIMITS){
 let active=null,lastTap=null,blocked=false;const pointers=new Set();
 const distance=(a,b)=>Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
 const cancel=reason=>{const old=active;active=null;lastTap=null;if(old)actions.cancel(old,reason);};
 return{
  get phase(){return active?(active.moved?'Dragging':'Pressed'):blocked?'Cancelling':'Idle'},
  get active(){return active},
  down(e,target){
   pointers.add(e.pointerId);
   if(pointers.size>1){blocked=true;cancel('multiple-pointers');return true;}
   if(blocked||!target)return false;
   active={pointerId:e.pointerId,target,start:{clientX:e.clientX,clientY:e.clientY},moved:false};
   actions.select(target);return true;
  },
  move(e){if(!active||active.pointerId!==e.pointerId||blocked)return false;
   if(!active.moved&&distance(active.start,e)>=limits.drag){active.moved=true;lastTap=null;actions.start(active);}
   if(active.moved)actions.move(active,e);return true;
  },
  up(e){pointers.delete(e.pointerId);if(blocked){if(!pointers.size)blocked=false;return true;}
   if(!active||active.pointerId!==e.pointerId)return false;
   this.move(e);const old=active;active=null;
   if(old.moved){lastTap=null;actions.drop(old,e);return true;}
   const now=e.timeStamp,previous=lastTap;
   lastTap=null;
   if(previous&&previous.id===old.target.id&&now-previous.time>=0&&now-previous.time<=limits.doubleTime&&distance(previous,e)<=limits.doubleDistance)actions.rotate(old.target);
   else lastTap={id:old.target.id,time:now,clientX:e.clientX,clientY:e.clientY};
   return true;
  },
  cancel(reason){cancel(reason);},
  abandon(e){pointers.delete(e.pointerId);cancel('pointercancel');if(!pointers.size)blocked=false;},
  reset(){cancel('lifecycle');pointers.clear();blocked=false;},
  clearTap(){lastTap=null;},
 };
}
