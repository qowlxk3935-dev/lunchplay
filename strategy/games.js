'use strict';
const strategyGameIds=new Set(['numberchain','conveyormarket']);
const strategyProducts=[
 {name:'파워 셀',key:'battery',emoji:'🔋',color:'#a6ff68',points:2,set:'테크'},
 {name:'크리스털',key:'crystal',emoji:'💎',color:'#52eaff',points:3,set:'라이프'},
 {name:'헤드폰',key:'headphones',emoji:'🎧',color:'#ba96ff',points:3,set:'테크'},
 {name:'부스트 커피',key:'coffee',emoji:'☕',color:'#ffb366',points:2,set:'라이프'},
 {name:'네온 스니커즈',key:'sneaker',emoji:'👟',color:'#ff72c7',points:3,set:'라이프'},
 {name:'스냅 카메라',key:'camera',emoji:'📷',color:'#ffe283',points:4,set:'테크'}
];
const strategySeats=['#5fe1ff','#ff91c7','#aefc86','#ffd477','#bca7ff','#fd987c'];
function strategyCover(k){return k==='conveyormarket'?'<img class="st-market-cover" src="strategy/market-cover.webp?v=1" alt="" loading="lazy" decoding="async">':'<div class="st-chain-cover" aria-hidden="true"><i>23</i><i>25<small>↕</small></i><i>35</i></div>'}
function strategyRoster(){const people=state.players.map(p=>({id:p.id,name:p.name,bot:mode==='demo'&&p.id.startsWith('bot')}));const missing=Math.max(0,3-people.length);for(let i=0;i<missing;i++)people.push({id:'stbot'+i,name:['루나','제트','픽셀'][i],bot:true});return people}
function strategyStart(){
 const roster=strategyRoster();if(roster.length<3||roster.length>6){notice('3~6명이 필요해요. 부족한 인원은 봇이 채웁니다.');return}
 clearExtra();notice('');state.round++;state.phase='playing';state.result='';state.history=[];state.submitted=[];
 const chain=state.game==='numberchain';
 const x=state.extra={stage:'choose',step:0,roster:roster.map((p,i)=>({...p,seat:i,score:0,priority:0,items:Array(6).fill(0),count:6,links:0,breaks:0})),strategyBots:roster.filter(p=>p.bot),log:[],deadline:0};
 extraSecret={hands:Object.create(null),picks:Object.create(null),serial:0};
 if(chain){const deck=partyShuffle(Array.from({length:60},(_,i)=>i+1));x.roster.forEach(p=>extraSecret.hands[p.id]=deck.splice(0,6).sort((a,b)=>a-b));x.anchor=deck.pop();x.dir=1;x.pressure=false;x.turnIndex=random(roster.length);x.total=roster.length*6;x.last=null;strategyChainNext(false)}
 else{x.total=8;x.turnIndex=random(roster.length);x.market=[];strategyMarketFill();strategyMarketNext(false)}
}
function strategyPrivate(id){const q=extraSecret;return q?{hand:(q.hands?.[id]||[]).slice(),selected:Object.hasOwn(q.picks,id)?q.picks[id]:null}:null}
function strategyCancelTimers(){if(extraTimer!==null)clearTimeout(extraTimer);if(extraBotTimer!==null)clearTimeout(extraBotTimer);extraTimer=extraBotTimer=null}
function strategyNumberEvaluate(anchor,dir,pressure,n){
 const gap=(n-anchor)*dir,range=pressure?4:8,same=n%10===anchor%10,reset=n%10===0,valid=reset||same||(gap>0&&gap<=range);
 const score=reset?1:valid?(same?3:2):-2;
 return {valid,score,effect:reset?'리셋':valid&&n%10===5?'반전':valid&&n%10===7?'압박':same?'숫자 연결':valid?'연결':'체인 끊김',dir:valid&&!reset&&n%10===5?-dir:dir,pressure:valid&&n%10===7};
}
function strategyChainBot(id){
 const x=state.extra,h=extraSecret.hands[id]||[];if(!h.length)return null;
 return h.map(n=>{const r=strategyNumberEvaluate(x.anchor,x.dir,x.pressure,n);const later=h.filter(a=>a!==n&&strategyNumberEvaluate(n,r.dir,r.pressure,a).valid).length;return {n,weight:r.score*3+later*.45+(r.pressure?1.2:0)+(r.effect==='반전'?.5:0)+random(100)/100}}).sort((a,b)=>b.weight-a.weight)[0].n
}
function strategyChainNext(advance=true){
 strategyCancelTimers();const x=state.extra;if(advance)x.turnIndex=(x.turnIndex+1)%x.roster.length;
 if(x.step>=x.total){strategyFinish();return}
 x.step++;x.stage='choose';x.turn=x.roster[x.turnIndex].id;x.deadline=Date.now()+11000;state.submitted=[];broadcast();
 extraLater(()=>strategyChainPlay(x.turn,strategyChainBot(x.turn)),11000);
 if(x.roster[x.turnIndex].bot)extraLater(()=>strategyChainPlay(x.turn,strategyChainBot(x.turn)),850+random(700),true);
}
function strategyChainPlay(id,n){
 const x=state.extra,q=extraSecret;if(x.stage!=='choose'||x.turn!==id||!q.hands[id]?.includes(n))return;
 strategyCancelTimers();const p=x.roster.find(p=>p.id===id),r=strategyNumberEvaluate(x.anchor,x.dir,x.pressure,n);
 q.hands[id].splice(q.hands[id].indexOf(n),1);p.count=q.hands[id].length;p.score+=r.score;if(r.valid)p.links++;else p.breaks++;
 x.last={id,name:p.name,n,from:x.anchor,...r,step:x.step};x.log.push(x.last);x.log=x.log.slice(-8);x.anchor=n;x.dir=r.dir;x.pressure=r.pressure;x.stage='reveal';x.deadline=Date.now()+1250;state.submitted=[id];broadcast();extraLater(()=>strategyChainNext(),1250)
}
function strategyMarketFill(){const x=state.extra,q=extraSecret;const slots=Math.max(4,x.roster.length+1);while(x.market.length<slots){const type=random(strategyProducts.length);x.market.push({uid:++q.serial,type})}}
function strategyMarketScore(items){return items.reduce((s,n,i)=>s+n*strategyProducts[i].points+Math.floor(n/2)*3,0)+4*(Math.min(items[0],items[2],items[5])+Math.min(items[1],items[3],items[4]))}
function strategyMarketGain(items,type){const c=items.slice();c[type]++;return strategyMarketScore(c)-strategyMarketScore(items)}
function strategyMarketNext(advance=true){
 strategyCancelTimers();const x=state.extra,q=extraSecret;if(advance){if(x.step>=x.total){strategyFinish();return}x.turnIndex=(x.turnIndex+1)%x.roster.length;
 const taken=new Set(x.reveals.filter(r=>r.status==='won').map(r=>r.uid));x.market=x.market.filter(m=>!taken.has(m.uid));if(x.market.length)x.market.shift();strategyMarketFill()}
 x.step++;x.stage='choose';x.deadline=Date.now()+13000;x.reveals=[];q.picks=Object.create(null);state.submitted=[];broadcast();
 extraLater(()=>{if(x.stage!=='choose')return;for(const p of x.roster)if(!Object.hasOwn(q.picks,p.id))q.picks[p.id]=0;strategyMarketResolve()},13000);
 strategyMarketBotSchedule()
}
function strategyMarketBotSchedule(){
 const x=state.extra,q=extraSecret;if(x.stage!=='choose')return;const b=x.roster.find(p=>p.bot&&!Object.hasOwn(q.picks,p.id));if(!b)return;
 extraLater(()=>{const opts=x.market.map(m=>({uid:m.uid,value:strategyMarketGain(b.items,m.type)+random(100)/55-(x.roster.filter(p=>p.id!==b.id&&p.priority>b.priority&&strategyMarketGain(p.items,m.type)>=5).length*.8)})).sort((a,b)=>b.value-a.value);
 const wait=x.step<x.total&&b.priority<4&&opts[0].value<4.2&&random(100)<38;strategyMarketPick(b.id,wait?0:opts[0].uid);if(x.stage==='choose')strategyMarketBotSchedule()},650+random(850),true)
}
function strategyMarketPick(id,uid){
 const x=state.extra,q=extraSecret;if(x.stage!=='choose'||!x.roster.some(p=>p.id===id)||Object.hasOwn(q.picks,id)||!(uid===0||x.market.some(m=>m.uid===uid)))return;
 q.picks[id]=uid;state.submitted.push(id);if(x.roster.every(p=>Object.hasOwn(q.picks,p.id)))strategyMarketResolve();else broadcast()
}
function strategyMarketResolve(){
 const x=state.extra,q=extraSecret;if(x.stage!=='choose')return;strategyCancelTimers();
 const seatRank=p=>(p.seat-x.turnIndex+x.roster.length)%x.roster.length;
 const before=Object.fromEntries(x.roster.map(p=>[p.id,p.priority]));
 x.reveals=[];
 for(const item of x.market){
 const candidates=x.roster.filter(p=>q.picks[p.id]===item.uid).sort((a,b)=>before[b.id]-before[a.id]||seatRank(a)-seatRank(b));
 candidates.forEach((p,i)=>{let gain=0;if(i===0){gain=strategyMarketGain(p.items,item.type);p.items[item.type]++;p.score+=gain;p.priority=0}else p.priority=Math.min(5,p.priority+1);
 x.reveals.push({id:p.id,uid:item.uid,type:item.type,status:i===0?'won':'lost',gain,priority:p.priority,name:p.name})})
 }
 for(const p of x.roster)if(!q.picks[p.id]){p.priority=Math.min(5,p.priority+2);x.reveals.push({id:p.id,uid:0,status:'wait',gain:0,priority:p.priority,name:p.name})}
 x.log=(x.log.concat([{step:x.step,reveals:x.reveals.slice()}])).slice(-2);
 x.stage='reveal';x.deadline=Date.now()+2600;state.submitted=x.roster.map(p=>p.id);broadcast();extraLater(()=>strategyMarketNext(),2600)
}
function strategyFinish(){strategyCancelTimers();const x=state.extra;x.stage='finish';x.deadline=0;x.ranking=x.roster.slice().sort((a,b)=>b.score-a.score||b.links-a.links||a.seat-b.seat);const best=x.ranking[0].score;strategyResult=x.ranking.filter(p=>p.score===best).map(p=>p.name).join(' · ');partyEnd(strategyResult+' 승리!')}
let strategyResult='',strategyVisualKey='';
function strategyAction(id,t,v){const x=state.extra;if(state.phase!=='playing'||!v||v.step!==x?.step)return;if(state.game==='numberchain'&&t==='st-play'&&Number.isInteger(v.value))strategyChainPlay(id,v.value);if(state.game==='conveyormarket'&&t==='st-pick'&&Number.isInteger(v.value))strategyMarketPick(id,v.value)}
function strategyClick(b){if(state.phase!=='playing'||b.disabled)return;const t=b.dataset.extra;if(!['st-play','st-pick'].includes(t))return;partySend(t,{step:state.extra.step,value:Number(b.dataset.value)})}
function strategyTimer(x){const duration=x.stage==='choose'?(state.game==='numberchain'?11000:13000):(state.game==='numberchain'?1250:2600),elapsed=Math.max(0,duration-Math.max(0,x.deadline-Date.now()));return '<div class="st-timer" aria-label="남은 선택 시간"><i style="animation-duration:'+duration+'ms;animation-delay:-'+Math.min(elapsed,duration)+'ms"></i></div>'}
function strategyItemArt(i){const item=strategyProducts[i];return '<span class="st-item-art art-'+i+'" aria-hidden="true"></span>'}
function strategyPlayerHTML(x,market){return '<div class="st-players">'+x.roster.map(p=>{const active=market?x.stage==='choose'&&state.submitted.includes(p.id):x.turn===p.id;const own=p.id===me;return '<div class="st-player '+(active?'active ':'')+(own?'own':'')+'" style="--seat:'+strategySeats[p.seat]+'"><span class="st-avatar">'+esc(p.name.slice(0,1))+'</span><div class="st-player-copy"><strong>'+esc(p.name)+(own?' · 나':'')+'</strong><small>'+(p.bot?'BOT · ':'')+(market?'우선권 '+p.priority:'카드 '+p.count+'장')+'</small></div><b>'+p.score+'<small>점</small></b></div>'}).join('')+'</div>'}
function strategyRanking(x,host){let last=null,rank=0;return '<div class="st-results"><div class="st-result-panel"><div class="st-kicker">FINAL RESULTS</div><h3>최종 순위</h3><p>'+esc(state.result)+'</p><div class="st-ranklist">'+x.ranking.map((p,i)=>{if(p.score!==last){rank=i+1;last=p.score}return '<div class="st-rankrow"><span class="rankno">'+(rank===1?'🏆':rank)+'</span><b>'+esc(p.name)+(p.id===me?' · 나':'')+'</b><strong>'+p.score+'점</strong></div>'}).join('')+'</div>'+(host?'<button class="st-main-btn" data-action="start">한 판 더</button>':'<small>방장이 다음 판을 시작할 수 있어요.</small>')+'</div></div>'}
function strategyNumberCard(n,extra='',tag=''){return '<span class="st-numcard num-'+(n%10===0?'reset':n%10===5?'flip':n%10===7?'press':'normal')+' '+extra+'"><small>'+String(n).padStart(2,'0')+'</small><strong>'+n+'</strong><em>'+(tag||(n%10===0?'RESET':n%10===5?'REVERSE':n%10===7?'PRESS':'LINK'))+'</em></span>'}
function strategyRender(host){
 const k=state.game,g=games[k],x=state.extra,market=k==='conveyormarket',idle=state.phase==='idle',done=state.phase==='done';
 if(idle){strategyVisualKey='';return '<h2>'+g.name+'</h2><div class="st-intro '+(market?'market':'chain')+'">'+strategyCover(k)+'<div><span class="st-kicker">'+(market?'CONVEYOR MARKET':'NUMBER CHAIN')+'</span><h3>'+g.name+'</h3><p>'+g.desc+'</p><div class="st-meta">3–6명 · 약 '+(market?'2–3':'2–5')+'분 · 부족한 인원은 봇으로 채움</div>'+(host?'<button class="st-main-btn" data-action="start">게임 시작</button>':'<p>방장이 시작하기를 기다리는 중</p>')+'</div></div>';}
 if(!x)return '';const visualKey=k+':'+state.round+':'+x.step+':'+x.stage, fresh=visualKey!==strategyVisualKey;strategyVisualKey=visualKey;const priv=host?strategyPrivate(me):state.private;const p=x.roster.find(p=>p.id===me),playing=!done&&x.stage==='choose',turn=x.roster.find(p=>p.id===x.turn);
 let h='<div id="strategyBoard" data-round="'+state.round+'" class="st-board '+(market?'st-market':'st-chain')+'"><header class="st-header"><div><span class="st-kicker">'+(market?'CONVEYOR MARKET':'NUMBER CHAIN')+'</span><h2>'+g.name+'</h2></div><div class="st-round"><b>'+Math.min(x.step,x.total)+' <span>/ '+x.total+'</span></b><small>'+(market?'라운드':'턴')+'</small></div></header>'+strategyPlayerHTML(x,market)+(done?'<div class="st-timer empty"></div>':strategyTimer(x));
 if(!market){
 const from=x.anchor,range=x.pressure?4:8,real=from+x.dir*range,lo=x.dir===1?from+1:Math.max(1,real),hi=x.dir===1?Math.min(60,real):from-1,interval=lo<=hi?lo+'–'+hi:'없음';
 const mine=playing&&x.turn===me,hand=priv?.hand||[];
 const notice=done?'체인 완주':x.stage==='reveal'?esc(x.last.name)+' · '+x.last.effect+' · '+(x.last.score>0?'+':'')+x.last.score+'점':mine?'내 차례 · 연결할 카드를 선택하세요':esc(turn?.name||'')+'님의 차례';
 h+='<div class="st-status '+(mine?'your-turn':'')+(x.stage==='reveal'&&x.last?.score<0?' bad':'')+'">'+notice+'</div><div class="st-chain-table"><div class="st-track"><div class="st-ghost"><small>이전 카드</small>'+ (x.last?strategyNumberCard(x.last.from,'ghost'):'<span>–</span>')+'</div><div class="st-linkarrow">'+(x.dir===1?'↗':'↘')+'</div><div class="st-anchor '+(x.stage==='reveal'&&fresh?'reveal':'')+'"><small>현재 카드</small>'+strategyNumberCard(from,'anchor')+'</div><div class="st-next"><small>연결 범위</small><strong>'+interval+'</strong><span>또는 끝자리 '+from%10+'</span><em>'+(x.pressure?'⚠ 압박: '+range:'진행 방향 '+(x.dir===1?'UP ↑':'DOWN ↓'))+'</em></div></div><div class="st-chain-log">'+(x.log.length?x.log.slice(-5).map(l=>'<span class="'+(l.score<0?'negative':'')+'">'+esc(l.name)+' <b>'+l.n+'</b> '+(l.score>0?'+':'')+l.score+'</span>').join(''):'<span>첫 연결을 기다리는 중</span>')+'</div></div><div class="st-hand-title"><div><strong>내 카드</strong><small> · '+hand.length+'장</small></div><b>'+(p?.score||0)+'점</b></div><div class="st-hand">'+(hand.length?hand.map(n=>{const r=strategyNumberEvaluate(from,x.dir,x.pressure,n);return '<button class="st-playcard '+(r.valid?'valid':'invalid')+'" data-extra="st-play" data-value="'+n+'" '+(mine?'':'disabled')+' aria-label="'+n+' '+r.effect+' '+r.score+'점">'+strategyNumberCard(n)+'<span class="st-card-gain">'+(r.score>0?'+':'')+r.score+' · '+r.effect+'</span></button>'}).join(''):'<div class="st-empty-hand">카드를 모두 사용했습니다</div>')+'</div><div class="st-footnote">같은 끝자리 +3 · 방향 범위 +2 · 0 끝자리 리셋 +1 · 끊기 −2</div>';
 }else{
 const selected=priv?.selected,ownReady=state.submitted.includes(me),canPick=playing&&p&&!ownReady;
 const status=done?'마켓 영업 종료':x.stage==='reveal'?'상품 배정 완료 · 다음 상품이 들어옵니다':ownReady?'선택 완료 · 다른 참가자를 기다리는 중':'상품 1개를 선택하거나 대기하세요';
 h+='<div class="st-status '+(canPick?'your-turn':'')+'">'+status+'</div><div class="st-belt-scene"><div class="st-belt-ambient"></div><div class="st-belt-header"><span>◀ 상품 이동</span><span>LIVE MARKET <i></i></span><span>신상품 입고 ◀</span></div><div class="st-belt"><div class="st-belt-rollers"></div><div class="st-belt-scroll" id="stBeltScroll" data-step="'+x.step+'"><div class="st-market-items '+(fresh&&x.stage==='choose'?'enter':'')+'" style="--slots:'+x.market.length+'">'+x.market.map(m=>{const info=strategyProducts[m.type],gain=p?strategyMarketGain(p.items,m.type):info.points,win=x.reveals?.find(r=>r.uid===m.uid&&r.status==='won'),chosen=selected===m.uid;return '<button class="st-product '+(chosen?'selected ':'')+(win?'won':'')+'" style="--item:'+info.color+'" data-extra="st-pick" data-value="'+m.uid+'" '+(canPick?'':'disabled')+' aria-label="'+info.name+' '+gain+'점"><span class="st-product-pad"></span><span class="st-product-points">+'+info.points+'</span>'+strategyItemArt(m.type)+'<strong>'+info.name+'</strong><small>'+info.set+(canPick?' · +'+gain+'점':'')+'</small>'+(win?'<span class="st-buyer">'+esc(win.name)+' +'+win.gain+'</span>':chosen?'<span class="st-buyer">내 선택</span>':'')+'</button>'}).join('')+'</div></div></div><div class="st-belt-bottom"><i></i><span>PRIORITY SYSTEM · 좌우 스와이프</span><i></i></div></div>';
 h+='<div class="st-market-actions"><div class="st-priority"><small>내 우선권</small><strong>'+ (p?.priority??0)+'<em>/5</em></strong><div>'+Array.from({length:5},(_,i)=>'<i class="'+(i<(p?.priority||0)?'lit':'')+'"></i>').join('')+'</div></div><button data-extra="st-pick" data-value="0" class="st-wait '+(selected===0?'selected':'')+'" '+(canPick?'':'disabled')+'>⏭ 대기 <small>우선권 +2</small></button><div class="st-priority-order"><small>동점 우선순위</small><strong>'+esc(x.roster[x.turnIndex].name)+'부터</strong></div></div>';
 const reveals=x.stage==='reveal'?x.reveals:x.log.at(-1)?.reveals;
 h+='<div class="st-market-feed">'+(reveals?.length?reveals.map(r=>'<span class="'+r.status+'">'+esc(r.name)+' · '+(r.status==='won'?strategyProducts[r.type].name+' +'+r.gain:r.status==='lost'?'경쟁 실패 +1 우선권':'대기 +2 우선권')+'</span>').join(''):'<span>우선권이 높은 사람이 경쟁 상품을 가져갑니다</span>')+'</div><div class="st-hand-title"><div><strong>내 컬렉션</strong><small> · '+(p?.items.reduce((a,b)=>a+b,0)||0)+'개</small></div><b>'+(p?.score||0)+'점</b></div><div class="st-inventory">'+strategyProducts.map((info,i)=>'<div style="--item:'+info.color+'">'+strategyItemArt(i)+'<span>'+info.name+'</span><b>× '+(p?.items[i]||0)+'</b></div>').join('')+'</div><div class="st-set-status"><span>같은 상품 2개마다 <b>+3</b></span><span>테크 3종 <b>+4</b> · 라이프 3종 <b>+4</b></span></div>';
 }
 h+=(host&&!done?'<button class="st-cancel" data-action="reset">라운드 취소</button>':'')+(done?strategyRanking(x,host):'')+'</div>';return h
}
