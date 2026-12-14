import{pageSaves}from'./save-state.js';
import{storybookIcon}from'./storybook-icons.js';
// A single control follows native modal ownership while retaining its screen position.
export function createRoomAudioToggle({app,audio}){
 const button=document.createElement('button');button.id='room-audio-toggle';button.type='button';
 function sync(){const muted=audio.isMuted();button.innerHTML=storybookIcon(muted?'speaker-off':'speaker');button.setAttribute('aria-label','マイルームの英語読み上げ');button.setAttribute('aria-pressed',String(!muted));button.setAttribute('aria-description',muted?'OFF：英語読み上げは消音中':'ON：英語読み上げは有効');button.dataset.audioEnabled=String(!muted);}
 function position(){const r=app.getBoundingClientRect();button.style.setProperty('--room-audio-left',(r.left+66)+'px');button.style.setProperty('--room-audio-top',(r.top+12)+'px');}
 function place(records=[]){const opened=records.filter(r=>r.target instanceof HTMLDialogElement&&r.target.matches(':modal')).at(-1)?.target,modal=opened??[...app.querySelectorAll('dialog:modal')].at(-1),owner=modal??app;if(button.parentNode!==owner)owner.append(button);position();}
 const unsubscribe=pageSaves.subscribe(sync);sync();app.append(button);button.addEventListener('click',()=>{audio.setMuted(!audio.isMuted());sync();});
 const observer=new MutationObserver(place);observer.observe(app,{subtree:true,attributes:true,attributeFilter:['open']});const resize=new ResizeObserver(position);resize.observe(app);window.addEventListener('resize',position);position();
 return{button,dispose(){unsubscribe();observer.disconnect();resize.disconnect();window.removeEventListener('resize',position);button.remove();}};
}
