import {coreReady} from './economy.js';import {openOutbox} from './outbox.js';import {createRewardBridge} from './rewards.js';
export async function recoverPendingRewards(){const box=await openOutbox();try{const bridge=createRewardBridge({coreReady,outboxReady:Promise.resolve(box)});await bridge.retry();}finally{box.close();}}
