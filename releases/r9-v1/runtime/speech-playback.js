import{recordedEngine,RecordedUtterance,audioRoleForScene}from'./prerecorded-audio.js';
export{recordedEngine,RecordedUtterance,audioRoleForScene};
export function selectEnglishVoice(english){return english[0];}
// The legacy transport is retained outside the deployable candidate in legacy/.
export function createSpeechPlayback({state,trackSpeech=()=>{},logSpeech=()=>{},speechEvents=[],isSpeechSceneVisible=()=>true,getEngine=()=>recordedEngine}={}){
 return function playSpeech(u){
  if(!u)return;const engine=getEngine();if(!engine)return;
  clearTimeout(state.speechStartTimer);clearTimeout(state.speechWatchTimer);
  state.instructionSpeechActive=false;state.activeUtterance=u;
  if(u._listenScene&&!isSpeechSceneVisible(u._listenScene)){engine.cancel();state.activeUtterance=null;return;}
  u.rate=1;u.pitch=1;u.volume=1;
  u.voice={name:resolveVoice(u),lang:'en-US',localService:false};trackSpeech(u,u.voice);
  const event={scene:u._listenScene??null,text:u.text,visible:true};speechEvents.push(event);logSpeech('MP3 requested',event);
  try{engine.speak(u)}catch(error){state.activeUtterance=null;state.instructionSpeechActive=false;const e=new Event('error');e.error=String(error);u.dispatchEvent(e);u.onerror?.(e);}
 };
}
function resolveVoice(u){const role=u._audioRole??audioRoleForScene(u._listenScene);return 'en-US-Chirp3-HD-'+({mother:'Sulafat',father:'Achird',boy:'Leda'}[role]);}
