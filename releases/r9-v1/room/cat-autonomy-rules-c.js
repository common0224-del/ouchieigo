// Preview-only policy. Asset timings and the fixed demonstration are independent.
export const CAT_AUTONOMY_RULES=Object.freeze({
  dwellMs:Object.freeze({sitting:[3000,6000,12000],lying:[8000,16000,30000],sleeping:[30000,45000,60000]}),
  weights:Object.freeze({sitting:{hold:35,walking:25,lying:20},lying:{hold:40,sleeping:30,sitting:20},sleeping:{hold:85,lying:15}}),
  walkLengths:Object.freeze({'7':10,'8':20,'9':25,'10':25,'11':15,'12':5}),
  decisionMs:[1000,2000],retryMs:10000,wakeLyingMs:800,activitySittingMs:800,restSpaceWeight:6,
  // Conservative floor-space envelopes, not transparent image rectangles or 3D meshes.
  body:Object.freeze({walking:{col:.46,row:.46},sitting:{col:.38,row:.38},lying:{col:.50,row:.44},sleeping:{col:.52,row:.46},
    yawn:{col:.38,row:.38},'ear-scratch':{col:.46,row:.44},
    stretch:{col:.64,row:.48},roll:{col:.64,row:.48},
    'sit-tail-wag':{col:.48,row:.42},'lie-tail-wag':{col:.57,row:.46}}),
  furnitureMargin:.03,
  tempo:'normal',gestureCheckMs:[2000,4000],gestureGapMs:15000,minGestureStableMs:1000,
  gestures:Object.freeze({
    yawn:{states:['sitting'],exitState:'sitting',durationMs:2800,cooldownMs:120000,probability:.20},
    'ear-scratch':{states:['sitting'],exitState:'sitting',durationMs:2000,cooldownMs:120000,probability:.18},
    stretch:{states:['lying'],exitState:'lying',durationMs:1100,cooldownMs:180000,probability:.20,activityBridge:true},
    roll:{states:['lying'],exitState:'lying',durationMs:2400,cooldownMs:180000,probability:.20},
    'sit-tail-wag':{states:['sitting'],exitState:'sitting',durationMs:2200,cooldownMs:10000,probability:.20},
    'lie-tail-wag':{states:['lying'],exitState:'lying',durationMs:2200,cooldownMs:10000,probability:.20},
  }),
});
export function seededCatRandom(seed=1){
  let state=Number(seed)>>>0;
  return ()=>{state=(state+0x6D2B79F5)>>>0;let t=state;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
}
export function chooseCatWeight(weights,rng){
  const entries=Object.entries(weights).filter(([,w])=>Number.isFinite(w)&&w>0);
  const total=entries.reduce((n,[,w])=>n+w,0);
  if(!total)return null;
  let value=rng()*total;
  for(const [key,w] of entries){value-=w;if(value<0)return key;}
  return entries.at(-1)[0];
}
export function catDwellMs(state,rng,rules=CAT_AUTONOMY_RULES){
  const [min,mode,max]=rules.dwellMs[state],u=rng(),split=(mode-min)/(max-min);
  return Math.round(u<split?min+Math.sqrt(u*(max-min)*(mode-min)):max-Math.sqrt((1-u)*(max-min)*(max-mode)));
}

// Explicit opt-in only: speeds up selection/rests, never the sprite frame durations.
export function catAutonomyRulesFor(tempo='normal'){
  if(tempo!=='diagnostic')return CAT_AUTONOMY_RULES;
  return {...CAT_AUTONOMY_RULES,tempo:'diagnostic',walkLengths:{'1':30,'2':40,'3':30},
    dwellMs:{sitting:[2000,3500,5000],lying:[3000,5500,8000],sleeping:[5000,7000,11000]},
    decisionMs:[1000,2000],gestureCheckMs:[700,1100],gestureGapMs:800,minGestureStableMs:600,
    gestures:Object.fromEntries(Object.entries(CAT_AUTONOMY_RULES.gestures).map(([id,g])=>[id,{...g,
      cooldownMs:id.includes('tail-wag')?2500:6000,probability:id.includes('tail-wag')?.12:.38}])),
  };
}
