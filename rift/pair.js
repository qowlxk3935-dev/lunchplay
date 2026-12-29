/* Rift Rush: Pair Survival. Original card-exchange / pursuit mode.
 * Cards and selections remain host-private. All exchanges in a turn resolve atomically.
 */
const RIFT_PAIR_ROUNDS=12,RIFT_PAIR_PICK_MS=9000,RIFT_PAIR_REVEAL_MS=4000;
const RIFT_PAIR_ITEMS=[
 {icon:'◆',name:'리프트 코어'}, {icon:'👓',name:'안경'}, {icon:'📕',name:'책'},
 {icon:'🥬',name:'양배추'}, {icon:'☕',name:'컵'}, {icon:'☂️',name:'우산'},
 {icon:'🔑',name:'열쇠'}, {icon:'⏰',name:'알람시계'}
];
function riftPairActive(x=state.extra){return x.roster.filter(p=>p.hp>0&&!p.escaped)}
function riftPairDeal(ids){
 // Two random rings give each racer four distinct numeric cards; every value occurs
 // an even number of times across the table. One unpaired core keeps a clear loser.
 const hands=Object.create(null);ids.forEach(id=>hands[id]=[]);
 for(let cycle=0;cycle<2;cycle++){
  const ring=partyShuffle(ids);
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length];
   const pool=Array.from({length:7},(_,n)=>n+1).filter(n=>!hands[a].includes(n)&&!hands[b].includes(n));
   const n=pool[random(pool.length)];hands[a].push(n);hands[b].push(n);
  }
 }
 hands[ids[random(ids.length)]].push(0);
 for(const id of ids)hands[id]=partyShuffle(hands[id]);
 return hands;
}
function riftPairStart(){
 if(state.players.length>6){notice('페어 서바이벌은 최대 6명까지 참여할 수 있어요.');return}
 const roster=state.players.map(p=>({...p,bot:mode==='demo'&&p.id.startsWith('bot')})).concat(riftBotRoster());
 if(roster.length<3){notice('페어 서바이벌은 3명 이상 필요해요.');return}
 clearExtra();notice('');state.round++;state.phase='playing';state.result='';state.history=[];state.submitted=[];
 state.extra={mode:'pair',stage:'pick',step:0,wave:0,moveWave:0,speed:0,deadline:0,
  roster:roster.map((p,i)=>({id:p.id,name:p.name,bot:!!p.bot,color:RIFT_COLORS[i],pos:3,hp:3,escaped:false,escapeTurn:0,eliminated:0})),
  handCounts:{},pickers:[],targets:{},shuffled:[],reveal:[],duelNext:null,loser:null,lossReason:'',coreHolder:null};
 extraSecret={hands:riftPairDeal(roster.map(p=>p.id)),choices:Object.create(null),lastIncoming:Object.create(null),lastResult:Object.create(null),exchange:Object.create(null),
  speeds:roster.length>=6?[1,1,1,1,1,2,2,2,2,3,3,3]:roster.length===5?[1,1,1,1,2,2,2,2,3,3,3,3]:[1,1,1,2,2,2,2,3,3,3,3,4]};
 riftPairCounts();riftPairOpen();
}
function riftPairCounts(){
 const x=state.extra,q=extraSecret;
 x.handCounts=Object.fromEntries(x.roster.map(p=>[p.id,q.hands[p.id].length]));
}
function riftPairPrivate(id){
 const q=extraSecret,ex=q?.exchange?.[id];return {hand:(q?.hands[id]||[]).slice(),selected:q?.choices[id]??null,incoming:q?.lastIncoming[id]??null,lastResult:q?.lastResult?.[id]?{...q.lastResult[id]}:null,
  exchange:ex?{...ex,before:ex.before.slice()}:null};
}
function riftPairOpen(){
 const x=state.extra,q=extraSecret,active=riftPairActive(x),ids=active.map(p=>p.id);
 x.step++;x.stage='pick';x.speed=q.speeds[x.step-1];x.deadline=Date.now()+RIFT_PAIR_PICK_MS;x.reveal=[];
 x.shuffled=[];x.targets={};state.submitted=[];q.choices=Object.create(null);q.lastIncoming=Object.create(null);q.exchange=Object.create(null);
 if(ids.length===2){
  // Last two racers draw alternately rather than trading both ways, so the final
  // unpaired core cannot get stuck in an endless simultaneous one-card swap.
  const picker=ids.includes(x.duelNext)?x.duelNext:ids[random(2)],target=ids.find(id=>id!==picker);
  x.pickers=[picker];x.targets[picker]=target;x.duelNext=target;
 }else{
  x.pickers=ids.slice();ids.forEach((id,i)=>x.targets[id]=ids[(i+1)%ids.length]);
 }
 for(const p of active)if(p.bot&&q.hands[p.id].length>1)q.hands[p.id]=partyShuffle(q.hands[p.id]);
 broadcast();
 extraLater(()=>{
  if(x.stage!=='pick')return;
  for(const p of active)if(p.bot&&x.pickers.includes(p.id)&&!Object.hasOwn(q.choices,p.id))riftPairRecord(p.id,random(q.hands[x.targets[p.id]].length));
  if(!riftPairResolve())broadcast();
 },1400+random(600),true);
 extraLater(()=>{
  if(x.stage!=='pick')return;
  for(const id of x.pickers)if(!Object.hasOwn(q.choices,id))riftPairRecord(id,random(q.hands[x.targets[id]].length));
  riftPairResolve();
 },RIFT_PAIR_PICK_MS);
}
function riftPairRecord(id,index){
 const x=state.extra,q=extraSecret,target=x.targets[id];
 if(x.stage!=='pick'||!x.pickers.includes(id)||Object.hasOwn(q.choices,id)||!target||!Number.isInteger(index)||index<0||index>=q.hands[target]?.length)return false;
 q.choices[id]=index;state.submitted.push(id);return true;
}
function riftPairCanShuffle(id){
 const x=state.extra;
 if(x.stage!=='pick'||!riftPairActive(x).some(p=>p.id===id)||x.handCounts[id]<2||x.shuffled.includes(id))return false;
 const picker=x.pickers.find(p=>x.targets[p]===id);
 return !!picker&&!state.submitted.includes(picker);
}
function riftPairAction(id,t,v){
 const x=state.extra,q=extraSecret;
 if(x.stage!=='pick'||!v||v.step!==x.step)return;
 if(t==='rift-pair-shuffle'){
  if(!riftPairCanShuffle(id))return;
  q.hands[id]=partyShuffle(q.hands[id]);x.shuffled.push(id);broadcast();return;
 }
 if(t!=='rift-pair-pick'||!riftPairRecord(id,v.index))return;
 if(!riftPairResolve())broadcast();
}
function riftPairResolve(){
 const x=state.extra,q=extraSecret,active=riftPairActive(x);
 if(x.stage!=='pick'||!x.pickers.every(id=>Object.hasOwn(q.choices,id)))return false;
 if(extraTimer!==null)clearTimeout(extraTimer);if(extraBotTimer!==null)clearTimeout(extraBotTimer);extraTimer=extraBotTimer=null;
 // Resolve removals before incoming cards so simultaneous draws are consistent even
 // when each participant is both a picker and a target.
 const incoming=Object.create(null),outgoing=Object.create(null);
 for(const id of x.pickers){const target=x.targets[id],index=q.choices[id];incoming[id]=q.hands[target][index];outgoing[target]=index}
 // The exact pre-exchange hand and card positions are sent only to their owner.
 q.exchange=Object.create(null);
 for(const p of active){
  const id=p.id,target=x.targets[id],picked=Object.hasOwn(incoming,id);
  q.exchange[id]={step:x.step,before:q.hands[id].slice(),outIndex:outgoing[id]??null,
   recipient:x.pickers.find(a=>x.targets[a]===id)??null,drawIndex:picked?q.choices[id]:null,
   targetCount:picked?q.hands[target].length:0,incoming:picked?incoming[id]:null,matched:false};
 }
 for(const p of active)if(Object.hasOwn(outgoing,p.id))q.hands[p.id].splice(outgoing[p.id],1);
 for(const id of x.pickers){q.hands[id].push(incoming[id]);q.lastIncoming[id]=incoming[id]}
 x.moveWave=x.wave;x.wave+=x.speed;x.stage='reveal';x.deadline=0;
 x.reveal=active.map(p=>{
  const hand=q.hands[p.id],draw=incoming[p.id],duplicate=draw>0&&hand.filter(n=>n===draw).length>=2;
  q.exchange[p.id].matched=duplicate;
  if(duplicate){let discarded=0;q.hands[p.id]=hand.filter(n=>n!==draw||discarded++>=2)}
  const from=p.pos,oldHp=p.hp,move=duplicate?4:1;
  p.pos+=move;const rawTo=p.pos;
  if(q.hands[p.id].length===0){p.escaped=true;p.escapeTurn=x.step}
  const hit=!p.escaped&&p.pos<=x.wave;
  if(hit){p.hp--;p.pos=x.wave+1;if(p.hp===0)p.eliminated=x.step}
  // Only the already discarded pair is public. Core / non-matching card identities
  // and every unrevealed hand remain private until the match has ended.
  const drawn=Object.hasOwn(incoming,p.id);
  if(drawn) {
   q.lastResult ||= Object.create(null);
   q.lastResult[p.id]={step:x.step,card:draw,matched:duplicate,move,hit,escaped:p.escaped};
  }
  return {id:p.id,from,to:p.pos,rawTo,move,hit,oldHp,hp:p.hp,matched:duplicate?draw:null,escaped:p.escaped,drawn};
 });
 riftPairCounts();broadcast();
 extraLater(()=>{
  const living=riftPairActive(x),failed=x.roster.filter(p=>p.hp===0&&!p.escaped);
  if(failed.length){riftPairFinish(failed,'shield');return}
  if(living.length===1){riftPairFinish(living,'last');return}
  if(x.step>=RIFT_PAIR_ROUNDS){riftPairFinish(living,'limit');return}
  riftPairOpen();
 },RIFT_PAIR_REVEAL_MS);
 return true;
}
function riftPairFinish(candidates,reason){
 const x=state.extra,q=extraSecret,core=x.roster.find(p=>q.hands[p.id].includes(0));
 const raw=p=>x.reveal.find(r=>r.id===p.id)?.rawTo??p.pos;
 const cmp=(a,b)=>reason==='shield'?raw(a)-raw(b)||x.handCounts[b.id]-x.handCounts[a.id]||Number(b.id===core?.id)-Number(a.id===core?.id):
  a.hp-b.hp||x.handCounts[b.id]-x.handCounts[a.id]||a.pos-b.pos||Number(b.id===core?.id)-Number(a.id===core?.id);
 const sorted=candidates.slice().sort(cmp),worst=sorted[0]||core;
 const tied=sorted.filter(p=>cmp(p,worst)===0),loser=tied.length>1?tied[random(tied.length)]:worst;
 x.loser=loser.id;x.lossReason=reason;x.coreHolder=core?.id??null;x.stage='finish';x.deadline=0;partyEnd(loser.name+' 패배!');
}
function riftPairRank(x){
 return x.roster.slice().sort((a,b)=>Number(a.id===x.loser)-Number(b.id===x.loser)||Number(b.escaped)-Number(a.escaped)||
  (a.escaped&&b.escaped?a.escapeTurn-b.escapeTurn:b.hp-a.hp||x.handCounts[a.id]-x.handCounts[b.id]||b.pos-a.pos));
}
function riftPairRuleText(){
 return '각자 사물 카드 4장(한 명은 리프트 코어도 1장)을 가지고 시작합니다. 다음 참가자의 뒷면 카드 한 장을 골라 동시에 교환합니다. 뽑은 카드와 남은 카드의 사물이 같으면 두 장을 버리고 4칸 전진, 짝이 없으면 1칸 전진합니다. 코어는 짝이 없습니다. 카드를 모두 비우면 안전하게 탈출합니다. 마지막 두 명은 번갈아 한 장씩 뽑습니다. 붕괴선에 닿으면 실드가 1개 감소하고, 실드 0이 되거나 마지막까지 카드가 남은 사람이 패배합니다. 최대 12턴, 제한 시간 종료 시 자동 선택. 12턴 이후에도 여러 명 남으면 실드가 적은 사람 → 카드가 많은 사람 → 거리가 짧은 사람 → 코어 보유자 순으로 패배합니다. 완전히 같으면 무작위 결정합니다.';
}
function riftPairCard(n){
 const item=RIFT_PAIR_ITEMS[n];
 return n===0?'<span class="rift-pair-face core" aria-label="짝 없는 리프트 코어"><small>CORE</small><strong>◆</strong><em>짝 없음</em></span>':
 '<span class="rift-pair-face" data-pair-num="'+n+'" aria-label="'+item.name+' 카드"><small>PAIR</small><strong>'+item.icon+'</strong><em>'+item.name+'</em></span>';
}
function riftPairPersonal(result,live){
 if(!result||!RIFT_PAIR_ITEMS[result.card])return '';
 const item=RIFT_PAIR_ITEMS[result.card],matched=result.matched,core=result.card===0;
 const title=matched?'짝 맞춤 성공!':core?'코어 획득 · 짝 없음':'짝 없음';
 const detail=matched?'같은 사물 두 장을 버렸어요.':core?'짝이 없는 리프트 코어예요.':'같은 사물이 없어 카드를 보관해요.';
 return '<section class="rift-draw-result '+(matched?'success':core?'core-draw':'miss')+(live?' live':' compact')+'" role="status" aria-label="'+(live?'이번 턴':'최근')+' 뽑기 결과">'+
  '<div class="rift-draw-cards">'+riftPairCard(result.card)+(matched?riftPairCard(result.card):'')+'</div>'+
  '<div class="rift-draw-copy"><small>'+ (live?'내가 뽑은 카드':'최근 뽑기 · '+result.step+'턴')+' · '+item.name+'</small><b>'+ (matched?'✓ ':core?'◆ ':'× ')+title+'</b><span>'+detail+(result.hit?' · 실드 −1':'')+(result.escaped?' · 탈출 성공!':'')+'</span></div>'+
  '<div class="rift-draw-move">+'+result.move+'<small>칸</small></div></section>';
}
function riftPairBack(index,target,locked,selected,interactive=true){
 return '<button type="button" class="rift-pair-back '+(selected?'selected':'')+'" style="--target-color:'+(target?.color||'#9cc9de')+'" '+(interactive?'data-extra="rift-pair-pick" data-value="'+index+'"':'')+' data-target-index="'+index+'" '+(locked?'disabled':'')+' aria-label="상대 카드 '+(index+1)+'번"><span>RIFT</span><b>?</b><small>'+(index+1)+'</small></button>';
}
function riftPairHandMarkup(hand){
 return hand.map((n,i)=>'<span class="rift-hand-slot" data-hand-index="'+i+'">'+riftPairCard(n)+'</span>').join('');
}
function riftPairTable(x,priv,mine,target,picking,pick,locked,complete){
 const ex=!pick&&priv?.exchange?.step===x.step?priv.exchange:null;
 if(!ex&&(!mine||mine.escaped||mine.hp<=0)){
  return '<div class="rift-escaped">✓ 모든 카드를 버렸어요. 안전하게 관전합니다.</div>'+(priv?.lastResult?riftPairPersonal(priv.lastResult,false):'');
 }
 const last=priv?.lastResult,draw=ex?.incoming??null,hasDraw=draw!==null,recipient=x.roster.find(p=>p.id===ex?.recipient);
 const hand=ex?ex.before:priv?.hand||[],count=ex?ex.targetCount:picking&&target?x.handCounts[target.id]:0;
 const title=pick?(picking?(locked?'선택 완료':esc(target?.name||'상대')+'의 카드 뽑기'):'상대방의 차례'):(hasDraw?esc(target?.name||'상대')+'의 카드 교환':'상대가 내 카드를 가져갑니다');
 const hint=pick?(picking?(locked?'다른 참가자의 선택을 기다리는 중…':'뒤집힌 카드 한 장을 골라 주세요.'): '상대가 내 카드 한 장을 골라 가져갑니다.'): '카드 교환 중…';
 let h='<section id="riftPairTable" class="rift-exchange-board'+(pick&&last?' has-recent':'')+'" data-exchange="'+(ex?'yes':'no')+'" data-step="'+x.step+'">';
 h+='<div class="rift-progress '+(pick?'':'rift-progress-paused')+'"><i id="riftDeadlineBar"'+(pick?'':' style="width:0"')+'></i></div><div class="rift-choose-head"><b>'+title+'</b><span>'+(pick?complete+' / '+x.pickers.length+'명 완료':'카드 교환')+'</span></div>';
 h+='<div class="rift-target-hand" aria-label="상대의 뒷면 카드">'+(count?Array.from({length:count},(_,j)=>riftPairBack(j,target,!pick||locked,(ex?.drawIndex??priv?.selected)===j,pick)).join(''):'<div class="rift-no-target">'+(pick?'상대방이 뽑는 중':'이번 턴에는 뽑지 않아요')+'</div>')+'</div>';
 h+='<div class="rift-exchange-stage" id="riftExchangeStage"><div class="rift-stage-status" id="riftExchangeStatus" role="status">'+hint+'</div><div class="rift-stage-anchor" id="riftFaceAnchor" aria-hidden="true"></div><div class="rift-away-anchor" id="riftAwayAnchor" aria-hidden="true"></div><div class="rift-exchange-final" id="riftExchangeFinal">'+(pick&&last?riftPairPersonal(last,false):'')+'</div></div>';
 h+='<div class="rift-choose-head rift-own-head"><b>내 카드 <span id="riftOwnCount">'+hand.length+'장</span></b>'+(pick?'<button type="button" class="rift-shuffle" data-extra="rift-pair-shuffle" data-value="" '+(!riftPairCanShuffle(me)?'disabled':'')+'>↻ 카드 섞기</button>':'')+'</div>';
 h+='<div class="rift-own-hand" id="riftPairOwn" aria-label="내 카드">'+riftPairHandMarkup(hand)+'</div>';
 h+='<div id="riftPairCoreNote" class="rift-core-note" '+(hand.includes(0)?'':'hidden')+'>◆ 리프트 코어는 짝이 없어요. 상대가 뽑도록 유도해야 해요.</div>';
 h+='</section>';
 return h;
}
function riftPairRender(host){
 const done=state.phase==='done',x=state.extra,active=riftPairActive(x),pick=x.stage==='pick',priv=done?null:host?riftPairPrivate(me):state.private,
  mine=x.roster.find(p=>p.id===me),locked=state.submitted.includes(me),picking=x.pickers.includes(me)&&!mine?.escaped&&mine?.hp>0,target=x.roster.find(p=>p.id===x.targets[me]),
  complete=x.pickers.filter(id=>state.submitted.includes(id)).length,rank=riftPairRank(x),loser=x.roster.find(p=>p.id===x.loser),core=x.roster.find(p=>p.id===x.coreHolder);
 const animated=!done&&!pick&&priv?.exchange?.step===x.step;
 let h='<h2>리프트 러시 <span class="rift-title-eng">PAIR SURVIVAL</span></h2><div class="rift-ui rift-pair-ui'+(animated?' rift-exchanging':'')+'">';
 h+='<div class="rift-mode-live"><span>PAIR SURVIVAL</span><b>'+(done?'경기 종료':active.length===2?'최종 2인 · 번갈아 뽑기':'동시 카드 교환')+'</b></div>';
 h+='<div class="rift-top"><div><span class="rift-kicker">TURN</span><strong>'+x.step+'<small> / '+RIFT_PAIR_ROUNDS+'</small></strong></div><div class="rift-speed"><span class="rift-kicker">붕괴선 이동</span><strong>+'+x.speed+' <small>칸</small></strong></div><div><span class="rift-kicker">남은 인원</span><strong id="riftPairActiveCount">'+(animated?x.reveal.length:active.length)+' <small>/ '+x.roster.length+'</small></strong></div><div><span class="rift-kicker">'+(pick?'선택 시간':'상태')+'</span><strong id="riftTime">'+(pick?'9초':done?'종료':animated?'교환 중':'이동 중')+'</strong></div></div>';
 h+='<div class="rift-window"><canvas id="riftCanvas" role="img" aria-label="호버카 위치와 붕괴선"></canvas><div class="rift-maplegend"><i></i> 붕괴선 <i class="safe"></i> 안전 구간</div>'+(done?'<div class="rift-finish rift-loss"><b>⚠ '+esc(state.result)+'</b><span>페어 서바이벌 종료</span></div>':'')+'</div>';
 if(!done)h+=riftPairTable(x,priv,mine,target,picking,pick,locked,complete);
 h+='<div class="rift-roster">'+rank.map((p,i)=>{
  const m=x.reveal.find(r=>r.id===p.id),status=p.id===x.loser?'패배':p.escaped?'탈출 ✓':p.hp===0?'실드 0':m?.hit?'⚠ −1':m?.matched?'짝 +4':m?'+'+m.move:state.submitted.includes(p.id)?'✓':'…';
  return '<div class="rift-person '+(p.id===me?'mine ':'')+(p.escaped?'escaped ':p.hp===0?'out ':'')+'" style="--rc:'+p.color+'"><span class="rift-rank">'+(p.escaped?'✓':i+1)+'</span><i class="rift-avatar"></i><span class="rift-playername">'+esc(p.name)+(p.id===me?' <em>나</em>':'')+'<small>'+(p.escaped?'안전 구역':x.handCounts[p.id]+'장 · '+p.pos+'칸')+'</small></span><span class="rift-hearts" aria-label="실드 '+p.hp+'개">'+[0,1,2].map(j=>'<i class="'+(j<p.hp?'on':'')+'"></i>').join('')+'</span><span class="rift-status '+(m?.hit?'hit':m?.matched?'pair-ok':'')+'">'+status+'</span></div>';
 }).join('')+'</div>';
 if(done){
  const reason=x.lossReason==='shield'?'실드 모두 소진':x.lossReason==='last'?'마지막까지 카드가 남음':'12턴 제한 · 실드/남은 카드/거리 기준';
  h+='<div class="rift-result rift-pair-result"><b>'+esc(loser?.name||'참가자')+' · '+esc(reason)+'</b><span>마지막 리프트 코어 보유자: '+esc(core?.name||'–')+'</span></div>'+(host?'<div class="rift-end-actions"><button class="btn rift-start" data-action="start">같은 모드 다시 하기 →</button><button class="btn outline" data-action="reset">모드 변경</button></div>':'<div class="note">방장이 다음 게임을 시작할 수 있어요.</div>');
 }else{
  if(!pick)h+='<div class="rift-pair-public"><div class="rift-choose-head"><b>카드 교환 결과</b><span>다음 턴 준비 중</span></div><div class="rift-reveal rift-pair-reveal">'+x.reveal.map(m=>{
   const p=x.roster.find(a=>a.id===m.id),label=m.escaped?'탈출 성공':m.hit?'실드 −1':m.matched?'짝 맞춤 성공':m.drawn?'짝 없음':'카드 내줌';
   return '<div style="--rc:'+p.color+'" class="'+(m.hit?'hit':m.escaped?'escaped':m.matched?'matched':'')+'"><small>'+esc(p.name)+'</small><b>'+(m.matched?'<span class="rift-pair-token">'+RIFT_PAIR_ITEMS[m.matched].icon+'</span><span class="rift-pair-token twin">'+RIFT_PAIR_ITEMS[m.matched].icon+'</span>':'<span class="rift-pair-token mystery">?</span>')+' <span>+ '+m.move+'칸</span></b><em>'+label+'</em></div>';
  }).join('')+'</div></div>';
  if(host)h+='<button type="button" class="rift-cancel" data-action="reset">경기 취소</button>';
 }
 h+='<details class="rift-rules"><summary>페어 서바이벌 규칙</summary><p>'+riftPairRuleText()+'</p></details></div>';
 return h;
}

