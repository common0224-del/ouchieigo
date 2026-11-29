import {attachGameRewardUI} from './topbar.js';
import {coreReady} from './economy.js';
import {LEARNING_PREFIX,ROOM_URL} from './config.js';
import {newEventId} from './event-id.js';
import {settleBeforeNavigation} from './navigation.js';
import {openOutbox} from './outbox.js';
import {createRewardBridge} from './rewards.js';
import {attachRoundDisplay} from './../room/coin-reward-ui-v1/round-display.js';
const prefix=LEARNING_PREFIX;
window.integrationLearningStorage={getItem:k=>localStorage.getItem(prefix+k)??localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(prefix+k,v)};
const outboxReady=openOutbox();
const tools=document.createElement('div');tools.className='home-reward-tools';
const badge=document.createElement('span');badge.className='coin-balance';badge.setAttribute('role','status');badge.setAttribute('aria-live','polite');badge.dataset.status='loading';badge.setAttribute('aria-label','コインを読み込み中');
badge.innerHTML='<span class="coin-icon" aria-hidden="true"></span><span id="wallet-balance">…</span>';
const profile=document.querySelector('#home-screen .profile-dot');profile.before(tools);tools.append(badge,profile);
let walletRequest=0;
async function refreshWallet(){const token=++walletRequest;try{const wallet=await(await coreReady).getWallet();if(token!==walletRequest)return;gameUI?.wallet(wallet.balance);badge.dataset.status='ready';badge.querySelector('#wallet-balance').textContent=String(wallet.balance);badge.setAttribute('aria-label',`コイン ${wallet.balance}まい`);}catch{if(token!==walletRequest)return;gameUI?.wallet(null);badge.dataset.status='error';badge.querySelector('#wallet-balance').textContent='かくにん中';badge.setAttribute('aria-label','コインを確認できません。あとで再確認します');}}
let gameUI;
const panels=new Map();
function render(game,result,revision){const id=game==='word-match'?'word-finish':game==='action-match'?'action-finish':game==='think-and-say'?'think-finish':game==='listen-and-do:bathroom'?'finish-panel':game.split(':')[1]+'-finish';const card=document.querySelector(`#${id} .finish-card`);if(!card)return;let panel=panels.get(game);if(!panel){panel=document.createElement('div');panel.className='coin-result';panel.setAttribute('role','status');panel.setAttribute('aria-live','polite');card.querySelector('button').before(panel);panels.set(game,panel);}if(!result){panel.hidden=true;panel.replaceChildren();delete panel.dataset.round;return;}panel.hidden=false;panel.dataset.status=result.coins===null?'pending':'ready';panel.dataset.coins=result.coins===null?'':String(result.coins);const text=result.coins===null?(result.error?'コインは ほぞんを かくにん中':'コインを かくにん中…'):`＋${result.coins} コイン`;if(panel.textContent!==text){panel.replaceChildren();const icon=document.createElement('span');icon.className='coin-icon';icon.setAttribute('aria-hidden','true');panel.append(icon,document.createTextNode(text));}if(result.coins>0&&panel.dataset.round!==String(revision)){panel.classList.remove('celebrate');void panel.offsetWidth;panel.classList.add('celebrate');panel.dataset.round=String(revision);}}
// One page-level retry owner; never attach timers to game rounds.
const saveWarning=document.createElement('aside');saveWarning.className='reward-save-warning';saveWarning.hidden=true;saveWarning.setAttribute('role','status');
const saveWarningText=document.createElement('span'),saveRetry=document.createElement('button');saveRetry.type='button';saveRetry.textContent='もういちど';saveWarning.append(saveWarningText,saveRetry);document.body.append(saveWarning);
let retryTimer=null,retryAttempt=0,retryRunning=false;
function syncSaveStatus(data){const problem=data.error;saveWarning.hidden=!problem;if(!problem){if(!retryRunning)retryAttempt=0;clearTimeout(retryTimer);retryTimer=null;return;}saveWarningText.textContent=problem.committed?'コインは ほぞんずみ。きろくを かくにん中':'コインを ほぞんできないよ';if(!retryTimer&&!retryRunning&&retryAttempt<3)retryTimer=setTimeout(()=>{retryTimer=null;void retryRewards();},[750,2000,5000][retryAttempt]);}
async function retryRewards(){if(retryRunning)return;retryRunning=true;retryAttempt++;saveRetry.disabled=true;try{await window.coinBridge.retry();await refreshWallet();await display?.refresh();}catch{}finally{retryRunning=false;saveRetry.disabled=false;syncSaveStatus(window.coinBridge.snapshot());}}
saveRetry.addEventListener('click',()=>{clearTimeout(retryTimer);retryTimer=null;retryAttempt=0;void retryRewards();});
window.addEventListener('focus',()=>{if(window.coinBridge.snapshot().error)void retryRewards();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&window.coinBridge.snapshot().error)void retryRewards();});
window.addEventListener('pagehide',()=>{clearTimeout(retryTimer);retryTimer=null;},{once:true});
window.addEventListener('beforeunload',event=>{if(window.coinBridge.hasNonDurableRewards()){event.preventDefault();event.returnValue='';}});
let display;
window.coinBridge=createRewardBridge({coreReady,outboxReady,uuid:newEventId,onComboSaved:event=>gameUI?.combo(event),onChange:data=>{gameUI?.progress(data.current);syncSaveStatus(data);document.documentElement.dataset.rewardReady=String(Boolean(data.wallet));void refreshWallet();void display?.refresh();}});
gameUI=attachGameRewardUI();
display=attachRoundDisplay(window.coinBridge,{events:()=>window.coinBridge.events(),render});
window.addEventListener('focus',refreshWallet);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refreshWallet();});
new MutationObserver(()=>{if(!document.querySelector('#home-screen').hidden)void refreshWallet();}).observe(document.querySelector('#home-screen'),{attributes:true,attributeFilter:['hidden','class']});
// Future purchase completion can request a fresh authoritative wallet read.
window.coinRewardUI={refreshWallet};
void refreshWallet();window.coinBridge.retry().catch(()=>{});
// Normal navigation connects complete documents, not a dashboard of unrelated frames.

