import{makeRewardEventId}from'./../room/coin-system-core-v1/core.js';
export function clearRewardAmount(game,bonusCount,hintUsed){
 if(!['word-match','action-match','listen-and-do','think-and-say'].includes(game)||!Number.isSafeInteger(bonusCount)||bonusCount<0||typeof hintUsed!=='boolean'||game!=='word-match'&&bonusCount!==0)throw Error('INVALID_OUTCOME');
 return hintUsed?0:game==='listen-and-do'?3:1;
}
export function createRewardBridge({coreReady,outboxReady,onChange=()=>{},onComboSaved=()=>{},uuid=()=>crypto.randomUUID()}){
 const active=new Map(),inflight=new Map(),memory=new Map(),failures=new Map(),metadataTasks=new Map(),sessionPending=new Map(),sessionTasks=new Map();let readyCore,readyBox,boxFailure;coreReady.then(c=>{readyCore=c;},()=>{});outboxReady.then(b=>{readyBox=b;},e=>{boxFailure=e;});let latest=null;const state={current:null,error:null,logs:[],sessions:[]};
 const base=g=>g.startsWith('listen-and-do:')?'listen-and-do':g;
 const wordProgress=s=>base(s.game)==='word-match'?{combo:s.combo,streakId:`${s.id}:streak-${s.streak}`,milestones:structuredClone(s.roundMilestones??[])}:{};
 function emit(){state.persistence=[...memory.values()].map(r=>({eventId:r.eventId,status:r.status==='confirmed'?'confirmed':r.error?'retry-pending':'saving',durableQueue:Boolean(r.durablePending)}));onChange(structuredClone(state));}
 function error(e,eventId,committed=false){const problem={code:e.code??e.message??e.name,eventId,committed};if(eventId)failures.set(eventId,problem);state.error=[...failures.values()].at(-1)??problem;state.logs.push({type:'error',...problem});emit();}
 function clearError(id){failures.delete(id);state.error=[...failures.values()].at(-1)??null;}
 // These records describe core receipts, not an independent wallet.
 async function events(){const observed=new Map(memory);let stored=[];try{if(readyBox)stored=await readyBox.events();else if(boxFailure)throw boxFailure;}catch(e){if(!memory.size)throw e;}const rows=new Map(stored.map(e=>[e.eventId,e]));for(const[id,r]of [...observed,...memory])if(rows.get(id)?.status!=='confirmed'||r.status==='confirmed')rows.set(id,structuredClone(r));return [...rows.values()];}
 async function summarize(){try{const rows=await events();let sessions=[];try{if(readyBox)sessions=await readyBox.sessions();}catch{}const all=new Map(sessions.map(s=>[s.id,s]));for(const e of rows)if(!all.has(e.sessionId))all.set(e.sessionId,{id:e.sessionId,game:e.game,metadataUnavailable:true});state.sessions=[...all.values()].map(s=>({...s,earned:rows.filter(e=>e.sessionId===s.id&&e.status==='confirmed').reduce((n,e)=>n+e.receipt.coins,0),pending:rows.filter(e=>e.sessionId===s.id&&e.status!=='confirmed').length}));state.wallet=await(await coreReady).getWallet();emit();}catch(e){error(e);}}
 function flushSession(id){
  if(sessionTasks.has(id))return sessionTasks.get(id);
  const saved=sessionPending.get(id);if(!saved)return Promise.resolve();
  const task=(async()=>{try{await(await outboxReady).putSession(saved);if(sessionPending.get(id)===saved)sessionPending.delete(id);clearError('session:'+id);}catch(e){error(Object.assign(Error('SESSION_SAVE_PENDING'),{code:'SESSION_SAVE_PENDING',cause:e}),'session:'+id);throw e;}})();
  sessionTasks.set(id,task);task.then(()=>{sessionTasks.delete(id);if(sessionPending.has(id))void flushSession(id).catch(()=>{});void summarize();},()=>{sessionTasks.delete(id);});return task;
 }
 function saveSession(s){sessionPending.set(s.id,structuredClone({...s,question:undefined,clearPromise:undefined}));void flushSession(s.id).catch(()=>{});} 
 function deliver(record){if(inflight.has(record.eventId))return inflight.get(record.eventId);if(memory.get(record.eventId)?.status!=='confirmed')memory.set(record.eventId,record);
  const p=(async()=>{let result;
   try{
    // Start the existing atomic account+ledger transaction before any outbox read/write.
    const core=readyCore??await coreReady;
    result=record.status==='confirmed'&&record.receipt?{status:'duplicate',transaction:record.receipt}:await core.awardCoins(record.payload);
   }catch(e){
    const pending={...record,status:'pending',error:e.code??e.message};memory.set(record.eventId,pending);error(e,record.eventId);
    try{await(await outboxReady).putEvent(pending);memory.set(record.eventId,{...pending,durablePending:true});emit();}catch(queueError){error(Object.assign(Error('REWARD_NOT_DURABLE'),{code:'REWARD_NOT_DURABLE',cause:queueError}),record.eventId);}
    await summarize();throw e;
   }
   // awardCoins resolves only after tx.oncomplete. An outbox failure cannot undo it.
   const confirmed={...record,status:'confirmed',receipt:result.transaction,error:null};memory.set(record.eventId,confirmed);clearError(record.eventId);state.logs.push({type:'saved',eventId:record.eventId,amount:result.transaction.coins,status:result.status});emit();
   if(record.kind==='combo'&&record.game==='word-match'&&result.status==='applied'){try{onComboSaved({game:record.game,combo:record.combo,eventId:record.eventId,coins:result.transaction.coins});}catch{}}
   const metadataTask=(async()=>{try{await(await outboxReady).putEvent(confirmed);if(memory.get(record.eventId)===confirmed){memory.delete(record.eventId);}}catch(e){error(Object.assign(Error('RECEIPT_METADATA_PENDING'),{code:'RECEIPT_METADATA_PENDING',cause:e}),record.eventId,true);}await summarize();})();metadataTasks.set(record.eventId,metadataTask);void metadataTask.finally(()=>{if(metadataTasks.get(record.eventId)===metadataTask)metadataTasks.delete(record.eventId);});
   return result;
  })();inflight.set(record.eventId,p);p.catch(()=>{}).finally(()=>inflight.delete(record.eventId));return p;
 }
 coreReady.catch(e=>error(e));outboxReady.catch(e=>error(e));
 const api={
  start(game){
   if(active.has(game))api.end(game);
   const s={id:uuid(),game,...(base(game)==='word-match'?{combo:0,streak:0,seenMilestones:[]}:{}),seq:0,correct:0,rounds:0,roundNo:0,ended:false,startedAt:new Date().toISOString()};
   active.set(game,s);state.current={game,sessionId:s.id,...wordProgress(s),hintUsed:false,hintUsedInGame:false};saveSession(s);emit();return s.id;
  },
  beginRound(game){
   const s=active.get(game);if(!s||s.ended)return;
   s.roundNo++;s.roundComplete=false;s.hintUsedInGame=false;if(base(game)==='word-match')s.roundMilestones=[];s.correctInGame=0;s.question=null;s.clearPromise=undefined;
   s.clearId=`clear-${s.roundNo}`;s.clearEventId=makeRewardEventId(s.id,`${base(game)}-${s.clearId}`);
   state.current={game,sessionId:s.id,clearId:s.clearId,eventId:s.clearEventId,...wordProgress(s),hintUsed:false,hintUsedInGame:false,correct:s.correct,correctInGame:0};saveSession(s);emit();return s.clearId;
  },
  issue(game,contentKey,details=null){
   const s=active.get(game);if(!s||s.ended)return;if(!contentKey)return api.roundEnd(game);
   if(!s.roundNo||s.roundComplete)api.beginRound(game);
   const q={id:`q${++s.seq}`,contentKey,hintUsed:false,accepted:false};s.question=q;
   state.current={game,sessionId:s.id,clearId:s.clearId,questionId:q.id,eventId:s.clearEventId,contentKey,details,hintUsed:false,hintUsedInGame:s.hintUsedInGame,...wordProgress(s),correct:s.correct,correctInGame:s.correctInGame,accepted:false};saveSession(s);emit();
  },
  hint(game){const s=active.get(game),q=s?.question;if(!q||s.ended||s.roundComplete)return;q.hintUsed=true;s.hintUsedInGame=true;if(state.current?.sessionId===s.id){state.current.hintUsed=true;state.current.hintUsedInGame=true;}saveSession(s);emit();},
  wrong(game){
   const s=active.get(game);if(!s||s.ended||s.roundComplete||s.question?.accepted)return;
   if(base(game)==='word-match'){s.combo=0;s.streak++;}
   if(state.current?.sessionId===s.id){Object.assign(state.current,wordProgress(s));}saveSession(s);emit();
  },
  correct(game,nativeCombo){
   const s=active.get(game),q=s?.question;if(!q||s.ended||s.roundComplete||q.accepted)return null;
   if(base(game)==='word-match'){
    if(!Number.isSafeInteger(nativeCombo)||nativeCombo<1){error(Error('INVALID_NATIVE_COMBO'));return null;}
    if(nativeCombo<s.combo)s.streak++;
    s.combo=nativeCombo;
   }
   q.accepted=true;s.correct++;s.correctInGame++;
   let comboPromise=null;
   const divisor=base(game)==='word-match'?20:0;
   if(divisor&&s.combo>0&&s.combo%divisor===0){
    const milestone={id:`${s.id}:streak-${s.streak}:combo-${s.combo}`,streak:s.streak,combo:s.combo};
    if(!s.seenMilestones.includes(milestone.id)){s.seenMilestones.push(milestone.id);s.roundMilestones.push(milestone);
     // Passing a hinted threshold consumes it; never pay it retroactively next round.
     if(!s.hintUsedInGame){
      const eventId=makeRewardEventId(s.id,`${base(game)}-streak-${s.streak}-combo-${s.combo}`);
      const record={kind:'combo',eventId,sessionId:s.id,game,clearId:s.clearId,rewardVersion:'instant-combo-v1',combo:s.combo,streak:s.streak,hintUsed:false,status:'pending',createdAt:new Date().toISOString(),payload:{eventId,game:base(game),amount:1,reason:'combo-milestone'}};
      latest=record;comboPromise=deliver(record);
     }}
   }
   state.current={...state.current,game,sessionId:s.id,hintUsed:q.hintUsed,hintUsedInGame:s.hintUsedInGame,...wordProgress(s),correct:s.correct,correctInGame:s.correctInGame,accepted:true,amount:0};
   // Ordinary answers grant nothing; only exact eligible combo thresholds start a transaction.
   saveSession(s);emit();return comboPromise;
  },
  roundEnd(game){
   const s=active.get(game);if(!s||s.ended)return;if(s.roundComplete)return s.clearPromise;if(!s.roundNo||!s.correctInGame||!s.question?.accepted)return;
   s.roundComplete=true;s.rounds++;
   const milestones=base(game)==='word-match'?structuredClone(s.roundMilestones):[],amount=clearRewardAmount(base(game),milestones.length,s.hintUsedInGame);
   const record={eventId:s.clearEventId,sessionId:s.id,game,clearId:s.clearId,kind:'clear',rewardVersion:'instant-combo-v1',hintUsed:s.hintUsedInGame,hintUsedInGame:s.hintUsedInGame,...wordProgress(s),correctInGame:s.correctInGame,status:'pending',createdAt:new Date().toISOString(),payload:{eventId:s.clearEventId,game:base(game),amount,reason:s.hintUsedInGame?'manual-hint-game':'game-clear'}};
   latest=record;state.current={...state.current,game,sessionId:s.id,clearId:s.clearId,eventId:s.clearEventId,hintUsedInGame:s.hintUsedInGame,...wordProgress(s),amount,gameComplete:true};
   // Preserve Phase 8: begin the atomic core transaction before session/outbox metadata.
   s.clearPromise=deliver(record);saveSession(s);emit();return s.clearPromise;
  },
  end(game){const s=active.get(game);if(!s||s.ended)return;s.ended=true;s.endedAt=new Date().toISOString();saveSession(s);active.delete(game);},
  endAll(){for(const g of[...active.keys()])api.end(g);},
  async retry(){let stored=[];try{stored=await(await outboxReady).events();}catch(e){if(!memory.size){error(e);throw e;}}const records=new Map(stored.filter(e=>e.status!=='confirmed').map(e=>[e.eventId,e]));for(const[id,r]of memory)records.set(id,r);const result=await Promise.allSettled([...records.values()].map(deliver));await Promise.allSettled([...metadataTasks.values()]);await Promise.allSettled([...sessionTasks.values()]);const sessions=await Promise.allSettled([...sessionPending.keys()].map(flushSession));await summarize();return [...result,...sessions];},
  events,
  hasUnsavedRewards:()=>[...memory.values()].some(r=>r.status!=='confirmed'),
  hasNonDurableRewards:()=>sessionPending.size>0||[...memory.values()].some(r=>r.status!=='confirmed'&&!r.durablePending),
  async getSessionSummary(sessionId){await summarize();return structuredClone(state.sessions.find(s=>s.id===sessionId)??null);},
  async refresh(){await summarize();},
  snapshot(){return structuredClone(state);}
 };return api;
}
