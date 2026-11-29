// crypto.randomUUID is unavailable on ordinary HTTP LAN origins in some browsers.
// getRandomValues still supplies cryptographically random IDs without a new engine.
export function newEventId(cryptoProvider=globalThis.crypto){
 if(typeof cryptoProvider?.randomUUID==='function')return cryptoProvider.randomUUID();
 if(typeof cryptoProvider?.getRandomValues!=='function')throw Error('SECURE_RANDOM_UNAVAILABLE');
 const bytes=cryptoProvider.getRandomValues(new Uint8Array(16));bytes[6]=(bytes[6]&15)|64;bytes[8]=(bytes[8]&63)|128;
 const hex=[...bytes].map(b=>b.toString(16).padStart(2,'0')).join('');return`${hex.slice(0,8)}-${hex.slice(8,12)}-${hex.slice(12,16)}-${hex.slice(16,20)}-${hex.slice(20)}`;
}
