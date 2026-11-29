// Shared presentation only: balances are supplied after an authoritative IndexedDB read.
export function attachGameRewardUI(){
 const ids=['word','action','game','breakfast','living','bedroom','entrance','bath-time','shopping','think'];
 const badges=[];const shown=new Set();let popup,popTimer,previousHidden;
 for(const id of ids){const screen=document.getElementById(id+'-screen'),header=screen?.querySelector('.screen-header');if(!header)continue;header.classList.add('game-reward-header');
  const badge=document.createElement('span');badge.className='header-wallet';badge.dataset.status='loading';badge.setAttribute('role','status');badge.setAttribute('aria-live','polite');badge.setAttribute('aria-label','コインを読み込み中');badge.innerHTML='<span class="coin-icon" aria-hidden="true"></span><span class="header-wallet-count">…</span>';header.querySelector('.controls').append(badge);badges.push(badge);
 }
 function wallet(balance){const ready=Number.isSafeInteger(balance)&&balance>=0;for(const badge of badges){const value=ready?String(balance):'…',count=badge.querySelector('.header-wallet-count');badge.dataset.status=ready?'ready':'error';badge.dataset.digits=String(value.length);count.textContent=ready&&value.length>6?new Intl.NumberFormat('ja-JP',{notation:'compact',maximumFractionDigits:0}).format(balance):value;count.style.fontSize=value.length<=3?'15px':value.length===4?'13px':'10px';badge.title=ready?`コイン ${value}まい`:'コインを確認できません';badge.setAttribute('aria-label',badge.title);}}
 function clearPop(){clearTimeout(popTimer);popTimer=null;if(popup){popup.remove();popup=null;}const anchor=document.querySelector('#word-screen .word-combo');anchor?.classList.remove('is-reward-pop');const content=anchor?.querySelector('.word-combo-content');if(content){if(previousHidden===null)content.removeAttribute('aria-hidden');else if(previousHidden!==undefined)content.setAttribute('aria-hidden',previousHidden);}previousHidden=undefined;}
 function fitPop(){if(!popup?.isConnected)return;
  // Measure the actual styled copy at its natural single-line width, without scaling text.
  const probe=popup.cloneNode(true);probe.dataset.layout='one';probe.setAttribute('aria-hidden','true');probe.removeAttribute('aria-live');probe.removeAttribute('role');Object.assign(probe.style,{visibility:'hidden',width:'max-content',maxWidth:'none',height:'auto',inset:'auto',animation:'none',transform:'none'});popup.parentElement.append(probe);const required=probe.offsetWidth;probe.remove();popup.dataset.layout=required+1<=popup.offsetWidth?'one':'two';
 }
 const comboAnchor=document.querySelector('#word-screen .word-combo');
 if(typeof ResizeObserver==='function')new ResizeObserver(fitPop).observe(comboAnchor);
 window.addEventListener('resize',fitPop);document.fonts?.ready.then(fitPop);
 function combo(event){if(event.game!=='word-match'||shown.has(event.eventId)||event.coins!==1)return;shown.add(event.eventId);const screen=document.getElementById('word-screen');if(screen.hidden||document.getElementById('word-finish').classList.contains('show'))return;
  clearPop();const anchor=screen.querySelector('.word-combo'),content=anchor.querySelector('.word-combo-content');previousHidden=content.getAttribute('aria-hidden');content.setAttribute('aria-hidden','true');anchor.classList.add('is-reward-pop');popup=document.createElement('span');popup.className='combo-coin-pop';popup.setAttribute('role','status');popup.setAttribute('aria-live','polite');popup.dataset.eventId=event.eventId;const comboText=document.createElement('strong'),rewardText=document.createElement('span');comboText.textContent=`${event.combo} COMBO!`;rewardText.textContent='+1 COIN';popup.append(comboText,document.createTextNode(' '),rewardText);anchor.append(popup);fitPop();popTimer=setTimeout(clearPop,1100);
 }
 new MutationObserver(()=>{if(document.getElementById('word-finish').classList.contains('show'))clearPop();}).observe(document.getElementById('word-finish'),{attributes:true,attributeFilter:['class']});
 new MutationObserver(()=>{if(document.getElementById('word-screen').hidden)clearPop();}).observe(document.getElementById('word-screen'),{attributes:true,attributeFilter:['hidden']});
 return{wallet,combo,progress(current){if(current?.game==='word-match')document.getElementById('word-screen').dataset.combo=String(current.combo);}};
}
