let coinBridge;
import{learningCounter}from'./learning-counter.js';
import{pageSaves,createSavedRecord,createSaveNotice,installUnsavedGuard}from'./save-state.js';
import{createSpeechPlayback,selectEnglishVoice,recordedEngine,RecordedUtterance}from'./speech-playback.js';
import {attachGameRewardUI} from './topbar.js';
import {coreReady} from './economy.js';
import {LEARNING_PREFIX,ROOM_URL} from './config.js';
import {newEventId} from './event-id.js';
import {settleBeforeNavigation} from './navigation.js';
import {openOutbox} from './outbox.js';
import {createRewardBridge} from './rewards.js';
import {attachRoundDisplay} from './../room/coin-reward-ui-v1/round-display.js';
const prefix=LEARNING_PREFIX;
const integrationLearningStorage={getItem:k=>localStorage.getItem(prefix+k)??localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(prefix+k,v)};
const createLearningRecord=options=>learningCounter(options.key,integrationLearningStorage,prefix);
installUnsavedGuard();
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
const saveNotice=createSaveNotice({retry:()=>retryRewards(),extra:()=>{const problem=coinBridge?.snapshot().error;return problem?(problem.code==='SESSION_SAVE_PENDING'?'学習記録を保存できませんでした。もう一度保存してください。':problem.committed?'コインは保存済みです。学習記録を保存できませんでした。':'学習記録とコインを保存できませんでした。'):null;}});
const saveWarning=saveNotice.notice,saveRetry=saveNotice.button;
let retryTimer=null,retryAttempt=0,retryRunning=false;
function syncSaveStatus(data){const problem=data.error;saveNotice.sync();if(!problem){if(!retryRunning)retryAttempt=0;clearTimeout(retryTimer);retryTimer=null;return;}if(!retryTimer&&!retryRunning&&retryAttempt<3)retryTimer=setTimeout(()=>{retryTimer=null;void retryRewards();},[750,2000,5000][retryAttempt]);}
async function retryRewards(){if(retryRunning)return;retryRunning=true;retryAttempt++;saveRetry.disabled=true;try{pageSaves.retry();await coinBridge.retry();await refreshWallet();await display?.refresh();}catch{}finally{retryRunning=false;saveRetry.disabled=false;syncSaveStatus(coinBridge.snapshot());}}

window.addEventListener('focus',()=>{if(coinBridge.snapshot().error)void retryRewards();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&coinBridge.snapshot().error)void retryRewards();});
window.addEventListener('pagehide',()=>{clearTimeout(retryTimer);retryTimer=null;},{once:true});
window.addEventListener('beforeunload',event=>{if(coinBridge.hasNonDurableRewards()){event.preventDefault();event.returnValue='';}});
let display;
coinBridge=createRewardBridge({coreReady,outboxReady,uuid:newEventId,onComboSaved:event=>gameUI?.combo(event),onChange:data=>{gameUI?.progress(data.current);syncSaveStatus(data);document.documentElement.dataset.rewardReady=String(Boolean(data.wallet));void refreshWallet();void display?.refresh();}});
gameUI=attachGameRewardUI();
display=attachRoundDisplay(coinBridge,{events:()=>coinBridge.events(),render});
window.addEventListener('focus',refreshWallet);document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refreshWallet();});
new MutationObserver(()=>{if(!document.querySelector('#home-screen').hidden)void refreshWallet();}).observe(document.querySelector('#home-screen'),{attributes:true,attributeFilter:['hidden','class']});
// Future purchase completion can request a fresh authoritative wallet read.

void refreshWallet();coinBridge.retry().catch(()=>{});
// Normal navigation connects complete documents, not a dashboard of unrelated frames.

const pendingAwards=new Set();
for(const name of ['roundEnd','correct']){const original=coinBridge[name].bind(coinBridge);coinBridge[name]=(...args)=>{const p=original(...args);if(p?.then){pendingAwards.add(p);p.then(()=>pendingAwards.delete(p),()=>pendingAwards.delete(p));}return p;};}
const roomButton=document.querySelector('.game-card.mode-my');roomButton.disabled=false;roomButton.id='open-my-room';roomButton.setAttribute('aria-label','マイミーとマイルームへ');roomButton.querySelector('.mode-status').textContent='あそぶ';
let entering=false;
roomButton.addEventListener('click',async()=>{if(entering)return;entering=true;roomButton.disabled=true;const label=roomButton.querySelector('.mode-status');label.textContent='かくにん中';
 try{await settleBeforeNavigation({pending:pendingAwards,retry:()=>coinBridge.retry(),readWallet:async()=>await(await coreReady).getWallet()});if(!pageSaves.retry()){saveNotice.sync();label.textContent='もう一度保存してください';return;}coinBridge.endAll();location.assign(ROOM_URL);}
 catch{label.textContent='もういちど';roomButton.setAttribute('aria-label','コインの保存を確認できません。もういちどマイルームへ');}
 finally{entering=false;roomButton.disabled=false;}
});
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
const changeChannel=typeof BroadcastChannel==='function'?new BroadcastChannel('ouchieigo-app-economy-v1'):null;changeChannel?.addEventListener('message',refreshWallet);window.addEventListener('pagehide',()=>changeChannel?.close(),{once:true});

const integrationSpeech={recordedEngine,RecordedUtterance,createSpeechPlayback,selectEnglishVoice};

