/* Rift Rush: Pair Survival. Original card-exchange / pursuit mode.
 * Cards and selections remain host-private. All exchanges in a turn resolve atomically.
 */
const RIFT_PAIR_ROUNDS=12,RIFT_PAIR_PICK_MS=9000,RIFT_PAIR_REVEAL_MS=2400;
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
 extraSecret={hands:riftPairDeal(roster.map(p=>p.id)),choices:Object.create(null),lastIncoming:Object.create(null),lastResult:Object.create(null),
  speeds:roster.length>=6?[1,1,1,1,1,2,2,2,2,3,3,3]:roster.length===5?[1,1,1,1,2,2,2,2,3,3,3,3]:[1,1,1,2,2,2,2,3,3,3,3,4]};
 riftPairCounts();riftPairOpen();
}
function riftPairCounts(){
 const x=state.extra,q=extraSecret;
 x.handCounts=Object.fromEntries(x.roster.map(p=>[p.id,q.hands[p.id].length]));
}
function riftPairPrivate(id){
 const q=extraSecret;return {hand:(q?.hands[id]||[]).slice(),selected:q?.choices[id]??null,incoming:q?.lastIncoming[id]??null,lastResult:q?.lastResult?.[id]?{...q.lastResult[id]}:null};
}
function riftPairOpen(){
 const x=state.extra,q=extraSecret,active=riftPairActive(x),ids=active.map(p=>p.id);
 x.step++;x.stage='pick';x.speed=q.speeds[x.step-1];x.deadline=Date.now()+RIFT_PAIR_PICK_MS;x.reveal=[];
 x.shuffled=[];x.targets={};state.submitted=[];q.choices=Object.create(null);q.lastIncoming=Object.create(null);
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
 for(const p of active)if(Object.hasOwn(outgoing,p.id))q.hands[p.id].splice(outgoing[p.id],1);
 for(const id of x.pickers){q.hands[id].push(incoming[id]);q.lastIncoming[id]=incoming[id]}
 x.moveWave=x.wave;x.wave+=x.speed;x.stage='reveal';x.deadline=0;
 x.reveal=active.map(p=>{
  const hand=q.hands[p.id],draw=incoming[p.id],duplicate=draw>0&&hand.filter(n=>n===draw).length>=2;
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
function riftPairRender(host){
 const done=state.phase==='done',x=state.extra,active=riftPairActive(x),pick=x.stage==='pick',priv=done?null:host?riftPairPrivate(me):state.private,
  mine=x.roster.find(p=>p.id===me),hand=priv?.hand||[],locked=state.submitted.includes(me),picking=x.pickers.includes(me)&&!mine?.escaped&&mine?.hp>0,target=x.roster.find(p=>p.id===x.targets[me]),
  complete=x.pickers.filter(id=>state.submitted.includes(id)).length,rank=riftPairRank(x),loser=x.roster.find(p=>p.id===x.loser),core=x.roster.find(p=>p.id===x.coreHolder);
 let h='<h2>리프트 러시 <span class="rift-title-eng">PAIR SURVIVAL</span></h2><div class="rift-ui rift-pair-ui">';
 h+='<div class="rift-mode-live"><span>PAIR SURVIVAL</span><b>'+(done?'경기 종료':active.length===2?'최종 2인 · 번갈아 뽑기':'동시 카드 교환')+'</b></div>';
 h+='<div class="rift-top"><div><span class="rift-kicker">TURN</span><strong>'+x.step+'<small> / '+RIFT_PAIR_ROUNDS+'</small></strong></div><div class="rift-speed"><span class="rift-kicker">붕괴선 이동</span><strong>+'+x.speed+' <small>칸</small></strong></div><div><span class="rift-kicker">남은 인원</span><strong>'+active.length+' <small>/ '+x.roster.length+'</small></strong></div><div><span class="rift-kicker">'+(pick?'선택 시간':'상태')+'</span><strong id="riftTime">'+(pick?'9초':done?'종료':'이동 중')+'</strong></div></div>';
 const last=priv?.lastResult;
 if(!done&&last)h+=riftPairPersonal(last,!pick&&last.step===x.step);
 h+='<div class="rift-window"><canvas id="riftCanvas" role="img" aria-label="호버카 위치와 붕괴선"></canvas><div class="rift-maplegend"><i></i> 붕괴선 <i class="safe"></i> 안전 구간</div>'+(done?'<div class="rift-finish rift-loss"><b>⚠ '+esc(state.result)+'</b><span>페어 서바이벌 종료</span></div>':'')+'</div>';
 h+='<div class="rift-roster">'+rank.map((p,i)=>{
  const m=x.reveal.find(r=>r.id===p.id),status=p.id===x.loser?'패배':p.escaped?'탈출 ✓':p.hp===0?'실드 0':m?.hit?'⚠ −1':m?.matched?'짝 +4':m?'+'+m.move:state.submitted.includes(p.id)?'✓':'…';
  return '<div class="rift-person '+(p.id===me?'mine ':'')+(p.escaped?'escaped ':p.hp===0?'out ':'')+'" style="--rc:'+p.color+'"><span class="rift-rank">'+(p.escaped?'✓':i+1)+'</span><i class="rift-avatar"></i><span class="rift-playername">'+esc(p.name)+(p.id===me?' <em>나</em>':'')+'<small>'+(p.escaped?'안전 구역':x.handCounts[p.id]+'장 · '+p.pos+'칸')+'</small></span><span class="rift-hearts" aria-label="실드 '+p.hp+'개">'+[0,1,2].map(j=>'<i class="'+(j<p.hp?'on':'')+'"></i>').join('')+'</span><span class="rift-status '+(m?.hit?'hit':m?.matched?'pair-ok':'')+'">'+status+'</span></div>';
 }).join('')+'</div>';
 if(done){
  const reason=x.lossReason==='shield'?'실드 모두 소진':x.lossReason==='last'?'마지막까지 카드가 남음':'12턴 제한 · 실드/남은 카드/거리 기준';
  h+='<div class="rift-result rift-pair-result"><b>'+esc(loser?.name||'참가자')+' · '+esc(reason)+'</b><span>마지막 리프트 코어 보유자: '+esc(core?.name||'–')+'</span></div>'+(host?'<div class="rift-end-actions"><button class="btn rift-start" data-action="start">같은 모드 다시 하기 →</button><button class="btn outline" data-action="reset">모드 변경</button></div>':'<div class="note">방장이 다음 게임을 시작할 수 있어요.</div>');
 }else{
  if(pick){
   h+='<div class="rift-progress"><i id="riftDeadlineBar"></i></div><div class="rift-choose-head"><b>'+(mine?.escaped?'탈출 성공!':picking?(locked?'선택 완료':esc(target?.name||'상대')+'의 카드 뽑기'):'상대방의 차례')+'</b><span>'+complete+' / '+x.pickers.length+'명 완료</span></div>';
   if(mine?.escaped)h+='<div class="rift-escaped">✓ 모든 카드를 버렸어요. 안전하게 관전합니다.</div>';
   else if(picking&&target){
    h+='<div class="rift-target-hand" aria-label="상대의 뒷면 카드">'+Array.from({length:x.handCounts[target.id]},(_,j)=>'<button type="button" class="rift-pair-back '+(priv?.selected===j?'selected':'')+'" style="--target-color:'+target.color+'" data-extra="rift-pair-pick" data-value="'+j+'" '+(locked?'disabled':'')+' aria-label="상대 카드 '+(j+1)+'번"><span>RIFT</span><b>?</b><small>'+(j+1)+'</small></button>').join('')+'</div><p class="rift-hint">'+(locked?'다른 참가자의 선택을 기다리는 중…':'모두 선택하면 동시에 교환하고, 남은 내 카드와 짝을 확인해요.')+'</p>';
   }else h+='<p class="rift-hint">상대가 내 카드 한 장을 골라 가져갑니다.</p>';
  }else{
   h+='<div class="rift-choose-head"><b>카드 교환 결과</b><span>다음 턴 준비 중</span></div><div class="rift-reveal rift-pair-reveal">'+x.reveal.map(m=>{
    const p=x.roster.find(a=>a.id===m.id),label=m.escaped?'탈출 성공':m.hit?'실드 −1':m.matched?'짝 맞춤 성공':m.drawn?'짝 없음':'카드 내줌';
    return '<div style="--rc:'+p.color+'" class="'+(m.hit?'hit':m.escaped?'escaped':m.matched?'matched':'')+'"><small>'+esc(p.name)+'</small><b>'+(m.matched?'<span class="rift-pair-token">'+RIFT_PAIR_ITEMS[m.matched].icon+'</span><span class="rift-pair-token twin">'+RIFT_PAIR_ITEMS[m.matched].icon+'</span>':'<span class="rift-pair-token mystery">?</span>')+' <span>+ '+m.move+'칸</span></b><em>'+label+'</em></div>'
   }).join('')+'</div>';
  }
  if(mine&&!mine.escaped&&mine.hp>0){
   h+='<div class="rift-choose-head rift-own-head"><b>내 카드 <span>'+hand.length+'장</span></b>'+(pick?'<button type="button" class="rift-shuffle" data-extra="rift-pair-shuffle" data-value="" '+(!riftPairCanShuffle(me)?'disabled':'')+'>↻ 카드 섞기</button>':'')+'</div><div class="rift-own-hand" aria-label="내 카드">'+hand.map(riftPairCard).join('')+'</div>';
   if(hand.includes(0))h+='<p class="rift-core-note">◆ 리프트 코어는 짝이 없어요. 상대가 뽑도록 유도해야 해요.</p>';
   if(pick&&!riftPairCanShuffle(me)&&!mine.escaped)h+='<p class="rift-hint">상대가 내 카드를 선택하기 전, 턴당 한 번만 섞을 수 있어요.</p>';
  }
  if(host)h+='<button type="button" class="rift-cancel" data-action="reset">경기 취소</button>';
 }
 h+='<details class="rift-rules"><summary>페어 서바이벌 규칙</summary><p>'+riftPairRuleText()+'</p></details></div>';
 return h;
}