const pendingAwards=new Set();
for(const name of ['roundEnd','correct']){const original=window.coinBridge[name].bind(window.coinBridge);window.coinBridge[name]=(...args)=>{const p=original(...args);if(p?.then){pendingAwards.add(p);p.then(()=>pendingAwards.delete(p),()=>pendingAwards.delete(p));}return p;};}
const roomButton=document.querySelector('.game-card.mode-my');roomButton.disabled=false;roomButton.id='open-my-room';roomButton.setAttribute('aria-label','マイミーとマイルームへ');roomButton.querySelector('.mode-status').textContent='あそぶ';
let entering=false;
roomButton.addEventListener('click',async()=>{if(entering)return;entering=true;roomButton.disabled=true;const label=roomButton.querySelector('.mode-status');label.textContent='かくにん中';
 try{await settleBeforeNavigation({pending:pendingAwards,retry:()=>window.coinBridge.retry(),readWallet:async()=>await(await coreReady).getWallet()});window.coinBridge.endAll();location.assign(ROOM_URL);}
 catch{label.textContent='もういちど';roomButton.setAttribute('aria-label','コインの保存を確認できません。もういちどマイルームへ');}
 finally{entering=false;roomButton.disabled=false;}
});
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
const changeChannel=typeof BroadcastChannel==='function'?new BroadcastChannel('ouchieigo-app-economy-v1'):null;changeChannel?.addEventListener('message',refreshWallet);window.addEventListener('pagehide',()=>changeChannel?.close(),{once:true});

const script=document.createElement('script');script.src=new URL('./game.js',import.meta.url).href;document.body.append(script);