;
    (() => {
      const{createSpeechPlayback,selectEnglishVoice,recordedEngine:speechSynthesis,RecordedUtterance:SpeechSynthesisUtterance}=integrationSpeech;
      const {prepare,sceneVoice,enterScene}=speechSynthesis;
      const localStorage=integrationLearningStorage;
      document.querySelectorAll('#game-screen img, #breakfast-screen img, #living-screen img, #bedroom-screen img, #entrance-screen img, #shopping-screen img, #word-screen img, #action-screen img, #think-screen img, #bath-time-screen img').forEach(img => { img.draggable=false; });
      const tasks = [
        {item:'toothbrush', target:'boy', caption:'はを みがこう。', phrases:['Brush your teeth.','It’s time to brush your teeth.','Can you brush your teeth, please?']},
        {item:'toothbrush', target:'organizer', caption:'はぶらしを トレーに もどしてね。', phrases:['Put the toothbrush back on the tray.','Please put the toothbrush back on the tray.','Can you put the toothbrush back on the tray?']},
        {item:'toothbrush', target:'sink', caption:'はぶらしを シンクで あらおう。', phrases:['Rinse your toothbrush in the sink.','Please rinse your toothbrush in the sink.','Can you rinse your toothbrush in the sink?']},
        {"item":"cup","target":"sink","id":"bathroom-3","caption":"すいどうの みずを コップに いれて。","captions":["すいどうの みずを コップに いれて。","コップを シンクに もっていって、みずを いれて。","シンクで コップに みずを いれてくれる？"],"phrases":["Fill your cup with water from the tap.","Take your cup to the sink and fill it with water.","Can you fill your cup with water at the sink?"]},
        {"item":"cup","target":"boy","id":"bathroom-4","caption":"コップを つかって くちを ゆすごう。","captions":["コップを つかって くちを ゆすごう。","コップの みずで くちを すすいで。","コップを つかって くちを ゆすごう。"],"phrases":["Use your cup to rinse your mouth.","Rinse your mouth with some water from your cup.","Take your cup and rinse your mouth."]},
        {item:'cup', target:'organizer', caption:'コップを トレーに もどしてね。', phrases:['Put your cup back on the tray.','Please put your cup back on the tray.','Can you put your cup back on the tray?']},
        {item:'towel', target:'rack', caption:'たおるを かけよう。', phrases:['Hang up your towel.','Please hang up your towel.','Can you put your towel back on the rack?']},
        {item:'towel', target:'basket', caption:'たおるを せんたくかごに いれてね。', phrases:['Put your towel in the laundry basket.','Please put your towel in the laundry basket.','Can you put your towel in the basket?']},
        {"item":"towel","target":"boy","id":"bathroom-8","caption":"タオルで かおを ふいて。","captions":["タオルで かおを ふいて。","タオルで かおを ふいてね。","タオルで かおを ふいてくれる？"],"phrases":["Dry your face with your towel.","Please dry your face with your towel.","Can you dry your face with your towel?"]},
        {item:'towel', target:'sink', caption:'たおるを シンクで ぬらそう。', phrases:['Wet your towel in the sink.','Please wet your towel in the sink.','Can you wet your towel in the sink?']},
        {item:'soap', target:'organizer', caption:'せっけんを トレーに もどしてね。', phrases:['Put the soap back on the tray.','Please put the soap back on the tray.','Can you put the soap back on the tray?']},
        {item:'soap', target:'boy', caption:'せっけんで てを あらおう。', phrases:['Wash your hands with soap.',"It's time to wash your hands with soap.",'Can you wash your hands with soap, please?']},
        {item:'toothpaste', target:'organizer', caption:'はみがきこを トレーに もどしてね。', phrases:['Put the toothpaste back on the tray.','Please put the toothpaste back on the tray.','Can you put the toothpaste back on the tray?']},
        {"item":"toothpaste","target":"boy","id":"bathroom-13","caption":"はみがきこを とって。","captions":["はみがきこを とって。","はみがきこを とってね。","はみがきこを とってくれる？"],"phrases":["Get the toothpaste.","Please get the toothpaste.","Can you get the toothpaste?"]},
        {item:'comb', target:'boy', caption:'かみを とかそう。', phrases:['Comb your hair.','It’s time to comb your hair.','Can you comb your hair, please?']},
        {item:'comb', target:'organizer', caption:'くしを トレーに もどしてね。', phrases:['Put the comb back on the tray.','Please put the comb back on the tray.','Can you put the comb back on the tray?']}
      ];
      const zones = {sink:[30,295,380,445],organizer:[390,290,730,410],rack:[735,25,1080,295],boy:[760,330,1080,1060],basket:[410,700,750,1100]};
      const itemNames = {toothbrush:'Toothbrush',cup:'Cup',towel:'Towel',soap:'Soap',toothpaste:'Toothpaste',comb:'Comb'};
      const targetNames = {sink:'Sink',organizer:'Tray',rack:'Towel rack',boy:'Boy',basket:'Laundry basket'};
      const homeScreen = document.querySelector('#home-screen'), placeScreen = document.querySelector('#place-screen'), wordScreen = document.querySelector('#word-screen'), breakfastScreen = document.querySelector('#breakfast-screen'), livingScreen = document.querySelector('#living-screen'), gameScreen = document.querySelector('#game-screen'), scene = document.querySelector('#scene'), speaker = document.querySelector('#speaker'), kanaButton = document.querySelector('#kana'), breakfastKanaButton = document.querySelector('#breakfast-kana'), livingKanaButton = document.querySelector('#living-kana'), wordKanaButton = document.querySelector('#word-kana'), prompt = document.querySelector('#prompt'), finishPanel = document.querySelector('#finish-panel'), toast = document.querySelector('#toast'), captionEnglish = document.querySelector('#caption-english'), captionKana = document.querySelector('#caption-kana');
      const matchModeScreen=document.querySelector('#match-mode-screen'), actionScreen=document.querySelector('#action-screen'), actionSpeaker=document.querySelector('#action-speaker'), actionFinish=document.querySelector('#action-finish'), bedroomScreen=document.querySelector('#bedroom-screen'), bedroomScene=document.querySelector('#bedroom-scene'), bedroomSpeaker=document.querySelector('#bedroom-speaker'), bedroomCaptionEnglish=document.querySelector('#bedroom-caption-english'), bedroomCaptionKana=document.querySelector('#bedroom-caption-kana'), bedroomToast=document.querySelector('#bedroom-toast'), bedroomFinish=document.querySelector('#bedroom-finish'), bedroomKanaButton=document.querySelector('#bedroom-kana');
      const entranceScreen=document.querySelector('#entrance-screen'), entranceScene=document.querySelector('#entrance-scene'), entranceSpeaker=document.querySelector('#entrance-speaker'), entranceCaptionEnglish=document.querySelector('#entrance-caption-english'), entranceCaptionKana=document.querySelector('#entrance-caption-kana'), entranceToast=document.querySelector('#entrance-toast'), entranceFinish=document.querySelector('#entrance-finish'), entranceKanaButton=document.querySelector('#entrance-kana');
      const bathTimeScreen=document.querySelector('#bath-time-screen'), bathTimeScene=document.querySelector('#bath-time-scene'), bathTimeSpeaker=document.querySelector('#bath-time-speaker'), bathTimeCaptionEnglish=document.querySelector('#bath-time-caption-english'), bathTimeCaptionKana=document.querySelector('#bath-time-caption-kana'), bathTimeToast=document.querySelector('#bath-time-toast'), bathTimeFinish=document.querySelector('#bath-time-finish'), bathTimeKanaButton=document.querySelector('#bath-time-kana');
      const settingsStorageKey='ouchieigo-settings-v1'; let savedSettings={}; try { savedSettings=JSON.parse(localStorage.getItem(settingsStorageKey) || '{}') || {}; } catch (_) {}
      const savedRate=Number(savedSettings.speechRate);
      let current, currentPhrase, drag, voicesReady = false, speaking = false, audioContext, speechRate = savedRate>=.7 && savedRate<=1.2 ? savedRate : .95, textDisplayStep = 0, activeUtterance = null;
      const wordBoard=document.querySelector('#word-board'), wordSpeaker=document.querySelector('#word-speaker'), wordFinish=document.querySelector('#word-finish'), wordCaptionEnglish=document.querySelector('#word-caption-english'), wordCaptionJapanese=document.querySelector('#word-caption-jp'), wordComboCount=document.querySelector('#word-combo-count');
      const wordNames={toothbrush:'Toothbrush',cup:'Cup',towel:'Towel',soap:'Soap',toothpaste:'Toothpaste',comb:'Comb',toast:'Toast',banana:'Banana',milk:'Milk',cereal:'Cereal',spoon:'Spoon',plate:'Plate',mug:'Mug',fork:'Fork',chopsticks:'Chopsticks',apple:'Apple',bowl:'Bowl',napkin:'Napkin',sink:'Sink',tray:'Tray',rack:'Towel rack',basket:'Laundry basket',table:'Table',boy:'Boy',girl:'Girl',book:'Book',remote:'Remote',blanket:'Blanket',blocks:'Blocks',car:'Toy car',tissue:'Tissue',crayons:'Crayons',doll:'Doll','teddy-bear':'Teddy bear',cat:'Cat',turtle:'Turtle',rabbit:'Rabbit','cookie-wrapper':'Cookie','cat-drawing':'Drawing',bookshelf:'Bookshelf',mom:'Mom',sofa:'Sofa',toybox:'Toy box',bin:'Trash can',pajamas:'Pajamas',pillow:'Pillow',socks:'Socks','alarm-clock':'Alarm clock',nightcap:'Nightcap',bed:'Bed',dad:'Dad',drawer:'Drawer','night-table':'Night table',bread:'Bread',egg:'Egg',tomato:'Tomato',carrot:'Carrot',potato:'Potato',chicken:'Chicken',pork:'Pork',beef:'Beef',fish:'Fish',strawberry:'Strawberry',house:'House'};
      const wordJapanese={toothbrush:'はぶらし',cup:'コップ',towel:'タオル',soap:'せっけん',toothpaste:'はみがきこ',comb:'くし',toast:'トースト',banana:'バナナ',milk:'ミルク',cereal:'シリアル',spoon:'スプーン',plate:'おさら',mug:'マグカップ',fork:'フォーク',chopsticks:'おはし',apple:'りんご',bowl:'ボウル',napkin:'ナプキン',sink:'シンク',tray:'トレー',rack:'タオルかけ',basket:'せんたくかご',table:'テーブル',boy:'おとこのこ',girl:'おんなのこ',book:'ほん',remote:'リモコン',blanket:'ブランケット',blocks:'つみき',car:'ミニカー',tissue:'ティッシュ',crayons:'クレヨン',doll:'おにんぎょう','teddy-bear':'くまのぬいぐるみ',cat:'ねこ',turtle:'かめ',rabbit:'うさぎ','cookie-wrapper':'クッキー','cat-drawing':'え',bookshelf:'ほんだな',mom:'ママ',sofa:'ソファ',toybox:'おもちゃばこ',bin:'ゴミばこ',pajamas:'パジャマ',pillow:'まくら',socks:'くつした','alarm-clock':'めざましどけい',nightcap:'ナイトキャップ',bed:'ベッド',dad:'パパ',drawer:'ドロアー','night-table':'ナイトテーブル',bread:'パン',egg:'たまご',tomato:'トマト',carrot:'にんじん',potato:'じゃがいも',chicken:'とりにく',pork:'ぶたにく',beef:'ぎゅうにく',fish:'さかな',strawberry:'いちご',house:'いえ'};
      [['pajamas','bedroom-item-pajamas-v1.png.webp'],['pillow','bedroom-item-pillow-v1.png.webp'],['socks','bedroom-item-socks-v1.png.webp'],['alarm-clock','bedroom-item-alarm-clock-v1.png.webp'],['nightcap','bedroom-item-nightcap-v1.png.webp'],['doll','living-item-doll-v1.png.webp'],['teddy-bear','think-say-teddy-bear-v1.png.webp'],['cat','think-say-cat-v1.png.webp'],['turtle','living-item-turtle-v1b.png.webp'],['rabbit','living-item-rabbit-v1a.png.webp']].forEach(([word,src])=>{ if(wordBoard.querySelector(`[data-word="${word}"]`)) return; const card=document.createElement('button'); card.className='word-card'; card.dataset.word=word; card.type='button'; card.setAttribute('aria-label',wordNames[word]); card.innerHTML=`<img src="${src}" alt="" draggable="false">`; wordBoard.insertBefore(card,wordFinish); });
      [['bed','word-target-bed-v1.png.webp'],['dad','word-target-dad-v1.png.webp'],['drawer','word-target-drawer-v1.png.webp'],['night-table','word-target-night-table-v1.png.webp']].forEach(([word,src])=>{ const card=document.createElement('button'); card.className='word-card'; card.dataset.word=word; card.type='button'; card.setAttribute('aria-label',wordNames[word]); card.innerHTML=`<img src="${src}" alt="" draggable="false">`; wordBoard.insertBefore(card,wordFinish); });
      [['bread','breakfast-items-v2.png.webp'],['egg','shopping-item-egg-v1a.png.webp'],['tomato','shopping-item-tomato-v1a.png.webp'],['carrot','shopping-item-carrot-v1a.png.webp'],['potato','shopping-item-potato-v1b.png.webp'],['chicken','shopping-item-chicken-v2a.png.webp'],['pork','shopping-item-pork-v2a.png.webp'],['beef','shopping-item-beef-v2a.png.webp'],['fish','shopping-item-fish-v2b.png.webp'],['strawberry','shopping-item-strawberry-v1b.png.webp']].forEach(([word,src])=>{ const card=document.createElement('button'); card.className='word-card'; card.dataset.word=word; card.type='button'; card.setAttribute('aria-label',wordNames[word]); if(word==='bread') { const art=document.createElement('span'); art.className='word-sprite'; art.style.setProperty('--word-sprite','0 0'); art.setAttribute('aria-hidden','true'); card.append(art); } else { const art=document.createElement('img'); art.src=src; art.alt=''; art.draggable=false; card.append(art); } wordBoard.insertBefore(card,wordFinish); });
      const bathTimeWordItems=[['shampoo','Shampoo','シャンプー','bath-time-item-shampoo-pump-v2.webp'],['sponge','Sponge','スポンジ','bath-time-item-sponge-v1.webp'],['rubber-duck','Rubber duck','あひるのおもちゃ','bath-time-item-rubber-duck-v1.webp'],['washbowl','Washbowl','せんめんき','bath-time-item-washbowl-v1.webp'],['shower','Shower','シャワー','bath-time-item-shower-v1.webp'],['bathtub','Bathtub','バスタブ','item-match-bathtub-v1.webp'],['hook','Hook','フック','item-match-hook-v1.webp']];
      bathTimeWordItems.forEach(([word,label,jp,src])=>{ wordNames[word]=label; wordJapanese[word]=jp; const card=document.createElement('button'); card.className='word-card'; card.dataset.word=word; card.type='button'; card.setAttribute('aria-label',label); const art=document.createElement('img'); art.src=src; art.alt=''; art.draggable=false; card.append(art); wordBoard.insertBefore(card,wordFinish); });
      document.querySelectorAll('.word-card').forEach(card=>{ const word=card.dataset.word; card.dataset.label=wordNames[word] || ''; card.dataset.jp=wordJapanese[word] || ''; const labels=document.createElement('span'); labels.className='word-labels'; const japanese=document.createElement('span'); japanese.className='word-label-ja'; japanese.textContent=card.dataset.jp; const english=document.createElement('span'); english.className='word-label-en'; english.textContent=card.dataset.label; labels.append(japanese,english); card.append(labels); });
      let wordCurrent=null;
      let wordCombo=0, wordComboTimer=0;
      const breakfastTasks = [
        {id:'breakfast-0',item:'toast', target:'plate', phrases:['Put the toast on the plate.','Please put the toast on the plate.','Can you put the toast on the plate?']},
        {id:'breakfast-1',item:'toast', target:'girl', phrases:['Have your toast.','Eat your toast.','Please have some toast.']},
        {id:'breakfast-2',item:'banana', target:'plate', phrases:['Put the banana on the plate.','Please put the banana on the plate.','Can you put the banana on the plate?']},
        {id:'breakfast-3',item:'banana', target:'bowl', phrases:['Put the banana in the bowl.','Please put the banana in the bowl.','Can you put the banana in the bowl?']},
        {id:'breakfast-4',item:'banana', target:'girl', phrases:['Have your banana.','It’s time to eat your banana.','Please eat your banana.']},
        {id:'breakfast-5',item:'milk', target:'cup', phrases:['Pour the milk into the mug.','Please pour the milk into the mug.','Can you pour the milk into the mug?']},
        {id:'breakfast-6',item:'milk', target:'bowl', phrases:['Pour the milk into the bowl.','Please pour the milk into the bowl.','Can you pour the milk into the bowl?']},
        {id:'breakfast-7',item:'milk', target:'table', phrases:['Put the milk on the table.','Please put the milk on the table.','Can you put the milk on the table?']},
        {id:'breakfast-8',item:'milk', target:'girl', phrases:['Drink your milk.','It’s time to drink your milk.','Please have some milk.']},
        {id:'breakfast-9',item:'cereal', target:'bowl', phrases:['Pour the cereal into the bowl.','Please pour the cereal into the bowl.','Can you pour the cereal into the bowl?']},
        {id:'breakfast-10',item:'cereal', target:'table', phrases:['Put the cereal on the table.','Please put the cereal on the table.','Can you put the cereal on the table?']},
        {id:'breakfast-11',item:'cereal', target:'girl', phrases:['Have some cereal.','It’s time for cereal.','Please eat your cereal.']},
        {id:'breakfast-12',item:'spoon', target:'table', phrases:['Put your spoon on the table.','Please put your spoon on the table.','Can you put your spoon on the table?']},
        {"item":"spoon","target":"sink","id":"breakfast-13","caption":"スプーンを シンクに いれて。","captions":["スプーンを シンクに いれて。","スプーンを シンクに いれて。","つかいおわったら、スプーンを シンクに いれて。"],"phrases":["Put your spoon in the sink.","Please put your spoon in the sink.","When you're done, put your spoon in the sink."]},
        {"item":"spoon","target":"girl","id":"breakfast-14","caption":"スプーンを つかって。","captions":["スプーンを つかって。","スプーンを つかってね。","スプーンを つかってくれる？"],"phrases":["Use your spoon.","Please use your spoon.","Can you use your spoon?"]},
        {id:'breakfast-15',item:'napkin', target:'table', phrases:['Put a napkin on the table.','Please put a napkin on the table.','Can you put a napkin on the table?']},
        {"item":"napkin","target":"girl","id":"breakfast-16","caption":"ナプキンで くちを ふいて。","captions":["ナプキンで くちを ふいて。","ナプキンで くちを ふいて。","ナプキンで くちを ふいて。"],"phrases":["Use your napkin to wipe your mouth.","Please wipe your mouth with the napkin.","Can you wipe your mouth with the napkin?"]},
        {"item":"plate","target":"table","id":"breakfast-17","caption":"おさらを テーブルに おいて。","captions":["おさらを テーブルに おいて。","おさらを テーブルに おいて。","しょくじの じゅんびを しよう。おさらを テーブルに おいて。"],"phrases":["Put the plate on the table.","Please put the plate on the table.","Let's set the table. Put the plate on the table."]},
        {id:'breakfast-18',item:'plate', target:'sink', phrases:['Put the plate in the sink.','Please put the plate in the sink.','Can you put the plate in the sink?']},
        {id:'breakfast-19',item:'mug', target:'table', phrases:['Put the mug on the table.','Please put the mug on the table.','Can you put the mug on the table?']},
        {"item":"mug","target":"sink","id":"breakfast-20","caption":"マグカップを シンクに いれて。","captions":["マグカップを シンクに いれて。","マグカップを シンクに いれて。","のみおわった？ マグカップを シンクに いれて。"],"phrases":["Put the mug in the sink.","Please put the mug in the sink.","Are you done? Put your mug in the sink."]},
        {"item":"mug","target":"girl","id":"breakfast-21","caption":"マグカップで のんで。","captions":["マグカップで のんで。","マグカップで のみものを のんで。","マグカップで ひとくち のんで。"],"phrases":["Drink from your mug.","Have a drink from your mug.","Take a sip from your mug."]},
        {id:'breakfast-22',item:'fork', target:'table', phrases:['Put the fork on the table.','Please put the fork on the table.','Can you put the fork on the table?']},
        {id:'breakfast-23',item:'fork', target:'sink', phrases:['Put the fork in the sink.','Please put the fork in the sink.','Can you put the fork in the sink?']},
        {"item":"fork","target":"girl","id":"breakfast-24","caption":"フォークを つかって。","captions":["フォークを つかって。","フォークを つかってね。","フォークを つかってくれる？"],"phrases":["Use your fork.","Please use your fork.","Can you use your fork?"]},
        {id:'breakfast-25',item:'chopsticks', target:'table', phrases:['Put your chopsticks on the table.','Please put your chopsticks on the table.','Can you put your chopsticks on the table?']},
        {id:'breakfast-26',item:'chopsticks', target:'sink', phrases:['Put your chopsticks in the sink.','Please put your chopsticks in the sink.','Can you put your chopsticks in the sink?']},
        {"item":"chopsticks","target":"girl","id":"breakfast-27","caption":"おはしを つかって。","captions":["おはしを つかって。","おはしを つかってね。","おはしを つかってくれる？"],"phrases":["Use your chopsticks.","Please use your chopsticks.","Can you use your chopsticks?"]},
        {id:'breakfast-28',item:'apple', target:'plate', phrases:['Put the apple on the plate.','Please put the apple on the plate.','Can you put the apple on the plate?']},
        {id:'breakfast-30',item:'apple', target:'sink', phrases:['Wash the apple in the sink.','Please wash the apple in the sink.','Can you wash the apple in the sink?']},
        {id:'breakfast-31',item:'apple', target:'girl', phrases:['Eat your apple.','Have your apple.','Can you eat your apple, please?']}
      ];
      const breakfastZones = {sink:[35,135,485,410],girl:[735,220,1070,690],table:[230,650,560,815],plate:[265,900,680,1120],bowl:[570,690,870,895],cup:[810,900,1075,1120]};
      const breakfastItemNames = {toast:'Toast',banana:'Banana',milk:'Milk',cereal:'Cereal',spoon:'Spoon',napkin:'Napkin',plate:'Plate',mug:'Mug',fork:'Fork',chopsticks:'Chopsticks',apple:'Apple'};
      const breakfastTargetNames = {sink:'Sink',girl:'Girl',table:'Table',plate:'Plate',bowl:'Bowl',cup:'Mug'};
      const breakfastCaptions = {'toast:plate':'トーストを おさらに おいて。','toast:girl':'トーストを たべよう。','banana:plate':'バナナを おさらに おいて。','banana:bowl':'バナナを ボウルに いれて。','banana:girl':'バナナを たべよう。','milk:cup':'ミルクを マグカップに そそいで。','milk:bowl':'ミルクを ボウルに そそいで。','milk:table':'ミルクを テーブルに おいて。','milk:girl':'ミルクを のもう。','cereal:bowl':'シリアルを ボウルに いれて。','cereal:table':'シリアルを テーブルに おいて。','cereal:girl':'シリアルを たべよう。','spoon:table':'スプーンを テーブルに おいて。','spoon:sink':'スプーンを シンクに いれて。','spoon:girl':'スプーンを もって。','napkin:table':'ナプキンを テーブルに おいて。','napkin:girl':'ナプキンで くちを ふいて。','plate:table':'おさらを テーブルに おいて。','plate:sink':'おさらを シンクに いれて。','mug:table':'マグカップを テーブルに おいて。','mug:sink':'マグカップを シンクに いれて。','mug:girl':'マグカップで のもう。','fork:table':'フォークを テーブルに おいて。','fork:sink':'フォークを シンクに いれて。','fork:girl':'フォークを もって。','chopsticks:table':'おはしを テーブルに おいて。','chopsticks:sink':'おはしを シンクに いれて。','chopsticks:girl':'おはしを もって。','apple:plate':'りんごを おさらに おいて。','apple:bowl':'りんごを ボウルに いれて。','apple:sink':'りんごを シンクで あらおう。','apple:girl':'りんごを たべよう。'};
      const livingTasks = [
        {"item":"book","target":"bookshelf","id":"living-0","caption":"ほんを ほんだなに もどして。","captions":["ほんを ほんだなに もどして。","ほんを ほんだなに いれて。","ほんを ほんだなに いれて。"],"phrases":["Put the book back on the bookshelf.","Please pick up the book and put it on the bookshelf.","Can you pick up the book and put it on the bookshelf?"]},
        {item:'book',target:'table',caption:'ほんを テーブルに おいて。',phrases:['Put the book on the table.','Please put the book on the table.','Can you put the book on the table?']},
        {item:'book',target:'mom',caption:'ほんを ママに もってきて。\nいっしょに よもう。',phrases:["Bring me the book. Let's read it together.",'Please bring me the book so we can read it together.',"Can you bring me the book? Let's read it together."]},
        {item:'remote',target:'table',caption:'リモコンを テーブルに おいて。',phrases:['Put the remote on the table.','Please put the remote on the table.','Can you put the remote on the table?']},
        {item:'remote',target:'sofa',caption:'リモコンを ソファに おいて。',phrases:['Put the remote on the sofa.','Please put the remote on the sofa.','Can you put the remote on the sofa?']},
        {item:'remote',target:'mom',caption:'テレビが みたいな。リモコンを もってきて。',phrases:['Can you get the remote for me?','Please get the remote for me.','I want to watch TV. Can you get the remote for me?']},
        {item:'blanket',target:'sofa',caption:'ブランケットを ソファに おいて。',phrases:['Put the blanket on the sofa.','Please put the blanket on the sofa.','Can you put the blanket on the sofa?']},
        {item:'blanket',target:'mom',caption:'さむいな。ブランケットを もってきて。',phrases:['Can you get the blanket for me? I’m cold.','Please get the blanket for me. I’m chilly.','I’m cold. Can you get the blanket for me?']},
        {"item":"blocks","target":"toybox","id":"living-8","caption":"つみきを おもちゃばこに いれて。","captions":["つみきを おもちゃばこに いれて。","つみきを おもちゃばこに いれて。","おかたづけの じかんだよ。つみきを おもちゃばこに いれて。"],"phrases":["Pick up the blocks and put them in the toy box.","Please pick up the blocks and put them in the toy box.","It's time to clean up. Put the blocks in the toy box."]},
        {item:'blocks',target:'table',caption:'つみきを テーブルに おいて。',phrases:['Put the blocks on the table.','Please put the blocks on the table.','Can you put the blocks on the table?']},
        {item:'blocks',target:'mom',caption:'つみきを ママに もってきて。\nいっしょに あそぼう。',phrases:["Bring me the blocks. Let's play together.",'Please bring me the blocks so we can play together.',"Can you bring me the blocks? Let's play together."]},
        {"item":"car","target":"toybox","id":"living-11","caption":"ミニカーを おもちゃばこに かたづけて。","captions":["ミニカーを おもちゃばこに かたづけて。","ミニカーを おもちゃばこに いれて。","ミニカーを おもちゃばこに いれて。"],"phrases":["Put your toy car away in the toy box.","Please pick up the toy car and put it in the toy box.","Can you pick up the toy car and put it in the toy box?"]},
        {item:'car',target:'table',caption:'ミニカーを テーブルに おいて。',phrases:['Put the toy car on the table.','Please put the toy car on the table.','Can you put the toy car on the table?']},
        {item:'car',target:'mom',caption:'ミニカーを ママに もってきて。\nいっしょに あそぼう。',phrases:["Bring me the toy car. Let's play together.",'Please bring me the toy car so we can play together.',"Can you bring me the toy car? Let's play together."]},
        {item:'cup',target:'table',caption:'コップを テーブルに おいて。',phrases:['Put the cup on the table.','Please put the cup on the table.','Can you put the cup on the table?']},
        {item:'cup',target:'mom',caption:'のどが かわいたな。コップを もってきて。',phrases:['I’m thirsty. Can you bring me the cup?','Please bring me the cup. I’m thirsty.','I’m thirsty. Can you get the cup for me?']},
        {item:'tissue',target:'table',caption:'ティッシュを テーブルに おいて。',phrases:['Put the tissue on the table.','Please put the tissue on the table.','Can you put the tissue on the table?']},
        {"item":"tissue","target":"mom","id":"living-17","caption":"ティッシュを ママに どうぞ。","captions":["ティッシュを ママに どうぞ。","ティッシュを ママに どうぞ。","ティッシュを とってくれる？ はなを かみたいの。"],"phrases":["Bring the tissue to me.","Please bring me the tissue.","Can you get me a tissue? I need to blow my nose."]},
        {"item":"tissue","target":"bin","id":"living-18","caption":"つかった ティッシュを ゴミばこに すてて。","captions":["つかった ティッシュを ゴミばこに すてて。","ティッシュを ゴミばこに いれて。","ティッシュを ゴミばこに いれて。"],"phrases":["Throw your used tissue in the trash can.","Please put the tissue in the trash can.","Can you throw the tissue away?"]},
        {item:'crayons',target:'table',caption:'クレヨンを テーブルに おいて。',phrases:['Put the crayons on the table.','Please put the crayons on the table.','Can you put the crayons on the table?']},
        {item:'crayons',target:'toybox',caption:'クレヨンを おもちゃばこに いれて。',phrases:['Pick up the crayons and put them in the toy box.','Please pick up the crayons and put them in the toy box.','Can you pick up the crayons and put them in the toy box?']},
        {"item":"doll","target":"toybox","id":"living-21","caption":"おにんぎょうを おもちゃばこに いれて。","captions":["おにんぎょうを おもちゃばこに いれて。","おにんぎょうを おもちゃばこに いれて。","あそびおわった？ おにんぎょうを おもちゃばこに いれて。"],"phrases":["Put the doll in the toy box.","Please put the doll in the toy box.","Are you done playing? Put your doll in the toy box."]},
        {"item":"doll","target":"sofa","id":"living-22","caption":"おにんぎょうを ソファに すわらせて。","captions":["おにんぎょうを ソファに すわらせて。","おにんぎょうを ソファに おいて。","おにんぎょうを ソファに おいて。"],"phrases":["Let your doll sit on the sofa.","Please put the doll on the sofa.","Can you put the doll on the sofa?"]},
        {item:'doll',target:'mom',caption:'おにんぎょうを ママに もってきて。\nいっしょに あそぼう。',phrases:['Bring me the doll so we can play together.',"Please bring me the doll. Let's play together.",'Can you bring me the doll so we can play together?']},
        {item:'cookie-wrapper',target:'bin',caption:'おかしの ふくろを すてて。',captions:['おかしの ふくろを すてて。','おかしの ふくろを ゴミばこに いれて。','おかしの ふくろを すてて。'],phrases:['Throw the snack wrapper away.','Please put the snack wrapper in the trash can.','Can you throw the snack wrapper away?']},
        {item:'cookie-wrapper',target:'table',caption:'クッキーを テーブルに おいて。',phrases:['Put the cookie on the table.','Please put the cookie on the table.','Can you put the cookie on the table?']},
        {item:'cookie-wrapper',target:'mom',caption:'ママに クッキーを もってきて。\nママは クッキーが たべたいんだ。',phrases:["I'm hungry. Can you bring me a cookie?","I'd like a cookie. Please bring me one.","Can you bring me a cookie? I'd like to eat one."]},
        {item:'cat-drawing',target:'bookshelf',caption:'えを ほんだなに おいて。',phrases:['Pick up the drawing and put it on the bookshelf.','Please pick up the drawing and put it on the bookshelf.','Can you pick up the drawing and put it on the bookshelf?']},
        {item:'cat-drawing',target:'table',caption:'えを テーブルに おいて。',phrases:['Put the drawing on the table.','Please put the drawing on the table.','Can you put the drawing on the table?']},
        {item:'cat-drawing',target:'mom',caption:'えを みせて。',phrases:['Show me your drawing.','I want to see your drawing.','Can you show me your drawing?']}
      ];
      const livingZones={bookshelf:[20,120,305,540],table:[180,870,1015,1195],mom:[805,190,1060,765],sofa:[430,365,745,760],toybox:[10,615,250,780],bin:[285,570,410,825]};
      const livingItemNames={book:'Book',remote:'Remote',blanket:'Blanket',blocks:'Blocks',car:'Toy car',cup:'Cup',tissue:'Tissue',crayons:'Crayons',doll:'Doll','cookie-wrapper':'Cookie','cat-drawing':'Drawing'};
      const livingTargetNames={bookshelf:'Bookshelf',table:'Table',mom:'Mom',sofa:'Sofa',toybox:'Toy box',bin:'Trash can'};
      const withTaskMeta=(sceneName,list,captions={})=>list.map((task,index)=>({id:`${sceneName}-${index}`,caption:task.caption || captions[`${task.item}:${task.target}`] || '',...task}));
      const bathroomTasks=withTaskMeta('bathroom',tasks);
      const breakfastTaskData=withTaskMeta('breakfast',breakfastTasks,breakfastCaptions);
      const livingTaskData=withTaskMeta('living',livingTasks);
      const bedroomTasks=[
        {"item":"pajamas","target":"boy","id":"bedroom-0","caption":"パジャマを きて。","captions":["パジャマを きて。","パジャマを きて。","もうすぐ ねる じかんだよ。パジャマを きて。"],"phrases":["Put on your pajamas.","Please put on your pajamas.","It's almost bedtime. Put on your pajamas."]},
        {item:'book',target:'night-table',caption:'ほんを ナイトテーブルに おいて。',phrases:['Put the book on the night table.','Please put the book on the night table.','Can you put the book on the night table?']},
        {item:'pillow',target:'bed',caption:'まくらを ベッドに おいて。',phrases:['Put the pillow on the bed.','Please put the pillow on the bed.','Can you put the pillow on the bed?']},
        {"item":"pillow","target":"dad","id":"bedroom-3","caption":"パパに まくらを もっていこう。","captions":["パパに まくらを もっていこう。","パパに まくらを もっていこう。","まくらを もってきて。ふわふわに してあげるよ。"],"phrases":["Bring the pillow to Dad.","Please bring the pillow to Dad.","Bring me your pillow. I'll fluff it up for you."]},
        {item:'socks',target:'boy',caption:'くつしたを はいて。',phrases:['Put on your socks.','Please put on your socks.','Can you put on your socks?']},
        {item:'alarm-clock',target:'night-table',caption:'めざましどけいを ナイトテーブルに おいて。',phrases:['Put the alarm clock on the night table.','Please put the alarm clock on the night table.','Can you put the alarm clock on the night table?']},
        {"item":"alarm-clock","target":"dad","id":"bedroom-6","caption":"パパに めざましどけいを もっていこう。","captions":["パパに めざましどけいを もっていこう。","パパに めざましどけいを もっていこう。","めざましどけいを もってきて。あしたは なんじに おきたい？"],"phrases":["Bring the alarm clock to Dad.","Please bring the alarm clock to Dad.","Bring me the alarm clock. What time do you want to get up tomorrow?"]},
        {item:'nightcap',target:'basket',caption:'ナイトキャップを せんたくかごに いれて。',phrases:['Put the nightcap in the laundry basket.','Please put the nightcap in the laundry basket.','Can you put the nightcap in the laundry basket?']},
        {"item":"blanket","target":"dad","id":"bedroom-8","caption":"パパに もうふを もっていこう。","captions":["パパに もうふを もっていこう。","パパに もうふを もっていこう。","もうふを もってきて。かけてあげるよ。"],"phrases":["Bring the blanket to Dad.","Please bring the blanket to Dad.","Bring me your blanket. I'll tuck you in."]},
        {item:'stuffed-toy',target:'night-table',caption:'ぬいぐるみを ナイトテーブルに おいて。',phrases:['Put the stuffed toy on the night table.','Please put the stuffed toy on the night table.','Can you put the stuffed toy on the night table?']},
        {item:'pajamas',target:'basket',caption:'パジャマを せんたくかごに いれて。',phrases:['Put your pajamas in the laundry basket.','Please put your pajamas in the laundry basket.','Can you put your pajamas in the laundry basket?']},
        {"item":"pajamas","target":"drawer","id":"bedroom-11","caption":"パジャマを たたんで ひきだしに しまって。","captions":["パジャマを たたんで ひきだしに しまって。","パジャマを ひきだしに しまって。","パジャマを ひきだしに しまって。"],"phrases":["Fold your pajamas and put them in the drawer.","Please put your pajamas in the drawer.","Can you put your pajamas in the drawer?"]},
        {item:'socks',target:'basket',caption:'くつしたを せんたくかごに いれて。',phrases:['Put your socks in the laundry basket.','Please put your socks in the laundry basket.','Can you put your socks in the laundry basket?']},
        {item:'socks',target:'drawer',caption:'くつしたを ひきだしに しまって。',phrases:['Put your socks in the drawer.','Please put your socks in the drawer.','Can you put your socks in the drawer?']},
        {item:'book',target:'bookshelf',caption:'ほんを ほんだなに おいて。',phrases:['Put the book on the bookshelf.','Please put the book on the bookshelf.','Can you put the book on the bookshelf?']},
        {"item":"book","target":"dad","id":"bedroom-15","caption":"ほんを もってきて。よんであげるよ。","captions":["ほんを もってきて。よんであげるよ。","ほんを もってきてくれる？ おはなしを よんであげるよ。","いっしょに ほんを よもう。ほんを もってきて。"],"phrases":["Bring me the book. I'll read it to you.","Can you bring me the book? I'll read you a story.","Let's read a book together. Bring me the book."]},
        {item:'pillow',target:'boy',caption:'まくらを もって。',phrases:['Hold your pillow.','Please hold your pillow.','Can you hold your pillow, please?']},
        {"item":"blanket","target":"bed","id":"bedroom-17","caption":"もうふを ベッドに ひろげて。","captions":["もうふを ベッドに ひろげて。","もうふを ベッドに おいて。","もうふを ベッドに おいて。"],"phrases":["Spread the blanket out on the bed.","Please put the blanket on the bed.","Can you put the blanket on the bed?"]},
        {"item":"stuffed-toy","target":"bed","id":"bedroom-18","caption":"ぬいぐるみを ベッドに おいて。","captions":["ぬいぐるみを ベッドに おいて。","ぬいぐるみを ベッドに おいて。","ぬいぐるみを ベッドに おいて。こんやは いっしょに ねられるよ。"],"phrases":["Put the stuffed toy on the bed.","Please put the stuffed toy on the bed.","Put your stuffed toy on the bed. It can sleep with you tonight."]},
        {item:'nightcap',target:'drawer',caption:'ナイトキャップを ひきだしに しまって。',phrases:['Put the nightcap in the drawer.','Please put the nightcap in the drawer.','Can you put the nightcap in the drawer?']},
        {item:'nightcap',target:'boy',caption:'ナイトキャップを かぶってね。',phrases:['Put on your nightcap.','Please put on your nightcap.','Can you put on your nightcap?']}
      ];
      const bedroomTaskData=withTaskMeta('bedroom',bedroomTasks), bedroomZones={bookshelf:[15,90,205,525],bed:[210,390,610,740],dad:[800,180,1070,540],drawer:[15,555,205,820],'night-table':[620,340,780,535],boy:[675,545,990,1080],basket:[60,830,310,1060]}, bedroomItemNames={pajamas:'Pajamas',book:'Book',pillow:'Pillow',socks:'Socks','alarm-clock':'Alarm clock',nightcap:'Nightcap',blanket:'Blanket','stuffed-toy':'Stuffed toy'}, bedroomTargetNames={bookshelf:'Bookshelf',bed:'Bed',dad:'Dad',drawer:'Drawer','night-table':'Night table',boy:'Boy',basket:'Laundry basket'};
      const entranceTasks=[
        {"item":"shoes","target":"girl","id":"entrance-0","caption":"くつを はいて。","captions":["くつを はいて。","もうすぐ でかけるよ。くつを はいて。","くつを はいて。"],"phrases":["Put on your shoes.","We're leaving soon. Put on your shoes.","Can you put on your shoes now?"]},
        {item:'shoes',target:'cabinet',caption:'くつを キャビネットに しまって。',phrases:['Put your shoes away in the cabinet.','Please put your shoes in the cabinet.','Can you put your shoes away in the cabinet?']},
        {item:'shoes',target:'floor',caption:'くつを ぬいで、ゆかに おいて。',phrases:['Take off your shoes and put them on the floor.','Please take off your shoes and set them on the floor.','Can you take off your shoes and put them on the floor?']},
        {"item":"rain-boots","target":"girl","id":"entrance-3","caption":"ながぐつを はいて。","captions":["ながぐつを はいて。","そとは あめだよ。ながぐつを はいて。","ながぐつを はいて。"],"phrases":["Put on your rain boots.","It's raining outside. Put on your rain boots.","Can you put on your rain boots now?"]},
        {"item":"rain-boots","target":"cabinet","id":"entrance-4","caption":"ながぐつを キャビネットに もどして。","captions":["ながぐつを キャビネットに もどして。","ながぐつを キャビネットに しまって。","ながぐつを キャビネットに しまって。"],"phrases":["Put your rain boots back in the cabinet.","Please put your rain boots in the cabinet.","Can you put your rain boots away in the cabinet?"]},
        {item:'rain-boots',target:'floor',caption:'ながぐつを ぬいで、ゆかに おいて。',phrases:['Take off your rain boots and put them on the floor.','Please take off your rain boots and set them on the floor.','Can you take off your rain boots and put them on the floor?']},
        {item:'hat',target:'girl',caption:'ぼうしを かぶって。',phrases:['Put on your hat.','Let’s get your hat on.','Can you put on your hat?']},
        {item:'hat',target:'rack',caption:'ぼうしを コートかけに かけて。',phrases:['Hang your hat on the coat rack.','Please hang your hat on the coat rack.','Can you hang your hat on the coat rack?']},
        {item:'hat',target:'bag',caption:'ぼうしを かばんに いれて。',phrases:['Put your hat in the bag.','Pack your hat in the bag.','Can you put your hat in the bag?']},
        {item:'hat',target:'cabinet',caption:'ぼうしを キャビネットに しまって。',phrases:['Put your hat away in the cabinet.','Please put your hat in the cabinet.','Can you put your hat away in the cabinet?']},
        {"item":"jacket","target":"girl","id":"entrance-10","caption":"うわぎを きて。","captions":["うわぎを きて。","うわぎを きて。","そとは さむいよ。うわぎを きて。"],"phrases":["Put on your jacket.","Let’s get your jacket on.","It's cold outside. Put on your jacket."]},
        {item:'jacket',target:'rack',caption:'うわぎを コートかけに かけて。',phrases:['Hang your jacket on the coat rack.','Please hang your jacket on the coat rack.','Can you hang your jacket on the coat rack?']},
        {"item":"jacket","target":"mom","id":"entrance-12","caption":"うわぎを ママに わたして。","captions":["うわぎを ママに わたして。","うわぎを ママに わたして。","うわぎを もってきて。きるのを てつだうよ。"],"phrases":["Bring me your jacket, please.","Can you bring me your jacket?","Bring me your jacket. I'll help you put it on."]},
        {"item":"bag","target":"girl","id":"entrance-13","caption":"リュックを せおって。","captions":["リュックを せおって。","かばんを せなかに せおって。","かばんを わすれないで。"],"phrases":["Put on your backpack.","Put your bag on your back.","Don't forget your bag."]},
        {item:'bag',target:'rack',caption:'かばんを コートかけに かけて。',phrases:['Hang your bag on the coat rack.','Please hang your bag on the coat rack.','Can you hang your bag on the coat rack?']},
        {"item":"bag","target":"mom","id":"entrance-15","caption":"かばんを ママに わたして。","captions":["かばんを ママに わたして。","かばんを ママに わたして。","かばんを もってきて。にもつを いれるのを てつだうよ。"],"phrases":["Bring me your bag, please.","Can you bring me your bag?","Bring me your bag. I'll help you pack it."]},
        {item:'umbrella',target:'mom',caption:'かさを ママに わたして。',phrases:['Bring me the umbrella, please.','Can you bring me the umbrella?','Please hand me the umbrella.']},
        {"item":"umbrella","target":"girl","id":"entrance-17","caption":"かさを もっていって。","captions":["かさを もっていって。","かさを わすれないで。","あめが ふるかもしれないよ。かさを もっていって。"],"phrases":["Take your umbrella with you.","Don't forget your umbrella.","It might rain. Take your umbrella."]},
        {item:'umbrella',target:'rack',caption:'かさを コートかけに かけて。',phrases:['Hang your umbrella on the coat rack.','Please hang your umbrella on the coat rack.','Can you hang your umbrella on the coat rack?']},
        {item:'keys',target:'mom',caption:'かぎを ママに わたして。',phrases:['Hand me the keys, please.','Can you hand me the keys?','Please give me the keys.']},
        {item:'keys',target:'cabinet',caption:'かぎを キャビネットに しまって。',phrases:['Put the keys in the cabinet.','Please put the keys away in the cabinet.','Can you put the keys in the cabinet?']},
        {item:'water-bottle',target:'girl',caption:'すいとうを もっていって。',phrases:['Take your water bottle with you.','Make sure you take your water bottle with you.','Can you take your water bottle with you?']},
        {item:'water-bottle',target:'mom',caption:'すいとうを ママに もってきて。おみずを いれるよ。',phrases:['Bring me your water bottle. I’ll fill it with water.','Please bring me your water bottle so I can fill it with water.','Can you bring me your water bottle? I’ll fill it with water.']},
        {item:'water-bottle',target:'bag',caption:'すいとうを かばんに いれて。',phrases:['Put your water bottle in the bag.','Pack your water bottle in the bag.','Can you put your water bottle in the bag?']},
        {item:'handkerchief',target:'girl',caption:'ハンカチを もっていって。',phrases:['Take your handkerchief with you.','Don’t forget your handkerchief. Take it with you.','Can you take your handkerchief with you?']},
        {item:'handkerchief',target:'mom',caption:'ハンカチを ママに わたして。',phrases:['Hand me your handkerchief, please.','Can you hand me your handkerchief?','Please give me your handkerchief.']},
        {"item":"handkerchief","target":"bag","id":"entrance-26","caption":"ハンカチを かばんに いれるのを わすれないで。","captions":["ハンカチを かばんに いれるのを わすれないで。","ハンカチを かばんに いれて。","ハンカチを かばんに いれて。"],"phrases":["Don't forget to put your handkerchief in your bag.","Please put your handkerchief in your bag.","Can you put your handkerchief in your bag?"]},
        {"id":"entrance-keys-girl","item":"keys","target":"girl","phrases":["Take your keys with you.","Don't forget your keys.","Make sure you take your keys with you."],"captions":["かぎを もっていって。","かぎを わすれないで。","かぎを かならず もっていって。"],"caption":"かぎを もっていって。"}
      ];
      const entranceTaskData=withTaskMeta('entrance',entranceTasks);
      const entranceZones={cabinet:[10,140,235,705],mom:[250,100,430,785],rack:[455,95,650,615],girl:[655,300,875,810],bag:[435,700,640,915],floor:[20,850,355,1000]};
      const entranceItemNames={shoes:'Shoes','rain-boots':'Rain boots',hat:'Hat',jacket:'Jacket',bag:'Bag',umbrella:'Umbrella',keys:'Keys','water-bottle':'Water bottle',handkerchief:'Handkerchief'};
      const entranceTargetNames={girl:'Girl',mom:'Mom',cabinet:'Cabinet',rack:'Coat rack',bag:'Bag',floor:'Floor'};
      const bathTimeTasks=[
        {"item":"towel","target":"dad","id":"bath-time-0","caption":"タオルを パパに わたして。","captions":["タオルを パパに わたして。","タオルを パパに わたして。","タオルを もってきて。からだを ふいてあげるよ。"],"phrases":["Hand Dad the towel.","Please give the towel to Dad.","Bring me the towel. I'll dry you off."]},
        {item:'towel',target:'hook',caption:'タオルを フックに かけて。',phrases:['Hang the towel on the hook.','Please hang the towel on the hook.','Can you hang the towel on the hook?']},
        {"item":"towel","target":"boy","id":"bath-time-2","caption":"タオルで からだを ふいて。","captions":["タオルで からだを ふいて。","タオルを つかって からだを ふいて。","タオルで からだを ふいてくれる？"],"phrases":["Dry yourself off with the towel.","Use your towel to dry yourself.","Can you dry yourself off with the towel?"]},
        {"item":"shampoo","target":"boy","id":"bath-time-3","caption":"シャンプーで かみを あらって。","captions":["シャンプーで かみを あらって。","シャンプーで かみを あらって。","シャンプーで かみを あらって。"],"phrases":["Wash your hair with shampoo.","Use the shampoo to wash your hair.","Can you wash your hair with the shampoo?"]},
        {"item":"shampoo","target":"dad","id":"bath-time-4","caption":"シャンプーを パパに わたして。","captions":["シャンプーを パパに わたして。","シャンプーを パパに わたして。","シャンプーを わたして。かみを あらってあげるよ。"],"phrases":["Hand Dad the shampoo.","Please give the shampoo to Dad.","Pass me the shampoo. I'll wash your hair."]},
        {item:'shampoo',target:'shelf',caption:'シャンプーを たなに おいて。',phrases:['Put the shampoo on the shelf.','Please set the shampoo on the shelf.','Can you put the shampoo on the shelf?']},
        {"item":"soap","target":"boy","id":"bath-time-6","caption":"せっけんで からだを あらって。","captions":["せっけんで からだを あらって。","せっけんを つかって からだを あらって。","せっけんで からだを あらってくれる？"],"phrases":["Wash your body with soap.","Use soap to wash your body.","Can you wash your body with soap?"]},
        {"item":"soap","target":"dad","id":"bath-time-7","caption":"せっけんを パパに わたして。","captions":["せっけんを パパに わたして。","せっけんを パパに わたして。","せっけんを わたして。からだを あらうのを てつだうよ。"],"phrases":["Hand Dad the soap.","Please give the soap to Dad.","Pass me the soap. I'll help you wash up."]},
        {item:'soap',target:'shelf',caption:'せっけんを たなに おいて。',phrases:['Put the soap on the shelf.','Please set the soap on the shelf.','Can you put the soap on the shelf?']},
        {"item":"sponge","target":"boy","id":"bath-time-9","caption":"スポンジで からだを あらって。","captions":["スポンジで からだを あらって。","スポンジを つかって からだを あらって。","スポンジで からだを あらってくれる？"],"phrases":["Wash your body with the sponge.","Use the sponge to wash your body.","Can you wash your body with the sponge?"]},
        {"item":"sponge","target":"dad","id":"bath-time-10","caption":"スポンジを パパに わたして。","captions":["スポンジを パパに わたして。","スポンジを パパに わたして。","スポンジを わたして。せなかを あらってあげるよ。"],"phrases":["Hand Dad the sponge.","Please give the sponge to Dad.","Give me the sponge. I'll wash your back."]},
        {"item":"sponge","target":"shelf","id":"bath-time-11","caption":"スポンジを たなに おいて。","captions":["スポンジを たなに おいて。","スポンジを たなに おいてね。","スポンジを たなに おいてくれる？"],"phrases":["Put the sponge on the shelf.","Please set the sponge on the shelf.","Can you put the sponge on the shelf?"]},
        {"item":"rubber-duck","target":"boy","id":"bath-time-12","caption":"アヒルのおもちゃで あそんで。","captions":["アヒルのおもちゃで あそんで。","アヒルのおもちゃで あそんでいいよ。","アヒルのおもちゃで あそぼう。"],"phrases":["Play with your rubber duck.","You can play with your rubber duck.","Let's play with your rubber duck."]},
        {"item":"rubber-duck","target":"bathtub","id":"bath-time-13","caption":"アヒルのおもちゃを バスタブに いれて。","captions":["アヒルのおもちゃを バスタブに いれて。","アヒルのおもちゃを バスタブに いれて。","アヒルのおもちゃを バスタブに うかべよう。"],"phrases":["Put the rubber duck in the bathtub.","Please put the rubber duck in the bathtub.","Let's make your rubber duck float in the bathtub."]},
        {"item":"rubber-duck","target":"shelf","id":"bath-time-14","caption":"アヒルのおもちゃを たなに おいて。","captions":["アヒルのおもちゃを たなに おいて。","アヒルのおもちゃを たなに おいてね。","アヒルのおもちゃを たなに おいてくれる？"],"phrases":["Put your rubber duck on the shelf.","Please set your rubber duck on the shelf.","Can you put your rubber duck on the shelf?"]},
        {item:'washbowl',target:'dad',caption:'せんめんきを パパに わたして。',phrases:['Hand Dad the washbowl.','Please give the washbowl to Dad.','Can you hand Dad the washbowl?']},
        {item:'washbowl',target:'bathtub',caption:'せんめんきに おふろの おゆを くんで。',phrases:['Scoop some water from the tub with the washbowl.','Use the washbowl to scoop some water from the tub.','Can you scoop some water from the tub with the washbowl?']},
        {"item":"washbowl","target":"washing","id":"bath-time-17","caption":"せんめんきを あらいばに おいて。","captions":["せんめんきを あらいばに おいて。","せんめんきを あらいばに おいてね。","せんめんきを あらいばに おいてくれる？"],"phrases":["Put the washbowl on the bathroom floor.","Please set the washbowl on the bathroom floor.","Can you put the washbowl on the bathroom floor?"]},
        {"item":"shower","target":"boy","id":"bath-time-18","caption":"シャワーヘッドを とって。","captions":["シャワーヘッドを とって。","シャワーヘッドを とってね。","シャワーヘッドを とってくれる？"],"phrases":["Take the shower head.","Please take the shower head.","Can you take the shower head?"]},
        {"item":"shower","target":"dad","id":"bath-time-19","caption":"シャワーヘッドを パパに わたして。","captions":["シャワーヘッドを パパに わたして。","シャワーヘッドを パパに わたして。","シャワーヘッドを わたして。かみを すすいであげるよ。"],"phrases":["Hand Dad the shower head.","Please give the shower head to Dad.","Pass me the shower head. I'll rinse your hair."]},
        {"id":"bath-time-shower-washing","item":"shower","target":"washing","phrases":["Put the shower head on the bathroom floor.","Please put the shower head on the bathroom floor.","Can you put the shower head on the bathroom floor?"],"captions":["シャワーヘッドを あらいばに おいて。","シャワーヘッドを あらいばに おいてね。","シャワーヘッドを あらいばに おいてくれる？"],"caption":"シャワーヘッドを あらいばに おいて。"}
      ];
      const bathTimeTaskData=withTaskMeta('bath-time',bathTimeTasks);
      const bathTimeZones={boy:[165,315,370,535],dad:[475,185,845,735],bathtub:[75,580,450,900],shelf:[145,35,515,165],hook:[690,10,900,185],washing:[637,770,895,1007]};
      const bathTimeItemNames={towel:'Towel',shampoo:'Shampoo',soap:'Soap',sponge:'Sponge','rubber-duck':'Rubber duck',washbowl:'Washbowl',shower:'Shower'};
      const bathTimeTargetNames={boy:'Boy',dad:'Dad',bathtub:'Bathtub',shelf:'Shelf',hook:'Hook',washing:'Bathroom floor'};
      const listenContent=Object.freeze({bathroom:{tasks:bathroomTasks,zones,itemNames,targetNames},breakfast:{tasks:breakfastTaskData,zones:breakfastZones,itemNames:breakfastItemNames,targetNames:breakfastTargetNames},living:{tasks:livingTaskData,zones:livingZones,itemNames:livingItemNames,targetNames:livingTargetNames},bedroom:{tasks:bedroomTaskData,zones:bedroomZones,itemNames:bedroomItemNames,targetNames:bedroomTargetNames},entrance:{tasks:entranceTaskData,zones:entranceZones,itemNames:entranceItemNames,targetNames:entranceTargetNames},'bath-time':{tasks:bathTimeTaskData,zones:bathTimeZones,itemNames:bathTimeItemNames,targetNames:bathTimeTargetNames}});
      const breakfastScene = document.querySelector('#breakfast-scene'), breakfastSpeaker = document.querySelector('#breakfast-speaker'), breakfastToast = document.querySelector('#breakfast-toast'), breakfastFinish = document.querySelector('#breakfast-finish'), breakfastCaptionEnglish = document.querySelector('#breakfast-caption-english'), breakfastCaptionKana = document.querySelector('#breakfast-caption-kana');
      let breakfastCurrent, breakfastPhrase, breakfastDrag, breakfastStarted = false, breakfastQueue = [];
      const livingScene=document.querySelector('#living-scene'), livingSpeaker=document.querySelector('#living-speaker'), livingToast=document.querySelector('#living-toast'), livingFinish=document.querySelector('#living-finish'), livingCaptionEnglish=document.querySelector('#living-caption-english'), livingCaptionKana=document.querySelector('#living-caption-kana');
      let livingCurrent, livingPhrase, livingDrag, livingQueue=[];
      let bathTimeCurrent=null, bathTimePhrase='', bathTimeDrag=null, bathTimeQueue=[], bathTimeAdvanceTimer=null;
      const traySlotCount=6;
      const traySideInset=12;
      function traySlotPosition(slot) { return `${(traySideInset + (slot/(traySlotCount-1))*(100-traySideInset*2)).toFixed(4)}%`; }
      function toSvgPoint(sceneElement,event) {
        const svg=sceneElement.querySelector('svg'), matrix=svg?.getScreenCTM();
        if(!matrix) return [NaN,NaN];
        const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
        return [point.x,point.y];
      }
      function centerVisibleArtwork(image) {
        const measure=()=>{
          if(!image.naturalWidth || !image.naturalHeight) return;
          try {
            const sourceWidth=image.naturalWidth, sourceHeight=image.naturalHeight, maxSide=160;
            const scale=Math.min(1,maxSide/Math.max(sourceWidth,sourceHeight));
            const width=Math.max(1,Math.round(sourceWidth*scale)), height=Math.max(1,Math.round(sourceHeight*scale));
            const canvas=document.createElement('canvas'); canvas.width=width; canvas.height=height;
            const context=canvas.getContext('2d',{willReadFrequently:true}); context.drawImage(image,0,0,width,height);
            const pixels=context.getImageData(0,0,width,height).data;
            let minX=width, maxX=-1;
            for(let y=0;y<height;y++) for(let x=0;x<width;x++) if(pixels[(y*width+x)*4+3]>10) { minX=Math.min(minX,x); maxX=Math.max(maxX,x); }
            if(maxX<minX) return;
            const renderedWidth=58*sourceWidth/Math.max(sourceWidth,sourceHeight);
            const visibleCenter=(((minX+maxX+1)/(2*width))-.5)*renderedWidth;
            image.style.setProperty('--art-center-x',`${(-visibleCenter).toFixed(2)}px`);
          } catch(_) {}
        };
        if(image.complete) requestAnimationFrame(measure); else image.addEventListener('load',measure,{once:true});
      }
      document.querySelectorAll('.breakfast-item-art').forEach(centerVisibleArtwork);
      const choose = a => a[Math.floor(Math.random()*a.length)];
      const masteryStorageKey='ouchieigo-listen-mastery-v1', confusionStorageKey='ouchieigo-listen-confusions-v1';
      const masteryRecord=createLearningRecord({key:masteryStorageKey});
      const confusionRecord=createLearningRecord({key:confusionStorageKey});
      const mastery=masteryRecord.value,confusions=confusionRecord.value;
      const recentTaskIds={bathroom:[],breakfast:[],living:[],bedroom:[],entrance:[],'bath-time':[]}, consecutiveMistakes={bathroom:0,breakfast:0,living:0,bedroom:0,entrance:0,'bath-time':0};
      function clearRecentTasks(sceneName) { recentTaskIds[sceneName]=[]; consecutiveMistakes[sceneName]=0; }
      function taskHasConfusion(task) { const taskWords=new Set([task.item,task.target,wordTargetAlias[task.target] || task.target]); return Object.values(confusions).some(entry=>[entry.selectedItem,entry.droppedTarget,entry.expectedItem,entry.expectedTarget].some(word=>taskWords.has(word))); }
      function taskWeight(task) { const solved=Number(mastery[task.id] || 0); let weight=solved===0 ? 3 : solved<=2 ? 1.5 : .3; if(taskHasConfusion(task)) weight*=2; return Math.max(.1,weight); }
      function chooseWeightedTask(candidates) { if(!candidates.length) return null; const total=candidates.reduce((sum,task)=>sum+taskWeight(task),0); let cursor=Math.random()*total; for(const task of candidates) { cursor-=taskWeight(task); if(cursor<=0) return task; } return candidates[candidates.length-1]; }
      function chooseFreshTask(sceneName,candidates) { if(!candidates.length) return null; const history=recentTaskIds[sceneName] || []; let eligible=candidates; for(const excluded of [3,2,1,0]) { const recent=new Set(history.slice(-excluded)); const filtered=excluded ? candidates.filter(task=>!recent.has(task.id)) : candidates; if(filtered.length) { eligible=filtered; break; } } const task=choose(eligible); if(task) { history.push(task.id); if(history.length>3) history.splice(0,history.length-3); recentTaskIds[sceneName]=history; consecutiveMistakes[sceneName]=0; } return task; }
      function chooseTaskPhrase(task) { const variants=task.phrases, variantIndex=Math.floor(Math.random()*variants.length), noun=task.randomNouns ? choose(task.randomNouns) : null, baseCaption=task.captions?.[variantIndex] || task.caption; task.activeNoun=noun; task.activeCaption=noun ? baseCaption.replaceAll('{nounJp}',noun.jp) : baseCaption; return variants[variantIndex].replaceAll('{noun}',noun?.en || ''); }
      function recordTaskSuccess(task) { if(!task) return; return masteryRecord.update(value=>{value[task.id]=Math.min(99,Number(value[task.id] || 0)+1);}); }
      const wordTargetAlias={organizer:'tray',rack:'rack',basket:'basket',sink:'sink',boy:'boy',girl:'girl',table:'table',plate:'plate',bowl:'bowl',cup:'mug'};
      function targetAtPoint(point,zoneMap) { return Object.entries(zoneMap).find(([,zone])=>inside(point,zone))?.[0] || ''; }
      const targetHintTimers=new WeakMap();
      function configureTargetHints(sceneElement,zoneMap) {
        const svg=sceneElement.querySelector('svg'), namespace='http://www.w3.org/2000/svg';
        const targetClass=sceneElement===scene ? 'target' : sceneElement===breakfastScene ? 'breakfast-target' : 'living-target';
        svg.querySelectorAll('g.target, g.breakfast-target, g.living-target').forEach(group=>group.remove());
        Object.entries(zoneMap).forEach(([target,[left,top,right,bottom]],index)=>{
          const group=document.createElementNS(namespace,'g'), rect=document.createElementNS(namespace,'rect');
          const circle=document.createElementNS(namespace,'circle'), label=document.createElementNS(namespace,'text');
          const labelX=right-32, labelY=top+32;
          group.classList.add(targetClass); group.dataset.target=target;
          for(const [key,value] of Object.entries({x:left,y:top,width:right-left,height:bottom-top})) rect.setAttribute(key,value);
          circle.setAttribute('cx',labelX); circle.setAttribute('cy',labelY); circle.setAttribute('r',targetClass==='target' ? 29 : 27);
          label.setAttribute('x',labelX); label.setAttribute('y',labelY); label.textContent=String(index+1);
          group.append(rect,circle,label); svg.append(group);
        });
      }
      function showTargetHint(sceneElement,target) { const group=sceneElement.querySelector(`svg > g[data-target="${target}"]`); if(!group) return; clearTimeout(targetHintTimers.get(group)); group.classList.add('target-hint'); targetHintTimers.set(group,setTimeout(()=>group.classList.remove('target-hint'),1000)); }
      function resetMistakes(sceneName) { consecutiveMistakes[sceneName]=0; }
      function handleSceneMistake(sceneName,sceneElement,target,targetNames,replay) { const mistakes=(consecutiveMistakes[sceneName] || 0)+1; consecutiveMistakes[sceneName]=mistakes; wrongSound(); showTargetHint(sceneElement,target); if(mistakes>=2) { setTimeout(()=>speakName(targetNames[target],sceneName),160); setTimeout(()=>replay(true),900); } else setTimeout(()=>replay(true),500); }
      function recordConfusion(sceneName,task,selectedItem,droppedTarget) { if(!task || !droppedTarget) return; const selectedWord=selectedItem, droppedWord=wordTargetAlias[droppedTarget] || droppedTarget, expectedItem=task.item, expectedTarget=wordTargetAlias[task.target] || task.target; const key=[sceneName,selectedWord,droppedWord,expectedItem,expectedTarget].join('|'); return confusionRecord.update(value=>{value[key]={scene:sceneName,selectedItem:selectedWord,droppedTarget:droppedWord,expectedItem,expectedTarget,count:Math.min(99,Number(value[key]?.count || 0)+1)};}); }
      function reviewWordIds() { const totals={}; Object.values(confusions).forEach(entry=>{ const weight=Number(entry.count || 0); [entry.selectedItem,entry.droppedTarget,entry.expectedItem,entry.expectedTarget].forEach(word=>{ if(word) totals[word]=(totals[word] || 0)+weight; }); }); return Object.entries(totals).sort((a,b)=>b[1]-a[1]).map(([word])=>word); }
      function validateListenContent() { const problems=[]; Object.entries(listenContent).forEach(([sceneName,content])=>{ const ids=new Set(); content.tasks.forEach(task=>{ if(ids.has(task.id)) problems.push(`${sceneName}: duplicate id ${task.id}`); ids.add(task.id); if(!content.itemNames[task.item]) problems.push(`${sceneName}: missing item ${task.item}`); if(!content.targetNames[task.target] || !content.zones[task.target]) problems.push(`${sceneName}: missing target ${task.target}`); if(!task.caption) problems.push(`${sceneName}: missing Japanese caption for ${task.id}`); if(!Array.isArray(task.phrases) || task.phrases.length!==3 || task.phrases.some(phrase=>!phrase.trim())) problems.push(`${sceneName}: invalid phrases for ${task.id}`); }); }); if(problems.length) console.warn('オウチエイゴ content check',problems); else console.info('オウチエイゴ content check: OK'); return problems; }
      validateListenContent();
      function allFinished() { return [...document.querySelectorAll('.item')].every(el => el.classList.contains('done')); }
      function updateBreakfastCaption() { breakfastCaptionEnglish.textContent=breakfastPhrase || ''; breakfastCaptionKana.textContent=breakfastCurrent?.activeCaption || breakfastCurrent?.caption || ''; }
      function selectTask() { selectListenSceneTask(listenScenes.bathroom); }
      function updateCaption() { captionEnglish.textContent=currentPhrase || ''; captionKana.textContent=current?.activeCaption || current?.caption || ''; }
      const IS_SAFARI=/^((?!chrome|android|crios|fxios|edg).)*safari/i.test(navigator.userAgent);
      const listenStarted={bathroom:false,breakfast:false,living:false,bedroom:false,entrance:false,'bath-time':false}, speechEvents=[], recoveryEvents=[];
      function isListenSceneVisible(descriptor) { const screen=descriptor?.scene.closest('main'); return Boolean(screen && !screen.hidden && getComputedStyle(screen).display!=='none'); }
      function isSpeechSceneVisible(name) { if(name==='shopping') return Boolean(shoppingSession && !shoppingScreen.hidden && getComputedStyle(shoppingScreen).display!=='none'); return Boolean(listenStarted[name] && isListenSceneVisible(listenScenes[name])); }
      let speechStartTimer=null, speechWatchTimer=null, instructionSpeechActive=false, lastSpokenName='', lastSpokenNameAt=0;
      function logSpeech() {}
      function logGameRecovery(sceneName,reason,details={}) { const entry={scene:sceneName,reason,...details}; recoveryEvents.push(entry); console.warn('[game recovery]',entry);  }
      function getEnglishVoices() { return !true ? [] : (speechSynthesis.getVoices() || []).filter(v=>(v.lang || '').toLowerCase().startsWith('en')); }
      function speechVoiceSummary() { return getEnglishVoices().map(v=>({name:v.name,lang:v.lang,localService:v.localService,default:v.default})); }
      function primeSpeech() { if (!true) return; const count=getEnglishVoices().length; logSpeech('primeSpeech',{englishVoices:count,safari:IS_SAFARI}); if(IS_SAFARI) speechSynthesis.resume(); }
      function unlockAudio() { const Audio=window.AudioContext || window.webkitAudioContext; let ready; if (Audio) { if (!audioContext || audioContext.state==='closed') audioContext=new Audio(); if (audioContext.state!=='running') ready=audioContext.resume().catch(error=>{ console.warn('Sound effects unavailable:',error); }); } primeSpeech(); return ready; }
      function tone(context, frequency, start, length, type='sine') { const oscillator=context.createOscillator(), gain=context.createGain(); oscillator.type=type; oscillator.frequency.setValueAtTime(frequency, start); gain.gain.setValueAtTime(.0001, start); gain.gain.exponentialRampToValueAtTime(.13, start+.015); gain.gain.exponentialRampToValueAtTime(.0001, start+length); oscillator.connect(gain).connect(context.destination); oscillator.start(start); oscillator.stop(start+length+.02); }
      function playEffect(notes) { const ready=unlockAudio(), context=audioContext, requestedAt=performance.now(); if (!context) return; const fire=()=>{ if(context!==audioContext || context.state!=='running' || performance.now()-requestedAt>1500) return; const start=context.currentTime+.02; notes.forEach(([frequency,offset,length])=>tone(context,frequency,start+offset,length,'triangle')); }; if(context.state==='running') fire(); else ready?.then(fire); }
      function correctSound() { playEffect([[659,0,.16],[880,.14,.28]]); }
      function wrongSound() { playEffect([[392,0,.12],[330,.16,.18]]); }
      function finishSound() { playEffect([523,659,784,1047].map((frequency,index)=>[frequency,index*.14,.34])); }
      function sceneSelectSound() { playEffect([[523,0,.12],[784,.11,.22]]); }
      function voice() { return selectEnglishVoice(getEnglishVoices()); }
      function isCurrentUtterance(u) { return activeUtterance===u; }
      function onVoicesChanged() { const ready=getEnglishVoices().length>0; voicesReady=ready; logSpeech('voiceschanged',{englishVoices:getEnglishVoices().length,ready,voices:speechVoiceSummary()}); }
      function trackSpeech(u, selectedVoice) { if(u._speechTracking) return; u._speechTracking=true; u.addEventListener('start',()=>{ u._started=true; if(u._instructionSpeech && activeUtterance===u) instructionSpeechActive=true; logSpeech('onstart',u.text,{scene:u._listenScene || null,voice:selectedVoice?.name || '(default)',lang:selectedVoice?.lang || u.lang,local:selectedVoice?.localService}); }); const terminal=(event)=>{ if(activeUtterance===u && speechWatchTimer) clearTimeout(speechWatchTimer); if(u._instructionSpeech && activeUtterance===u) instructionSpeechActive=false; logSpeech(event.type==='error' ? 'onerror' : 'onend',event.type==='error' ? (event.error || 'unknown') : u.text,event.type==='error' ? u.text : undefined); }; u.addEventListener('end',terminal); u.addEventListener('error',terminal); }
      function instructionIsPlaying() { const engine=speechSynthesis; return instructionSpeechActive || Boolean(activeUtterance?._instructionSpeech && engine && (engine.speaking || engine.pending)); }
      function stopSpeech() { if(speechStartTimer) clearTimeout(speechStartTimer); if(speechWatchTimer) clearTimeout(speechWatchTimer); activeUtterance=null; instructionSpeechActive=false; if(true) speechSynthesis.cancel(); }
      const rawPlaySpeech=createSpeechPlayback({state:{get activeUtterance(){return activeUtterance},set activeUtterance(v){activeUtterance=v},get speechStartTimer(){return speechStartTimer},set speechStartTimer(v){speechStartTimer=v},get speechWatchTimer(){return speechWatchTimer},set speechWatchTimer(v){speechWatchTimer=v},get instructionSpeechActive(){return instructionSpeechActive},set instructionSpeechActive(v){instructionSpeechActive=v}},voice,trackSpeech,logSpeech,speechEvents,isSpeechSceneVisible,IS_SAFARI});
      function fitWordInfoText() {
        const caption=wordBoard.querySelector('.word-caption'), captionContent=caption.querySelector('.word-caption-content');
        if(caption.clientWidth) {
          captionContent.style.transform='scale(1)';
          const style=getComputedStyle(caption), innerWidth=caption.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)-4;
          captionContent.style.transform=`scale(${Math.min(1,Math.max(1,innerWidth)/Math.max(1,captionContent.offsetWidth))})`;
        }
        const combo=wordBoard.querySelector('.word-combo'), comboContent=combo.querySelector('.word-combo-content');
        if(!combo.clientWidth) return;
        const comboLabel=combo.querySelector('.word-combo-label');
        comboContent.style.transform='scale(1)';
        wordComboCount.style.fontSize='30px';
        const available=Math.max(1,combo.clientWidth-4), numberWidth=Math.max(1,wordComboCount.offsetWidth);
        const numberSpace=Math.max(1,available-comboLabel.offsetWidth-3);
        wordComboCount.style.fontSize=`${Math.min(30,30*numberSpace/(numberWidth*1.18))}px`;
        const animatedWidth=comboContent.offsetWidth+wordComboCount.offsetWidth*.18;
        comboContent.style.transform=`scale(${Math.min(1,available/Math.max(1,animatedWidth))})`;
      }
      window.addEventListener('resize',fitWordInfoText);
      document.fonts?.ready.then(fitWordInfoText);
      function updateWordCaption() { wordCaptionEnglish.textContent=wordCurrent ? wordNames[wordCurrent.dataset.word] : ''; wordCaptionJapanese.textContent=wordCurrent ? wordJapanese[wordCurrent.dataset.word] : ''; fitWordInfoText(); }
      let openingWord=null, wordAdvanceTimer, wordRetryTimer;
      function cancelOpeningWord() {
        if(!openingWord) return;
        cancelAnimationFrame(openingWord.frame);
        clearTimeout(openingWord.timer);
        openingWord=null;
      }
      function cancelWordRetry() {
        clearTimeout(wordRetryTimer);
        cancelOpeningWord();
      }
      function clearWordTimers() {
        clearTimeout(wordAdvanceTimer);
        cancelWordRetry();
      }
      function scheduleOpeningWord(cards) {
        const first=wordCurrent;
        if(!first || document.hidden) return;
        const job=openingWord={};
        const valid=()=>openingWord===job && !document.hidden && !wordScreen.hidden &&
          wordCurrent===first && !first.classList.contains('matched');
        prepare(wordNames[first.dataset.word]);
        const images=new Set();
        const sprites=new Set();
        for(const card of cards) {
          if(card!==first) prepare(wordNames[card.dataset.word]);
          const img=card.querySelector('img');
          if(img) images.add(img);
          const sprite=card.querySelector('.word-sprite');
          if(sprite) sprites.add(getComputedStyle(sprite).backgroundImage);
        }
        for(const css of sprites) {
          const url=css.match(/^url\(["']?(.*?)["']?\)$/);
          if(url) {
            const img=new Image();
            img.src=url[1];
            images.add(img);
          }
        }
        // Give the visible cards a paint opportunity before starting the one-second delay.
        Promise.allSettled([...images].map(img=>img.decode())).then(()=>{
          if(!valid()) return;
          job.frame=requestAnimationFrame(()=>{
            if(!valid()) return;
            job.frame=requestAnimationFrame(()=>{
              if(!valid()) return;
              job.timer=setTimeout(()=>{
                if(!valid()) return;
                openingWord=null;
                speakWord();
              },1000);
            });
          });
        });
      }
      document.addEventListener('visibilitychange',()=>{if(document.hidden) cancelWordRetry();});
      window.addEventListener('pagehide',cancelWordRetry);
      function selectWord() { const available=[...document.querySelectorAll('.word-card:not(.matched):not(.queued)')]; wordCurrent=available.length ? choose(available) : null; coinBridge.issue("word-match",wordCurrent?.dataset.word); updateWordCaption(); }
      function playSpeech(u){
        if(document.hidden){u.onerror?.(new Event('error'));return;}
        u._audioRole=u._listenScene?({'bathroom':'father','bedroom':'father','bath-time':'father'}[u._listenScene]??'mother'):u._thinkSequential?(u.text==="Let's play!"?'mother':'boy'):!actionScreen.hidden?'father':'mother';rawPlaySpeech(u);}
      function speakWord(repeat=false) { if(wordScreen.hidden || !wordCurrent || !true) return; const u=new SpeechSynthesisUtterance(wordNames[wordCurrent.dataset.word]), v=voice(); u.lang=v?.lang || 'en-US'; u.rate=speechRate; u.pitch=1; if(v) u.voice=v; u.onstart=()=>{ if(!isCurrentUtterance(u))return; wordSpeaker.setAttribute('aria-pressed','true');
        for(const card of wordBoard.querySelectorAll('.word-card:not(.matched):not(.queued)'))
          prepare(wordNames[card.dataset.word]); }; u.onend=u.onerror=()=>{ if(isCurrentUtterance(u)) wordSpeaker.setAttribute('aria-pressed','false'); }; playSpeech(u); }
      function clearWordComboAnimation() { clearTimeout(wordComboTimer); wordComboTimer=0; wordComboCount.classList.remove('bump'); }
      function updateWordCombo() { wordComboCount.textContent=String(wordCombo); fitWordInfoText(); }
      function advanceWordCombo() { wordCombo++; updateWordCombo(); clearWordComboAnimation(); void wordComboCount.offsetWidth; wordComboCount.classList.add('bump'); wordComboTimer=setTimeout(clearWordComboAnimation,400); }
      function resetWordCombo() { wordCombo=0; updateWordCombo(); clearWordComboAnimation(); }
      function wordWrongFeedback() { coinBridge.wrong("word-match"); resetWordCombo(); wrongSound(); wordRetryTimer=setTimeout(()=>speakWord(true),500); }
      function chooseWordCards(cards) { const selected=[]; for(const card of cards) { if(selected.length===12) break; const word=card.dataset.word; if((word==='bread' && selected.some(entry=>entry.dataset.word==='toast')) || (word==='toast' && selected.some(entry=>entry.dataset.word==='bread'))) continue; selected.push(card); } return new Set(selected); }
      function resetWord(shouldSpeak=true) { clearWordTimers(); coinBridge.beginRound("word-match"); stopSpeech(); clearWordComboAnimation(); wordFinish.classList.remove('show'); const cards=[...document.querySelectorAll('.word-card')].sort(()=>Math.random()-.5), selected=chooseWordCards(cards); cards.forEach(card=>{ card.classList.remove('matched'); card.classList.toggle('queued',!selected.has(card)); wordBoard.append(card); }); selectWord(); if(shouldSpeak)scheduleOpeningWord(selected);
         }
      function finishWord() { clearWordTimers(); coinBridge.roundEnd("word-match"); wordCurrent=null; updateWordCaption(); wordFinish.classList.add('show'); finishSound(); }
      function openWord() {
        enterScene('match');
        for(const text of Object.values(actionPhrases))prepare(text,'father');
         homeScreen.hidden=true; matchModeScreen.hidden=false; unlockAudio(); sceneSelectSound(); }
      function openItemMatch() { enterScene('words'); cancelActionLoading(); coinBridge.start("word-match"); matchModeScreen.hidden=true; wordScreen.hidden=false; unlockAudio(); sceneSelectSound(); resetWord(); }
      let actionCurrent='put';
      let actionAdvanceTimer=null, actionWrongTimer=null;
      const actionBoard=document.querySelector('#action-screen .action-board');
      const actionCards=[...actionBoard.querySelectorAll('.action-card')];
      const actionPhrases={put:'Put it down.',get:'Get it.',throw:'Throw it away.','put-on':'Put it on.','take-off':'Take it off.',open:'Open it.',close:'Close it.','pick-up':'Pick it up.','turn-on':'Turn it on.','turn-off':'Turn it off.','take-out':'Take it out.','put-away':'Put it away.',push:'Push it.',pull:'Pull it.',give:'Give it to me.',eat:'Eat it.'};
      const actionJapanese={put:['したにおく','したにおく'],get:['とる','とる'],throw:['すてる','すてる'],'put-on':['みにつける','みにつける'],'take-off':['ぬぐ','ぬぐ'],open:['あける','あける'],close:['しめる','しめる'],'pick-up':['ひろう','ひろう'],'turn-on':['つける','つける'],'turn-off':['けす','けす'],'take-out':['とりだす','とりだす'],'put-away':['かたづける','かたづける'],push:['おす','おす'],pull:['ひっぱる','ひっぱる'],give:['わたす','わたす'],eat:['たべる','たべる']};
      const actionConflicts=[['pull','open'],['get','pick-up'],['get','take-out'],['pick-up','take-out'],['put-away','put']];
      const actionHintButton=document.querySelector('#action-hint');
      let actionHintStep=0;
      function setActionHintStep(step) {
        actionHintStep=step;
        actionScreen.dataset.actionHintStep=String(step);
        actionHintButton.setAttribute('aria-pressed',String(step!==0));
        actionHintButton.setAttribute('aria-label',['英語を表示','日本語も表示','文字を消す'][step]);
      }
      for(const card of actionCards) {
        const action=card.dataset.action;
        const gender=(card.querySelector('img').getAttribute('src')||card.querySelector('img').dataset.actionSrc).includes('-girl-') ? 1 : 0;
        const labels=document.createElement('span'); labels.className='action-labels';
        const english=document.createElement('span'); english.className='action-label-en'; english.textContent=actionPhrases[action];
        const japanese=document.createElement('span'); japanese.className='action-label-ja'; japanese.textContent=actionJapanese[action][gender];
        labels.append(english,japanese); card.append(labels);
      }
      setActionHintStep(0);
      let actionOpening=false, actionLoadVersion=0;
      const actionImageReady=new WeakMap(), actionPendingImages=new Set();
      const actionLoading=document.createElement('div');
      actionLoading.className='action-loading';actionLoading.hidden=true;actionLoading.setAttribute('role','status');
      const actionLoadingText=document.createElement('span'),actionRetry=document.createElement('button');
      actionRetry.type='button';actionRetry.textContent='もういちど';actionRetry.hidden=true;
      actionLoading.append(actionLoadingText,actionRetry);actionScreen.append(actionLoading);
      function setActionLoading(busy) {
        actionOpening=busy;actionBoard.inert=busy;
        actionScreen.setAttribute('aria-busy',String(busy));
        actionBoard.setAttribute('aria-busy',String(busy));
        for(const id of ['open-action-match','action-play-again','action-hint','action-speaker']) {
          const control=document.getElementById(id);control.disabled=busy;
          if(busy)control.setAttribute('aria-busy','true');else control.removeAttribute('aria-busy');
        }
      }
      function cancelActionLoading() {
        actionLoadVersion++;
        for(const image of actionPendingImages) { actionImageReady.delete(image);image.removeAttribute('src'); }
        actionPendingImages.clear();setActionLoading(false);actionLoading.hidden=true;
      }
      function loadActionImage(image) {
        if(actionImageReady.has(image))return actionImageReady.get(image);
        image.src=image.dataset.actionSrc;actionPendingImages.add(image);
        const ready=image.decode().then(()=>{if(actionImageReady.get(image)===ready)actionPendingImages.delete(image);},error=>{
          if(actionImageReady.get(image)===ready){actionImageReady.delete(image);actionPendingImages.delete(image);}
          throw error;
        });
        actionImageReady.set(image,ready);return ready;
      }
      async function startActionRound({opening=false,clearHint=true}={}) {
        if(actionOpening)return;
        const version=++actionLoadVersion;setActionLoading(true);actionCurrent=null;
        actionLoadingText.textContent='えを じゅんび中…';actionRetry.hidden=true;actionLoading.hidden=opening;
        // Keep exactly the existing four-card selection and shuffle, before choosing the spoken question.
        prepareActionCards({clearHint,beginRound:false});
        try {
          const images=[...actionScreen.querySelectorAll('.screen-header img[data-action-src]'),
            ...actionCards.filter(card=>!card.classList.contains('queued')).map(card=>card.querySelector('img'))];
          await Promise.all(images.map(loadActionImage));
          if(version!==actionLoadVersion)return;
          if(opening&&matchModeScreen.hidden)return;
          coinBridge.start('action-match');coinBridge.beginRound('action-match');
          if(opening){matchModeScreen.hidden=true;actionScreen.hidden=false;}
          actionLoading.hidden=true;setActionLoading(false);selectAction();
        } catch(error) {
          if(version!==actionLoadVersion)return;
          // Only prepared cards become interactive. Retry creates no reward and retains native images.
          if(opening)alert('えを よみこめなかったよ。もういちど おしてね。');
          else {actionLoadingText.textContent='えを よみこめなかったよ';actionRetry.hidden=false;}
        } finally {
          if(version===actionLoadVersion){
            actionOpening=false;
            for(const id of ['open-action-match','action-play-again']){const button=document.getElementById(id);button.disabled=false;button.removeAttribute('aria-busy');}
          }
        }
      }
      actionRetry.addEventListener('click',()=>{unlockAudio();void startActionRound();});
      function openActionMatch() {
        enterScene('match');
        for(const text of Object.values(actionPhrases))prepare(text,'father');
        if(actionOpening)return;
        // Unlock audio in the original trusted gesture, never after image decoding.
        unlockAudio();void startActionRound({opening:true});
      }
      function closeWord() { clearWordTimers(); coinBridge.end("word-match"); stopSpeech(); resetHintStages(); wordScreen.hidden=true; matchModeScreen.hidden=false; }
      function closeActionMatch() { cancelActionLoading(); coinBridge.end("action-match"); clearActionTimers(); stopSpeech(); resetHintStages(); actionScreen.hidden=true; matchModeScreen.hidden=false; }
      function closeMatchMode() { enterScene('home');prepare("Let's play!"); cancelActionLoading(); resetWordCombo(); matchModeScreen.hidden=true; homeScreen.hidden=false; }
      function clearActionTimers() { clearTimeout(actionAdvanceTimer); clearTimeout(actionWrongTimer); actionAdvanceTimer=actionWrongTimer=null; }
      function chooseActionTypes() {
        const keys=Object.keys(actionPhrases);
        const allowed=actions=>actionConflicts.every(([first,second])=>!actions.includes(first)||!actions.includes(second));
        for(let attempt=0;attempt<24;attempt++) {
          const actions=shuffle(keys).slice(0,4);
          if(allowed(actions)) return actions;
        }
        // A fixed test RNG can repeat one invalid draw forever; retain a finite fallback.
        const actions=[];
        for(const key of shuffle(keys)) {
          if(allowed([...actions,key])) actions.push(key);
          if(actions.length===4) return actions;
        }
        throw new Error('Action Match needs four compatible actions');
      }
      function prepareActionCards({clearHint=true,beginRound=true}={}) {
        if(beginRound)coinBridge.beginRound("action-match");
        clearActionTimers(); stopSpeech(); actionSpeaker.setAttribute('aria-pressed','false');
        if(clearHint) resetHintStages();
        actionFinish.classList.remove('show');
        for(const card of actionCards) {
          card.classList.remove('matched','queued');
          card.removeAttribute('aria-hidden');
          card.tabIndex=0;
        }
        const actions=chooseActionTypes();
        const selected=actions.map(action=>shuffle(actionCards.filter(card=>card.dataset.action===action))[0]);
        for(const action of actions)prepare(actionPhrases[action],"father");
        const visible=new Set(selected);
        for(const card of actionCards) {
          card.classList.toggle('queued',!visible.has(card));
          if(!visible.has(card)) card.tabIndex=-1;
        }
        // DOM order follows the four visible grid slots; hidden cards come after them.
        for(const card of [...shuffle(selected),...actionCards.filter(card=>card.classList.contains('queued'))]) actionBoard.insertBefore(card,actionFinish);
      }
      function speakAction(repeat=false) { if(actionScreen.hidden || !actionCurrent || !true)return; const phrase=actionPhrases[actionCurrent]; const u=new SpeechSynthesisUtterance(phrase),v=voice();u.lang=v?.lang||'en-US';u.rate=speechRate;u.pitch=1;u._instructionSpeech=true;if(v)u.voice=v;u.onstart=()=>{ if(isCurrentUtterance(u)) actionSpeaker.setAttribute('aria-pressed','true'); };u.onend=u.onerror=()=>{ if(isCurrentUtterance(u)) actionSpeaker.setAttribute('aria-pressed','false'); };playSpeech(u); }
      function resetAction() { return startActionRound({clearHint:false}); }
      function finishAction() { coinBridge.roundEnd("action-match"); actionCurrent=null; stopSpeech(); actionFinish.classList.add('show'); finishSound(); }
      function selectAction() { const choices=[...new Set([...actionBoard.querySelectorAll('.action-card:not(.queued):not(.matched)')].map(card=>card.dataset.action))]; if(!choices.length) { finishAction(); return; } actionCurrent=shuffle(choices)[0]; coinBridge.issue("action-match",actionCurrent); speakAction(); }
      document.querySelectorAll('.word-card').forEach(card=>card.addEventListener('click',()=>{ if(!wordCurrent || wordCurrent.classList.contains('matched') || card.classList.contains('matched')) return; cancelWordRetry(); unlockAudio(); if(card===wordCurrent) { card.classList.add('matched'); advanceWordCombo(); coinBridge.correct('word-match',wordCombo); correctSound(); wordAdvanceTimer=setTimeout(()=>{ selectWord(); if(wordCurrent) speakWord(); else finishWord(); },650); } else wordWrongFeedback(); }));
      function speakSceneIntro(message, done, sceneName) {
        let settled=false;
        const proceed=reason=>{ if(settled) return; settled=true; clearTimeout(fallback); logSpeech('scene intro complete',{message,reason}); done?.(); };
        const fallback=setTimeout(()=>{if(isCurrentUtterance(u) && !speechSynthesis.pending && !speechSynthesis.speaking) proceed('timeout');},3500);
        if(!true) { proceed('unsupported'); return; }
        const u=new SpeechSynthesisUtterance(message),v=voice();
        u.lang=v?.lang || 'en-US'; u.rate=speechRate; u.pitch=1; u._instructionSpeech=true; u._listenScene=sceneName; if(v) u.voice=v;
        u.onend=()=>{ if(isCurrentUtterance(u)) setTimeout(()=>{if(isCurrentUtterance(u)) proceed('end');},180); };
        u.onerror=()=>{if(isCurrentUtterance(u)) proceed('error');};
        playSpeech(u);
      }
      function speakName(name,sceneName) { if (!true || !name || (sceneName && !isListenSceneVisible(listenScenes[sceneName]))) return; const now=performance.now(); if(instructionIsPlaying() || now-lastSpokenNameAt<250 || (name===lastSpokenName && now-lastSpokenNameAt<750)) return; lastSpokenName=name; lastSpokenNameAt=now; const u=new SpeechSynthesisUtterance(name); const v=voice(); u.lang=v?.lang || 'en-US'; u.rate=Math.max(.7,speechRate-.06); u.pitch=1; u._listenScene=sceneName; if(v) u.voice=v; u.onstart=()=>{ if(isCurrentUtterance(u)) prompt.textContent=name; }; playSpeech(u); }
      function wrongFeedback() { if(!current) return; handleSceneMistake('bathroom',scene,current.target,targetNames,speak); }
      function speak(repeat=false) { speakListenScene(listenScenes.bathroom,repeat); }
      function finishGame() { if(finishPanel.classList.contains('show')) return; coinBridge.roundEnd('listen-and-do:bathroom'); current=null; stopSpeech(); finishPanel.classList.add('show'); prompt.textContent='You finished every item!'; finishSound(); }
      function next() { selectTask(); if (!current) { finishGame(); return; } speak(); }
      function celebrate(msg, state='right', target=toast) { target.textContent=msg; target.classList.toggle('wrong',state==='wrong'); target.classList.add('show'); setTimeout(()=>{target.classList.remove('show','wrong');},1150); }
      const listenInteractionControllers={};
      function resetGame(shouldSpeak=true) { coinBridge.start("listen-and-do:bathroom"); stopSpeech(); listenInteractionControllers.bathroom?.cancelActive('reset'); clearRecentTasks('bathroom'); finishPanel.classList.remove('show'); document.querySelectorAll('.item').forEach(el=>{ el.classList.remove('done','drag'); el.style.left=''; el.style.top=''; el.dataset.listenState='tray'; }); selectTask(); listenStarted.bathroom=true; prompt.textContent='New game — listen carefully!'; if (shouldSpeak && voicesReady) setTimeout(speak, 120); }
      const shuffle = list => { const result=[...list]; for(let index=result.length-1;index>0;index--) { const swapIndex=Math.floor(Math.random()*(index+1)); [result[index],result[swapIndex]]=[result[swapIndex],result[index]]; } return result; };
      // Shopping question generation remains separate from the other Listen & Do scenes.
      const shoppingItemData=Object.freeze({
        apple:{cardEnglish:'apple',english:'apple',plural:'apples',japanese:'りんご',counter:'こ',image:'breakfast-item-apple-v1.png.webp'},
        banana:{cardEnglish:'banana',english:'banana',plural:'bananas',japanese:'バナナ',counter:'ぼん',image:'think-say-banana-v1.png.webp'},
        milk:{cardEnglish:'milk',cardJapanese:'ぎゅうにゅう',english:'carton of milk',plural:'cartons of milk',japanese:'ぎゅうにゅうパック',counter:'こ',image:'breakfast-items-v2.png.webp',sprite:'100% 0'},
        bread:{cardEnglish:'bread',english:'slice of bread',plural:'slices of bread',japanese:'パン',counter:'まい',image:'breakfast-items-v2.png.webp',sprite:'0 0'},
        egg:{cardEnglish:'egg',english:'egg',plural:'eggs',japanese:'たまご',counter:'こ',image:'shopping-item-egg-v1a.png.webp'},
        tomato:{cardEnglish:'tomato',english:'tomato',plural:'tomatoes',japanese:'トマト',counter:'こ',image:'shopping-item-tomato-v1a.png.webp'},
        carrot:{cardEnglish:'carrot',english:'carrot',plural:'carrots',japanese:'にんじん',counter:'ほん',image:'shopping-item-carrot-v1a.png.webp'},
        potato:{cardEnglish:'potato',english:'potato',plural:'potatoes',japanese:'じゃがいも',counter:'こ',image:'shopping-item-potato-v1b.png.webp'},
        chicken:{cardEnglish:'chicken',english:'piece of chicken',plural:'pieces of chicken',japanese:'とりにく',counter:'きれ',image:'shopping-item-chicken-v2a.png.webp'},
        pork:{cardEnglish:'pork',english:'piece of pork',plural:'pieces of pork',japanese:'ぶたにく',counter:'きれ',image:'shopping-item-pork-v2a.png.webp'},
        beef:{cardEnglish:'beef',english:'piece of beef',plural:'pieces of beef',japanese:'ぎゅうにく',counter:'きれ',image:'shopping-item-beef-v2a.png.webp'},
        fish:{cardEnglish:'fish',english:'fish',plural:'fish',japanese:'さかな',counter:'ひき',image:'shopping-item-fish-v2b.png.webp'},
        strawberry:{cardEnglish:'strawberry',english:'strawberry',plural:'strawberries',japanese:'いちご',counter:'こ',image:'shopping-item-strawberry-v1b.png.webp'}
      });
      const shoppingNumberWords=Object.freeze(['one','two','three','four','five','six','seven','eight','nine','ten']);
      const shoppingNumberJapanese=Object.freeze(['いち','に','さん','よん','ご','ろく','なな','はち','きゅう','じゅう']);
      const shoppingNumberColors=Object.freeze(['#e97036','#549acf','#9b69c9','#36a98a','#d95881','#b67b34','#319db3','#ae61bf','#ca7850','#d66d2d']);
      function shoppingInstruction(itemKey,count,patternIndex) {
        const item=shoppingItemData[itemKey];
        if(!item || !Number.isInteger(count) || count<1 || count>10 || !Number.isInteger(patternIndex) || patternIndex<0 || patternIndex>=(itemKey==='milk'?7:6)) throw new RangeError('Invalid shopping instruction');
        const quantity=`${shoppingNumberWords[count-1]} ${count===1 ? item.english : item.plural}`;
        const japaneseObject=`${item.japanese}を ${count}${item.counter}`;
        const container=count%2?'cart':'basket';
        const english=[`Get ${quantity}.`,`Please put ${quantity} in the ${container}.`,`Can you get ${quantity}, please?`,`We need ${quantity}.`,`Let's get ${quantity}.`,`Could you get ${quantity} for me?`,itemKey==='milk'?`We need some milk. Get ${shoppingNumberWords[count-1]} ${count===1?'carton':'cartons'}, please.`:null].filter(Boolean);
        const japanese=[`${japaneseObject} とって。`,`${japaneseObject} ${container==='cart'?'カート':'かご'}に いれてね。`,`${japaneseObject} とってくれる？`,`${japaneseObject} よういしよう。`,`${japaneseObject} かおう。`,`${japaneseObject} とってくれる？`,`ぎゅうにゅうが いるよ。パックを ${count}こ とってね。`];
        return {english:english[patternIndex],japanese:japanese[patternIndex]};
      }
      function buildShoppingQuestions() {
        const keys=Object.keys(shoppingItemData), numbers=Array.from({length:10},(_,index)=>index+1);
        return shuffle(keys).slice(0,5).map(itemKey=>{
          const count=shuffle(numbers)[0], patternIndex=shuffle(Array.from({length:itemKey==='milk'?7:6},(_,i)=>i))[0];
          const instruction=shoppingInstruction(itemKey,count,patternIndex);
          const itemChoices=shuffle([itemKey,...shuffle(keys.filter(key=>key!==itemKey)).slice(0,4)]);
          const numberChoices=shuffle([count,...shuffle(numbers.filter(number=>number!==count)).slice(0,4)]);
          return {itemKey,count,patternIndex,englishInstruction:instruction.english,japaneseInstruction:instruction.japanese,itemChoices,numberChoices};
        });
      }
      function createShoppingSession(questions) {
        if(!Array.isArray(questions) || questions.length!==5) throw new RangeError('Shopping requires five questions');
        let index=0,completed=0,phase='ready',slots={item:null,number:null},locked={item:false,number:false},verdict=null;
        const current=()=>questions[index];
        const getState=()=>({index,completed,phase,slots:{...slots},locked:{...locked},verdict:verdict ? {...verdict,wrong:[...verdict.wrong]} : null});
        function drop(cardKind,value,slotKind) {
          if(phase!=='ready') return {type:'blocked'};
          if(cardKind!==slotKind || !['item','number'].includes(cardKind)) return {type:'wrong-kind'};
          const options=cardKind==='item' ? current().itemChoices : current().numberChoices;
          if(!options.includes(value)) return {type:'invalid-card'};
          if(locked[slotKind] || slots[slotKind]!==null) return {type:'occupied'};
          slots[slotKind]=value;
          if(slots.item===null || slots.number===null) return {type:'placed'};
          const wrong=[];
          if(slots.item!==current().itemKey) wrong.push('item');
          if(slots.number!==current().count) wrong.push('number');
          verdict={wrong};
          phase='evaluating';
          return {type:'evaluate',wrong:[...wrong]};
        }
        function settle() {
          if(phase!=='evaluating' || !verdict) return {type:'blocked'};
          const wrong=verdict.wrong;
          verdict=null;
          if(wrong.length) {
            for(const kind of ['item','number']) {
              if(wrong.includes(kind)) slots[kind]=null;
              else locked[kind]=true;
            }
            phase='ready';
            return {type:'retry',wrong:[...wrong]};
          }
          completed++;
          if(completed===questions.length) {
            locked={item:true,number:true};
            phase='finished';
            return {type:'finished'};
          }
          index=completed;
          slots={item:null,number:null};
          locked={item:false,number:false};
          phase='ready';
          return {type:'next'};
        }
        return {current,getState,drop,settle,upcoming:()=>questions[index+1]};
      }
      function setBreakfastSlot(el, slot) { el.dataset.slot=slot; el.style.left=traySlotPosition(slot); el.style.top=''; el.dataset.listenState='tray'; }
      function prepareBreakfastItems() {
        const items=shuffle([...document.querySelectorAll('.breakfast-item')]);
        breakfastQueue=items.slice(6);
        items.forEach((el,index)=>{ el.classList.remove('done','queued','drag'); if(index<6) setBreakfastSlot(el,index); else { el.classList.add('queued'); el.style.left=''; el.style.top=''; el.dataset.listenState='queued'; } });
      }
      function spawnBreakfastItem(slot) { if(!breakfastQueue.length) return; const index=Math.floor(Math.random()*breakfastQueue.length), el=breakfastQueue.splice(index,1)[0]; el.classList.remove('queued'); setBreakfastSlot(el,slot); }
      function breakfastAllFinished() { return !breakfastQueue.length && [...document.querySelectorAll('.breakfast-item')].every(el=>el.classList.contains('done')); }
      function selectBreakfastTask() { selectListenSceneTask(listenScenes.breakfast); }
      function speakBreakfast(repeat=false) { speakListenScene(listenScenes.breakfast,repeat); }
      function breakfastWrongFeedback() { if(!breakfastCurrent) return; handleSceneMistake('breakfast',breakfastScene,breakfastCurrent.target,breakfastTargetNames,speakBreakfast); }
      function breakfastCelebrate(message, state='right') { breakfastToast.textContent=message; breakfastToast.classList.toggle('wrong',state==='wrong'); breakfastToast.classList.add('show'); setTimeout(()=>{breakfastToast.classList.remove('show','wrong');},1150); }
      function finishBreakfast() { if(breakfastFinish.classList.contains('show')) return; coinBridge.roundEnd('listen-and-do:breakfast'); breakfastCurrent=null; stopSpeech(); breakfastFinish.classList.add('show'); finishSound(); }
      function nextBreakfast() { selectBreakfastTask(); if (!breakfastCurrent) { finishBreakfast(); return; } speakBreakfast(); }
      function resetBreakfast(shouldSpeak=true) { coinBridge.start("listen-and-do:breakfast"); stopSpeech(); listenInteractionControllers.breakfast?.cancelActive('reset'); clearRecentTasks('breakfast'); breakfastFinish.classList.remove('show'); prepareBreakfastItems(); breakfastStarted=true; selectBreakfastTask(); listenStarted.breakfast=true; if (shouldSpeak && breakfastCurrent) speakBreakfast(); }
      function toBreakfastPoint(e) { return toSvgPoint(breakfastScene,e); }
      function insideBreakfast(p,z) { return p[0]>=z[0] && p[0]<=z[2] && p[1]>=z[1] && p[1]<=z[3]; }
      function updateLivingItemLabels() { const cookie=document.querySelector('[data-living-item="cookie-wrapper"]'), isWrapper=livingCurrent?.item==='cookie-wrapper' && livingCurrent?.target==='bin'; if(!cookie) return; const label=isWrapper ? 'Snack wrapper' : 'Cookie', japanese=isWrapper ? 'おかしのふくろ' : 'クッキー'; cookie.dataset.label=label; cookie.dataset.jp=japanese; cookie.setAttribute('aria-label',label); }
      function updateLivingCaption() { livingCaptionEnglish.textContent=livingPhrase || ''; livingCaptionKana.textContent=livingCurrent?.activeCaption || livingCurrent?.caption || ''; }
      function setLivingSlot(el,slot) { el.dataset.slot=slot; el.style.left=traySlotPosition(slot); el.style.top=''; el.dataset.listenState='tray'; }
      function prepareLivingItems() { const items=shuffle([...livingScene.querySelectorAll('.living-item')]); livingQueue=items.slice(6); items.forEach((el,index)=>{ el.classList.remove('done','queued','drag'); if(index<6) setLivingSlot(el,index); else { el.classList.add('queued'); el.style.left=''; el.style.top=''; el.dataset.listenState='queued'; } }); }
      function spawnLivingItem(slot) { if(!livingQueue.length) return; const index=Math.floor(Math.random()*livingQueue.length), el=livingQueue.splice(index,1)[0]; el.classList.remove('queued'); setLivingSlot(el,slot); }
      function selectLivingTask() { selectListenSceneTask(listenScenes.living); }
      function speakLiving(repeat=false) { speakListenScene(listenScenes.living,repeat); }
      function livingWrongFeedback() { if(!livingCurrent) return; handleSceneMistake('living',livingScene,livingCurrent.target,livingTargetNames,speakLiving); }
      function livingCelebrate(message,state='right') { livingToast.textContent=message; livingToast.classList.toggle('wrong',state==='wrong'); livingToast.classList.add('show'); setTimeout(()=>livingToast.classList.remove('show','wrong'),1150); }
      function finishLiving() { if(livingFinish.classList.contains('show')) return; coinBridge.roundEnd('listen-and-do:living'); livingCurrent=null; updateLivingCaption(); stopSpeech(); livingFinish.classList.add('show'); finishSound(); }
      function nextLiving() { selectLivingTask(); if(!livingCurrent) { finishLiving(); return; } speakLiving(); }
      function resetLiving(shouldSpeak=true) { coinBridge.start("listen-and-do:living"); stopSpeech(); listenInteractionControllers.living?.cancelActive('reset'); clearRecentTasks('living'); livingFinish.classList.remove('show'); prepareLivingItems(); selectLivingTask(); listenStarted.living=true; if(shouldSpeak && livingCurrent) speakLiving(); }
      function toLivingPoint(e) { return toSvgPoint(livingScene,e); }
      function insideLiving(point,zone) { return point[0]>=zone[0] && point[0]<=zone[2] && point[1]>=zone[1] && point[1]<=zone[3]; }
      let bedroomCurrent=null, bedroomPhrase='', bedroomDrag=null, bedroomQueue=[];
      function updateBedroomCaption() { bedroomCaptionEnglish.textContent=bedroomPhrase; bedroomCaptionKana.textContent=bedroomCurrent?.activeCaption || bedroomCurrent?.caption || ''; }
      function setBedroomSlot(el,slot) { el.dataset.slot=slot; el.style.left=traySlotPosition(slot); el.style.top=''; el.dataset.listenState='tray'; }
      function prepareBedroomItems() { const items=shuffle([...document.querySelectorAll('.bedroom-item')]); bedroomQueue=items.slice(6); items.forEach((el,index)=>{ el.classList.remove('done','queued','drag'); if(index<6) setBedroomSlot(el,index); else { el.classList.add('queued'); el.style.left=''; el.style.top=''; el.dataset.listenState='queued'; } }); }
      function spawnBedroomItem(slot) { if(!bedroomQueue.length) return; const index=Math.floor(Math.random()*bedroomQueue.length), el=bedroomQueue.splice(index,1)[0]; el.classList.remove('queued'); setBedroomSlot(el,slot); }
      function selectBedroomTask() { selectListenSceneTask(listenScenes.bedroom); }
      function speakBedroom(repeat=false) { speakListenScene(listenScenes.bedroom,repeat); }
      function bedroomWrongFeedback() { if(!bedroomCurrent) return; handleSceneMistake('bedroom',bedroomScene,bedroomCurrent.target,bedroomTargetNames,speakBedroom); }
      function finishBedroom() { if(bedroomFinish.classList.contains('show')) return; coinBridge.roundEnd('listen-and-do:bedroom'); bedroomCurrent=null; updateBedroomCaption(); stopSpeech(); bedroomFinish.classList.add('show'); finishSound(); }
      function nextBedroom() { selectBedroomTask(); if(!bedroomCurrent) { finishBedroom(); return; } speakBedroom(); }
      function resetBedroom(shouldSpeak=true) { coinBridge.start("listen-and-do:bedroom"); stopSpeech(); listenInteractionControllers.bedroom?.cancelActive('reset'); clearRecentTasks('bedroom'); bedroomFinish.classList.remove('show'); prepareBedroomItems(); selectBedroomTask(); listenStarted.bedroom=true; if(shouldSpeak&&bedroomCurrent)speakBedroom(); }
      function toBedroomPoint(e) { return toSvgPoint(bedroomScene,e); }
      let entranceCurrent=null, entrancePhrase='', entranceDrag=null, entranceQueue=[], entranceAdvanceTimer=null;
      function updateEntranceCaption() { entranceCaptionEnglish.textContent=entrancePhrase; entranceCaptionKana.textContent=entranceCurrent?.activeCaption || entranceCurrent?.caption || ''; }
      function setEntranceSlot(el,slot) { el.dataset.slot=slot; el.style.left=traySlotPosition(slot); el.style.top=''; el.dataset.listenState='tray'; }
      function prepareEntranceItems() { const items=shuffle([...entranceScene.querySelectorAll('.entrance-item')]); entranceQueue=items.slice(6); items.forEach((el,index)=>{ el.classList.remove('done','queued','drag'); if(index<6) setEntranceSlot(el,index); else { el.classList.add('queued'); el.style.left=''; el.style.top=''; el.dataset.listenState='queued'; } }); }
      function spawnEntranceItem(slot) { if(!entranceQueue.length) return; const index=Math.floor(Math.random()*entranceQueue.length), el=entranceQueue.splice(index,1)[0]; el.classList.remove('queued'); setEntranceSlot(el,slot); }
      function selectEntranceTask() { selectListenSceneTask(listenScenes.entrance); }
      function speakEntrance(repeat=false) { speakListenScene(listenScenes.entrance,repeat); }
      function entranceWrongFeedback() { if(!entranceCurrent) return; handleSceneMistake('entrance',entranceScene,entranceCurrent.target,entranceTargetNames,speakEntrance); }
      function finishEntrance() { if(entranceFinish.classList.contains('show')) return; coinBridge.roundEnd('listen-and-do:entrance'); entranceCurrent=null; updateEntranceCaption(); stopSpeech(); entranceFinish.classList.add('show'); finishSound(); }
      function nextEntrance() { selectEntranceTask(); if(!entranceCurrent) { finishEntrance(); return; } speakEntrance(); }
      function resetEntrance(shouldSpeak=true) { coinBridge.start("listen-and-do:entrance"); clearTimeout(entranceAdvanceTimer); entranceAdvanceTimer=null; stopSpeech(); listenInteractionControllers.entrance?.cancelActive('reset'); clearRecentTasks('entrance'); entranceFinish.classList.remove('show'); prepareEntranceItems(); selectEntranceTask(); listenStarted.entrance=true; if(shouldSpeak&&entranceCurrent)speakEntrance(); }
      function toEntrancePoint(e) { return toSvgPoint(entranceScene,e); }
      function updateBathTimeCaption() { bathTimeCaptionEnglish.textContent=bathTimePhrase; bathTimeCaptionKana.textContent=bathTimeCurrent?.activeCaption || bathTimeCurrent?.caption || ''; }
      function setBathTimeSlot(el,slot) { el.dataset.slot=slot; el.style.left=traySlotPosition(slot); el.style.top=''; el.dataset.listenState='tray'; }
      function prepareBathTimeItems() { const items=shuffle([...bathTimeScene.querySelectorAll('.bath-time-item')]); bathTimeQueue=items.slice(traySlotCount); items.forEach((el,index)=>{ el.classList.remove('done','queued','drag'); if(index<traySlotCount) setBathTimeSlot(el,index); else { el.classList.add('queued'); el.style.left=''; el.style.top=''; el.dataset.listenState='queued'; } }); }
      function spawnBathTimeItem(slot) { if(!bathTimeQueue.length) return; const index=Math.floor(Math.random()*bathTimeQueue.length), el=bathTimeQueue.splice(index,1)[0]; el.classList.remove('queued'); setBathTimeSlot(el,slot); }
      function selectBathTimeTask() { selectListenSceneTask(listenScenes['bath-time']); }
      function speakBathTime(repeat=false) { speakListenScene(listenScenes['bath-time'],repeat); }
      function bathTimeWrongFeedback() { if(!bathTimeCurrent) return; handleSceneMistake('bath-time',bathTimeScene,bathTimeCurrent.target,bathTimeTargetNames,speakBathTime); }
      function finishBathTime() { if(bathTimeFinish.classList.contains('show')) return; coinBridge.roundEnd('listen-and-do:bath-time'); bathTimeCurrent=null; updateBathTimeCaption(); stopSpeech(); bathTimeFinish.classList.add('show'); finishSound(); }
      function nextBathTime() { bathTimeAdvanceTimer=null; selectBathTimeTask(); if(!bathTimeCurrent) { finishBathTime(); return; } speakBathTime(); }
      function resetBathTime(shouldSpeak=true) { coinBridge.start("listen-and-do:bath-time"); clearTimeout(bathTimeAdvanceTimer); bathTimeAdvanceTimer=null; stopSpeech(); listenInteractionControllers['bath-time']?.cancelActive('reset'); clearRecentTasks('bath-time'); bathTimeFinish.classList.remove('show'); prepareBathTimeItems(); selectBathTimeTask(); listenStarted['bath-time']=true; if(shouldSpeak&&bathTimeCurrent)speakBathTime(); }
      function toBathTimePoint(e) { return toSvgPoint(bathTimeScene,e); }
      const listenScenes=Object.freeze({
        bathroom:{name:'bathroom',scene,tasks:bathroomTasks,zones,itemNames,targetNames,itemSelector:'.item',itemDataKey:'item',caption:{english:captionEnglish,kana:captionKana},toast,finish:finishPanel,speaker,itemFor:item=>document.querySelector(`[data-item="${item}"]`),getCurrent:()=>current,setCurrent:value=>{current=value;},getPhrase:()=>currentPhrase,setPhrase:value=>{currentPhrase=value;},updateCaption,select:selectTask,speak,finishNow:finishGame,onSelect:()=>{},onStart:()=>{speaking=true;prompt.textContent='Listening… drag the object after you hear it.';},onTerminal:()=>{speaking=false;prompt.textContent='Touch an item and drag it. Tap 🔊 to hear the instruction again.';}},
        breakfast:{name:'breakfast',scene:breakfastScene,tasks:breakfastTaskData,zones:breakfastZones,itemNames:breakfastItemNames,targetNames:breakfastTargetNames,itemSelector:'.breakfast-item',itemDataKey:'breakfastItem',caption:{english:breakfastCaptionEnglish,kana:breakfastCaptionKana},toast:breakfastToast,finish:breakfastFinish,speaker:breakfastSpeaker,itemFor:item=>document.querySelector(`[data-breakfast-item="${item}"]`),getCurrent:()=>breakfastCurrent,setCurrent:value=>{breakfastCurrent=value;},getPhrase:()=>breakfastPhrase,setPhrase:value=>{breakfastPhrase=value;},updateCaption:updateBreakfastCaption,select:selectBreakfastTask,speak:speakBreakfast,finishNow:finishBreakfast,onSelect:()=>{}},
        living:{name:'living',scene:livingScene,tasks:livingTaskData,zones:livingZones,itemNames:livingItemNames,targetNames:livingTargetNames,itemSelector:'.living-item',itemDataKey:'livingItem',caption:{english:livingCaptionEnglish,kana:livingCaptionKana},toast:livingToast,finish:livingFinish,speaker:livingSpeaker,itemFor:item=>document.querySelector(`[data-living-item="${item}"]`),getCurrent:()=>livingCurrent,setCurrent:value=>{livingCurrent=value;},getPhrase:()=>livingPhrase,setPhrase:value=>{livingPhrase=value;},updateCaption:updateLivingCaption,select:selectLivingTask,speak:speakLiving,finishNow:finishLiving,onSelect:()=>{if(livingCurrent){livingCurrent.activeCaption='';livingCurrent.activeNoun=null;}updateLivingItemLabels();}},
        bedroom:{name:'bedroom',scene:bedroomScene,tasks:bedroomTaskData,zones:bedroomZones,itemNames:bedroomItemNames,targetNames:bedroomTargetNames,itemSelector:'.bedroom-item',itemDataKey:'bedroomItem',caption:{english:bedroomCaptionEnglish,kana:bedroomCaptionKana},toast:bedroomToast,finish:bedroomFinish,speaker:bedroomSpeaker,itemFor:item=>document.querySelector(`[data-bedroom-item="${item}"]`),getCurrent:()=>bedroomCurrent,setCurrent:value=>{bedroomCurrent=value;},getPhrase:()=>bedroomPhrase,setPhrase:value=>{bedroomPhrase=value;},updateCaption:updateBedroomCaption,select:selectBedroomTask,speak:speakBedroom,finishNow:finishBedroom,onSelect:()=>{}},
        entrance:{name:'entrance',scene:entranceScene,tasks:entranceTaskData,zones:entranceZones,itemNames:entranceItemNames,targetNames:entranceTargetNames,itemSelector:'.entrance-item',itemDataKey:'entranceItem',caption:{english:entranceCaptionEnglish,kana:entranceCaptionKana},toast:entranceToast,finish:entranceFinish,speaker:entranceSpeaker,itemFor:item=>entranceScene.querySelector(`[data-entrance-item="${item}"]`),getCurrent:()=>entranceCurrent,setCurrent:value=>{entranceCurrent=value;},getPhrase:()=>entrancePhrase,setPhrase:value=>{entrancePhrase=value;},updateCaption:updateEntranceCaption,select:selectEntranceTask,speak:speakEntrance,finishNow:finishEntrance,onSelect:()=>{}},
        'bath-time':{name:'bath-time',scene:bathTimeScene,tasks:bathTimeTaskData,zones:bathTimeZones,itemNames:bathTimeItemNames,targetNames:bathTimeTargetNames,itemSelector:'.bath-time-item',itemDataKey:'bathTimeItem',caption:{english:bathTimeCaptionEnglish,kana:bathTimeCaptionKana},toast:bathTimeToast,finish:bathTimeFinish,speaker:bathTimeSpeaker,itemFor:item=>bathTimeScene.querySelector(`[data-bath-time-item="${item}"]`),getCurrent:()=>bathTimeCurrent,setCurrent:value=>{bathTimeCurrent=value;},getPhrase:()=>bathTimePhrase,setPhrase:value=>{bathTimePhrase=value;},updateCaption:updateBathTimeCaption,select:selectBathTimeTask,speak:speakBathTime,finishNow:finishBathTime,onSelect:()=>{}}
      });
      function selectListenSceneTask(descriptor) { listenInteractionControllers[descriptor.name]?.endTransition(); const available=descriptor.tasks.filter(task=>{ const item=descriptor.itemFor(task.item); return item && !item.classList.contains('done') && !item.classList.contains('queued'); }); descriptor.setCurrent(chooseFreshTask(descriptor.name,available)); descriptor.setPhrase('');
        const chosen=descriptor.getCurrent();
        if(chosen)for(const line of chosen.phrases)for(const noun of chosen.randomNouns||[null])
          prepare(line.replaceAll('{noun}',noun?.en||''),sceneVoice(descriptor.name));
        if(chosen){
          const role=sceneVoice(descriptor.name);
          prepare(descriptor.itemNames[chosen.item],role);
          prepare(descriptor.targetNames[chosen.target],role);
        }
        coinBridge.issue('listen-and-do:'+descriptor.name,descriptor.getCurrent()?.id,descriptor.getCurrent()?{item:descriptor.getCurrent().item,target:descriptor.getCurrent().target,zone:descriptor.zones[descriptor.getCurrent().target],sceneId:descriptor.scene.id,itemDataKey:descriptor.itemDataKey}:null); descriptor.onSelect(); descriptor.updateCaption(); }
      function speakListenScene(descriptor,repeat=false) { if(!listenStarted[descriptor.name] || !isListenSceneVisible(descriptor)) return; const task=descriptor.getCurrent(); if(!task || !true) { if(descriptor.name==='bathroom') prompt.textContent='Sound is not available in this browser.'; return; } if(!repeat || !descriptor.getPhrase()) descriptor.setPhrase(chooseTaskPhrase(task)); descriptor.updateCaption(); const u=new SpeechSynthesisUtterance(descriptor.getPhrase()),v=voice(); u.lang=v?.lang || 'en-US'; u.rate=speechRate; u.pitch=1; u._instructionSpeech=true; u._listenScene=descriptor.name; if(v)u.voice=v; u.onstart=()=>{if(isCurrentUtterance(u)){descriptor.speaker.setAttribute('aria-pressed','true');descriptor.onStart?.();}};u.onend=u.onerror=()=>{if(isCurrentUtterance(u)){descriptor.speaker.setAttribute('aria-pressed','false');descriptor.onTerminal?.();}};playSpeech(u); }
      function bindListenSceneInteractions(config) {
        const {descriptor,itemSelector=descriptor.itemSelector,itemDataKey=descriptor.itemDataKey,getDrag,setDrag,setSlot,toPoint,dragClass,itemName,isReady=()=>true,onCorrect,onWrong,tray=false,replaceQueue}=config;
        const {scene:sceneElement,zones:sceneZones,targetNames:sceneTargetNames,name:sceneName}=descriptor;
        const inZone=(point,zone)=>point[0]>=zone[0]&&point[0]<=zone[2]&&point[1]>=zone[1]&&point[1]<=zone[3];
        const sceneItems=()=>[...sceneElement.querySelectorAll(itemSelector)];
        const restore=(el,slot)=>{ if(tray) setSlot(el,Number.isFinite(slot) ? slot : 0); else { el.style.left=''; el.style.top=''; el.dataset.listenState='tray'; } };
        let recoveryTimer=null, transitioning=false;
        const clearDragTracking=active=>{
          if(active.endTimer) clearTimeout(active.endTimer);
          active.endTimer=null;
          if(active.windowTracking) window.removeEventListener('pointermove',trackLostPointer,true);
          active.windowTracking=false;
        };
        const scheduleDragEnd=active=>{
          if(active.endTimer) clearTimeout(active.endTimer);
          if(active.releaseObserved && !active.releaseDeadline) active.releaseDeadline=Date.now()+120;
          const delay=active.releaseObserved ? Math.max(0,active.releaseDeadline-Date.now()) : 2000;
          active.endTimer=setTimeout(()=>{
            if(getDrag()===active) finishActive(null,true,'pointerup-timeout');
          },delay);
        };
        const positionDrag=(active,event)=>{
          if(!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return;
          active.lastX=event.clientX; active.lastY=event.clientY;
          if(!active.moved && Math.hypot(event.clientX-active.startX,event.clientY-active.startY)<9) return;
          if(!active.moved) { active.moved=true; active.el.classList.add('drag'); sceneElement.classList.add(dragClass); }
          const rect=sceneElement.getBoundingClientRect(), x=event.clientX-rect.left-(tray?0:24), y=event.clientY-rect.top-27;
          active.el.style.left=`${Math.max(tray?24:-5,Math.min(rect.width-(tray?24:43),x))}px`;
          active.el.style.top=`${Math.max(-5,Math.min(rect.height-49,y))}px`;
        };
        const moveActive=event=>{
          const active=getDrag(); if(!active || active.id!==event.pointerId || active.finalized) return;
          positionDrag(active,event);
          if(event.buttons===0) {
            active.releaseObserved=true;
            scheduleDragEnd(active);
          } else if(active.releaseObserved) {
            active.releaseObserved=false;
            active.releaseDeadline=null;
            if(active.captureLost) scheduleDragEnd(active);
            else { clearTimeout(active.endTimer); active.endTimer=null; }
          } else if(active.captureLost) scheduleDragEnd(active);
        };
        function trackLostPointer(event) {
          if(event.target!==getDrag()?.el) moveActive(event);
        }
        const reconcile=(reason='watchdog')=>{
          if(!listenStarted[sceneName] || !isListenSceneVisible(descriptor) || document.hidden || getDrag() || transitioning || descriptor.finish.classList.contains('show')) return false;
          const items=sceneItems(), unfinished=items.filter(el=>!el.classList.contains('done'));
          if(!unfinished.length) {
            logGameRecovery(sceneName,reason,{action:'finish',itemCount:items.length});
            descriptor.finishNow();
            return true;
          }
          const grabbable=unfinished.filter(el=>!el.classList.contains('queued') && el.dataset.listenState==='tray');
          const current=descriptor.getCurrent(), currentItem=current ? descriptor.itemFor(current.item) : null;
          const currentIsSolvable=Boolean(currentItem && !currentItem.classList.contains('done') && !currentItem.classList.contains('queued') && currentItem.dataset.listenState==='tray');
          if(grabbable.length && currentIsSolvable) return false;
          if(grabbable.length) {
            logGameRecovery(sceneName,reason,{action:'advance',grabbable:grabbable.length,current:current?.id || null});
            descriptor.select();
            if(descriptor.getCurrent()) setTimeout(()=>descriptor.speak(true),260);
            else descriptor.finishNow();
            return true;
          }
          logGameRecovery(sceneName,reason,{action:'restore',unfinished:unfinished.length});
          if(tray) {
            const ordered=[...unfinished].sort((a,b)=>(Number(a.dataset.slot)||99)-(Number(b.dataset.slot)||99));
            const visible=ordered.slice(0,traySlotCount), waiting=ordered.slice(traySlotCount);
            visible.forEach((el,index)=>{ el.classList.remove('queued','drag'); setSlot(el,index); });
            waiting.forEach(el=>{ el.classList.add('queued'); el.classList.remove('drag'); el.style.left=''; el.style.top=''; el.dataset.listenState='queued'; });
            replaceQueue?.(waiting);
          } else unfinished.forEach((el,index)=>restore(el,index));
          descriptor.select();
          if(descriptor.getCurrent()) setTimeout(()=>descriptor.speak(true),260);
          else descriptor.finishNow();
          return true;
        };
        const scheduleReconcile=(reason,delay=1600)=>{ clearTimeout(recoveryTimer); recoveryTimer=setTimeout(()=>reconcile(reason),delay); };
        const finishActive=(event,cancelled=false,reason='pointerup')=>{
          const active=getDrag();
          if(!active || (event?.pointerId!=null && active.id!==event.pointerId)) return false;
          if(active.finalized) return false;
          active.finalized=true;
          const el=active.el, slot=Number(active.slot), task=descriptor.getCurrent();
          if(!cancelled && event?.type==='pointerup' && isListenSceneVisible(descriptor)) positionDrag(active,event);
          const artwork=el.querySelector('img') || el, artRect=artwork.getBoundingClientRect();
          const artCenter={clientX:artRect.left+artRect.width/2,clientY:artRect.top+artRect.height/2};
          clearDragTracking(active);
          setDrag(null);
          el.classList.remove('drag');
          sceneElement.classList.remove(dragClass);
          try { if(el.hasPointerCapture?.(active.id)) el.releasePointerCapture(active.id); } catch (_) {}
          if(cancelled || !task || !active.moved || event?.type!=='pointerup' || !isListenSceneVisible(descriptor)) {
            restore(el,slot);
            scheduleReconcile(reason,100);
            return true;
          }
          const point=toPoint(artCenter), item=el.dataset[itemDataKey];
          const correct=item===task.item && inZone(point,sceneZones[task.target]);
          logSpeech('drop verdict',{scene:sceneName,item,expectedItem:task.item,target:task.target,point,pointer:toPoint(event),zone:sceneZones[task.target],correct,cancelled,moved:active.moved,recovery:active.captureLost?'pointerup-after-capture-loss':active.releaseObserved?'pointerup-after-buttons-zero':null});
          if(correct) {
            transitioning=true;
            coinBridge.correct('listen-and-do:'+sceneName);
            recordTaskSuccess(task);
            resetMistakes(sceneName);
            el.classList.add('done');
            el.dataset.listenState='done';
            onCorrect(el,slot);
            // Preserve the original next draw. Warm eligible alternatives during feedback.
            const eligible=descriptor.tasks.filter(candidate=>{
              const node=descriptor.itemFor(candidate.item);
              return node&&!node.classList.contains('done')&&!node.classList.contains('queued');
            });
            let remaining=18;
            for(const candidate of eligible){
              for(const variant of candidate.phrases){
                for(const noun of candidate.randomNouns||[null]){
                  if(remaining-- > 0)prepare(variant.replaceAll('{noun}',noun?.en||''),sceneVoice(sceneName));
                }
              }
              if(remaining<=0)break;
            }
            scheduleReconcile('after-correct');
          } else {
            recordConfusion(sceneName,task,item,targetAtPoint(point,sceneZones));
            restore(el,slot);
            onWrong();
            scheduleReconcile('after-wrong',100);
          }
          return true;
        };
        const cancelActive=reason=>{
          const finished=finishActive(null,true,reason);
          clearTimeout(recoveryTimer); recoveryTimer=null;
          return finished;
        };
        const lostCapture=event=>{
          const active=getDrag(); if(!active || active.id!==event.pointerId || active.finalized) return;
          active.captureLost=true;
          if(!active.windowTracking) { active.windowTracking=true; window.addEventListener('pointermove',trackLostPointer,true); }
          if(event.buttons===0) active.releaseObserved=true;
          scheduleDragEnd(active);
        };
        sceneElement.addEventListener('pointerdown',event=>{
          if(getDrag() || event.target.closest?.(itemSelector)) return;
          const point=toPoint(event);
          for(const [target,zone] of Object.entries(sceneZones)) if(inZone(point,zone)) { unlockAudio(); speakName(sceneTargetNames[target],sceneName); return; }
        });
        sceneElement.querySelectorAll(itemSelector).forEach(el=>{
          el.addEventListener('pointerdown',event=>{
            unlockAudio(); speakName(itemName(el),sceneName);
            const task=descriptor.getCurrent();
            if(!task || !isReady() || getDrag() || transitioning || event.button!==0 || event.isPrimary===false || el.classList.contains('done') || el.classList.contains('queued')) return;
            event.preventDefault();
            const slot=Number(el.dataset.slot);
            setDrag({el,id:event.pointerId,startX:event.clientX,startY:event.clientY,lastX:event.clientX,lastY:event.clientY,moved:false,slot:Number.isFinite(slot)?slot:0,finalized:false,captureLost:false,releaseObserved:false,releaseDeadline:null,endTimer:null,windowTracking:false});
            el.dataset.listenState='dragging';
            try { el.setPointerCapture(event.pointerId); } catch (error) { logGameRecovery(sceneName,'pointer-capture-failed',{message:String(error)}); cancelActive('pointer-capture-failed'); }
          });
          el.addEventListener('pointermove',moveActive);
          el.addEventListener('pointerup',event=>finishActive(event,false,'pointerup'));
          el.addEventListener('pointercancel',event=>finishActive(event,true,'pointercancel'));
          el.addEventListener('lostpointercapture',lostCapture);
        });
        window.addEventListener('pointerup',event=>finishActive(event,false,'window-pointerup'),true);
        window.addEventListener('pointercancel',event=>finishActive(event,true,'window-pointercancel'),true);
        window.addEventListener('blur',()=>cancelActive('window-blur'));
        document.addEventListener('visibilitychange',()=>{ if(document.hidden) cancelActive('page-hidden'); else reconcile('page-visible'); });
        window.addEventListener('pageshow',event=>{ if(event.persisted) reconcile('pageshow-restored'); });
        setInterval(()=>reconcile('watchdog'),2500);
        const controller={cancelActive,reconcile,endTransition:()=>{ transitioning=false; },getState:()=>{ const items=sceneItems(), unfinished=items.filter(el=>!el.classList.contains('done')); return {scene:sceneName,sceneId:sceneElement.id,current:descriptor.getCurrent()?.id || null,item:descriptor.getCurrent()?.item || null,target:descriptor.getCurrent()?.target || null,started:listenStarted[sceneName],visible:isListenSceneVisible(descriptor),active:Boolean(getDrag()),captureLost:Boolean(getDrag()?.captureLost),releaseObserved:Boolean(getDrag()?.releaseObserved),transitioning,finish:descriptor.finish.classList.contains('show'),done:items.length-unfinished.length,total:items.length,grabbable:unfinished.filter(el=>!el.classList.contains('queued')&&el.dataset.listenState==='tray').length,queued:unfinished.filter(el=>el.classList.contains('queued')).length}; }};
        listenInteractionControllers[sceneName]=controller;
        return controller;
      }
      configureTargetHints(scene,zones); configureTargetHints(breakfastScene,breakfastZones); configureTargetHints(livingScene,livingZones); configureTargetHints(bedroomScene,bedroomZones); configureTargetHints(entranceScene,entranceZones); configureTargetHints(bathTimeScene,bathTimeZones);
      bindListenSceneInteractions({descriptor:listenScenes.bathroom,getDrag:()=>drag,setDrag:value=>{drag=value;},toPoint:toScenePoint,dragClass:'dragging',itemName:el=>itemNames[el.dataset.item],onCorrect:()=>{correctSound();celebrate('できたね！');setTimeout(next,1300);},onWrong:wrongFeedback});
      bindListenSceneInteractions({descriptor:listenScenes.breakfast,getDrag:()=>breakfastDrag,setDrag:value=>{breakfastDrag=value;},setSlot:setBreakfastSlot,replaceQueue:value=>{breakfastQueue=value;},toPoint:toBreakfastPoint,dragClass:'breakfast-dragging',itemName:el=>breakfastItemNames[el.dataset.breakfastItem],isReady:()=>breakfastStarted,tray:true,onCorrect:(el,slot)=>{spawnBreakfastItem(slot);correctSound();breakfastCelebrate('できたね！');setTimeout(nextBreakfast,1300);},onWrong:breakfastWrongFeedback});
      bindListenSceneInteractions({descriptor:listenScenes.living,getDrag:()=>livingDrag,setDrag:value=>{livingDrag=value;},setSlot:setLivingSlot,replaceQueue:value=>{livingQueue=value;},toPoint:toLivingPoint,dragClass:'living-dragging',itemName:el=>el.dataset.label,tray:true,onCorrect:(el,slot)=>{spawnLivingItem(slot);correctSound();livingCelebrate('できたね！');setTimeout(nextLiving,1300);},onWrong:livingWrongFeedback});
      bindListenSceneInteractions({descriptor:listenScenes.bedroom,getDrag:()=>bedroomDrag,setDrag:value=>{bedroomDrag=value;},setSlot:setBedroomSlot,replaceQueue:value=>{bedroomQueue=value;},toPoint:toBedroomPoint,dragClass:'living-dragging',itemName:el=>el.dataset.label,tray:true,onCorrect:(el,slot)=>{spawnBedroomItem(slot);correctSound();bedroomToast.textContent='できたね！';bedroomToast.classList.add('show');setTimeout(()=>bedroomToast.classList.remove('show'),1150);setTimeout(nextBedroom,1300);},onWrong:bedroomWrongFeedback});
      bindListenSceneInteractions({descriptor:listenScenes.entrance,getDrag:()=>entranceDrag,setDrag:value=>{entranceDrag=value;},setSlot:setEntranceSlot,replaceQueue:value=>{entranceQueue=value;},toPoint:toEntrancePoint,dragClass:'living-dragging',itemName:el=>el.dataset.label,tray:true,onCorrect:(el,slot)=>{spawnEntranceItem(slot);correctSound();entranceToast.textContent='できたね！';entranceToast.classList.add('show');setTimeout(()=>entranceToast.classList.remove('show'),1150);entranceAdvanceTimer=setTimeout(nextEntrance,1300);},onWrong:entranceWrongFeedback});
      bindListenSceneInteractions({descriptor:listenScenes['bath-time'],getDrag:()=>bathTimeDrag,setDrag:value=>{bathTimeDrag=value;},setSlot:setBathTimeSlot,replaceQueue:value=>{bathTimeQueue=value;},toPoint:toBathTimePoint,dragClass:'living-dragging',itemName:el=>el.dataset.label,tray:true,onCorrect:(el,slot)=>{spawnBathTimeItem(slot);correctSound();bathTimeToast.textContent='できたね！';bathTimeToast.classList.add('show');setTimeout(()=>bathTimeToast.classList.remove('show'),1150);bathTimeAdvanceTimer=setTimeout(nextBathTime,1300);},onWrong:bathTimeWrongFeedback});
      const shoppingScreen=document.querySelector('#shopping-screen'), shoppingScene=document.querySelector('#shopping-scene');
      const shoppingColumns={item:document.querySelector('#shopping-items'),number:document.querySelector('#shopping-numbers')};
      const shoppingSlots={item:document.querySelector('#shopping-item-slot'),number:document.querySelector('#shopping-number-slot')};
      const shoppingFinish=document.querySelector('#shopping-finish'), shoppingStatus=document.querySelector('#shopping-status');
      const shoppingHintButton=document.querySelector('#shopping-kana'), shoppingSpeaker=document.querySelector('#shopping-speaker');
      const shoppingInstructionJapanese=document.querySelector('#shopping-instruction-ja'), shoppingInstructionEnglish=document.querySelector('#shopping-instruction-en');
      let shoppingSession=null,shoppingDrag=null,shoppingTransitionTimer=null,shoppingSpeechTimer=null,shoppingIntroTimer=null,shoppingIntroInProgress=false,shoppingSpeechGeneration=0,shoppingHintStep=0;
      const shoppingToast=document.querySelector('#shopping-toast');
      function shoppingDragGeometry() { return {}; }
      function setShoppingHintStep(step) {
        shoppingHintStep=step;
        shoppingScreen.dataset.shoppingHintStep=String(step);
        shoppingHintButton.setAttribute('aria-pressed',String(step!==0));
        shoppingHintButton.setAttribute('aria-label',['英語を表示','日本語も表示','文字を消す'][step]);
      }
      setShoppingHintStep(0);
      function speakShopping() {
        if(shoppingScreen.hidden || !shoppingSession || shoppingSession.getState().phase!=='ready' || !true) return;
        const phrase=shoppingSession.current().englishInstruction;
        const u=new SpeechSynthesisUtterance(phrase),v=voice();
        u.lang=v?.lang || 'en-US'; u.rate=speechRate; u.pitch=1; u._instructionSpeech=true; u._listenScene='shopping'; if(v) u.voice=v;
        u.onstart=()=>{ if(isCurrentUtterance(u)) shoppingSpeaker.setAttribute('aria-pressed','true'); };
        u.onend=u.onerror=()=>{ if(isCurrentUtterance(u)) shoppingSpeaker.setAttribute('aria-pressed','false'); };
        playSpeech(u);
      }
      function speakShoppingCard(kind,value) {
        if(shoppingScreen.hidden || !true) return;
        const text=kind==='item' ? shoppingItemData[value]?.cardEnglish : shoppingNumberWords[value-1];
        if(!text) return;
        stopShoppingSpeech();
        const u=new SpeechSynthesisUtterance(text),v=voice();
        u.lang=v?.lang || 'en-US'; u.rate=speechRate; u.pitch=1; u._listenScene='shopping'; if(v) u.voice=v;
        playSpeech(u);
      }
      function scheduleShoppingSpeech(delay=40) {
        clearTimeout(shoppingSpeechTimer);
        if(shoppingIntroInProgress) return;
        const session=shoppingSession,index=session?.getState().index,generation=shoppingSpeechGeneration;
        shoppingSpeechTimer=setTimeout(()=>{
          shoppingSpeechTimer=null;
          if(generation===shoppingSpeechGeneration && session===shoppingSession && !shoppingScreen.hidden && session.getState().index===index) speakShopping();
        },delay);
      }
      function scheduleShoppingIntro(delay=0) {
        clearTimeout(shoppingSpeechTimer);
        const session=shoppingSession,generation=shoppingSpeechGeneration;
        shoppingSpeechTimer=setTimeout(()=>{
          shoppingSpeechTimer=null;
          if(generation!==shoppingSpeechGeneration || session!==shoppingSession || shoppingScreen.hidden || !true) return;
          const u=new SpeechSynthesisUtterance("Let's go to the grocery store!"),v=voice();
          u.lang=v?.lang || 'en-US'; u.rate=speechRate; u.pitch=1; u._instructionSpeech=true; u._listenScene='shopping'; if(v) u.voice=v;
          shoppingIntroInProgress=true;
          let settled=false;
          const complete=reason=>{
            if(settled) return;
            settled=true; clearTimeout(shoppingIntroTimer); shoppingIntroTimer=null;
            if(generation!==shoppingSpeechGeneration || session!==shoppingSession || shoppingScreen.hidden) return;
            if(activeUtterance!==u && !(reason==='timeout' && activeUtterance===null)) return;
            shoppingIntroInProgress=false;
            logSpeech('shopping intro complete',{reason});
            scheduleShoppingSpeech(180);
          };
          u.onend=()=>complete('end');
          u.onerror=()=>complete('error');
          playSpeech(u);
          const check=()=>{
            if(settled || generation!==shoppingSpeechGeneration || session!==shoppingSession || shoppingScreen.hidden) return;
            if(activeUtterance===u && speechSynthesis.speaking) { shoppingIntroTimer=setTimeout(check,400); return; }
            complete('timeout');
          };
          shoppingIntroTimer=setTimeout(check,12500);
        },delay);
      }
      function stopShoppingSpeech() { shoppingSpeechGeneration++; clearTimeout(shoppingSpeechTimer); shoppingSpeechTimer=null; clearTimeout(shoppingIntroTimer); shoppingIntroTimer=null; shoppingIntroInProgress=false; stopSpeech(); shoppingSpeaker.setAttribute('aria-pressed','false'); }
      function showShoppingCorrectCat() { shoppingToast.textContent='できたね！'; shoppingToast.classList.add('show'); }
      function hideShoppingCorrectCat() { shoppingToast.classList.remove('show'); shoppingToast.textContent=''; }
      function shoppingVisual(kind,value) {
        if(kind==='number') { const number=document.createElement('span'); number.className='shopping-card-number'; number.dataset.shoppingNumber=String(value); number.style.setProperty('--shopping-number-color',shoppingNumberColors[value-1]); number.textContent=String(value); return number; }
        const item=shoppingItemData[value];
        if(item.sprite) { const sprite=document.createElement('span'); sprite.className='shopping-card-art'; sprite.style.backgroundImage=`url("${item.image}")`; sprite.style.backgroundPosition=item.sprite; return sprite; }
        const image=document.createElement('img'); image.className='shopping-card-art'; image.src=item.image; image.alt=''; image.draggable=false; return image;
      }
      function renderShopping() {
        if(!shoppingSession) return;
        const question=shoppingSession.current(),state=shoppingSession.getState();
        if(question){
          prepare(question.englishInstruction);
          const following=shoppingSession.upcoming();
          if(following)prepare(following.englishInstruction);
          for(const k of question.itemChoices)prepare(shoppingItemData[k].cardEnglish);
          for(const n of question.numberChoices)prepare(shoppingNumberWords[n-1]);
        }
        shoppingInstructionJapanese.textContent=question.japaneseInstruction;
        shoppingInstructionEnglish.textContent=question.englishInstruction;
        for(const kind of ['item','number']) {
          const values=kind==='item' ? question.itemChoices : question.numberChoices;
          const cards=values.map(value=>{
            const card=document.createElement('button'); card.type='button'; card.className='shopping-card'; card.dataset.shoppingKind=kind; card.dataset.shoppingValue=String(value);
            card.setAttribute('aria-label',kind==='item' ? shoppingItemData[value].cardEnglish : String(value));
            card.append(shoppingVisual(kind,value));
            const hint=document.createElement('span'); hint.className='shopping-card-hint';
            const japanese=document.createElement('span'); japanese.className='shopping-card-hint-ja'; japanese.textContent=kind==='item' ? (shoppingItemData[value].cardJapanese || shoppingItemData[value].japanese) : shoppingNumberJapanese[value-1];
            const english=document.createElement('span'); english.className='shopping-card-hint-en'; english.textContent=kind==='item' ? shoppingItemData[value].cardEnglish : shoppingNumberWords[value-1];
            hint.append(english,japanese); card.append(hint);
            if(state.slots[kind]===value) { card.classList.add('in-slot'); card.setAttribute('aria-hidden','true'); card.tabIndex=-1; }
            card.addEventListener('pointerdown',startShoppingDrag);
            card.addEventListener('pointermove',moveShoppingDrag);
            card.addEventListener('pointerup',event=>finishShoppingDrag(event));
            card.addEventListener('pointercancel',event=>finishShoppingDrag(event,true));
            card.addEventListener('lostpointercapture',handleShoppingLostCapture);
            return card;
          });
          shoppingColumns[kind].replaceChildren(...cards);
          const slot=shoppingSlots[kind];
          slot.classList.toggle('filled',state.slots[kind]!==null);
          slot.classList.toggle('locked',state.locked[kind]);
          slot.classList.remove('wrong');
          const content=document.createElement('span'); content.className='shopping-slot-content';
          if(state.slots[kind]!==null) content.append(shoppingVisual(kind,state.slots[kind]));
          slot.replaceChildren(content);
        }
        shoppingFinish.classList.toggle('show',state.phase==='finished');
        if(state.phase==='finished') shoppingStatus.textContent='おかいものは ここまで できたよ';
      }
      function cancelShoppingDrag(reason='cleanup') {
        const drag=shoppingDrag; if(!drag) return;
        shoppingDrag=null;
        if(drag.captureEndTimer) clearTimeout(drag.captureEndTimer);
        if(drag.windowTracking) window.removeEventListener('pointermove',moveShoppingDrag,true);
        drag.card.style.transform=''; drag.card.classList.remove('dragging'); delete drag.card.dataset.shoppingDragHintStep;
        try { if(drag.card.hasPointerCapture(drag.id)) drag.card.releasePointerCapture(drag.id); } catch (_) {}
      }
      function issueShoppingRewardQuestion() {
        const question=shoppingSession?.current(), state=shoppingSession?.getState();
        if(!question || state.phase!=='ready') return;
        coinBridge.issue('listen-and-do:shopping',`shopping-${state.index+1}`,{item:question.itemKey,count:question.count,sceneId:'shopping-scene'});
      }
      function resetShopping({clearHint=false,speechDelay=0}={}) {
        cancelShoppingDrag('reset');
        clearTimeout(shoppingTransitionTimer); shoppingTransitionTimer=null;
        stopShoppingSpeech();
        hideShoppingCorrectCat();
        if(clearHint) setShoppingHintStep(0);
        shoppingSession=createShoppingSession(buildShoppingQuestions());
        coinBridge.start('listen-and-do:shopping');
        issueShoppingRewardQuestion();
        if(shoppingHintStep!==0) coinBridge.hint('listen-and-do:shopping');
        shoppingStatus.textContent='';
        renderShopping();
        scheduleShoppingIntro(speechDelay);
      }
      function startShoppingDrag(event) {
        if(event.button!==0 || shoppingDrag || !shoppingSession || shoppingSession.getState().phase!=='ready') {
          return;
        }
        event.preventDefault(); unlockAudio();
        const card=event.currentTarget;
        shoppingDrag={card,id:event.pointerId,kind:card.dataset.shoppingKind,value:card.dataset.shoppingKind==='number' ? Number(card.dataset.shoppingValue) : card.dataset.shoppingValue,startX:event.clientX,startY:event.clientY,lastX:event.clientX,lastY:event.clientY,tapCandidate:true,finalized:false,captureLost:false,releaseObserved:false,captureEndTimer:null,windowTracking:false};
        card.dataset.shoppingDragHintStep=String(shoppingHintStep);
        card.classList.add('dragging');
        try { card.setPointerCapture(event.pointerId); } catch (_) { cancelShoppingDrag('capture-failed'); }
      }
      function updateShoppingDragPosition(drag,event) {
        if(!Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) return;
        drag.lastX=event.clientX; drag.lastY=event.clientY;
        if(Math.hypot(drag.lastX-drag.startX,drag.lastY-drag.startY)>10) drag.tapCandidate=false;
      }
      function moveShoppingDrag(event) {
        const drag=shoppingDrag; if(!drag || drag.id!==event.pointerId) return;
        if(event.buttons===0) {
          drag.releaseObserved=true;
          updateShoppingDragPosition(drag,event);
          drag.card.style.transform=`translate(${drag.lastX-drag.startX}px,${drag.lastY-drag.startY}px) scale(1.06)`;
          scheduleShoppingCaptureEnd(drag,'pointermove-buttons-zero');
          return;
        }
        if(drag.releaseObserved) { drag.releaseObserved=false;  }
        updateShoppingDragPosition(drag,event);
        drag.card.style.transform=`translate(${drag.lastX-drag.startX}px,${drag.lastY-drag.startY}px) scale(1.06)`;
        if(drag.captureLost) scheduleShoppingCaptureEnd(drag,'capture-lost-still-active');
        else if(drag.captureEndTimer) { clearTimeout(drag.captureEndTimer); drag.captureEndTimer=null; }
      }
      function scheduleShoppingCaptureEnd(drag,reason) {
        if(drag.finalized) return;
        if(drag.captureEndTimer) clearTimeout(drag.captureEndTimer);
        const delay=drag.releaseObserved ? 120 : 2000;
        drag.captureEndTimer=setTimeout(()=>{
          drag.captureEndTimer=null;
          if(shoppingDrag!==drag || drag.finalized || shoppingScreen.hidden) return;
          cancelShoppingDrag('capture-end-timeout');
        },delay);
      }
      function handleShoppingLostCapture(event) {
        const drag=shoppingDrag; if(!drag || drag.id!==event.pointerId || drag.finalized) return;
        drag.captureLost=true;
        if(!drag.windowTracking) { drag.windowTracking=true; window.addEventListener('pointermove',moveShoppingDrag,true); }
        if(event.buttons===0) drag.releaseObserved=true;
        scheduleShoppingCaptureEnd(drag,drag.releaseObserved ? 'lostpointercapture-buttons-zero' : 'lostpointercapture-still-active');
      }
      function shoppingDropSlotForCard(card,kind) {
        const cardRect=card.getBoundingClientRect(), slot=shoppingSlots[kind];
        if(!slot) return null;
        const centerX=(cardRect.left+cardRect.right)/2, centerY=(cardRect.top+cardRect.bottom)/2;
        const slotRect=slot.getBoundingClientRect();
        return centerX>=slotRect.left && centerX<=slotRect.right && centerY>=slotRect.top && centerY<=slotRect.bottom ? kind : null;
      }
      function finishShoppingDrag(event,cancelled=false) {
        const drag=shoppingDrag; if(!drag || drag.id!==event.pointerId || drag.finalized) {
          return;
        }
        drag.finalized=true;
        if(!cancelled && event.type==='pointerup' && !shoppingScreen.hidden && shoppingSession) updateShoppingDragPosition(drag,event);
        const tapped=!cancelled && event.type==='pointerup' && !shoppingScreen.hidden && drag.tapCandidate===true && shoppingSession?.getState().phase==='ready';
        if(tapped) {
          cancelShoppingDrag();
          speakShoppingCard(drag.kind,drag.value);
          return;
        }
        let slotKind=null;
        if(!cancelled && event.type==='pointerup' && !shoppingScreen.hidden && shoppingSession) {
          drag.card.style.transform=`translate(${drag.lastX-drag.startX}px,${drag.lastY-drag.startY}px) scale(1.06)`;
          slotKind=shoppingDropSlotForCard(drag.card,drag.kind);
        }
        const recovery=drag.captureLost ? 'pointerup-after-capture-loss' : drag.releaseObserved ? 'pointerup-after-buttons-zero' : null;
        cancelShoppingDrag();
        if(!slotKind) return;
        const result=shoppingSession.drop(drag.kind,drag.value,slotKind);
        if(result.type!=='placed' && result.type!=='evaluate') return;
        renderShopping();
        if(result.type==='placed') return;
        const session=shoppingSession;
        if(result.wrong.length) {
          wrongSound();
          for(const kind of result.wrong) shoppingSlots[kind].classList.add('wrong');
        } else {
          correctSound();
          if(session.getState().index<4) showShoppingCorrectCat();
        }
        shoppingTransitionTimer=setTimeout(()=>{
          shoppingTransitionTimer=null;
          if(shoppingSession!==session || shoppingScreen.hidden) return;
          hideShoppingCorrectCat();
          const settled=session.settle();
          if(settled.type==='blocked') return;
          if(settled.type==='next' || settled.type==='finished') coinBridge.correct('listen-and-do:shopping');
          if(settled.type==='next') issueShoppingRewardQuestion();
          if(settled.type==='finished') coinBridge.roundEnd('listen-and-do:shopping');
          renderShopping();
          if(settled.type==='retry') shoppingStatus.textContent='もういちど やってみよう';
          else if(settled.type==='next') { shoppingStatus.textContent='つぎの おかいもの'; scheduleShoppingSpeech(); }
          else if(settled.type==='finished') { stopShoppingSpeech(); finishSound(); }
        },result.wrong.length ? 700 : session.getState().index<4 ? 1300 : 600);
      }
      window.addEventListener('pointerup',event=>finishShoppingDrag(event),true);
      window.addEventListener('pointercancel',event=>finishShoppingDrag(event,true),true);
      window.addEventListener('blur',()=>cancelShoppingDrag('window-blur'));
      document.addEventListener('visibilitychange',()=>{ if(document.hidden) cancelShoppingDrag('document-hidden'); });
      function openPlaces() { enterScene('listen'); prepare('Let’s go to the bathroom.',sceneVoice("bathroom"));prepare('Let’s have breakfast!',sceneVoice("breakfast"));prepare('Let’s play in the living room!',sceneVoice("living"));prepare('Let’s get ready for bed!',sceneVoice("bedroom"));prepare('Let’s get ready to go out!',sceneVoice("entrance"));prepare("Let's take a bath!",sceneVoice("bath-time"));prepare("Let's go to the grocery store!"); homeScreen.hidden=true; placeScreen.hidden=false; }
      function backToGames() { resetHintStages(); placeScreen.hidden=true; homeScreen.hidden=false; }
      function prepareSceneImage(sceneElement) {
        if(sceneElement.dataset.imageReady) return;
        sceneElement.classList.add('scene-loading');
        sceneElement.setAttribute('aria-busy','true');
        if(sceneElement.dataset.imageLoading) return;
        sceneElement.dataset.imageLoading='true';
        const source=sceneElement.querySelector('svg image').getAttribute('href');
        const preload=new Image();
        const reveal=()=>{ sceneElement.dataset.imageReady='true'; sceneElement.classList.remove('scene-loading'); sceneElement.removeAttribute('aria-busy'); };
        preload.onload=()=>{ if(preload.decode) preload.decode().then(reveal,reveal); else reveal(); };
        preload.onerror=reveal;
        preload.src=source;
      }
      function openBathroom() { prepareSceneImage(scene); placeScreen.hidden=true; gameScreen.hidden=false; unlockAudio(); voicesReady=true; resetGame(false); sceneSelectSound(); speakSceneIntro('Let’s go to the bathroom.',()=>speak(),'bathroom'); }
      function openBreakfast() { prepareSceneImage(breakfastScene); placeScreen.hidden=true; breakfastScreen.hidden=false; unlockAudio(); resetBreakfast(false); sceneSelectSound(); speakSceneIntro('Let’s have breakfast!',()=>speakBreakfast(),'breakfast'); }
      function openLiving() { prepareSceneImage(livingScene); placeScreen.hidden=true; livingScreen.hidden=false; unlockAudio(); resetLiving(false); sceneSelectSound(); speakSceneIntro('Let’s play in the living room!',()=>speakLiving(),'living'); }
      function openBedroom() { prepareSceneImage(bedroomScene); placeScreen.hidden=true; bedroomScreen.hidden=false; unlockAudio(); resetBedroom(false); sceneSelectSound(); speakSceneIntro('Let’s get ready for bed!',()=>speakBedroom(),'bedroom'); }
      function openEntrance() { prepareSceneImage(entranceScene); placeScreen.hidden=true; entranceScreen.hidden=false; unlockAudio(); resetEntrance(false); sceneSelectSound(); speakSceneIntro('Let’s get ready to go out!',()=>speakEntrance(),'entrance'); }
      function openBathTime() { prepareSceneImage(bathTimeScene); placeScreen.hidden=true; bathTimeScreen.hidden=false; unlockAudio(); resetBathTime(false); sceneSelectSound(); speakSceneIntro("Let's take a bath!",()=>speakBathTime(),'bath-time'); }
      function openShopping() { prepareSceneImage(shoppingScene); placeScreen.hidden=true; shoppingScreen.hidden=false;  unlockAudio(); resetShopping({clearHint:true,speechDelay:0}); sceneSelectSound(); }
      function leaveShopping() { if(shoppingScreen.hidden) return; cancelShoppingDrag('leave-shopping'); clearTimeout(shoppingTransitionTimer); shoppingTransitionTimer=null; stopShoppingSpeech(); hideShoppingCorrectCat(); setShoppingHintStep(0); shoppingSession=null; shoppingScreen.hidden=true;  }
      function cancelListenDrags(reason) { clearTimeout(entranceAdvanceTimer); entranceAdvanceTimer=null; clearTimeout(bathTimeAdvanceTimer); bathTimeAdvanceTimer=null; for(const name of ['bathroom','breakfast','living','bedroom','entrance','bath-time']) listenInteractionControllers[name]?.cancelActive(reason); }
      function backToPlaces() { coinBridge.endAll(); stopSpeech(); leaveShopping(); cancelListenDrags('back-to-places'); resetHintStages(); gameScreen.hidden=true; breakfastScreen.hidden=true; livingScreen.hidden=true; bedroomScreen.hidden=true; entranceScreen.hidden=true; bathTimeScreen.hidden=true; placeScreen.hidden=false; }
      function returnHome() { clearWordTimers(); cancelActionLoading(); coinBridge.endAll(); if(!actionScreen.hidden) clearActionTimers(); stopSpeech(); leaveShopping(); cancelListenDrags('return-home'); resetHintStages(); thinkSay.close(); resetWordCombo(); gameScreen.hidden=true; breakfastScreen.hidden=true; livingScreen.hidden=true; bedroomScreen.hidden=true; entranceScreen.hidden=true; bathTimeScreen.hidden=true; wordScreen.hidden=true; actionScreen.hidden=true; matchModeScreen.hidden=true; placeScreen.hidden=true; homeScreen.hidden=false; }
      document.querySelector('#open-word').addEventListener('click', openWord);
      document.querySelector('#open-listen').addEventListener('click', openPlaces);
      document.querySelector('#back-games').addEventListener('click', backToGames);
      document.querySelector('#open-bathroom').addEventListener('click', openBathroom);
      document.querySelector('#open-breakfast').addEventListener('click', openBreakfast);
      document.querySelector('#open-living').addEventListener('click', openLiving);
      document.querySelector('#open-bedroom').addEventListener('click', openBedroom);
      document.querySelector('#open-entrance').addEventListener('click', openEntrance);
      document.querySelector('#open-bath-time').addEventListener('click', openBathTime);
      document.querySelector('#open-shopping').addEventListener('click', openShopping);
      document.querySelector('#shopping-back').addEventListener('click', backToPlaces);
      document.querySelector('#shopping-home').addEventListener('click', returnHome);

      shoppingHintButton.addEventListener('click',()=>{setShoppingHintStep((shoppingHintStep+1)%3);if(shoppingHintStep!==0)coinBridge.hint('listen-and-do:shopping');});
      shoppingSpeaker.addEventListener('click',()=>{ unlockAudio(); stopShoppingSpeech(); scheduleShoppingSpeech(0); });
      document.querySelector('#shopping-play-again').addEventListener('click',()=>{ unlockAudio(); resetShopping({clearHint:true}); });
      document.querySelector('#breakfast-back').addEventListener('click', backToPlaces);
      document.querySelector('#living-back').addEventListener('click', backToPlaces);
      document.querySelector('#bedroom-back').addEventListener('click', backToPlaces);
      document.querySelector('#entrance-back').addEventListener('click', backToPlaces);
      document.querySelector('#bath-time-back').addEventListener('click', backToPlaces);
      document.querySelector('#bathroom-back').addEventListener('click', backToPlaces);
      document.querySelector('#breakfast-home').addEventListener('click', returnHome);

      breakfastSpeaker.addEventListener('click',()=>{ unlockAudio(); if (!breakfastStarted) resetBreakfast(); else speakBreakfast(true); });
      document.querySelector('#breakfast-play-again').addEventListener('click',()=>{ resetHintStages(); unlockAudio(); resetBreakfast(); });
      document.querySelector('#living-home').addEventListener('click',returnHome);

      livingSpeaker.addEventListener('click',()=>{ unlockAudio(); if(!livingCurrent) resetLiving(false); speakLiving(true); });
      document.querySelector('#living-play-again').addEventListener('click',()=>{ resetHintStages(); unlockAudio(); resetLiving(); });
      document.querySelector('#bedroom-home').addEventListener('click',returnHome);

      bedroomSpeaker.addEventListener('click',()=>{ unlockAudio(); if(!bedroomCurrent)resetBedroom(false); speakBedroom(true); });
      document.querySelector('#bedroom-play-again').addEventListener('click',()=>{ resetHintStages(); unlockAudio(); resetBedroom(); });
      document.querySelector('#entrance-home').addEventListener('click',returnHome);

      entranceSpeaker.addEventListener('click',()=>{ unlockAudio(); if(!entranceCurrent)resetEntrance(false); speakEntrance(true); });
      document.querySelector('#entrance-play-again').addEventListener('click',()=>{ resetHintStages(); unlockAudio(); resetEntrance(); });
      document.querySelector('#bath-time-home').addEventListener('click',returnHome);

      bathTimeSpeaker.addEventListener('click',()=>{ unlockAudio(); if(!bathTimeCurrent)resetBathTime(false); speakBathTime(true); });
      document.querySelector('#bath-time-play-again').addEventListener('click',()=>{ resetHintStages(); unlockAudio(); resetBathTime(); });
      document.querySelector('#word-back').addEventListener('click', closeWord);
      document.querySelector('#word-home').addEventListener('click', returnHome);
      document.querySelector('#match-mode-back').addEventListener('click',closeMatchMode);
      document.querySelector('#match-mode-home').addEventListener('click',returnHome);
      document.querySelector('#open-item-match').addEventListener('click',openItemMatch);
      document.querySelector('#open-action-match').addEventListener('click',openActionMatch);
      document.querySelector('#action-back').addEventListener('click',closeActionMatch);
      document.querySelector('#action-home').addEventListener('click',returnHome);

      actionHintButton.addEventListener('click',()=>{if(actionOpening||actionBoard.inert)return;setActionHintStep((actionHintStep+1)%3);if(actionHintStep!==0)coinBridge.hint('action-match');});
      document.querySelector('#action-speaker').addEventListener('click',()=>{ unlockAudio(); speakAction(true); });
      document.querySelectorAll('[data-action]').forEach(card=>card.addEventListener('click',()=>{ if(actionOpening||actionBoard.inert||actionScreen.hidden||!actionCurrent||card.classList.contains('queued')||card.classList.contains('matched'))return; unlockAudio(); if(card.dataset.action===actionCurrent) { clearTimeout(actionWrongTimer); actionWrongTimer=null; card.classList.add('matched'); card.setAttribute('aria-hidden','true'); card.tabIndex=-1; coinBridge.correct('action-match'); correctSound(); clearTimeout(actionAdvanceTimer); actionAdvanceTimer=setTimeout(()=>{ actionAdvanceTimer=null; selectAction(); },600); } else { coinBridge.wrong("action-match"); wrongSound(); clearTimeout(actionWrongTimer); actionWrongTimer=setTimeout(()=>{ actionWrongTimer=null; speakAction(true); },500); } }));
      document.querySelector('#action-play-again').addEventListener('click',()=>{ unlockAudio(); void startActionRound(); });

      wordSpeaker.addEventListener('click',()=>{ cancelWordRetry(); unlockAudio(); if(!wordCurrent) resetWord(false); speakWord(true); });
      document.querySelector('#word-play-again').addEventListener('click',()=>{ resetHintStages(); unlockAudio(); resetWord(); });
      document.querySelector('#home').addEventListener('click', returnHome);
      speaker.addEventListener('click', () => { unlockAudio(); if (!current) resetGame(false); speak(); });

      function saveSettings() { try { localStorage.setItem(settingsStorageKey,JSON.stringify({speechRate})); } catch (_) {} }
      function applyTextDisplay() { document.body.classList.toggle('text-english',textDisplayStep===1); document.body.classList.toggle('text-bilingual',textDisplayStep===2); const labels=['字幕を表示','英語と日本語の字幕を表示','字幕を非表示']; [kanaButton, breakfastKanaButton, livingKanaButton, bedroomKanaButton, entranceKanaButton, bathTimeKanaButton, wordKanaButton].forEach(control=>{ control.setAttribute('aria-pressed',String(textDisplayStep!==0)); control.setAttribute('aria-label',labels[textDisplayStep]); }); updateCaption(); updateBreakfastCaption(); updateLivingCaption(); updateBedroomCaption(); updateEntranceCaption(); updateBathTimeCaption(); updateWordCaption(); }
      function resetHintStages() { textDisplayStep=0; applyTextDisplay(); setActionHintStep(0); }
      function cycleTextDisplay() { textDisplayStep=(textDisplayStep+1)%3; applyTextDisplay(); if(textDisplayStep!==0){if(!wordScreen.hidden)coinBridge.hint("word-match");else for(const d of Object.values(listenScenes))if(isListenSceneVisible(d))coinBridge.hint("listen-and-do:"+d.name);} }
      [kanaButton, breakfastKanaButton, livingKanaButton, bedroomKanaButton, entranceKanaButton, bathTimeKanaButton, wordKanaButton].forEach(button=>button.addEventListener('click', cycleTextDisplay));
      document.querySelector('#play-again').addEventListener('click', () => { resetHintStages(); unlockAudio(); resetGame(); });
      document.querySelectorAll('.speech-speed-input').forEach(slider=>{ slider.value=String(speechRate); slider.addEventListener('input',()=>{ speechRate=Number(slider.value); document.querySelectorAll('.speech-speed-input').forEach(other=>{ if(other!==slider) other.value=String(speechRate); }); saveSettings(); }); });
      if (true) { speechSynthesis.addEventListener('voiceschanged',onVoicesChanged); voicesReady=getEnglishVoices().length>0; }
      applyTextDisplay();
      function toScenePoint(e) { return toSvgPoint(scene,e); }
      function inside(p, z) { return p[0]>=z[0] && p[0]<=z[2] && p[1]>=z[1] && p[1]<=z[3]; }
      const thinkSay = (() => {
  const leftCards = [
    {word:"I'm",ja:'ぼく',gesture:'me'}, {word:'I want',ja:'ほしい',gesture:'want'},
    {word:'I want to',ja:'したい',gesture:'want-to'}, {word:'Look at',ja:'みて',gesture:'look'},
    {word:'Look! I can',ja:'みて！できるよ',gesture:'proud'}, {word:'Can you',ja:'してくれる？',gesture:'please'},
    {word:'Can I',ja:'してもいい？',gesture:'please'}, {word:"Let's",ja:'しよう',gesture:'lets'}
  ];
  const rightCards = [
    {word:'hungry',ja:'おなかがすいた',kind:'状態',marks:['食べ物']},
    {word:'sleepy',ja:'ねむい',kind:'状態',marks:['眠り']},
    {word:'happy',ja:'うれしい',kind:'状態',marks:[],noDummy:true},
    {word:'a banana',ja:'バナナ',kind:'物',marks:['食べ物']},
    {word:'some milk',ja:'ぎゅうにゅう',kind:'物',marks:['食べ物']},
    {word:'a teddy bear',ja:'くまのぬいぐるみ',kind:'物',marks:['おもちゃ']},
    {word:'the cat',ja:'ねこ',kind:'物',marks:['猫']},
    {word:'the book',ja:'ほん',kind:'物',marks:['本']},
    {word:'the blocks',ja:'ブロック',kind:'物',marks:['積み木','おもちゃ']},
    {word:'go outside',ja:'おそとにいく',kind:'動作',marks:['外']},
    {word:'read the book',ja:'ほんをよむ',kind:'動作',marks:['本']},
    {word:'read me the book',ja:'ぼくにほんをよむ',kind:'動作',marks:['本']},
    {word:'play with the blocks',ja:'ブロックであそぶ',kind:'動作',marks:['積み木','おもちゃ']},
    {word:'build a tower',ja:'タワーをつくる',kind:'動作',marks:['積み木','おもちゃ']},
    {word:'put on my socks',ja:'くつしたをはく',kind:'動作',marks:['着替え']},
    {word:'climb the jungle gym',ja:'ジャングルジムにのぼる',kind:'動作',marks:['外']},
    {word:'get the towel',ja:'タオルをとる',kind:'動作',marks:['タオル']},
    {word:'carry me',ja:'だっこする',kind:'動作',marks:['抱っこ']},
    {word:'clean up',ja:'おかたづけ',kind:'動作',marks:['おもちゃ']}
  ];
  const questions = [
    {leftAnswer:"I'm",rightAnswer:'hungry',sentence:"I'm hungry.",jp:'ぼく、おなかすいた',leftImage:'think-say-me-boy-v2.png.webp',rightImage:'think-say-hungry-boy-v2.png.webp'},
    {leftAnswer:"I'm",rightAnswer:'sleepy',sentence:"I'm sleepy.",jp:'ぼく、ねむい',leftImage:'think-say-me-boy-v2.png.webp',rightImage:'think-say-sleepy-boy-v1.png.webp'},
    {leftAnswer:"I'm",rightAnswer:'happy',sentence:"I'm happy.",jp:'ぼく、うれしい',leftImage:'think-say-me-boy-v2.png.webp',rightImage:'think-say-happy-boy-v1.png.webp'},
    {leftAnswer:'I want',rightAnswer:'a banana',sentence:'I want a banana.',jp:'バナナがほしい',leftImage:'think-say-wanting-boy-v3.png.webp',rightImage:'think-say-banana-v1.png.webp'},
    {leftAnswer:'I want',rightAnswer:'some milk',sentence:'I want some milk.',jp:'ぎゅうにゅうがほしい',leftImage:'think-say-wanting-boy-v3.png.webp',rightImage:'think-say-milk-v2.png.webp'},
    {leftAnswer:'I want',rightAnswer:'a teddy bear',sentence:'I want a teddy bear.',jp:'くまのぬいぐるみがほしい',leftImage:'think-say-wanting-boy-v3.png.webp',rightImage:'think-say-teddy-bear-v1.png.webp'},
    {leftAnswer:'I want to',rightAnswer:'read the book',sentence:'I want to read the book.',jp:'ほんをよみたい',leftImage:'think-say-want-to-boy-v2.png.webp',rightImage:'think-say-reading-boy-v3.png.webp'},
    {leftAnswer:'I want to',rightAnswer:'go outside',sentence:'I want to go outside.',jp:'おそとにいきたい',leftImage:'think-say-want-to-boy-v2.png.webp',rightImage:'think-say-go-outside-boy-v4.png.webp'},
    {leftAnswer:'I want to',rightAnswer:'play with the blocks',sentence:'I want to play with the blocks.',jp:'ブロックであそびたい',leftImage:'think-say-want-to-boy-v2.png.webp',rightImage:'think-say-play-blocks-boy-v1.png.webp'},
    {leftAnswer:'Look at',rightAnswer:'the cat',sentence:'Look at the cat.',jp:'ねこをみて',leftImage:'think-say-look-boy-v1.png.webp',rightImage:'think-say-cat-v1.png.webp'},
    {leftAnswer:'Look at',rightAnswer:'the book',sentence:'Look at the book.',jp:'ほんをみて',leftImage:'think-say-look-boy-v1.png.webp',rightImage:'think-say-book-v1.png.webp'},
    {leftAnswer:'Look at',rightAnswer:'the blocks',sentence:'Look at the blocks.',jp:'ブロックをみて',leftImage:'think-say-look-boy-v1.png.webp',rightImage:'think-say-blocks-v2.png.webp'},
    {leftAnswer:'Can you',rightAnswer:'get the towel',sentence:'Can you get the towel?',jp:'タオルをとってくれる？',leftImage:'think-say-please-boy-v1.png.webp',rightImage:'think-say-get-towel-dad-v1.png.webp'},
    {leftAnswer:'Can you',rightAnswer:'read me the book',sentence:'Can you read me the book?',jp:'ぼくにほんをよんでくれる？',leftImage:'think-say-please-boy-v1.png.webp',rightImage:'think-say-dad-read-v1c.png.webp'},
    {leftAnswer:'Can you',rightAnswer:'carry me',sentence:'Can you carry me?',jp:'だっこしてくれる？',leftImage:'think-say-please-boy-v1.png.webp',rightImage:'think-say-dad-carry-v1b.png.webp'},
    {leftAnswer:'Can I',rightAnswer:'play with the blocks',sentence:'Can I play with the blocks?',jp:'ブロックであそんでもいい？',leftImage:'think-say-please-boy-v1.png.webp',rightImage:'think-say-play-blocks-boy-v1.png.webp'},
    {leftAnswer:'Can I',rightAnswer:'go outside',sentence:'Can I go outside?',jp:'おそとにいってもいい？',leftImage:'think-say-please-boy-v1.png.webp',rightImage:'think-say-go-outside-boy-v4.png.webp'},
    {leftAnswer:'Can I',rightAnswer:'read the book',sentence:'Can I read the book?',jp:'ほんをよんでもいい？',leftImage:'think-say-please-boy-v1.png.webp',rightImage:'think-say-reading-boy-v3.png.webp'},
    {leftAnswer:"Let's",rightAnswer:'play with the blocks',sentence:"Let's play with the blocks.",jp:'いっしょにブロックであそぼう',leftImage:'think-say-lets-boy-v2.png.webp',rightImage:'think-say-play-blocks-boy-v1.png.webp'},
    {leftAnswer:"Let's",rightAnswer:'go outside',sentence:"Let's go outside.",jp:'いっしょにおそとにいこう',leftImage:'think-say-lets-boy-v2.png.webp',rightImage:'think-say-go-outside-boy-v4.png.webp'},
    {leftAnswer:'Look! I can',rightAnswer:'build a tower',sentence:'Look! I can build a tower.',jp:'みて！タワーをつくれるよ',leftImage:'think-say-proud-boy-v1.png.webp',rightImage:'think-say-build-tower-boy-v1.png.webp'},
    {leftAnswer:'Look! I can',rightAnswer:'climb the jungle gym',sentence:'Look! I can climb the jungle gym.',jp:'みて！ジャングルジムにのぼれるよ',leftImage:'think-say-proud-boy-v1.png.webp',rightImage:'think-say-climb-boy-v1.png.webp'},
    {leftAnswer:"Let's",rightAnswer:'clean up',sentence:"Let's clean up.",jp:'いっしょにおかたづけしよう',leftImage:'think-say-lets-boy-v2.png.webp',rightImage:'think-say-clean-up-boy-v3b.png.webp'},
    {leftAnswer:'Look! I can',rightAnswer:'put on my socks',sentence:'Look! I can put on my socks.',jp:'みて！くつしたをはけるよ',leftImage:'think-say-proud-boy-v1.png.webp',rightImage:'think-say-socks-boy-v1.png.webp'}
  ];
  const imageAlts = {
    'think-say-me-boy-v2.png.webp':'男の子が自分の胸を指して話しかけている',
    'think-say-hungry-boy-v2.png.webp':'男の子がおなかに両手を当て、おにぎりを思い浮かべている',
    'think-say-sleepy-boy-v1.png.webp':'青い星柄パジャマの男の子が目をこすりながらあくびをしている',
    'think-say-happy-boy-v1.png.webp':'男の子が笑い目で跳び上がり、両手を高く挙げて喜んでいる',
    'think-say-wanting-boy-v3.png.webp':'男の子が両手をお皿の形にして、ちょうだいの身ぶりをしている',
    'think-say-banana-v1.png.webp':'バナナが1本',
    'think-say-milk-v2.png.webp':'白い牛乳が入った透明なガラスのコップ',
    'think-say-teddy-bear-v1.png.webp':'くまのぬいぐるみが1体',
    'think-say-want-to-boy-v2.png.webp':'男の子がまっすぐ手を挙げている',
    'think-say-reading-boy-v3.png.webp':'男の子が開いた絵本を読んでいる',
    'think-say-go-outside-boy-v4.png.webp':'白いスニーカーを履いた男の子が開いた玄関のドアから外へ歩き出している',
    'think-say-look-boy-v1.png.webp':'男の子が画面の右を指さしている',
    'think-say-cat-v1.png.webp':'黒白の猫が1匹',
    'think-say-book-v1.png.webp':'閉じた赤い絵本が1冊',
    'think-say-blocks-v2.png.webp':'色とりどりの積み木がいくつか並んでいる',
    'think-say-please-boy-v1.png.webp':'男の子が顔の前で手を合わせてお願いしている',
    'think-say-get-towel-dad-v1.png.webp':'パパが棚からピンクのタオルを取っている',
    'think-say-dad-read-v1c.png.webp':'パパがベッドで絵本を読み、男の子がとなりで聞いている',
    'think-say-dad-carry-v1b.png.webp':'パパが両腕で男の子を抱っこし、男の子の足は地面から離れている',
    'think-say-play-blocks-boy-v1.png.webp':'男の子が床で積み木を持って遊んでいる',
    'think-say-build-tower-boy-v1.png.webp':'男の子が積み木の塔のてっぺんに最後の1個を載せている',
    'think-say-climb-boy-v1.png.webp':'白いスニーカーを履いた男の子がジャングルジムの上のほうに登っている',
    'think-say-clean-up-boy-v3b.png.webp':'男の子が車やボールや電車をおもちゃ箱に入れて片付けている',
    'think-say-socks-boy-v1.png.webp':'男の子が床に座って黄色いくつしたをはいている',
    'think-say-lets-boy-v2.png.webp':'男の子が行き先を指して誘っている',
    'think-say-proud-boy-v1.png.webp':'男の子が胸を張って得意げにしている'
  };
  const GAME_LENGTH = 5;
  const publicImagePath = name => name;
  const shuffle = items => {
    const result = [...items];
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i],result[j]] = [result[j],result[i]];
    }
    return result;
  };
  const leftByWord = new Map(leftCards.map(card => [card.word,card]));
  const rightByWord = new Map(rightCards.map(card => [card.word,card]));
  function analyzeQuestion(q) {
    const correctLeft = leftByWord.get(q.leftAnswer), correctRight = rightByWord.get(q.rightAnswer);
    const leftEligible = [], rightEligible = [], leftExcluded = [], rightExcluded = [];
    if (!correctLeft || !correctRight) return {valid:false,reason:'正解カードの定義がない',leftEligible,rightEligible,leftExcluded,rightExcluded,rightPairs:[]};
    for (const card of leftCards) {
      if (card.word === q.leftAnswer) continue;
      if (card.gesture === correctLeft.gesture) leftExcluded.push({word:card.word,reason:'同じ身ぶり'});
      else leftEligible.push(card);
    }
    for (const card of rightCards) {
      if (card.word === q.rightAnswer) continue;
      const shared = card.marks.filter(mark => correctRight.marks.includes(mark));
      if (card.noDummy) rightExcluded.push({word:card.word,reason:'ダミーに使わない'});
      else if (shared.length) rightExcluded.push({word:card.word,reason:`同じ印（${shared.join('・')}）`});
      else rightEligible.push(card);
    }
    const leftPairs = [];
    for (let i = 0; i < leftEligible.length; i++) for (let j = i + 1; j < leftEligible.length; j++) {
      const words = [q.leftAnswer, leftEligible[i].word, leftEligible[j].word];
      if (words.includes('Can I') && (words.includes('Can you') || words.includes('I want to'))) continue;
      leftPairs.push([leftEligible[i], leftEligible[j]]);
    }
    const rightPairs = [];
    for (let i = 0; i < rightEligible.length; i++) for (let j = i + 1; j < rightEligible.length; j++) {
      const pair = [rightEligible[i],rightEligible[j]];
      if (new Set([correctRight.kind,...pair.map(card => card.kind)]).size >= 2) rightPairs.push(pair);
    }
    return {valid:leftPairs.length > 0 && rightPairs.length > 0,correctLeft,correctRight,leftEligible,rightEligible,leftExcluded,rightExcluded,leftPairs,rightPairs};
  }
  const thinkScreen = document.querySelector('#think-screen'), thinkBody = thinkScreen.querySelector('.think-body');
  const $ = id => document.getElementById(`think-${id}`);
  const slots = { left:$('left-slot'), right:$('right-slot') };
  let gameQuestions = [], board = null, index = 0, phase = 'intro', drag = null, hintVisible = false, wrongTimer = 0, speechTimer = 0, speechStartCheckTimer = 0, nextTimer = 0, correctTimer = 0, speechGapTimer = 0, toastTimer = 0;
  let utterance = null;
  let speechBusy = false, pendingCardWord = null, pendingHintWord = null, pendingCorrect = false, speechUnlocked = false;
  let runToken = 0;

  const playableQuestions = questions.filter(q => {
    const result = analyzeQuestion(q);
    if (result.valid) return true;
    console.warn(`Think & Say: ${q.sentence} は左右2枚ずつのダミーを選べません`, {
      reason:result.reason, leftCandidates:result.leftEligible.length,
      rightCandidates:result.rightEligible.length, validRightPairs:result.rightPairs.length
    });
    return false;
  }); // ページを開いた時点で、全問題の候補と右の種類条件を検査する

  function chooseGameQuestions() {
    const pool = shuffle(playableQuestions);
    const chosen = [], usedLeft = new Set(), usedRightImages = new Set();
    const pick = (start,remaining) => {
      if (remaining === 0) return true;
      if (pool.length - start < remaining) return false;
      for (let i = start; i < pool.length; i++) {
        const q = pool[i];
        if (usedLeft.has(q.leftAnswer) || usedRightImages.has(q.rightImage)) continue;
        chosen.push(q); usedLeft.add(q.leftAnswer); usedRightImages.add(q.rightImage);
        if (pick(i + 1,remaining - 1)) return true;
        chosen.pop(); usedLeft.delete(q.leftAnswer); usedRightImages.delete(q.rightImage);
      }
      return false;
    };
    const target = Math.min(GAME_LENGTH,playableQuestions.length);
    for (let count = target; count > 0; count--) {
      if (pick(0,count)) {
        if (count < target) console.warn(`Think & Say: 条件を満たす${target}問を選べず、${count}問にしました`);
        return chosen;
      }
    }
    return [];
  }
  function chooseBoard(q) {
    const candidates = analyzeQuestion(q);
    if (!candidates.valid) throw new Error(`${q.sentence} のダミー候補が足りません`);
    const leftDummies = candidates.leftPairs[Math.floor(Math.random()*candidates.leftPairs.length)];
    const rightDummies = candidates.rightPairs[Math.floor(Math.random() * candidates.rightPairs.length)];
    const picked = {
      left:shuffle([q.leftAnswer,...leftDummies.map(card => card.word)]),
      right:shuffle([q.rightAnswer,...rightDummies.map(card => card.word)])
    };
    return picked;
  }
  function startGame() {
    coinBridge.start("think-and-say");
    cancelThinkDrag();
    gameQuestions = chooseGameQuestions(); index = 0;
    if (gameQuestions.length) renderQuestion();
    else { phase = 'finished'; $('finish').classList.add('show'); setStatus('もんだいを だせなかったよ'); }
  }

  function setStatus(message) { $('status').textContent = message; }
  function showJapanese() { $('jp').textContent = gameQuestions[index].jp; }
  function setHintsVisible(visible) {
    hintVisible = visible;
    thinkBody.classList.toggle('hints-visible',visible);
    $('hint').setAttribute('aria-pressed',String(visible));
    thinkScreen.querySelectorAll('.card-ja').forEach(label => { label.hidden = !visible; });
  }
  function clearTimers() {
    [wrongTimer, speechTimer, speechStartCheckTimer, nextTimer, correctTimer, speechGapTimer, toastTimer].forEach(clearTimeout);
    wrongTimer = speechTimer = speechStartCheckTimer = nextTimer = correctTimer = speechGapTimer = toastTimer = 0;
  }
  function renderQuestion() {
    cancelThinkDrag();
    clearTimers();
    phase = 'choosing'; pendingCardWord = null; pendingHintWord = null; pendingCorrect = false;
    thinkBody.classList.remove('show-correct-copy');
    setHintsVisible(false);
    const q = gameQuestions[index];
    coinBridge.issue("think-and-say", `think-${index+1}`);
    board = chooseBoard(q);
    const upcoming=gameQuestions[index+1];
    if(upcoming)for(const line of [upcoming.leftAnswer,upcoming.rightAnswer,upcoming.sentence])prepare(line,'boy');
    for(const text of [...board.left,...board.right,q.sentence])prepare(text,"boy");
    $('finish').classList.remove('show');
    $('toast').classList.remove('show'); $('jp').textContent = '';
    thinkScreen.querySelector('.joined-card')?.remove();
    thinkScreen.querySelector('.slots').classList.remove('merging');
    const leftVisual = $('left-visual');
    leftVisual.replaceChildren();
    const leftImage = document.createElement('img');
    leftImage.src = publicImagePath(q.leftImage);
    leftImage.alt = imageAlts[q.leftImage] || '男の子の身ぶり';
    leftImage.draggable = false;
    leftVisual.append(leftImage);
    const rightVisual = $('right-visual');
    rightVisual.replaceChildren();
    const rightImage = document.createElement('img');
    rightImage.src = publicImagePath(q.rightImage);
    rightImage.alt = imageAlts[q.rightImage] || '男の子の状態や動作';
    rightImage.draggable = false;
    rightVisual.append(rightImage);
    $('count').textContent = `${index + 1} / ${gameQuestions.length}`;
    for (const side of ['left','right']) {
      slots[side].replaceChildren();
      const speaker = document.createElement('button');
      speaker.type = 'button'; speaker.className = `slot-speaker ${side}`;
      speaker.hidden = true; speaker.textContent = '🔊';
      speaker.setAttribute('aria-label',`${side === 'left' ? '左' : '右'}の正解のカードを聞く`);
      speaker.addEventListener('click', () => {
        if (phase !== 'choosing' || cardIn(side)) return;
        coinBridge.hint('think-and-say');
        unlockAudio();
        pendingHintWord = side === 'left' ? gameQuestions[index].leftAnswer : gameQuestions[index].rightAnswer;
        continueSpeech();
      });
      slots[side].append(speaker);
      const bank = $(`${side}-bank`); bank.replaceChildren();
      board[side].forEach((word, n) => {
        const home = document.createElement('div'); home.className = 'think-home'; home.dataset.home = `${side}-${n}`;
        const card = document.createElement('div'); card.className = `card ${side}`;
        const copy = document.createElement('span'); copy.className = 'card-copy';
        const english = document.createElement('span'); english.className = 'card-en'; english.textContent = word;
        const japanese = document.createElement('span'); japanese.className = 'card-ja';
        japanese.textContent = (side === 'left' ? leftByWord : rightByWord).get(word).ja;
        japanese.hidden = true;
        copy.append(english,japanese); card.append(copy);
        card.dataset.side = side; card.dataset.word = word; card.dataset.home = home.dataset.home;
        card.setAttribute('role','button'); card.setAttribute('aria-label',`${word} のカード。${side === 'left' ? '青' : 'オレンジ'}の枠へドラッグ`);
        card.addEventListener('pointerdown', startDrag); home.append(card); bank.append(home);
      });
    }
    setStatus('');
  }
  function cardIn(side) { return slots[side].querySelector('.card'); }
  function hideSpeaker(side) {
    const speaker = slots[side].querySelector('.slot-speaker');
    if (speaker) { speaker.hidden = true; speaker.classList.remove('pop'); }
  }
  function showSpeaker(side) {
    const speaker = slots[side].querySelector('.slot-speaker');
    if (!speaker || cardIn(side)) return;
    speaker.hidden = false;
    speaker.classList.add('pop'); // 表示時だけ1回弾む
  }
  function sendHome(card) {
    const home = thinkScreen.querySelector(`[data-home="${card.dataset.home}"].think-home`);
    if (!home) return;
    home.append(card); home.classList.remove('empty');
  }
  function placeCard(card, side) {
    hideSpeaker(side);
    slots[side].append(card);
    thinkScreen.querySelector(`[data-home="${card.dataset.home}"].think-home`)?.classList.add('empty');
  }
  function pointInside(rect, x, y, pad = 0) { return x >= rect.left-pad && x <= rect.right+pad && y >= rect.top-pad && y <= rect.bottom+pad; }
  function candidateAt(x, y, side) {
    const slot = slots[side];
    return pointInside(slot.getBoundingClientRect(),x,y) ? slot : null;
  }
  function clearHighlight() { Object.values(slots).forEach(s => s.classList.remove('active')); }
  function updateHighlight(x, y, side) {
    clearHighlight();
    const slot = candidateAt(x,y,side);
    if (slot && (!cardIn(side) || cardIn(side) === drag?.card)) slot.classList.add('active');
  }
  function startDrag(event) {
    if (phase !== 'choosing' || event.button !== 0) return;
    event.preventDefault();
    unlockAudio();
    const card = event.currentTarget;
    requestCardSpeech(card.dataset.word);
    if (drag) return; // 読み上げはするが、同時に動かすカードは1枚だけ
    const rect = card.getBoundingClientRect();
    try { card.setPointerCapture(event.pointerId); } catch (_) { return; }
    const origin = card.parentElement;
    const ghost = card.cloneNode(true);
    ghost.classList.add('dragging'); ghost.setAttribute('aria-hidden','true');
    ghost.style.width = `${rect.width}px`; ghost.style.height = `${rect.height}px`;
    ghost.style.position = 'fixed'; ghost.style.left = `${rect.left}px`; ghost.style.top = `${rect.top}px`;
    thinkScreen.append(ghost); card.style.opacity = '0';
    drag = { card, ghost, origin, pointerId:event.pointerId, offsetX:event.clientX-rect.left, offsetY:event.clientY-rect.top, lastX:event.clientX, lastY:event.clientY, captureLost:false, releaseObserved:false, releaseDeadline:null, endTimer:null, windowTracking:false };
    card.addEventListener('pointermove', moveDrag);
    card.addEventListener('pointerup', endDrag);
    card.addEventListener('pointercancel', cancelDrag);
    card.addEventListener('lostpointercapture', lostDragCapture);
    window.addEventListener('pointerup', endDrag, true);
    window.addEventListener('pointercancel', cancelDrag, true);
    updateHighlight(event.clientX,event.clientY,card.dataset.side);
  }
  function scheduleThinkDragEnd(active) {
    if (active.endTimer) clearTimeout(active.endTimer);
    if (active.releaseObserved && !active.releaseDeadline) active.releaseDeadline=Date.now()+120;
    const delay=active.releaseObserved ? Math.max(0,active.releaseDeadline-Date.now()) : 2000;
    active.endTimer=setTimeout(() => {
      if (drag===active) finishDrag(active.pointerId,active.lastX,active.lastY,true);
    },delay);
  }
  function moveDrag(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    drag.lastX = event.clientX; drag.lastY = event.clientY;
    drag.ghost.style.left = `${event.clientX-drag.offsetX}px`;
    drag.ghost.style.top = `${event.clientY-drag.offsetY}px`;
    updateHighlight(event.clientX,event.clientY,drag.card.dataset.side);
    if (event.buttons === 0) {
      drag.releaseObserved=true;
      scheduleThinkDragEnd(drag);
    } else if (drag.releaseObserved) {
      drag.releaseObserved=false;
      drag.releaseDeadline=null;
      if (drag.captureLost) scheduleThinkDragEnd(drag);
      else { clearTimeout(drag.endTimer); drag.endTimer=null; }
    } else if (drag.captureLost) scheduleThinkDragEnd(drag);
  }
  function trackThinkPointer(event) {
    if (event.target!==drag?.card) moveDrag(event);
  }
  function stopFloating(active) {
    const card = active.card;
    if (active.endTimer) clearTimeout(active.endTimer);
    if (active.windowTracking) window.removeEventListener('pointermove',trackThinkPointer,true);
    window.removeEventListener('pointerup',endDrag,true);
    window.removeEventListener('pointercancel',cancelDrag,true);
    active.ghost.remove(); card.style.opacity = '';
    card.removeEventListener('pointermove',moveDrag);
    card.removeEventListener('pointerup',endDrag);
    card.removeEventListener('pointercancel',cancelDrag);
    card.removeEventListener('lostpointercapture',lostDragCapture);
    try { if (card.hasPointerCapture(active.pointerId)) card.releasePointerCapture(active.pointerId); } catch (_) { /* 既に解除済み */ }
    clearHighlight();
  }
  function restoreOrigin(active) {
    const {card,origin} = active;
    origin.append(card);
    if (origin.classList.contains('think-home')) origin.classList.remove('empty');
  }
  function cancelDrag(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    finishDrag(event.pointerId,drag.lastX,drag.lastY,true);
  }
  function lostDragCapture(event) {
    if (!drag || event.pointerId !== drag.pointerId) return;
    drag.captureLost=true;
    if (!drag.windowTracking) { drag.windowTracking=true; window.addEventListener('pointermove',trackThinkPointer,true); }
    if (event.buttons===0) drag.releaseObserved=true;
    scheduleThinkDragEnd(drag);
  }
  function endDrag(event) {
    if (event.type!=='pointerup' || thinkScreen.hidden) { if (thinkScreen.hidden) cancelThinkDrag(); return; }
    finishDrag(event.pointerId,event.clientX,event.clientY,false,true);
  }
  function cancelThinkDrag() {
    if (drag) finishDrag(drag.pointerId,drag.lastX,drag.lastY,true);
  }
  function finishDrag(pointerId,x,y,cancelled = false,confirmedUp = false) {
    if (!drag || pointerId !== drag.pointerId || (!cancelled && !confirmedUp)) return;
    const active = drag;
    drag = null; // pointerup・pointercancel・lostpointercapture が続いても1回だけ処理する
    const {card,origin} = active;
    const side = card.dataset.side;
    const target = cancelled ? null : candidateAt(x,y,side);
    const ownHome = thinkScreen.querySelector(`[data-home="${card.dataset.home}"].think-home`);
    const returnHome = !cancelled && origin.classList.contains('slot') && ownHome && pointInside(ownHome.getBoundingClientRect(),x,y,12);
    stopFloating(active);
    if (cancelled) { restoreOrigin(active); return; }
    if (target && (!cardIn(side) || cardIn(side) === card)) {
      if (origin === target) { restoreOrigin(active); return; }
      placeCard(card,side);
      judgeIfReady();
    } else if (returnHome) {
      sendHome(card); setStatus('カードを もとのばしょに もどしたよ');
    } else {
      restoreOrigin(active);
    }
  }
  window.addEventListener('blur',cancelThinkDrag);
  document.addEventListener('visibilitychange',()=>{ if(document.hidden) cancelThinkDrag(); });
  const IS_IOS_WEBKIT=/iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
  function celebrateThink() { celebrate('できたね！','right',$('toast')); }
  function judgeIfReady() {
    if (phase !== 'choosing') return;
    const left = cardIn('left'), right = cardIn('right');
    if (!left || !right) { setStatus('もういちまい いれてね'); return; }
    const q = gameQuestions[index];
    const wrong = [left,right].filter((card,i) => card.dataset.word !== (i === 0 ? q.leftAnswer : q.rightAnswer));
    if (!wrong.length) { succeed(); return; }
    phase = 'rejecting'; wrongSound();
    wrong.forEach(c => c.classList.add('reject'));
    setStatus('もういちど、えを みてみよう');
    wrongTimer = setTimeout(() => {
      wrong.forEach(c => {
        c.classList.remove('reject'); sendHome(c);
        showSpeaker(c.dataset.side);
      });
      phase = 'choosing';
    },430);
  }

  // The MP3 engine cancels silently. Release the lesson's playback state too.
  const suspendLessonAudio=()=>{
    pendingCardWord=pendingHintWord=null;
    const interrupted=activeUtterance;
    stopShoppingSpeech();
    if(interrupted?._thinkSequential) interrupted.onerror?.(new Event('error'));
    for(const d of Object.values(listenScenes)) d.speaker.setAttribute('aria-pressed','false');
    actionSpeaker.setAttribute('aria-pressed','false');
    wordSpeaker.setAttribute('aria-pressed','false');
  };
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendLessonAudio();});
  window.addEventListener('pagehide',suspendLessonAudio);
  enterScene('home');prepare("Let's play!");
  function requestCardSpeech(word) {
    pendingCardWord = word; // 再生中に続けて触れたら、最後の1枚だけ残す
    continueSpeech();
  }
  function continueSpeech() {
    if (speechBusy || speechGapTimer) return;
    if (pendingHintWord === null && pendingCardWord === null) {
      if (pendingCorrect) beginCorrectFeedback();
      return;
    }
    const word = pendingHintWord !== null ? pendingHintWord : pendingCardWord;
    if (pendingHintWord !== null) pendingHintWord = null;
    else pendingCardWord = null;
    speechBusy = true;
    speakOnce(word, timedOut => {
      speechBusy = false;
      if (timedOut) {
        // 詰まった声を取り消した直後に次を speak() しない。
        speechGapTimer = setTimeout(() => { speechGapTimer = 0; continueSpeech(); },600);
      } else continueSpeech();
    });
  }
  function speakOnce(text, done) {
    if (!true) {  done(false); return; }
    const speechRun = runToken;
    let completed = false, started = false;
    const engine = speechSynthesis;
    const maxWait = 15000; // MP3 loading is not a short TTS startup timeout.
    const finish = (reason, needsGap = false) => {
      if (completed || speechRun !== runToken) return;
      completed = true;
      clearTimeout(speechTimer); clearTimeout(speechStartCheckTimer);
      
      if (activeUtterance === utterance) activeUtterance = null;
      if (speechStartTimer) clearTimeout(speechStartTimer);
      utterance = null; done(needsGap);
    };
    try {
      const selectedVoice = voice();
      utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = selectedVoice?.lang || 'en-US';
      utterance.rate = speechRate; utterance.pitch = 1; utterance.volume = 1;
      if (selectedVoice) utterance.voice = selectedVoice;
      utterance.onstart = () => {
        started = true; clearTimeout(speechStartCheckTimer);
        if (!speechUnlocked) { speechUnlocked = true;  }
        
      };
      utterance.onend = () => finish('onend');
      utterance.onerror = event => {  finish('onerror'); };
      if (IS_SAFARI || IS_IOS_WEBKIT) engine.resume();
      utterance._thinkSequential = true; playSpeech(utterance);
      
      speechStartCheckTimer = setTimeout(() => {
        if (completed || started) return;
        if (engine.speaking) {  return; }
        const stuck = engine.pending;
        if (stuck) {
          utterance.onstart = utterance.onend = utterance.onerror = null;
          try { engine.cancel(); } catch (_) { /* 進行は止めない */ }
        }
        finish('no-start timeout',stuck);
      },12000);
      speechTimer = setTimeout(() => {
        if (completed) return;
        const active = engine.speaking || engine.pending;
        if (active) {
          utterance.onstart = utterance.onend = utterance.onerror = null;
          try { engine.cancel(); } catch (_) { /* 進行は止めない */ }
        }
        finish('duration timeout',active);
      },maxWait);
    } catch (error) {
       finish('onerror');
    }
  }
  function advanceAfterCorrect() {
    if (phase !== 'speaking') return;
    phase = 'advancing';
    nextTimer = setTimeout(() => {
      if (index + 1 < gameQuestions.length) { index++; renderQuestion(); }
      else { coinBridge.roundEnd('think-and-say'); phase = 'finished'; $('finish').classList.add('show'); }
    },900);
  }
  function joinCorrectCards() {
    const q = gameQuestions[index];
    const joined = document.createElement('div');
    joined.className = 'joined-card';
    joined.setAttribute('aria-label',q.sentence);
    joined.innerHTML = `<span class="joined-half left"></span><span class="joined-half right"></span>`;
    joined.querySelector('.left').textContent = q.leftAnswer;
    joined.querySelector('.right').textContent = q.rightAnswer + (q.sentence.match(/[.!?]$/)?.[0] || '');
    thinkScreen.querySelector('.slots').append(joined);
    thinkScreen.querySelector('.slots').classList.add('merging');
    requestAnimationFrame(() => requestAnimationFrame(() => joined.classList.add('together')));
  }
  function beginCorrectFeedback() {
    if (!pendingCorrect) return;
    pendingCorrect = false; phase = 'celebrating';
    correctSound(); celebrateThink();
    correctTimer = setTimeout(() => {
      if (phase !== 'celebrating') return;
      phase = 'merging'; joinCorrectCards();
      correctTimer = setTimeout(() => {
        if (phase !== 'merging') return;
        phase = 'speaking'; showJapanese(); setStatus(gameQuestions[index].sentence);
        thinkBody.classList.add('show-correct-copy');
        speechBusy = true;
        speakOnce(gameQuestions[index].sentence, () => {
          speechBusy = false;
          advanceAfterCorrect();
        });
      },580);
    },450);
  }
  function succeed() {
    coinBridge.correct("think-and-say");
    hideSpeaker('left'); hideSpeaker('right');
    setHintsVisible(false);
    phase = 'waiting-correct'; setStatus('');
    pendingCorrect = true;
    continueSpeech();
  }
  $('hint').addEventListener('click', () => { if (phase === 'choosing' || phase === 'rejecting') { coinBridge.hint('think-and-say'); setHintsVisible(!hintVisible); } });
  // 共通ヘッダーの戻る・ホームはホーム画面へ戻す。
  $('proto-back').addEventListener('click', returnHome);
  $('proto-home').addEventListener('click', returnHome);
  $('boy').addEventListener('error', () => { const fallback = document.createElement('span'); fallback.className = 'fallback'; fallback.textContent = '👦'; $('boy').replaceWith(fallback); });
  $('restart').addEventListener('click', () => { setHintsVisible(false); unlockAudio(); startGame(); });
  getEnglishVoices(); // 入場前から声一覧の読み込みを促し、イントロの待ちを短くする
  
  async function openThink() {
    enterScene('think');prepare("Let's play!");
    const currentRun = ++runToken;
    homeScreen.hidden = true;
    thinkScreen.hidden = false;
    $('finish').classList.remove('show');
    unlockAudio(); // ゲーム選択のタップ内でWeb Audioをresumeする
    speechBusy=true;
    startGame();
    if(currentRun!==runToken || thinkScreen.hidden)return;
      speakOnce("Let's play!", needsGap => {
        speechBusy=false;
        if (needsGap) speechGapTimer=setTimeout(() => { speechGapTimer=0; continueSpeech(); },600);
        else continueSpeech();
      });

  }
  function closeThink() {
    enterScene('home');prepare("Let's play!");
    runToken++;
    clearTimers();
    cancelThinkDrag();
    pendingCardWord = pendingHintWord = null;
    pendingCorrect = false;
    speechBusy = false;
    setHintsVisible(false);
    phase = 'intro';
    thinkScreen.hidden = true;
  }
  document.querySelector('#open-think').addEventListener('click',openThink);
  return {close:closeThink};
      })();
    })();
  