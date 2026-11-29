// UI intent only: placement, navigation, persistence and cat actions stay in their owners.
export const FURNITURE_ENGLISH=Object.freeze({bed:'Bed',desk:'Desk',bookshelf:'Bookshelf',chair:'Chair','round-table':'Table'});
export const compactState=(hasDraft,menuOpen)=>hasDraft?'editing':menuOpen?'furniture':'normal';
export const furnitureInputAllowed=(compact,hasDraft,menuOpen)=>!compact||hasDraft||menuOpen;
const paths={
 help:'<circle cx="12" cy="12" r="9"/><path d="M9 8a3 3 0 0 1 6 0c0 2-3 2-3 5m0 3v.1"/>',
 cat:'<path d="M5 10 4 3l6 4h4l6-4-1 7c3 9-1 11-7 11S2 19 5 10Z" fill="currentColor" stroke="none"/>',
 furniture:'<path d="M5 11V4h14v7M4 11h16v5H4Zm2 5v5m12-5v5M8 5v6m8-6v6"/>',
 confirm:'<path d="m4 12 5 5L20 6"/>',rotate:'<path d="M19 9a8 8 0 1 0 1 6M19 3v6h-6"/>',
 cancel:'<path d="m6 6 12 12M6 18 18 6"/>',back:'<path d="m9 5-6 6 6 6M3 11h11a6 6 0 0 1 6 6"/>',
 store:'<path d="M3 8h18v4H3Zm2 4v9h14v-9M3 8l3-5h12l3 5M9 16h6"/>'};
const svg=name=>`<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`;
export function createCompactUI({app,editor,menuToggle,say}){
 const tools=document.createElement('nav');tools.className='compact-tools';tools.setAttribute('aria-label','おへやの メニュー');
 for(const[id,name,label,message]of[['compact-help','help','ヘルプ（じゅんびちゅう）','あそびかたは じゅんびちゅうだよ'],['compact-cat','cat','ねこ（じゅんびちゅう）','ねこの メニューは じゅんびちゅうだよ']]){
  const b=document.createElement('button');b.type='button';b.id=id;b.className='compact-tool';b.setAttribute('aria-label',label);b.innerHTML=svg(name);b.addEventListener('click',()=>say(message));tools.append(b);
 }
 menuToggle.innerHTML=svg('furniture');tools.append(menuToggle);app.append(tools);
 return{sync({hasDraft,menuOpen}){
  const state=compactState(hasDraft,menuOpen);app.dataset.compactState=state;
  menuToggle.setAttribute('aria-pressed',String(state!=='normal'));
  menuToggle.setAttribute('aria-label',hasDraft?'かぐを へんしゅうちゅう':menuOpen?'かぐを とじる':'かぐを ひらく');
  for(const b of tools.querySelectorAll('button'))b.disabled=hasDraft;
  if(!hasDraft)return;
  for(const[id,icon]of[['confirm-button','confirm'],['rotate-button','rotate'],['cancel-button','cancel'],['store-button','store']]){
   const b=editor.querySelector('#'+id),label=b.textContent.replace(/^[✓⤵×↔▣]\s*/,''),kind=id==='cancel-button'&&label.includes('もどす')?'back':icon;
   b.setAttribute('aria-label',label);
   if(b.dataset.compactLabel===label&&b.querySelector('svg'))continue;
   b.dataset.compactLabel=label;b.innerHTML=svg(kind)+`<span>${label}</span>`;
  }
 }};
}
