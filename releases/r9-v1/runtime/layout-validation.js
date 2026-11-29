import {loadRoom} from './../room/storage.js';import {loadRoundRug} from './../room/floor-decoration-c.js';import {loadWallClock} from './../room/wall-decoration-c.js';
export function inspectLayout(storage,owned){
 const loaded=loadRoom(storage),rug=loadRoundRug(storage,loaded.state.room),clock=loadWallClock(storage,loaded.state.room),issues=[];
 if(loaded.recovered||rug.recovered||clock.recovered)issues.push('INVALID_LAYOUT');
 if(loaded.state.instances.some(i=>i.placed&&!owned.has(i.typeId))||rug.rug.placed&&!owned.has('round-rug')||clock.clock.placed&&!owned.has('wall-clock'))issues.push('UNOWNED_PLACEMENT');
 return{issues};
}
