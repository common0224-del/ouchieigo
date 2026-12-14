import{approvedPriceUpgrade,validHistoricalPrice}from'../coin-shop-v1/pricing.js';
// Independent economy repository. No DOM, speech, room or existing browser-storage access.
export const SCHEMA_VERSION=1;
export const BASE_CATALOG=Object.freeze(['bed','desk','chair','bookshelf','round-table','round-rug','wall-clock'].map(id=>Object.freeze({id,category:'furniture',ownership:'permanent',price:null,roomItemId:id,purchasable:false})));
export class CoinError extends Error{constructor(code,message=code){super(message);this.name='CoinError';this.code=code;}}
const fail=(code,message)=>{throw new CoinError(code,message);};
const integer=(n,min=0)=>Number.isSafeInteger(n)&&n>=min;
const text=(s,max=160)=>typeof s==='string'&&s.length>0&&s.length<=max&&s.trim()===s;
const copy=value=>structuredClone(value);
const request=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);});
function catalogData(input){
 if(!Array.isArray(input)||!input.length)fail('INVALID_CATALOG');
 const ids=new Set();const result=input.map(p=>{
  if(p?.maxOwned!==undefined&&(!['window','tv-stand'].includes(p.id)||p.maxOwned!==1))fail('INVALID_CATALOG');
  if(p?.repeatable!==undefined&&(p.repeatable!==true||!['window','tv-stand'].includes(p.id)))fail('INVALID_CATALOG');
 if(!p||!text(p.id,64)||['cat','room-cat-1'].includes(p.id)||ids.has(p.id)||!['furniture','food','toy','interior'].includes(p.category)||!['permanent','consumable'].includes(p.ownership)||typeof p.purchasable!=='boolean'||!(p.price===null||integer(p.price,1))||p.purchasable&&p.price===null||['furniture','interior'].includes(p.category)&&p.ownership!=='permanent'||p.category==='food'&&p.ownership!=='consumable'||p.category==='toy'&&p.ownership!=='permanent'||!(p.roomItemId===null||text(p.roomItemId,64)))fail('INVALID_CATALOG');
  ids.add(p.id);return{id:p.id,category:p.category,ownership:p.ownership,price:p.price,roomItemId:p.roomItemId,purchasable:p.purchasable,...(p.repeatable?{repeatable:true}:{}),...(p.maxOwned!==undefined?{maxOwned:p.maxOwned}:{})};
 }).sort((a,b)=>a.id.localeCompare(b.id));
 const bed=result.find(p=>p.id==='bed');if(!bed||bed.category!=='furniture'||bed.ownership!=='permanent')fail('INVALID_STARTER');return result;
}
function validateAccount(a,catalog){
 const w=a?.wallet;if(a?.id!=='device'||a.version!==1||a.initialized!==true||!text(a.createdAt)||!w||w.version!==1||!integer(w.balance)||!integer(w.lifetimeEarned)||!integer(w.lifetimeSpent)||!integer(w.revision)||w.balance!==w.lifetimeEarned-w.lifetimeSpent||!Array.isArray(a.inventory))fail('CORRUPT_ACCOUNT');
 const seen=new Set();for(const i of a.inventory){const p=catalog.find(x=>x.id===i.itemId);if(!p||seen.has(i.itemId)||i.category!==p.category||i.ownership!==p.ownership||!integer(i.quantity,1)||i.ownership==='permanent'&&!p.repeatable&&i.quantity!==1||!['starter','purchase'].includes(i.source))fail('CORRUPT_INVENTORY');seen.add(i.itemId);}
 const starters=a.inventory.filter(i=>i.source==='starter');if(starters.length!==1||!['bed','round-rug'].includes(starters[0].itemId)||starters[0].quantity!==1)fail('CORRUPT_STARTER');return a;
}
function validateReceipt(r){if(!r||!text(r.eventId)||r.version!==1||!['reward','purchase'].includes(r.kind)||!text(r.timestamp)||!integer(r.sequence,1)||!integer(r.coins)||!integer(r.balanceAfter)||!text(r.fingerprint,1500)||r.kind==='reward'&&r.delta!==r.coins||r.kind==='purchase'&&r.delta!==-r.coins)fail('CORRUPT_TRANSACTION');return r;}
function auditLedger(account,catalog,receipts){
 const rs=receipts.map(validateReceipt).sort((a,b)=>a.sequence-b.sequence),expected=new Map(account.inventory.filter(i=>i.source==='starter').map(i=>[i.itemId,copy(i)]));
 if(rs.length!==account.wallet.revision)fail('CORRUPT_LEDGER');let earned=0,spent=0,balance=0;
 for(const[i,r]of rs.entries()){
  if(r.sequence!==i+1)fail('CORRUPT_LEDGER');
  if(r.kind==='reward')earned=addSafe(earned,r.coins);
  else{const p=catalog.find(x=>x.id===r.itemId);if(!p||!p.purchasable||!validHistoricalPrice(p,r.unitPrice)||!integer(r.quantity,1)||r.coins!==r.unitPrice*r.quantity||!integer(r.coins,1))fail('CORRUPT_LEDGER');const old=expected.get(p.id);if(p.ownership==='permanent'&&((old&&!p.repeatable)||r.quantity!==1))fail('CORRUPT_LEDGER');expected.set(p.id,{itemId:p.id,category:p.category,ownership:p.ownership,quantity:addSafe(old?.quantity??0,r.quantity),source:'purchase'});spent=addSafe(spent,r.coins);}
  balance+=r.delta;if(!integer(balance)||r.balanceAfter!==balance)fail('CORRUPT_LEDGER');
 }
 if(earned!==account.wallet.lifetimeEarned||spent!==account.wallet.lifetimeSpent||balance!==account.wallet.balance)fail('CORRUPT_LEDGER');
 const sort=xs=>[...xs].sort((a,b)=>a.itemId.localeCompare(b.itemId));if(JSON.stringify(sort(expected.values()).map(i=>[i.itemId,i.category,i.ownership,i.quantity,i.source]))!==JSON.stringify(sort(account.inventory).map(i=>[i.itemId,i.category,i.ownership,i.quantity,i.source])))fail('CORRUPT_INVENTORY');return rs;
}
function addSafe(a,b){const n=a+b;if(!integer(n))fail('INTEGER_OVERFLOW');return n;}
export function makeRewardEventId(sessionId,questionId){if(!text(sessionId,64)||!text(questionId,64))fail('INVALID_EVENT_PART');const id=`reward:${encodeURIComponent(sessionId)}:${encodeURIComponent(questionId)}`;if(!text(id))fail('INVALID_EVENT_ID');return id;}
export async function openCoinCore({databaseName,catalog=BASE_CATALOG,indexedDB=globalThis.indexedDB}={}){
 if(!text(databaseName,120))fail('DATABASE_NAME_REQUIRED');if(!indexedDB?.open)fail('INDEXEDDB_UNAVAILABLE');
 const expected=catalogData(catalog);const starter=expected.find(p=>p.id==='round-rug'&&p.category==='furniture'&&p.ownership==='permanent');if(!starter)fail('INVALID_STARTER');let upgradeError;
 const db=await new Promise((resolve,reject)=>{
  let r;try{r=indexedDB.open(databaseName,SCHEMA_VERSION);}catch(e){reject(new CoinError('OPEN_FAILED',e.message));return;}
  r.onblocked=()=>{reject(new CoinError('OPEN_BLOCKED'));r.onsuccess=()=>r.result.close();};
  r.onupgradeneeded=e=>{try{if(e.oldVersion!==0)fail('UNSUPPORTED_SCHEMA');const d=r.result;d.createObjectStore('accounts',{keyPath:'id'});d.createObjectStore('transactions',{keyPath:'eventId'});d.createObjectStore('catalog',{keyPath:'id'});for(const p of expected)r.transaction.objectStore('catalog').add(p);r.transaction.objectStore('accounts').add({id:'device',version:1,initialized:true,createdAt:new Date().toISOString(),wallet:{version:1,balance:0,lifetimeEarned:0,lifetimeSpent:0,revision:0},inventory:[{itemId:starter.id,category:starter.category,ownership:starter.ownership,quantity:1,source:'starter'}]});}catch(error){upgradeError=error;r.transaction.abort();}};
  r.onerror=()=>reject(upgradeError??new CoinError(r.error?.name==='VersionError'?'UNSUPPORTED_SCHEMA':'OPEN_FAILED',r.error?.message));r.onsuccess=()=>resolve(r.result);
 });
 if(db.version!==SCHEMA_VERSION||['accounts','transactions','catalog'].some(n=>!db.objectStoreNames.contains(n))){db.close();fail('SCHEMA_MISMATCH');}
 db.onversionchange=()=>db.close();
 async function run(mode,work){
  let tx;try{tx=db.transaction(['accounts','transactions','catalog'],mode);}catch(e){throw new CoinError('DATABASE_CLOSED',e.message);}
  const done=new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error??new CoinError('TRANSACTION_ABORTED'));tx.onerror=()=>{};});done.catch(()=>{});
  try{const value=await work(tx);await done;return copy(value);}catch(error){try{tx.abort();}catch{}await done.catch(()=>{});if(error instanceof CoinError)throw error;throw new CoinError(error.name==='QuotaExceededError'?'STORAGE_QUOTA':'STORAGE_ERROR',error.message);}
 }
 async function readState(tx){const c=catalogData(await request(tx.objectStore('catalog').getAll()));if(JSON.stringify(c)!==JSON.stringify(expected))fail('CATALOG_MISMATCH');const account=validateAccount(await request(tx.objectStore('accounts').get('device')),c),records=auditLedger(account,c,await request(tx.objectStore('transactions').getAll()));return{catalog:c,account,records};}
 async function transact(kind,eventId,payload,mutate){
  if(!text(eventId))fail('INVALID_EVENT_ID');const fingerprint=JSON.stringify({kind,...payload});
  return run('readwrite',async tx=>{const{account,catalog}=await readState(tx),store=tx.objectStore('transactions'),old=await request(store.get(eventId));
   if(old){validateReceipt(old);if(old.fingerprint!==fingerprint)fail('EVENT_CONFLICT');return{status:'duplicate',transaction:old,wallet:account.wallet};}
   const details=mutate(account,catalog);account.wallet.revision=addSafe(account.wallet.revision,1);validateAccount(account,catalog);
   const receipt={version:1,eventId,kind,timestamp:new Date().toISOString(),sequence:account.wallet.revision,...details,balanceAfter:account.wallet.balance,fingerprint};validateReceipt(receipt);
   await request(tx.objectStore('accounts').put(account));await request(store.add(receipt));return{status:'applied',transaction:receipt,wallet:account.wallet};
  });
 }
 const api={
  async getWallet(){return run('readonly',async tx=>(await readState(tx)).account.wallet);},
  async getInventory(){return run('readonly',async tx=>(await readState(tx)).account.inventory.sort((a,b)=>a.itemId.localeCompare(b.itemId)));},
  async getCatalog(){return run('readonly',async tx=>(await readState(tx)).catalog);},
  async getTransactions({limit=50}={}){if(!integer(limit,1)||limit>1000)fail('INVALID_LIMIT');return run('readonly',async tx=>(await readState(tx)).records.reverse().slice(0,limit));},
  async awardCoins({eventId,game,amount,reason}={}){if(!['word-match','action-match','listen-and-do','think-and-say'].includes(game)||!integer(amount)||!text(reason,160))fail('INVALID_REWARD');return transact('reward',eventId,{game,amount,reason},a=>{a.wallet.balance=addSafe(a.wallet.balance,amount);a.wallet.lifetimeEarned=addSafe(a.wallet.lifetimeEarned,amount);return{game,reason,coins:amount,delta:amount,itemId:null,quantity:null};});},
  async purchaseItem({eventId,itemId,quantity=1}={}){if(!text(itemId,64)||!integer(quantity,1))fail('INVALID_PURCHASE');return transact('purchase',eventId,{itemId,quantity},(a,c)=>{const p=c.find(x=>x.id===itemId);if(!p)fail('UNKNOWN_ITEM');if(!p.purchasable||p.price===null)fail('NOT_FOR_SALE');if(p.ownership==='permanent'&&quantity!==1)fail('INVALID_QUANTITY');const old=a.inventory.find(i=>i.itemId===itemId);if(p.maxOwned!==undefined&&(old?.quantity??0)+quantity>p.maxOwned)fail('ALREADY_OWNED');if(p.ownership==='permanent'&&!p.repeatable&&old)fail('ALREADY_OWNED');const cost=p.price*quantity;if(!integer(cost,1))fail('INTEGER_OVERFLOW');if(a.wallet.balance<cost)fail('INSUFFICIENT_FUNDS');a.wallet.balance-=cost;a.wallet.lifetimeSpent=addSafe(a.wallet.lifetimeSpent,cost);if(old)old.quantity=addSafe(old.quantity,quantity);else a.inventory.push({itemId,category:p.category,ownership:p.ownership,quantity,source:'purchase'});return{itemId,quantity,coins:cost,delta:-cost,unitPrice:p.price};});},
  close(){db.close();}
 };
 try{
  // Allow only the approved price transition and existing additive upgrades. Accounts/receipts are immutable.
  await run('readwrite',async tx=>{
   const store=tx.objectStore('catalog'),stored=catalogData(await request(store.getAll()));
   const byId=new Map(expected.map(p=>[p.id,p]));
   const compatible=(p,n)=>{
    if(approvedPriceUpgrade(p,n))p={...p,price:n.price,purchasable:n.purchasable};
    if(JSON.stringify(p)===JSON.stringify(n))return true;
    // Strengthen future purchases only; do not rewrite legacy inventory or receipts.
    if(p.id==='window'&&p.maxOwned===undefined&&n?.maxOwned===1&&!p.repeatable&&n.repeatable){const {maxOwned,repeatable,...before}=n;if(JSON.stringify(p)===JSON.stringify(before))return true;}
    if(['window','tv-stand'].includes(p.id)&&p.maxOwned===undefined&&n?.maxOwned===1){const {maxOwned,...before}=n;if(JSON.stringify(p)===JSON.stringify(before))return true;}
    if(!['window','tv-stand'].includes(p.id)||p.repeatable||!n?.repeatable)return false;
    const {repeatable,...before}=n;return JSON.stringify(p)===JSON.stringify(before);
   };
   if(stored.some(p=>!compatible(p,byId.get(p.id))))fail('CATALOG_MISMATCH');
   const account=validateAccount(await request(tx.objectStore('accounts').get('device')),stored);
   auditLedger(account,stored,await request(tx.objectStore('transactions').getAll()));
   const have=new Set(stored.map(p=>p.id));
   for(const p of expected){if(!have.has(p.id))await request(store.add(p));else if(JSON.stringify(stored.find(x=>x.id===p.id))!==JSON.stringify(p))await request(store.put(p));}
  });
  await api.getWallet();await api.getTransactions({limit:1});}catch(e){db.close();throw e;}return Object.freeze(api);
}
