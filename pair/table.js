/* Pair Table — original simultaneous drawing and matching, played around a table.
   Only the host stores hands. Each guest receives only their own cards and exchange. */
const PT_ITEMS=[['wolf','도둑 늑대'],['cabbage','양배추'],['sweet-potato','고구마'],['cucumber','오이'],['carrot','당근'],['eggplant','가지'],['broccoli','브로콜리'],['pepper','파프리카'],['onion','양파'],['tomato','토마토']];
const PT_ROUNDS=16,PT_PICK_MS=12000,PT_REVEAL_MS=4700;
const PT_BOTS=['루미','코코','픽스','보라','제로'];
function ptActive(x=state.extra){return x.roster.filter(p=>!p.empty)}
function ptDeal(ids){
 const h=Object.fromEntries(ids.map(id=>[id,[]]));
 // Three shuffled circles give everyone six different vegetables.
 // Disjoint three-color palettes guarantee no opening pair, even with
 // an odd number of players; each edge contributes two matching cards.
 const palette=partyShuffle(Array.from({length:PT_ITEMS.length-1},(_,i)=>i+1));
 for(let j=0;j<3;j++){
  const ring=partyShuffle(ids),colors=palette.slice(j*3,j*3+3);let first=null,previous=null;
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length],pool=colors.filter(v=>v!==previous&&(i!==ring.length-1||v!==first));
   const v=pool[random(pool.length)];if(i===0)first=v;previous=v;
   h[a].push(v);h[b].push(v);
  }
 }
 h[ids[random(ids.length)]].push(0);ids.forEach(id=>h[id]=partyShuffle(h[id]));return h;
}
// Warm the original character assets before the first animation.
let ptArtCache=null;
function ptPreload(){if(ptArtCache||typeof Image==='undefined')return;ptArtCache=PT_ITEMS.map(([key])=>{const i=new Image();i.src='pair/art/'+key+'.webp?v=1';return i})}
function ptStart(){ptPreload();
 if(state.players.length>6){notice('페어 테이블은 최대 6명까지 참여할 수 있어요.');return}
 const people=state.players.map(p=>({...p,bot:mode==='demo'&&p.id.startsWith('bot')}));
 if(mode==='host')for(let i=0;i<Math.max(0,3-state.players.length);i++)people.push({id:'pt-bot-'+i,name:PT_BOTS[i]+' (봇)',bot:true});
 if(people.length<3){notice('3명 이상 필요해요.');return}
 clearExtra();notice('');state.round++;state.phase='playing';state.result='';state.history=[];state.submitted=[];
 state.extra={stage:'pick',step:0,deadline:0,roster:people.map((p,i)=>({id:p.id,name:p.name,bot:!!p.bot,seat:i,empty:false,finishTurn:0})),handCounts:{},pickers:[],targets:{},shuffled:[],reveal:[],duelNext:null,loser:null,reason:null};
 extraSecret={hands:ptDeal(people.map(p=>p.id)),choices:Object.create(null),exchange:Object.create(null),lastResult:Object.create(null)};
 ptCounts();ptOpen();
}
function ptCounts(){const x=state.extra,q=extraSecret;x.handCounts=Object.fromEntries(x.roster.map(p=>[p.id,q.hands[p.id].length]))}
function ptPrivate(id){const q=extraSecret,e=q?.exchange?.[id];return {hand:(q?.hands?.[id]||[]).slice(),selected:q?.choices?.[id]??null,lastResult:q?.lastResult?.[id]?{...q.lastResult[id]}:null,exchange:e?{...e,before:e.before.slice()}:null}}
// Decide actual transfers before any choices. A one-card player who will
// give away that card retires immediately and does not draw in this round.
function ptPlan(ids,hands,duelNext=null){
 const pickers=[],targets=Object.create(null);
 const add=(id,target)=>{pickers.push(id);targets[id]=target};
 if(ids.length<2)return {pickers,targets,duelNext};
 if(ids.length===2){
  const id=ids.includes(duelNext)?duelNext:ids[random(2)],target=ids.find(v=>v!==id);
  add(id,target);return {pickers,targets,duelNext:target};
 }
 // A player with two or more cards can always draw, giving a safe
 // starting point for resolving consecutive one-card players.
 const anchor=ids.findIndex(id=>hands[id].length>1),start=anchor<0?random(ids.length):anchor;
 const ring=ids.slice(start).concat(ids.slice(0,start));
 if(anchor<0){
  // Everyone has one card: make disjoint adjacent exchanges. With an
  // odd number of players, one randomly positioned participant waits.
  for(let i=0;i+1<ring.length;i+=2)add(ring[i],ring[i+1]);
 }else{
  let previousDraws=false;
  for(let i=0;i<ring.length;i++){
   const id=ring[i],draws=hands[id].length>1||!previousDraws;
   if(draws)add(id,ring[(i+1)%ring.length]);
   previousDraws=draws;
  }
 }
 return {pickers,targets,duelNext};
}
function ptOpen(){
 const x=state.extra,q=extraSecret,active=ptActive(x),ids=active.map(p=>p.id);
 x.step++;x.stage='pick';x.deadline=Date.now()+PT_PICK_MS;x.reveal=[];x.shuffled=[];state.submitted=[];
 q.choices=Object.create(null);q.exchange=Object.create(null);
 const plan=ptPlan(ids,q.hands,x.duelNext);x.pickers=plan.pickers;x.targets=plan.targets;x.duelNext=plan.duelNext;
 for(const p of active)if(p.bot&&q.hands[p.id].length>1)q.hands[p.id]=partyShuffle(q.hands[p.id]);
 broadcast();
 extraLater(()=>{if(x.stage!=='pick')return;for(const p of active)if(p.bot&&x.pickers.includes(p.id)&&!Object.hasOwn(q.choices,p.id))ptRecord(p.id,random(q.hands[x.targets[p.id]].length));if(!ptResolve())broadcast()},1000+random(700),true);
 extraLater(()=>{if(x.stage!=='pick')return;for(const id of x.pickers)if(!Object.hasOwn(q.choices,id))ptRecord(id,random(q.hands[x.targets[id]].length));ptResolve()},PT_PICK_MS);
}
function ptRecord(id,index){
 const x=state.extra,q=extraSecret,target=x.targets[id];
 if(x.stage!=='pick'||!x.pickers.includes(id)||!target||Object.hasOwn(q.choices,id)||!Number.isInteger(index)||index<0||index>=q.hands[target]?.length)return false;
 q.choices[id]=index;state.submitted.push(id);return true;
}
function ptCanShuffle(id){
 const x=state.extra,by=x.pickers.find(p=>x.targets[p]===id);
 return x.stage==='pick'&&!!by&&!state.submitted.includes(by)&&!x.shuffled.includes(id)&&x.handCounts[id]>1;
}
function ptAction(id,t,v){
 const x=state.extra,q=extraSecret;if(x.stage!=='pick'||v?.step!==x.step)return;
 if(t==='pt-shuffle'){if(ptCanShuffle(id)){q.hands[id]=partyShuffle(q.hands[id]);x.shuffled.push(id);broadcast()}return}
 if(t==='pt-pick'&&ptRecord(id,v.index)&&!ptResolve())broadcast();
}
function ptClick(t,v){if(t==='pt-pick')partySend(t,{step:state.extra.step,index:Number(v)});if(t==='pt-shuffle')partySend(t,{step:state.extra.step})}
function ptResolve(){
 const x=state.extra,q=extraSecret,active=ptActive(x);if(x.stage!=='pick'||!x.pickers.every(id=>Object.hasOwn(q.choices,id)))return false;
 if(extraTimer!==null)clearTimeout(extraTimer);if(extraBotTimer!==null)clearTimeout(extraBotTimer);extraTimer=extraBotTimer=null;
 const incoming=Object.create(null),outgoing=Object.create(null);q.exchange=Object.create(null);
 for(const id of x.pickers){const target=x.targets[id];incoming[id]=q.hands[target][q.choices[id]];outgoing[target]=q.choices[id]}
 for(const p of active){const id=p.id,target=x.targets[id],drawn=Object.hasOwn(incoming,id);q.exchange[id]={step:x.step,before:q.hands[id].slice(),outIndex:outgoing[id]??null,recipient:x.pickers.find(t=>x.targets[t]===id)??null,drawIndex:drawn?q.choices[id]:null,incoming:drawn?incoming[id]:null,matched:false}}
 for(const p of active)if(Object.hasOwn(outgoing,p.id)){
  q.hands[p.id].splice(outgoing[p.id],1);
  if(!q.hands[p.id].length){p.empty=true;p.finishTurn=x.step}
 }
 // The transfer plan never assigns an incoming card to an emptied hand.
 for(const id of x.pickers)q.hands[id].push(incoming[id]);
 x.stage='reveal';x.deadline=0;
 x.reveal=active.map(p=>{const id=p.id,e=q.exchange[id],draw=e.incoming,matched=draw>0&&q.hands[id].filter(n=>n===draw).length>=2;
  e.matched=matched;if(matched){let discarded=0;q.hands[id]=q.hands[id].filter(n=>n!==draw||discarded++>=2)}
  if(!q.hands[id].length){p.empty=true;p.finishTurn=x.step}
  if(draw!==null)q.lastResult[id]={step:x.step,card:draw,matched,empty:p.empty};
  return {id,matched:matched?draw:null,drawn:draw!==null,empty:p.empty,beforeCount:e.before.length,count:q.hands[id].length};
 });
 ptCounts();broadcast();
 extraLater(()=>{const remaining=ptActive(x);if(remaining.length===1||x.step>=PT_ROUNDS){const loser=x.roster.find(p=>q.hands[p.id].includes(0));x.loser=loser.id;x.reason=remaining.length===1?'last':'limit';x.stage='finish';partyEnd(loser.name+' · 도둑 늑대 보유!');return}ptOpen()},PT_REVEAL_MS);return true;
}
function ptRule(){return '각자 서로 다른 채소 카드 6장, 한 사람에게는 짝이 없는 도둑 늑대 카드가 추가로 주어집니다. 다음 참가자의 카드 한 장을 동시에 뽑아요. 내 손에 같은 채소가 있으면 두 장을 버립니다. 내 마지막 카드를 상대가 가져가면 즉시 성공하고, 그 턴부터 더 이상 카드를 뽑지 않아요. 손패를 모두 비우면 성공! 마지막 두 명은 번갈아 뽑고 마지막으로 늑대 카드를 가진 사람이 패배합니다. 턴마다 12초 선택 시간이 주어지며, 최대 16턴 후에도 남은 사람이 여럿이면 도둑 늑대 보유자가 패배합니다. 상대가 선택하기 전에 내 손패를 한 번 섞을 수 있어요.'}
function ptArt(n,cls=''){const [key,name]=PT_ITEMS[n];return '<img class="pt-art '+cls+'" src="pair/art/'+key+'.webp?v=1" alt="'+name+'" draggable="false">'}
function ptFace(n){const [,name]=PT_ITEMS[n];return '<span class="pt-card face '+(n===0?'joker':'')+'" data-object="'+n+'" aria-label="'+name+' 카드"><small>'+(n===0?'JOKER':'PAIR')+'</small>'+ptArt(n)+'<em>'+name+'</em></span>'}
function ptBack(){return '<span class="pt-card back" aria-hidden="true"><i>✦</i><small>PAIR</small></span>'}
function ptFan(cards,own,selectable=false,selected=null){
 const a=Array.isArray(cards)?cards:Array.from({length:cards},()=>null);
 return a.map((n,i)=>{const t=own?(i-(a.length-1)/2)*2.5:0,style='--tilt:'+t+'deg;--rise:'+Math.abs(t)*.45+'px';return own&&n!==null?
 '<span class="pt-slot" data-own-index="'+i+'" style="'+style+'">'+ptFace(n)+'</span>':
 '<button type="button" class="pt-slot pt-opponent-card '+(selected===i?'chosen':'')+'" data-back-index="'+i+'" style="'+style+'" '+(selectable?'data-extra="pt-pick" data-value="'+i+'"':'disabled')+' aria-label="상대 카드 '+(i+1)+'번">'+ptBack()+'</button>'}).join('');
}
function ptSeat(p,layout,x,priv,ex,pick,done){
 const own=p.id===me,target=x.targets[me]===p.id&&!done&&!own,match=x.reveal.find(r=>r.id===p.id),count=done?x.handCounts[p.id]:!pick&&match?match.beforeCount:x.handCounts[p.id],empty=done?p.empty:!pick&&match?false:p.empty;
 const cards=own&&!done?(ex?ex.before:priv?.hand||[]):count,isTarget=target&&x.pickers.includes(me),selectable=pick&&isTarget&&!state.submitted.includes(me),selected=isTarget?(ex?.drawIndex??priv?.selected):null;
 const cls='pt-seat '+layout+' '+(own&&count>5?'many ':'')+(isTarget?'target ':'')+(selectable?'choose-target ':'')+(empty?'empty ':'')+(done&&p.id===x.loser?'loser':'');
 const label='<div class="pt-player-label">'+(selectable?'<i class="pt-target-dot"></i>':'')+'<b>'+esc(p.name)+(own&&p.name!=='나'?' · 나':'')+'</b><span class="pt-count">'+(empty?'완료 ✓':count+'장')+'</span>'+(isTarget&&pick?'<span class="pt-target-tag">'+(selectable?'카드를 골라 주세요':'선택 완료')+'</span>':'')+'</div>';
 return '<div class="'+cls+'" data-seat-index="'+p.seat+'" style="--cards:'+Math.max(1,count)+';--hand-cols:'+Math.max(1,Math.ceil(count/2))+'" aria-label="'+esc(p.name)+'">'+label+
  '<div class="pt-fan" '+(own?'id="ptOwnFan"':'')+'>'+ptFan(cards,own&&!done,selectable,selected)+'</div></div>';
}
function ptLast(last,live=false){if(!last)return '';let [,name]=PT_ITEMS[last.card];return '<div class="pt-result-chip '+(last.matched?'matched':last.card===0?'joker':'')+'">'+ptArt(last.card,'pt-mini-art')+'<div><small>'+(live?'뽑은 카드':'최근 뽑기 · '+last.step+'턴')+' · '+name+'</small><b>'+(last.matched?'짝 맞춤 성공!':last.card===0?'도둑 늑대를 뽑았어요':'짝 없음')+(last.empty?' · 손패 완료!':'')+'</b></div></div>'}
function ptComplete(){return '<div class="pt-result-chip matched"><div><small>✓ 손패 완료</small><b>모든 카드를 비웠어요!</b></div></div>'}
function ptRender(host){
 const idle=state.phase==='idle',done=state.phase==='done',x=state.extra;
 let h='<h2>🥬 페어 테이블 <span class="pt-title-en">PAIR TABLE</span></h2><div class="pt-ui">';
 if(idle){ptPreload();return h+'<div class="pt-intro"><div class="pt-intro-felt"><span class="pt-intro-cards">'+ptFace(1)+ptFace(1)+ptFace(0)+'</span></div><div><h3>도둑 늑대를 피하세요</h3><p>채소 카드를 뽑고 짝을 버리는 테이블 게임. 카드가 없는 사람이 먼저 성공합니다.</p><small>3–6명 · 시작 채소 6장 · 봇 지원 · 약 2~5분</small></div></div>'+(host?'<button class="btn pt-start" data-action="start">테이블에 앉기 →</button>':'<div class="note">방장이 게임을 시작합니다.</div>')+'</div>';}
 if(!x?.roster)return h+'</div>';
 const priv=done?null:host?ptPrivate(me):state.private,pick=x.stage==='pick',ex=!pick&&priv?.exchange?.step===x.step?priv.exchange:null,mine=x.roster.find(p=>p.id===me),picking=x.pickers.includes(me),locked=state.submitted.includes(me),target=x.roster.find(p=>p.id===x.targets[me]),active=ptActive(x),self=x.roster.findIndex(p=>p.id===me),seats=x.roster.slice(Math.max(0,self)).concat(x.roster.slice(0,Math.max(0,self))),opponents=seats.filter(p=>p.id!==me),focus=target||opponents.find(p=>x.targets[p.id]===me)||opponents.find(p=>p.id===x.loser)||opponents.find(p=>!p.empty)||opponents[0];
 const beingDrawn=x.pickers.some(id=>x.targets[id]===me);
 const status=done?'게임 종료':ex?(ex.outIndex===null&&ex.incoming===null?'이번 턴은 쉬어갑니다':'카드를 교환합니다'):mine?.empty?'모든 카드를 버렸어요! 관전 중':!pick?'다른 참가자들의 카드 교환 중':picking?(locked?'선택 완료 · 기다리는 중':target?.name+'의 카드 한 장을 골라 주세요'):beingDrawn?(x.handCounts[me]===1?'상대가 마지막 카드를 가져가면 성공!':'상대가 내 카드를 뽑는 차례'):'이번 턴은 쉬어갑니다';
 h+='<div class="pt-hud"><div><small>ROUND</small><b>'+x.step+' / '+PT_ROUNDS+'</b></div><div><small>남은 인원</small><b id="ptActiveCount">'+(ex?x.reveal.length:active.length)+' / '+x.roster.length+'</b></div><div><small>선택 시간</small><b id="ptTime">'+(pick?'12초':done?'종료':'교환 중')+'</b></div></div>';
 h+='<div class="pt-status" id="ptStatus" role="status">'+esc(status)+'</div><div class="pt-progress"><i id="ptProgress" style="width:'+(pick?100:0)+'%"></i></div>';
 h+='<div id="ptBoard" class="pt-board '+(ex?'exchanging ':'')+(done?'done':'')+'" data-exchange="'+(ex?'yes':'no')+'" data-step="'+x.step+'" data-round="'+state.round+'" data-players="'+seats.length+'"><div class="pt-felt" aria-hidden="true"></div>';
 h+='<div class="pt-opponents" aria-label="다른 참가자" style="--opponents:'+Math.max(1,opponents.length-1)+'">'+opponents.filter(p=>p.id!==focus?.id).map(p=>ptSeat(p,'compact',x,priv,ex,pick,done)).join('')+'</div>';
 h+='<div class="pt-target-stage">'+(focus?ptSeat(focus,'focus',x,priv,ex,pick,done):'')+'</div>';
 h+='<div class="pt-center"><div id="ptAnchor" class="pt-anchor"></div><div class="pt-center-label" id="ptCenterLabel">'+(pick?'✦':done?'🐺':'')+'</div><div id="ptCenterResult" class="pt-center-result">'+(done?'<div class="pt-finish">'+ptArt(0,'pt-finish-art')+'<b>'+esc(x.roster.find(p=>p.id===x.loser)?.name||'')+'</b><small>도둑 늑대 보유 · 패배</small></div>':mine?.empty&&!ex?ptComplete():pick?ptLast(priv?.lastResult):'')+'</div></div>';
 h+='<div class="pt-own-dock">'+(mine?ptSeat(mine,'own',x,priv,ex,pick,done):'')+'</div></div>';
 if(done){
  h+='<div class="pt-final-note"><b>'+esc(state.result)+'</b><span>'+(x.reason==='limit'?'16턴 제한으로 늑대 보유자가 패배했어요.':'모든 다른 참가자가 손패를 비웠어요.')+'</span></div>'+(host?'<button class="btn pt-start" data-action="start">한 판 더 →</button>':'');
 }else{
  h+='<div class="pt-controls"><span>'+(mine?.empty&&!ex?'✓ 손패 완료':pick?state.submitted.length+' / '+x.pickers.length+'명 선택 완료':'교환 결과를 확인하세요')+'</span>'+('<button type="button" class="pt-shuffle" data-extra="pt-shuffle" '+(!pick||mine?.empty||!ptCanShuffle(me)?'disabled':'')+'>↻ 내 카드 섞기</button>')+'</div>';
  if(host)h+='<button class="btn outline" data-action="reset">게임 취소</button>';
 }
 return h+'<details class="pt-rules"><summary>게임 규칙</summary><p>'+ptRule()+'</p></details></div>';
}
let ptMotion=null,ptClock=null;
function ptDispose(){if(ptClock!==null)clearInterval(ptClock);ptClock=null;ptMotion=null}
function ptHeld(){return !!(ptMotion&&!ptMotion.settled&&ptMotion.root.isConnected&&state?.game==='pairtable'&&state.extra?.stage==='reveal'&&state.extra.step===ptMotion.step)}
function ptMount(){
 if(ptClock!==null)clearInterval(ptClock);ptClock=null;
 const root=document.getElementById('ptBoard'),x=state?.extra;
 if(state?.game!=='pairtable'||state.phase!=='playing'||!root){ptMotion=null;return}
 if(x.stage==='pick'){ptMotion=null;const tick=()=>{if(!root.isConnected||state.extra?.stage!=='pick')return;const remain=Math.max(0,x.deadline-Date.now()),el=document.getElementById('ptTime'),bar=document.getElementById('ptProgress');if(el)el.textContent=Math.ceil(remain/1000)+'초';if(bar)bar.style.width=(100*remain/PT_PICK_MS)+'%'};tick();ptClock=setInterval(tick,100);return}
 const priv=mode==='guest'?state.private:ptPrivate(me),ex=priv?.exchange;
 if(x.stage!=='reveal'||!ex||ex.step!==x.step)return;
 const key=state.round+':'+x.step+':'+me,previous=ptMotion?.key===key;if(previous&&ptMotion.root===root)return;
 const motion=ptMotion={key,step:x.step,root,settled:false};
 const own=root.querySelector('#ptOwnFan'),status=document.getElementById('ptStatus'),anchor=root.querySelector('#ptAnchor'),final=root.querySelector('#ptCenterResult');
 const seat=id=>{const p=x.roster.find(p=>p.id===id);return p?root.querySelector('[data-seat-index="'+p.seat+'"]'):null};
 const recipient=seat(ex.recipient),target=seat(x.targets[me]),targetCard=target?.querySelector('[data-back-index="'+ex.drawIndex+'"]'),mySeat=seat(me);
 const recipientName=x.roster.find(p=>p.id===ex.recipient)?.name||'상대',targetName=x.roster.find(p=>p.id===x.targets[me])?.name||'상대';
 const alive=()=>ptMotion===motion&&root.isConnected&&state?.game==='pairtable'&&state.extra.stage==='reveal'&&state.extra.step===motion.step;
 const hand=cards=>{own.innerHTML=ptFan(cards,true);mySeat.style.setProperty('--cards',Math.max(1,cards.length));mySeat.style.setProperty('--hand-cols',Math.max(1,Math.ceil(cards.length/2)));mySeat.classList.toggle('many',cards.length>5);mySeat.querySelector('.pt-count').textContent=cards.length+'장'};
 const finish=()=>{
  if(!alive())return;root.querySelectorAll('.pt-fly').forEach(e=>e.remove());hand(priv.hand||[]);
  x.roster.forEach(p=>{const s=seat(p.id);if(!s)return;if(p.id!==me)s.querySelector('.pt-fan').innerHTML=ptFan(x.handCounts[p.id],false);s.style.setProperty('--cards',Math.max(1,x.handCounts[p.id]));s.classList.toggle('empty',p.empty);s.querySelector('.pt-count').textContent=p.empty?'완료 ✓':x.handCounts[p.id]+'장'});
  root.classList.remove('exchanging');root.classList.add('settled');motion.settled=true;
  const completed=!priv.hand.length,idle=ex.incoming===null&&ex.outIndex===null;
  final.innerHTML=ex.incoming!==null?ptLast(priv.lastResult,true):completed?ptComplete():idle?'<div class="pt-result-chip"><div><b>이번 턴은 쉬어갑니다</b></div></div>':'<div class="pt-result-chip"><div><small>'+esc(recipientName)+'에게 전달</small><b>카드를 내줬어요</b></div></div>';
  status.textContent=completed?'✓ 손패 완료! 이제 더 이상 카드를 뽑지 않아요.':ex.matched?'✓ 짝이 맞아 두 장을 버렸어요!':ex.incoming===0?'도둑 늑대를 받았어요.':ex.incoming!==null?'뽑은 카드를 내 손에 넣었어요.':idle?'이번 턴은 카드 교환 없이 넘어갑니다.':'카드를 전달했어요.';
  if(completed){const control=document.querySelector('.pt-controls>span');if(control)control.textContent='✓ 손패 완료 · 관전 중'}
  const count=document.getElementById('ptActiveCount');if(count)count.textContent=ptActive(x).length+' / '+x.roster.length;
 };
 const pause=ms=>new Promise(r=>setTimeout(r,ms));
 const pos=el=>{const a=el.getBoundingClientRect(),r=root.getBoundingClientRect();return {x:a.left-r.left-root.clientLeft,y:a.top-r.top-root.clientTop,w:a.width,h:a.height}};
 const tx=r=>'translate('+r.x+'px,'+r.y+'px) scale('+r.w/82+','+r.h/114+')';
 const animate=async(el,frames,ms,easing='cubic-bezier(.2,.7,.25,1)')=>{if(!alive())return;const a=el.animate(frames,{duration:ms,easing,fill:'forwards'});try{await a.finished}catch(_){}if(alive())Object.assign(el.style,frames[frames.length-1]);a.cancel()};
 const fly=(n,at,back=false)=>{const f=document.createElement('div');f.className='pt-fly';f.setAttribute('aria-hidden','true');f.innerHTML='<div class="pt-rotator" style="transform:rotateY('+(back?0:180)+'deg)"><div class="pt-flight-back">'+ptBack()+'</div><div class="pt-flight-face">'+ptFace(n)+'</div></div>';f.style.transform=tx(at);root.appendChild(f);return f};
 const move=(f,from,to,ms,opacity=1,easing)=>animate(f,[{transform:tx(from),opacity:1},{transform:tx(to),opacity}],ms,easing);
 const play=async()=>{
  let after=ex.before.slice();
  if(ex.outIndex!==null){
   const slot=own.querySelector('[data-own-index="'+ex.outIndex+'"]'),n=after[ex.outIndex];
   if(slot&&recipient){
    status.textContent=recipientName+'님이 내 '+PT_ITEMS[n][1]+' 카드를 가져갑니다';
    const start=pos(slot),end=pos(recipient.querySelector('.pt-fan')),f=fly(n,start);
    slot.classList.add('pt-ghost');
    const visible=recipient.querySelector('.pt-slot'),cardRect=visible?pos(visible):null,tw=cardRect?.w||36,th=cardRect?.h||50;
    const dest={x:end.x+end.w/2-tw/2,y:end.y+end.h/2-th/2,w:tw,h:th};
    // Ease into the recipient's actual hand, not an arbitrary screen direction.
    const middle={x:(start.x+dest.x)/2,y:(start.y+dest.y)/2-9,w:60,h:83};
    await move(f,start,middle,440,1,'ease-in-out');if(!alive())return;
    await Promise.all([move(f,middle,dest,460,1,'ease-in-out'),animate(f.firstElementChild,[{transform:'rotateY(180deg)'},{transform:'rotateY(0deg)'}],390,'ease-in-out')]);
    if(!alive())return;await pause(160);f.remove();
   }
   after.splice(ex.outIndex,1);hand(after);
  }
  if(!alive())return;if(ex.incoming===null){await pause(240);finish();return}if(!targetCard){finish();return}
  const start=pos(targetCard),center=pos(anchor),f=fly(ex.incoming,start,true);targetCard.classList.add('pt-ghost');status.textContent=targetName+'님의 카드를 뽑습니다';
  await move(f,start,center,350);if(!alive())return;
  await animate(f.firstElementChild,[{transform:'rotateY(0deg)'},{transform:'rotateY(180deg)'}],400,'ease-in-out');if(!alive())return;
  status.textContent='내가 뽑은 카드 · '+PT_ITEMS[ex.incoming][1];await pause(680);if(!alive())return;
  after.push(ex.incoming);hand(after);const received=own.lastElementChild;received.classList.add('pt-ghost');const dest=pos(received);await move(f,center,dest,380);f.remove();if(!alive())return;
  received.classList.remove('pt-ghost');
  if(ex.matched){
   const m=own.children[after.findIndex(n=>n===ex.incoming)],slots=[m,received];
   slots.forEach(e=>e.classList.add('pt-found'));status.textContent='같은 '+PT_ITEMS[ex.incoming][1]+' 두 장!';await pause(260);if(!alive())return;
   const flies=slots.map((s,i)=>{const a=pos(s),d={x:center.x+(i?14:-14),y:center.y,w:57,h:79},f=fly(ex.incoming,a);s.classList.add('pt-ghost');return {f,a,d}});
   await Promise.all(flies.map(({f,a,d})=>move(f,a,d,370,0)));flies.forEach(({f})=>f.remove());
  }
  finish();
 };
 if(previous||!Element.prototype.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return}
 play().catch(()=>finish());
}
