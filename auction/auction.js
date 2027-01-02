/* Midnight Auction — original sealed-bid relic draft.
   Host owns the deck, hand and bid choices; guests only receive their hand. */
'use strict';
const auctionSeals=[
 {name:'태양',mark:'☀',color:'#f1bf73',tone:'sun'},
 {name:'달',mark:'☾',color:'#92c9ff',tone:'moon'},
 {name:'별',mark:'✦',color:'#8ae4c3',tone:'star'}
];
const auctionRelics=[
 {name:'태양 나침반',seal:0,art:0},{name:'루비 풍뎅이',seal:0,art:1},
 {name:'은빛 초승달',seal:1,art:2},{name:'달빛 회중시계',seal:1,art:3},
 {name:'에메랄드 별',seal:2,art:4},{name:'별의 천구의',seal:2,art:5}
];
const auctionTurns=8,auctionDuration=15000,auctionReviewMs=3500;
function auctionSuit(i){const a=auctionSeals[i];return '<span class="au-seal '+a.tone+'">'+a.mark+' '+a.name+'</span>'}
function auctionArt(i){return '<img class="au-relic-art" src="auction/relic-'+i+'.webp" alt="" draggable="false">'}
function auctionCover(){return '<div class="au-cover" aria-hidden="true"><div class="au-cover-card a">'+auctionArt(0)+'</div><div class="au-cover-card b">'+auctionArt(2)+'</div><div class="au-cover-card c">'+auctionArt(4)+'</div></div>'}
function auctionDeck(){return partyShuffle(Array.from({length:108},(_,i)=>({id:i,seal:Math.floor(i/36),n:1+i%18})))}
// Balanced opening distribution: randomly assign a low/mid/high band to
// each seal, then draw one from each and two unconstrained random cards.
// Values remain random, and all three seals are always available at start.
function auctionDeal(deck,extra=true){
 const bands=partyShuffle([0,1,2]),hand=[];
 for(let seal=0;seal<3;seal++){const band=bands[seal],i=deck.findIndex(c=>c.seal===seal&&Math.floor((c.n-1)/6)===band);if(i<0)throw Error('Opening deck exhausted');hand.push(deck.splice(i,1)[0])}
 return extra?hand.concat(deck.splice(0,2)).sort((a,b)=>a.n-b.n||a.seal-b.seal):hand;
}
function auctionScore(p){return p.base+5*Math.min(...p.collection)}
function auctionPower(card,lot){return card.n+(card.seal===lot.seal?4:0)}
function auctionPrivate(id){const q=extraSecret;if(!q?.auctionHands)return null;return {hand:q.auctionHands[id]?.slice()||[],bid:q.auctionBids[id]||null}}
function auctionStart(){
 if(state.players.length>8){notice('최대 8명까지 참여할 수 있어요.');return}
 const bots=mode==='demo'?[]:state.players.length===1?[{id:'aubot-1',name:'루나 (봇)'},{id:'aubot-2',name:'벨벳 (봇)'}]:[];
 const ids=partyIds().concat(bots.map(b=>b.id));
 if(ids.length<2){notice('참가자가 2명 이상 필요해요.');return}
 clearExtra();notice('');state.round++;state.phase='playing';state.result='';state.history=[];state.submitted=[];
 state.extra={stage:'auction-pick',step:0,turn:0,total:auctionTurns,auctionBots:bots,players:ids.map((id,i)=>({id,seat:i,base:0,collection:[0,0,0],relics:[],last:0,wins:0})),lots:[],reveals:[],history:[],deadline:0};
 const q=extraSecret={auctionDeck:auctionDeck(),auctionHands:Object.create(null),auctionBids:Object.create(null),styles:Object.create(null)};
 for(const id of ids){q.auctionHands[id]=auctionDeal(q.auctionDeck,false);q.styles[id]=random(5)}
 for(const id of ids)q.auctionHands[id].push(...q.auctionDeck.splice(0,2)),q.auctionHands[id].sort((a,b)=>a.n-b.n||a.seal-b.seal);
 auctionNext();
}
function auctionLots(x){
 const suits=partyShuffle([0,1,2]).slice(0,x.players.length===2?2:3);
 // Every round has different values; high-value relics tempt competing bidders.
 const scores=partyShuffle([2,3,4,5,6,7,8]).slice(0,suits.length);
 return suits.map((seal,i)=>({slot:i,seal,art:seal*2+random(2),points:scores[i]}));
}
function auctionBotPick(p,hand,lots,style,late=false){
 const options=[];const minSet=Math.min(...p.collection),max=Math.max(...hand.map(c=>c.n));
 for(const lot of lots)for(const card of hand){
  const power=auctionPower(card,lot),setNeed=p.collection[lot.seal]===minSet?1.7:0;
  const chance=Math.max(.08,Math.min(.98,(power-1)/22));
  const utility=(lot.points+setNeed)*chance +(style===1?power*.15:0)+(style===2&&p.collection[lot.seal]===minSet?2:0)+(style===3&&lot.points<=4?1.8:0)
   -card.n*(style===0?.13:style===4?.31:.21)-(late?0:(card.n===max?.25:0))+random(300)/100*(style===4?1.1:.6);
  options.push({card:card.id,lot:lot.slot,utility});
 }
 return options.sort((a,b)=>b.utility-a.utility)[0];
}
function auctionNext(){
 const x=state.extra,q=extraSecret;if(!x||!q)return;
 if(x.turn>=x.total){x.stage='auction-finish';partyEnd(partyWinners(x.players,auctionScore,true));return}
 x.turn++;x.step++;x.stage='auction-pick';x.lots=auctionLots(x);x.reveals=[];x.deadline=Date.now()+auctionDuration;state.submitted=[];q.auctionBids=Object.create(null);
 for(const p of extraBots()){const player=x.players.find(a=>a.id===p.id),hand=q.auctionHands[p.id];if(player&&hand?.length){const b=auctionBotPick(player,hand,x.lots,q.styles[p.id],x.turn===x.total);q.auctionBids[p.id]=Object.freeze({card:b.card,lot:b.lot});state.submitted.push(p.id)}}
 broadcast();extraLater(auctionTimeout,auctionDuration);
}
function auctionTimeout(){
 const x=state.extra,q=extraSecret;if(x?.stage!=='auction-pick'||!q)return;
 for(const p of x.players)if(!Object.hasOwn(q.auctionBids,p.id)){
  const b=auctionBotPick(p,q.auctionHands[p.id],x.lots,q.styles[p.id],x.turn===x.total);
  q.auctionBids[p.id]=Object.freeze({card:b.card,lot:b.lot,auto:true});state.submitted.push(p.id);
 }
 auctionResolve();
}
function auctionAction(id,t,v){
 const x=state.extra,q=extraSecret;
 if(t!=='auction-submit'||x?.stage!=='auction-pick'||!q||!v||v.step!==x.step||Object.hasOwn(q.auctionBids,id))return;
 const card=q.auctionHands[id]?.find(c=>c.id===v.card),lot=x.lots.find(l=>l.slot===v.lot);
 if(!card||!lot)return;
 q.auctionBids[id]=Object.freeze({card:card.id,lot:lot.slot});state.submitted.push(id);
 if(x.players.every(p=>Object.hasOwn(q.auctionBids,p.id)))auctionResolve();else broadcast();
}
/* At each lot, all equal power bids are disqualified; the highest remaining
   unique bid wins. Everyone discards their bid card. */
