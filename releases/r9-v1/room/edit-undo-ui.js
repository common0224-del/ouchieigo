import{storybookIcon}from'../runtime/storybook-icons.js';
export function createUndoButton({app,onUndo}){
 const button=document.createElement('button');button.type='button';button.id='edit-undo';button.className='storage-drop edit-undo';button.hidden=true;button.disabled=true;button.setAttribute('aria-label','かぐの そうさを ひとつ もどす');
 button.innerHTML=storybookIcon('back')+'<span>もどす</span>';
 app.append(button);let timer,visible=false;
 button.addEventListener('click',()=>{if(!button.disabled)void onUndo();});
 return{
  sync({available,busy,blocked=false}){button.disabled=!available||busy||blocked;button.setAttribute('aria-disabled',String(button.disabled));button.title=blocked?'きろくを かくにんしてね':busy?'そうさ中だよ':available?'ひとつ もどす':'まだ もどす そうさが ないよ';},
  setVisible(value){visible=Boolean(value);button.hidden=!visible;},
  place(){button.hidden=!visible;},
  complete(){button.classList.remove('is-complete');void button.offsetWidth;button.classList.add('is-complete');clearTimeout(timer);timer=setTimeout(()=>button.classList.remove('is-complete'),220);},
 };
}
