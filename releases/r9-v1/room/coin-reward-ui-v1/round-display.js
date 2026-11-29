// Display aggregation only. Award rules and persistence remain in Phase 2/3.
export function savedRound(events, ids) {
 const rows=new Map(events.map(e=>[e.eventId,e]));let coins=0,pending=0,error=false;
 for(const id of ids){const e=rows.get(id);if(e?.status==='confirmed'&&Number.isSafeInteger(e.receipt?.coins)&&e.receipt.coins>=0)coins+=e.receipt.coins;else {pending++;if(e?.error)error=true;}}
 return {coins:pending?null:coins,pending,error};
}
export function attachRoundDisplay(bridge,{events,render}) {
 const rounds=new Map();let revision=0;
 const fresh=game=>{const r={game,ids:new Set(),ended:false,revision:++revision};rounds.set(game,r);return r;};
 const original=Object.fromEntries(['start','beginRound','issue','roundEnd','end'].map(k=>[k,bridge[k].bind(bridge)]));
 async function refresh(){for(const r of rounds.values()){if(!r.ended)continue;const read=r.read=(r.read??0)+1;try{const result=savedRound(await events(),r.ids);if(rounds.get(r.game)===r&&r.read===read)render(r.game,result,r.revision);}catch{if(rounds.get(r.game)===r&&r.read===read)render(r.game,{coins:null,pending:1,error:true},r.revision);}}}
 bridge.start=game=>{const result=original.start(game);fresh(game);render(game,null);return result;};
 bridge.issue=(game,key,details)=>{if(key&&rounds.get(game)?.ended){fresh(game);render(game,null);}return original.issue(game,key,details);};
 bridge.beginRound=game=>{const result=original.beginRound(game);if(result){fresh(game);render(game,null);}return result;};
 bridge.roundEnd=game=>{
  const result=original.roundEnd(game),current=bridge.snapshot().current;
  const r=rounds.get(game);if(!r||r.ended||!result)return result;
  r.ids.add(current.eventId);r.ended=true;render(game,{coins:null,pending:1},r.revision);
  Promise.resolve(result).then(refresh,refresh);void refresh();return result;
 };
 bridge.end=game=>{original.end(game);rounds.delete(game);render(game,null);};
 return {refresh};
}