function auctionRankBids(bids){
 const counts=new Map();for(const b of bids)counts.set(b.power,(counts.get(b.power)||0)+1);
 return bids.slice().sort((a,b)=>b.power-a.power).map(b=>({...b,tie:counts.get(b.power)>1})).map((b,i,a)=>({...b,won:!b.tie&&a.findIndex(v=>!v.tie)===i}));
}
function auctionResolve(){
 const x=state.extra,q=extraSecret;if(x?.stage!=='auction-pick'||!q||!x.players.every(p=>q.auctionBids[p.id]))return;
 if(extraTimer!==null){clearTimeout(extraTimer);extraTimer=null}
 const raw=x.players.map(p=>{const bid=q.auctionBids[p.id],card=q.auctionHands[p.id].find(c=>c.id===bid.card),lot=x.lots[bid.lot];return {id:p.id,lot:lot.slot,card,bonus:card.seal===lot.seal?4:0,power:auctionPower(card,lot),auto:!!bid.auto}});
 x.reveals=x.lots.flatMap(lot=>auctionRankBids(raw.filter(b=>b.lot===lot.slot)));
 for(const p of x.players){
  const b=x.reveals.find(a=>a.id===p.id),lot=x.lots[b.lot],hand=q.auctionHands[p.id];const before=auctionScore(p);
  hand.splice(hand.findIndex(c=>c.id===b.card.id),1);if(x.turn<x.total)hand.push(q.auctionDeck.shift());hand.sort((a,b)=>a.n-b.n||a.seal-b.seal);
  if(b.won){p.base+=lot.points;p.collection[lot.seal]++;p.relics.push({art:lot.art,points:lot.points});p.wins++}
  else p.base+=1;
  p.last=auctionScore(p)-before;b.delta=p.last;
 }
 x.history.unshift({turn:x.turn,lots:x.lots.map(l=>({...l})),reveals:x.reveals.map(b=>({...b}))});x.history=x.history.slice(0,2);
 x.stage='auction-review';x.deadline=Date.now()+auctionReviewMs;broadcast();
 extraLater(auctionNext,auctionReviewMs);
}
function auctionClick(t,v){
 const x=state.extra,local=partyLocal(),own=mode==='guest'?state.private:extraPrivate(me);if(x?.stage!=='auction-pick'||state.submitted.includes(me))return;
 if(t==='auction-lot'&&x.lots.some(l=>l.slot===Number(v))){local.auLot=Number(v);render();return}
 if(t==='auction-card'&&own?.hand?.some(c=>c.id===Number(v))){local.auCard=Number(v);render();return}
 if(t==='auction-submit'&&own?.hand?.some(c=>c.id===local.auCard)&&x.lots.some(l=>l.slot===local.auLot))partySend(t,{step:x.step,card:local.auCard,lot:local.auLot});
}
function auctionMiniCard(card,bonus=0){const seal=auctionSeals[card.seal];return '<span class="au-mini-bid '+seal.tone+'"><b>'+card.n+'</b><i>'+seal.mark+'</i>'+(bonus?'<small>+'+bonus+'</small>':'')+'</span>'}
function auctionPlayers(x){
 const sorted=x.players.slice().sort((a,b)=>auctionScore(b)-auctionScore(a)||a.seat-b.seat);
 return '<div class="au-players">'+sorted.map(p=>'<div class="au-player '+(p.id===me?'mine':'')+' '+(auctionScore(p)===auctionScore(sorted[0])&&auctionScore(p)>0?'lead':'')+'"><div class="au-player-name"><span>'+esc(extraName(p.id))+(p.id===me?' · 나':'')+'</span><b>'+auctionScore(p)+'<small>점</small></b></div><div class="au-collection">'+auctionSeals.map((s,i)=>'<span class="'+s.tone+'" title="'+s.name+'">'+s.mark+' '+p.collection[i]+'</span>').join('')+'<small>'+ (x.stage==='auction-pick'?(state.submitted.includes(p.id)?'✓ 입찰 완료':'입찰 중'):p.last?'+'+p.last+'점':'')+'</small></div></div>').join('')+'</div>';
}
function auctionLot(lot,local,x,pick,locked,bid){
 const item=auctionRelics[lot.art],seal=auctionSeals[lot.seal],selected=(locked?bid?.lot:local.auLot)===lot.slot,plays=x.reveals.filter(b=>b.lot===lot.slot),winner=plays.find(b=>b.won);
 return '<div class="au-lot '+seal.tone+' '+(selected?'selected ':'')+(winner&&winner.id===me?'won':'')+'"><button class="au-lot-btn" type="button" data-extra="auction-lot" data-value="'+lot.slot+'" aria-pressed="'+selected+'" '+(!pick||locked?'disabled':'')+'><div class="au-lot-image">'+auctionArt(lot.art)+'<span class="au-lot-badge">'+lot.points+'<small>점</small></span>'+(pick&&selected?'<span class="au-selected-tag">'+(locked?'입찰 완료':'선택')+'</span>':'')+'</div><div class="au-lot-name"><b>'+item.name+'</b>'+auctionSuit(lot.seal)+'</div></button>'+(!pick?'<div class="au-lot-result">'+(winner?'<strong class="au-winner">낙찰 · '+esc(extraName(winner.id))+' <b>+'+winner.delta+'</b></strong>':'<strong class="au-unsold">유찰</strong>')+(plays.length?plays.map(b=>'<div class="au-bid-row '+(b.won?'won ':b.tie?'tie ':'')+(b.id===me?'mine':'')+'">'+auctionMiniCard(b.card,b.bonus)+'<span>'+esc(extraName(b.id))+'<small>'+ (b.won?'낙찰':b.tie?'동점 취소':'입찰 실패')+'</small></span><b>'+b.power+'</b></div>').join(''):'<small class="au-empty">입찰자 없음</small>')+'</div>':'')+'</div>'
}
function auctionRanking(x,host){
 const sorted=x.players.slice().sort((a,b)=>auctionScore(b)-auctionScore(a)||a.seat-b.seat);
 return '<div class="au-final"><span>FINAL COLLECTION</span><h3>'+esc(state.result)+'</h3>'+sorted.map(p=>'<div class="au-rank '+(p.id===me?'mine':'')+'"><strong>'+String(sorted.findIndex(v=>auctionScore(v)===auctionScore(p))+1).padStart(2,'0')+'</strong><span><b>'+esc(extraName(p.id))+'</b><small>보물 '+p.wins+'개 · 세트 '+Math.min(...p.collection)+'개</small></span><b>'+auctionScore(p)+'점</b></div>').join('')+(host?'<button class="au-confirm" data-action="reset">다시 하기</button>':'')+'</div>';
}
function auctionRender(host){
 const x=state.extra,g=games.midnightauction,idle=state.phase==='idle';
 let h='<h2>'+g.icon+' '+g.name+'</h2>';
 if(idle)return h+'<section class="au-board au-intro"><div class="au-intro-art">'+auctionCover()+'</div><div class="au-wordmark">MIDNIGHT <em>AUCTION</em></div><p>세 가지 보물. 단 한 장의 입찰 카드.</p><div class="au-intro-info"><span>2–8명</span><span>8 라운드</span><span>약 2~3분</span></div>'+(host?'<button class="au-confirm" data-action="start">경매 시작</button>':'<p>방장이 경매를 시작합니다.</p>')+'</section>';
 if(!x?.players)return h;
 const pick=x.stage==='auction-pick',done=state.phase==='done',locked=state.submitted.includes(me),local=partyLocal(),priv=host?extraPrivate(me):state.private,hand=priv?.hand||[],bid=priv?.bid,lot=x.lots.find(l=>l.slot===(locked?bid?.lot:local.auLot)),card=hand.find(c=>c.id===(locked?bid?.card:local.auCard)),ready=!!(lot&&card);
 h+='<div id="auctionBoard" class="au-board" data-round="'+state.round+'"><div class="au-head"><div class="au-wordmark">MIDNIGHT <em>AUCTION</em></div><div class="au-turn"><b>'+x.turn+'</b> / '+x.total+'</div></div><div class="au-progress">'+Array.from({length:x.total},(_,i)=>'<i class="'+(i<x.turn-1?'past':i===x.turn-1?'current':'')+'"></i>').join('')+'</div>';
 if(done)return h+auctionRanking(x,host)+'</div>';
 h+=auctionPlayers(x)+'<div class="au-section-title"><b>'+ (pick?'경매에 나온 보물':'입찰 공개')+'</b><span>'+(pick?state.submitted.length+' / '+x.players.length+'명 입찰':'이번 라운드 결과')+'</span></div><div class="au-lots" style="--lots:'+x.lots.length+'">'+x.lots.map(l=>auctionLot(l,local,x,pick,locked,bid)).join('')+'</div>';
 h+='<div class="au-status"><strong>'+(pick?(locked?'입찰 완료 · 상대를 기다리는 중':ready?'선택한 카드로 입찰하세요':'보물 하나와 입찰 카드 한 장을 선택'):'낙찰 결과 · 다음 경매 준비 중')+'</strong><div class="au-clock" data-auction-deadline="'+x.deadline+'"><i></i><b>'+Math.max(0,Math.ceil((x.deadline-Date.now())/1000))+'초</b></div></div>';
 if(pick){
  h+='<div class="au-section-title"><b>내 입찰 카드 <small>'+hand.length+'장</small></b><span>같은 속성 +4 · 낙찰 실패 +1점</span></div><div class="au-hand">'+hand.map(c=>{const seal=auctionSeals[c.seal],selected=c===card,match=lot&&lot.seal===c.seal;return '<button type="button" class="au-card '+seal.tone+' '+(selected?'selected':'')+'" data-extra="auction-card" data-value="'+c.id+'" aria-pressed="'+selected+'" '+(locked?'disabled':'')+'><span class="au-card-corner">'+c.n+'</span><i>'+seal.mark+'</i><b>'+c.n+'</b><small>'+seal.name+'</small>'+(match?'<span class="au-card-boost">+4 → '+(c.n+4)+'</span>':'<span class="au-card-boost muted">입찰 '+c.n+'</span>')+'</button>'}).join('')+'</div>';
  h+='<div class="au-confirm-line"><span>'+(ready?'<b>'+auctionRelics[lot.art].name+'</b> · 입찰력 <strong>'+auctionPower(card,lot)+'</strong>'+(card.seal===lot.seal?' (속성 +4)':''):'보물과 카드를 선택하면 입찰력이 표시돼요.')+'</span><button type="button" class="au-confirm" data-extra="auction-submit" '+(!ready||locked?'disabled':'')+'>'+(locked?'입찰 완료':'비밀 입찰')+'</button></div>';
 }
 const prev=x.history.find(r=>r.turn<x.turn);
 if(prev)h+='<details class="au-history"><summary>직전 경매 · '+prev.turn+'라운드</summary>'+prev.lots.map(l=>{const w=prev.reveals.find(b=>b.lot===l.slot&&b.won);return '<div><b>'+auctionRelics[l.art].name+' ('+l.points+'점)</b><span>'+(w?esc(extraName(w.id))+' · 입찰력 '+w.power:'유찰')+'</span></div>'}).join('')+'</details>';
 if(host)h+='<button class="btn outline" data-action="reset">게임 취소</button>';return h+'</div>';
}
function auctionClockPaint(){
 if(typeof document==='undefined')return;
 const el=document.querySelector('[data-auction-deadline]');if(!el)return;const remaining=Math.max(0,Number(el.dataset.auctionDeadline)-Date.now());el.querySelector('b').textContent=Math.ceil(remaining/1000)+'초';el.querySelector('i').style.width=(Math.min(1,remaining/(state?.extra?.stage==='auction-review'?auctionReviewMs:auctionDuration))*100)+'%';
}
if(typeof window!=='undefined')setInterval(auctionClockPaint,150);
