export async function settleBeforeNavigation({pending,retry,readWallet,timeoutMs=8000}){
 let timeout;
 try{return await Promise.race([(async()=>{await Promise.allSettled([...pending]);const results=await retry();if(results.some(r=>r.status==='rejected'))throw Error('AWARD_PENDING');return readWallet();})(),new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('AWARD_TIMEOUT')),timeoutMs);})]);}finally{clearTimeout(timeout);}
}