// The model resolves exchanges atomically; the local table replays ONLY this
// player's exchange, in the exact order the cards are removed/received.
let riftPairMotion=null;
function riftPairRaceHeld(){
 return !!(riftPairMotion&&!riftPairMotion.settled&&riftPairMotion.root.isConnected&&state?.extra?.stage==='reveal'&&state.extra.step===riftPairMotion.step);
}
function riftPairMount(){
 const root=document.getElementById('riftPairTable'),x=state?.extra;
 if(state?.game!=='rift'||state.phase!=='playing'||x?.mode!=='pair'||x.stage!=='reveal'||!root||root.dataset.exchange!=='yes'){
  riftPairMotion=null;return;
 }
 const priv=mode==='guest'?state.private:riftPairPrivate(me),ex=priv?.exchange;
 if(!ex||ex.step!==x.step)return;
 const key=state.host+':'+state.round+':'+x.step+':'+me;
 if(riftPairMotion?.key===key&&riftPairMotion.root===root)return;
 const previous=riftPairMotion?.key===key;
 const motion=riftPairMotion={key,step:x.step,root,settled:false};
 const own=root.querySelector('#riftPairOwn'),status=root.querySelector('#riftExchangeStatus'),final=root.querySelector('#riftExchangeFinal'),face=root.querySelector('#riftFaceAnchor'),away=root.querySelector('#riftAwayAnchor');
 const alive=()=>riftPairMotion===motion&&root.isConnected&&state?.extra?.stage==='reveal'&&state.extra.step===motion.step;
 const ownCount=root.querySelector('#riftOwnCount'),coreNote=root.querySelector('#riftPairCoreNote');
 const target=root.querySelector('[data-target-index="'+ex.drawIndex+'"]'),recipient=x.roster.find(p=>p.id===ex.recipient);
 const showHand=cards=>{own.innerHTML=riftPairHandMarkup(cards);ownCount.textContent=cards.length+'장';coreNote.hidden=!cards.includes(0)};
 const finish=()=>{
  if(!alive())return;
  root.querySelectorAll('.rift-flying-card').forEach(el=>el.remove());showHand(priv.hand||[]);
  if(target)target.classList.add('rift-flight-empty');
  const latest=x.reveal.find(r=>r.id===me);
  final.innerHTML=ex.incoming!==null&&priv.lastResult?.step===x.step?riftPairPersonal(priv.lastResult,true):
   '<div class="rift-draw-result compact"><div class="rift-draw-copy"><small>'+ (recipient?esc(recipient.name)+'에게 전달':'카드 교환')+'</small><b>'+ (latest?.escaped?'탈출 성공!':'카드 내줌')+'</b><span>'+ (latest?.hit?'실드 −1':'')+'</span></div><div class="rift-draw-move">+'+(latest?.move??1)+'<small>칸</small></div></div>';
  status.textContent='';root.classList.add('rift-exchange-settled');motion.settled=true;
  root.closest('.rift-pair-ui')?.classList.remove('rift-exchanging');
  const time=document.getElementById('riftTime');if(time)time.textContent='이동 중';
  const count=document.getElementById('riftPairActiveCount');if(count)count.innerHTML=riftPairActive(x).length+' <small>/ '+x.roster.length+'</small>';
 };
 const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms));
 const pos=el=>{const a=el.getBoundingClientRect(),r=root.getBoundingClientRect();return {x:a.left-r.left-root.clientLeft,y:a.top-r.top-root.clientTop,w:a.width,h:a.height}};
 const tx=r=>'translate('+r.x+'px,'+r.y+'px) scale('+r.w/76+','+r.h/106+')';
 const animate=async(el,frames,ms,easing='cubic-bezier(.2,.75,.22,1)')=>{
  if(!alive())return;
  const a=el.animate(frames,{duration:ms,easing,fill:'forwards'});
  try{await a.finished}catch(_){}
  if(alive())Object.assign(el.style,frames[frames.length-1]);a.cancel();
 };
 const flyer=(card,at,back=false)=>{
  const el=document.createElement('div');el.className='rift-flying-card';el.setAttribute('aria-hidden','true');
  el.innerHTML='<div class="rift-flight-rotator" style="transform:rotateY('+(back?0:180)+'deg)"><div class="rift-flight-back"><span class="rift-pair-back"><span>RIFT</span><b>?</b><small>PAIR</small></span></div><div class="rift-flight-front">'+riftPairCard(card)+'</div></div>';
  el.style.transform=tx(at);root.appendChild(el);return el;
 };
 const move=(el,from,to,ms,opacity=1)=>animate(el,[{transform:tx(from),opacity:1},{transform:tx(to),opacity}],ms);
 const discard=async(slots)=>{
  const center=pos(face);const flights=slots.map((slot,i)=>{
   const from=pos(slot),n=ex.incoming,f=flyer(n,from);
   slot.classList.add('rift-flight-empty');
   return {f,from,to:{x:center.x+(i?12:-12),y:center.y-7,w:center.w*.7,h:center.h*.7}};
  });
  await Promise.all(flights.map(({f,from,to})=>move(f,from,to,330,0)));
  flights.forEach(({f})=>f.remove());
 };
 const play=async()=>{
  let after=ex.before.slice();
  if(ex.outIndex!==null){
   const slot=own.querySelector('[data-hand-index="'+ex.outIndex+'"]'),card=after[ex.outIndex];
   if(slot){
    status.textContent=(recipient?.name||'상대')+'님이 내 '+RIFT_PAIR_ITEMS[card].name+' 카드를 가져갑니다';
    const from=pos(slot),dest=pos(away),f=flyer(card,from);slot.classList.add('rift-flight-empty');
    await move(f,from,dest,380,0);f.remove();if(!alive())return;
   }
   after.splice(ex.outIndex,1);showHand(after);
  }
  if(!alive())return;
  if(ex.incoming===null){await pause(300);finish();return}
  if(!target){finish();return}
  status.textContent=(x.roster.find(p=>p.id===x.targets[me])?.name||'상대')+'님의 카드를 뽑았습니다';
  const start=pos(target),center=pos(face),f=flyer(ex.incoming,start,true);target.classList.add('rift-flight-empty');
  await move(f,start,center,320);if(!alive())return;
  const rot=f.firstElementChild;
  await animate(rot,[{transform:'rotateY(0deg)'},{transform:'rotateY(180deg)'}],340,'ease-in-out');
  if(!alive())return;
  status.textContent='내가 뽑은 카드 · '+RIFT_PAIR_ITEMS[ex.incoming].name;
  await pause(620);if(!alive())return;
  // Add the genuine receiving slot before measuring it, then fill it on landing.
  after.push(ex.incoming);showHand(after);
  const received=own.lastElementChild;received.classList.add('rift-flight-empty');
  const end=pos(received);await move(f,center,end,330);f.remove();if(!alive())return;
  received.classList.remove('rift-flight-empty');
  if(ex.matched){
   const match=own.children[after.findIndex(n=>n===ex.incoming)],slots=[match,received];
   slots.forEach(el=>el.classList.add('rift-pair-found'));status.textContent='같은 '+RIFT_PAIR_ITEMS[ex.incoming].name+' 두 장! 짝 맞춤 성공';
   await pause(240);if(!alive())return;
   await discard(slots);if(!alive())return;
  }
  finish();
 };
 if(previous||typeof Element==='undefined'||!Element.prototype.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return}
 play().catch(()=>finish());
}
