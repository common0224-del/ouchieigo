// UI intent only: placement, navigation, persistence and cat actions stay in their owners.
export const FURNITURE_ENGLISH=Object.freeze({bed:'Bed',desk:'Desk',bookshelf:'Bookshelf',chair:'Chair','round-table':'Table'});
export const compactState=(hasDraft,menuOpen)=>hasDraft?'editing':menuOpen?'furniture':'normal';
export const furnitureInputAllowed=(compact,hasDraft,menuOpen)=>!compact||hasDraft||menuOpen;
import{storybookIcon as svg}from'../../runtime/storybook-icons.js';
export function createCompactUI({app,editor,menuToggle,say}){
 const tools=document.createElement('nav');tools.className='compact-tools';tools.setAttribute('aria-label','おへやの メニュー');
 for(const[id,name,label,message]of[['compact-help','help','あそびかた','ドラッグで うごかす。2かいタップで まわす'],['compact-cat','cat','ねこ（じゅんびちゅう）','ねこの メニューは じゅんびちゅうだよ']]){
  const b=document.createElement('button');b.type='button';b.id=id;b.className='compact-tool';b.setAttribute('aria-label',label);b.innerHTML=svg(name);b.addEventListener('click',()=>say(message));tools.append(b);
 }
 menuToggle.innerHTML=svg('furniture')+'<span class=assist-label hidden>そうさ</span><span class=interior-entry-label>インテリア</span>';tools.append(menuToggle);app.append(tools);
 return{sync({hasDraft,menuOpen,direct=false,assist=false,busy=false}){
  const state=hasDraft&&direct&&!assist?'selected':compactState(hasDraft,menuOpen);app.dataset.compactState=state;
  menuToggle.setAttribute('aria-pressed',String(state!=='normal'));
  menuToggle.setAttribute('aria-label',direct?assist?'そうさボタンを とじる':'えらんだ かぐを ボタンで そうさ':hasDraft?'かぐを へんしゅうちゅう':menuOpen?'インテリアを とじる':'インテリアを ひらく');
  menuToggle.setAttribute('aria-expanded',String(direct?assist:menuOpen));
  menuToggle.title=direct?'ボタンでも そうさできるよ':'家具と内装をえらぶ';
  menuToggle.dataset.assist=String(direct);menuToggle.querySelector('.assist-label').hidden=!direct;
  for(const b of tools.querySelectorAll('button'))b.disabled=busy||hasDraft&&(!direct||b.id==='compact-cat'||b.id==='compact-shop');
  if(!hasDraft)return;
  for(const[id,icon]of[['confirm-button','confirm'],['rotate-button','rotate'],['cancel-button','cancel'],['store-button','store']]){
   const b=editor.querySelector('#'+id),label=b.textContent.replace(/^[✓⤵×↔▣]\s*/,''),kind=id==='cancel-button'&&label.includes('もどす')?'back':icon;
   b.setAttribute('aria-label',label);
   if(b.dataset.compactLabel===label&&b.querySelector('svg'))continue;
   b.dataset.compactLabel=label;b.innerHTML=svg(kind)+`<span>${label}</span>`;
  }
 }};
}
