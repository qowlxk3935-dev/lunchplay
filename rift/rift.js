/* Rift Rush — original simultaneous boost and pursuit game.
   Host owns all hands and selections; public snapshots contain only revealed moves. */
const RIFT_ROUNDS=8,RIFT_PICK_MS=14000,RIFT_REVEAL_MS=2500;
const RIFT_COLORS=['#4ce4d1','#ff8d64','#b3a0ff','#fbd66b','#71baff','#f176bc'];
const RIFT_BOT_NAMES=['루미','코코','픽스','보라','제로'];
function riftBotRoster(){
 if(mode!=='host')return [];
 return Array.from({length:Math.max(0,4-state.players.length)},(_,i)=>({id:'rift-bot-'+i,name:RIFT_BOT_NAMES[i]+' (봇)',bot:true}));
}
function riftStart(){
 if(state.extra?.mode==='pair'){riftPairStart();return}
 if(state.players.length>6){notice('리프트 러시는 최대 6명까지 참여할 수 있어요.');return}
 const roster=state.players.map(p=>({...p,bot:mode==='demo'&&p.id.startsWith('bot')})).concat(riftBotRoster());
 if(roster.length<2){notice('참가자가 2명 이상 필요해요.');return}
 clearExtra();notice('');state.round++;state.phase='playing';state.result='';state.history=[];state.submitted=[];
 state.extra={mode:'boost',stage:'pick',step:0,wave:0,speed:0,deadline:0,roster:roster.map((p,i)=>({id:p.id,name:p.name,bot:!!p.bot,color:RIFT_COLORS[i],pos:3,hp:3,eliminated:0})),reveal:[],moveWave:0};
 extraSecret={hands:Object.create(null),choices:Object.create(null),speeds:[2,2+random(2),3,3+random(2),4,4+random(2),5,5+random(2)]};
 roster.forEach(p=>extraSecret.hands[p.id]=Array.from({length:8},(_,i)=>i+1));
 riftOpenTurn();
}
function riftActive(x=state.extra){return x.roster.filter(p=>p.hp>0)}
function riftPrivate(id){if(state.extra?.mode==='pair')return riftPairPrivate(id);return {hand:(extraSecret?.hands[id]||[]).slice(),selected:extraSecret?.choices[id]??null}}
function riftBotChoice(p){
 const x=state.extra,hand=extraSecret.hands[p.id]||[],need=x.wave+x.speed-p.pos+1;
 if(!hand.length)return null;
 const active=riftActive(x),risky=need>=4||p.hp===1;
 // Prefer just enough thrust when safe, but vary priorities and save scarce high cards.
 const ranked=hand.map(n=>{
  const safety=n>=need?3:-3*(need-n);
  const interference=active.length>3&&n===Math.max(1,Math.min(8,x.speed))?1.3:0;
  return {n,score:safety-(risky?-.34:.48)*n-interference+(random(100)/100)*2.8+(n/2>=need?1.0:0)}
 }).sort((a,b)=>b.score-a.score);
 return ranked[random(5)===0&&ranked.length>1?1:0].n;
}
function riftOpenTurn(){
 const x=state.extra,q=extraSecret;
 x.step++;x.stage='pick';x.speed=q.speeds[x.step-1];x.deadline=Date.now()+RIFT_PICK_MS;x.reveal=[];state.submitted=[];q.choices=Object.create(null);
 broadcast();
 // Independent timer slots are owned by the existing host round lifecycle.
 extraLater(()=>{
  for(const p of riftActive(x))if(p.bot&&!Object.hasOwn(q.choices,p.id)){const n=riftBotChoice(p);if(n!==null)riftRecord(p.id,n)}
  if(x.stage==='pick'){broadcast();riftTryResolve()}
 },850+random(650),true);
 extraLater(()=>{
  if(x.stage!=='pick')return;
  for(const p of riftActive(x))if(!Object.hasOwn(q.choices,p.id)){const n=riftBotChoice(p);if(n!==null)riftRecord(p.id,n)}
  riftTryResolve();
 },RIFT_PICK_MS);
}
function riftRecord(id,card){
 const q=extraSecret;if(!q||Object.hasOwn(q.choices,id)||!q.hands[id]?.includes(card))return false;
 q.choices[id]=card;state.submitted.push(id);return true;
}
function riftAction(id,t,v){
 const x=state.extra;if(x.mode==='pair'){riftPairAction(id,t,v);return}
 if(t!=='rift-pick'||x.stage!=='pick'||!v||v.step!==x.step||!Number.isInteger(v.card)||!riftActive(x).some(p=>p.id===id))return;
 if(!riftRecord(id,v.card))return;
 if(!riftTryResolve())broadcast();
}
function riftTryResolve(){
 const x=state.extra,q=extraSecret,active=riftActive(x);
 if(x.stage!=='pick'||!active.every(p=>Object.hasOwn(q.choices,p.id)))return false;
 if(extraTimer!==null)clearTimeout(extraTimer);if(extraBotTimer!==null)clearTimeout(extraBotTimer);extraTimer=extraBotTimer=null;
 const counts=Object.create(null);
 active.forEach(p=>{const n=q.choices[p.id];counts[n]=(counts[n]||0)+1});
 x.moveWave=x.wave;x.wave+=x.speed;x.stage='reveal';x.deadline=0;
 x.reveal=active.map(p=>{
  const card=q.choices[p.id],overlap=counts[card]>1,move=overlap?Math.max(1,Math.floor(card/2)):card,from=p.pos,oldHp=p.hp;
  q.hands[p.id]=q.hands[p.id].filter(n=>n!==card);
  p.pos+=move;
  const hit=p.pos<=x.wave;
  if(hit){p.hp--;p.pos=x.wave+1;if(p.hp===0)p.eliminated=x.step}
  return {id:p.id,card,move,from,to:p.pos,overlap,hit,oldHp,hp:p.hp};
 });
 broadcast();
 extraLater(()=>{
  const living=riftActive(x);
  if(living.length<=1||x.step>=RIFT_ROUNDS){
   const ranked=riftRank(x),winner=ranked[0],winners=ranked.filter(p=>p.hp===winner.hp&&p.eliminated===winner.eliminated&&p.pos===winner.pos);
   x.stage='finish';x.deadline=0;partyEnd(winners.map(p=>p.name).join(', ')+' 승리!');return;
  }
  riftOpenTurn();
 },RIFT_REVEAL_MS);
 return true;
}
function riftRank(x){return x.roster.slice().sort((a,b)=>b.hp-a.hp||b.eliminated-a.eliminated||b.pos-a.pos||x.roster.indexOf(a)-x.roster.indexOf(b))}
function riftSelectMode(value){
 if(mode==='guest'||state?.game!=='rift'||state.phase!=='idle'||!['boost','pair'].includes(value))return;
 state.extra={mode:value,stage:'idle'};broadcast();
}
function riftClick(t,v){
 if(t==='rift-mode'){riftSelectMode(v);return}
 if(state.extra?.mode==='pair'){
  if(t==='rift-pair-pick')partySend(t,{step:state.extra.step,index:Number(v)});
  if(t==='rift-pair-shuffle')partySend(t,{step:state.extra.step});
  return;
 }
 if(t==='rift-pick')partySend(t,{step:state.extra.step,card:Number(v)});
}
function riftModeChooser(host,selected){
 const modes=[['boost','부스터 레이스','8턴 · 같은 숫자를 피하고 전진','↗'],['pair','페어 서바이벌','12턴 · 짝을 맞추고 탈출','◇']];
 return '<div class="rift-mode-heading"><b>플레이 모드</b><span>'+(host?'게임 방식을 선택하세요.':'방장이 모드를 선택합니다.')+'</span></div><div class="rift-mode-chooser">'+modes.map(([id,name,desc,icon])=>'<button type="button" class="rift-mode-choice '+(selected===id?'selected':'')+'" data-extra="rift-mode" data-value="'+id+'" aria-pressed="'+(selected===id)+'" '+(host?'':'disabled')+'><span class="rift-mode-icon">'+icon+'</span><span><strong>'+name+'</strong><small>'+desc+'</small></span><i>'+ (selected===id?'✓':'')+'</i></button>').join('')+'</div>';
}
function riftRuleText(){return '1~8 부스터를 한 번씩 사용해 전진합니다. 같은 숫자는 간섭으로 이동량이 절반(내림, 최소 1)이 됩니다. 매 턴 예고된 붕괴선이 전진합니다. 붕괴선에 닿으면 실드가 1 감소하고 안전 지점으로 복귀하며, 실드가 0이면 탈락합니다. 8턴 후 실드가 많은 사람, 동률이면 앞선 사람이 승리합니다.'}
function riftRender(host){
 const idle=state.phase==='idle',done=state.phase==='done',x=state.extra;
 if(!idle&&x?.mode==='pair')return riftPairRender(host);
 let h='<h2>리프트 러시 <span class="rift-title-eng">RIFT RUSH</span></h2><div class="rift-ui">';
 if(idle){
  const selected=x?.mode==='pair'?'pair':'boost',pair=selected==='pair';
  return h+riftModeChooser(host,selected)+'<div class="rift-intro"><div class="rift-intro-copy"><span class="rift-tag">'+(pair?'PAIR SURVIVAL':'BOOST RACE')+'</span><h3>'+(pair?'카드를 비워<br>탈출하라.':'붕괴선보다<br>한 발 앞서라.')+'</h3><p>'+(pair?'상대 카드를 뽑아 짝을 만들면 호버카가 전진합니다.':'부스터를 아껴 쓰고 친구들과 속도 경쟁을 펼쳐보세요.')+'</p><div class="rift-intro-meta"><span>'+(pair?'3–6명':'2–6명')+'</span><span>'+(pair?'최대 12턴':'8턴')+'</span><span>약 2분</span></div></div><div class="rift-window"><canvas id="riftCanvas" aria-label="리프트 러시 입체 트랙 미리보기"></canvas></div></div><div class="rift-quick-rule"><b>'+(pair?'짝 맞추기 성공? 4칸 전진!':'같은 숫자? 속도 절반.')+'</b><span>'+(pair?'짝이 없는 리프트 코어를 피해서 카드 모두 없애기. 붕괴선에 닿으면 실드 −1.':'붕괴선에 닿으면 실드 −1. 부족한 인원은 자동으로 봇이 참여합니다.')+'</span></div>'+(host?'<button class="btn rift-start" data-action="start">출발하기 →</button>':'<div class="note">방장이 시작하기를 기다려요.</div>')+'</div>';
 }
 if(!x?.roster)return h+'</div>';
 const mine=x.roster.find(p=>p.id===me),alive=riftActive(x),priv=done?null:host?riftPrivate(me):state.private,hand=priv?.hand||[],locked=state.submitted.includes(me),pick=x.stage==='pick',rank=riftRank(x);
 h+='<div class="rift-mode-live"><span>BOOST RACE</span><b>부스터 레이스</b></div><div class="rift-top"><div><span class="rift-kicker">TURN</span><strong>'+x.step+'<small> / '+RIFT_ROUNDS+'</small></strong></div><div class="rift-speed"><span class="rift-kicker">붕괴선 이동</span><strong>+'+x.speed+' <small>칸</small></strong></div><div><span class="rift-kicker">생존</span><strong>'+alive.length+' <small>/ '+x.roster.length+'</small></strong></div><div class="rift-timing"><span class="rift-kicker">'+(pick?'선택 시간':'상태')+'</span><strong id="riftTime">'+(pick?'14초':done?'종료':'이동 중')+'</strong></div></div>';
 h+='<div class="rift-window"><canvas id="riftCanvas" role="img" aria-label="각 참가자의 위치와 다가오는 붕괴선"></canvas><div class="rift-maplegend"><i></i> 붕괴선 <i class="safe"></i> 안전 구간</div>'+(done?'<div class="rift-finish"><b>🏆 '+esc(state.result)+'</b><span>최종 결과</span></div>':'')+'</div>';
 h+='<div class="rift-roster">'+rank.map((p,i)=>{
  const r=x.reveal.find(m=>m.id===p.id),ready=state.submitted.includes(p.id);
  return '<div class="rift-person '+(p.id===me?'mine ':'')+(p.hp===0?'out':'')+'" style="--rc:'+p.color+'"><span class="rift-rank">'+(rank.findIndex(a=>a.hp===p.hp&&a.eliminated===p.eliminated&&a.pos===p.pos)+1)+'</span><i class="rift-avatar"></i><span class="rift-playername">'+esc(p.name)+(p.id===me?' <em>나</em>':'')+'<small>'+(p.hp===0?'탈락':p.pos+'칸')+'</small></span><span class="rift-hearts" aria-label="실드 '+p.hp+'개">'+[0,1,2].map(i=>'<i class="'+(i<p.hp?'on':'')+'"></i>').join('')+'</span><span class="rift-status '+(r?.hit?'hit':r?.overlap?'jam':'')+'">'+(r?(r.hit?'⚠ −1':r.overlap?'간섭 +'+r.move:'+'+r.move):p.hp===0?'OUT':ready?'✓':'…')+'</span></div>'
 }).join('')+'</div>';
 if(!done){
  if(pick){
   const waiting=alive.filter(p=>state.submitted.includes(p.id)).length;
   h+='<div class="rift-progress"><i id="riftDeadlineBar"></i></div><div class="rift-choose-head"><b>'+(mine?.hp===0?'관전 중':locked?'선택 완료!':'부스터 카드 선택')+'</b><span>'+waiting+' / '+alive.length+'명 완료</span></div>';
   if(mine?.hp>0)h+='<div class="rift-hand" aria-label="남은 부스터 카드">'+hand.map(n=>'<button class="rift-card '+(priv?.selected===n?'selected':'')+'" type="button" data-extra="rift-pick" data-value="'+n+'" '+(locked?'disabled':'')+' aria-label="'+n+'칸 부스터"><small>BOOST</small><strong>'+n+'</strong><span>'+Array.from({length:n},()=>'<i></i>').join('')+'</span></button>').join('')+'</div><p class="rift-hint">'+(locked?'다른 참가자를 기다리는 중…':'다른 사람과 숫자가 겹치면 이동량이 반으로 줄어요. 시간 초과 시 자동 선택.')+'</p>';
   else h+='<p class="rift-hint">실드가 모두 소진됐어요. 경기를 관전할 수 있습니다.</p>';
  } else {
   h+='<div class="rift-choose-head"><b>부스터 공개!</b><span>다음 턴 준비 중</span></div><div class="rift-reveal">'+x.reveal.map(r=>{const p=x.roster.find(a=>a.id===r.id);return '<div style="--rc:'+p.color+'" class="'+(r.hit?'hit':r.overlap?'jam':'')+'"><small>'+esc(p.name)+'</small><b>'+r.card+' <span>→ +'+r.move+'</span></b><em>'+(r.hit?'실드 −1':r.overlap?'신호 간섭':'정상 가속')+'</em></div>'}).join('')+'</div>';
  }
 }else h+='<div class="rift-result"><b>'+esc(state.result)+'</b><span>실드 → 생존 턴 → 거리 순으로 최종 순위 결정</span></div>'+(host?'<div class="rift-end-actions"><button class="btn rift-start" data-action="start">같은 모드 다시 하기 →</button><button class="btn outline" data-action="reset">모드 변경</button></div>':'<div class="note">방장이 다음 게임을 시작할 수 있어요.</div>');
 if(host&&!done)h+='<button type="button" class="rift-cancel" data-action="reset">경기 취소</button>';
 h+='<details class="rift-rules"><summary>게임 규칙</summary><p>'+riftRuleText()+'</p></details></div>';
 return h;
}

// A lightweight 2.5D renderer: true 3-axis isometric projection, extruded track tiles,
// animated vehicles, wave front, shadows and glow. Canvas is kept responsive and
// its view state survives the hub's DOM replacement on each network snapshot.
let riftView=null;
function riftDispose(){if(riftView?.frame)cancelAnimationFrame(riftView.frame);riftView=null}
function riftMount(){
 if(state?.game!=='rift'){riftDispose();return}
 const canvas=$('riftCanvas');if(!canvas){riftDispose();return}
 const key=state.host+':'+state.round+':'+state.phase;
 if(!riftView||riftView.key!==key&&state.phase!=='done'){
  riftDispose();riftView={key,canvas,positions:Object.create(null),wave:null,frame:0,last:0};
 }else{riftView.canvas=canvas;riftView.key=key}
 if(!riftView.frame)riftView.frame=requestAnimationFrame(riftFrame);
 if(typeof riftPairMount==='function')riftPairMount();
}
function riftFrame(now){
 const view=riftView;if(!view||state?.game!=='rift'||!view.canvas.isConnected){riftDispose();return}
 view.frame=requestAnimationFrame(riftFrame);
 if(now-view.last<33)return;
 const dt=view.last?Math.min(100,now-view.last):33;view.last=now;
 const c=view.canvas,rect=c.getBoundingClientRect(),w=Math.max(1,Math.round(rect.width)),h=Math.max(1,Math.round(rect.height)),dpr=Math.min(2,window.devicePixelRatio||1);
 if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
 const ctx=c.getContext('2d');if(!ctx)return;ctx.setTransform(dpr,0,0,dpr,0,0);
 let x=state.extra,preview=state.phase==='idle'||!x?.roster;
 if(preview)x={wave:2,roster:[{id:'p1',name:'',pos:8,hp:3,color:RIFT_COLORS[0]},{id:'p2',name:'',pos:6,hp:3,color:RIFT_COLORS[1]},{id:'p3',name:'',pos:10,hp:3,color:RIFT_COLORS[2]},{id:'p4',name:'',pos:5,hp:3,color:RIFT_COLORS[3]}],stage:'pick'};
 // Play the cards first; show the race movement only after the exchange.
 if(!preview&&x.mode==='pair'&&x.stage==='reveal'&&typeof riftPairRaceHeld==='function'&&riftPairRaceHeld()){
  x={...x,wave:x.moveWave??x.wave,stage:'pick',reveal:[],roster:x.roster.map(p=>{
   const m=state.extra.reveal.find(r=>r.id===p.id);return m?{...p,pos:m.from,hp:m.oldHp,escaped:false}:p;
  })};
 }
 const factor=1-Math.exp(-dt/240);
 for(const p of x.roster){const from=x.reveal?.find(r=>r.id===p.id)?.from??p.pos;if(view.positions[p.id]===undefined)view.positions[p.id]=from;view.positions[p.id]+=(p.pos-view.positions[p.id])*factor}
 if(view.wave===null)view.wave=x.stage==='reveal'?(x.moveWave??x.wave):x.wave;view.wave+=(x.wave-view.wave)*factor;
 riftDraw(ctx,w,h,x,view,now,preview);
 const time=$('riftTime'),bar=$('riftDeadlineBar');if(!preview&&state.extra?.stage==='pick'&&time){const left=Math.max(0,x.deadline-Date.now());time.textContent=Math.ceil(left/1000)+'초';if(bar)bar.style.width=(100*left/(x.mode==='pair'?RIFT_PAIR_PICK_MS:RIFT_PICK_MS))+'%'}
}
function riftDraw(ctx,w,h,x,view,now,preview){
 const count=x.roster.length,small=w<480,margin=small?18:40,ratio=small?.19:.15;
 const depth=Math.max(13,Math.min(small?39:49,(h-66-(w-margin*2)*ratio)/(count+.25-count*.49*ratio))),shear=depth*.49;
 const relevant=x.roster.filter(p=>(p.hp>0&&!p.escaped)||x.reveal?.some(r=>r.id===p.id&&(r.hit||r.escaped)));
 const max=Math.max(view.wave+11,...relevant.map(p=>Math.max(p.pos,view.positions[p.id]||p.pos)+3));
 const min=Math.max(0,Math.floor(view.wave)-3),range=Math.max(15,Math.ceil(max-min));
 const scale=Math.max(1,(w-margin*2-count*shear)/range),tilt=scale*ratio;
 const X=margin+8,Y=(h-count*depth+range*tilt)*.5+3;
 const P=(n,z,y=0)=>[X+(n-min)*scale+z*shear,Y-(n-min)*tilt+z*depth-y];
 const polygon=(a,fill,stroke)=>{ctx.beginPath();a.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=.7;ctx.stroke()}};
 const seg=(a,b,color,width=1)=>{ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()};
 const bg=ctx.createLinearGradient(0,0,w,h);bg.addColorStop(0,'#14233d');bg.addColorStop(.55,'#0a1726');bg.addColorStop(1,'#08111e');ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
 // Quiet star field and faint floor grid provide depth without visual noise.
 for(let i=0;i<32;i++){const px=(i*137.57+9)%w,py=(i*71.13+7)%h;ctx.fillStyle=i%5===0?'#b1deed65':'#7294ae28';ctx.fillRect(px,py,i%5===0?2:1,i%5===0?2:1)}
 const start=min,end=min+range,Z=count;
 polygon([P(start,0,-13),P(end,0,-13),P(end,Z,-13),P(start,Z,-13)],'#050c14');
 polygon([P(start,Z),P(end,Z),P(end,Z,-13),P(start,Z,-13)],'#253c56','#101f31');
 polygon([P(end,0),P(end,Z),P(end,Z,-13),P(end,0,-13)],'#395870','#131f30');
 for(let z=0;z<count;z++){
  for(let n=start;n<end;n++){
   const lost=n+1<=view.wave,hot=n<view.wave+1&&n+1>view.wave-1;
   const col=lost?(n+z)%2?'#382235':'#2b1d31':hot?'#563541':(n+z)%2?'#243e56':'#20364c';
   polygon([P(n+.05,z+.06),P(n+.95,z+.06),P(n+.95,z+.94),P(n+.05,z+.94)],col,'#708da128');
   if(lost&&((n+z)%3===0))seg(P(n+.1,z+.12),P(n+.7,z+.72),'#e9748445',1);
   if(!lost&&n%5===0)seg(P(n+.12,z+.15),P(n+.85,z+.15),'#4ce4d155',1.5);
  }
 }
 seg(P(start,0),P(end,0),'#62cbd5a0',2);seg(P(start,Z),P(end,Z),'#62cbd5a0',2);
 // Translucent orange pulse wall faces the racers.
 if(view.wave>=start){
  const a=P(view.wave,0),b=P(view.wave,Z),at=P(view.wave,0,small?36:48),bt=P(view.wave,Z,small?36:48);
  const gr=ctx.createLinearGradient(0,Math.min(at[1],bt[1]),0,Math.max(a[1],b[1]));gr.addColorStop(0,'#ff7c4f0d');gr.addColorStop(1,'#ff534b99');
  polygon([a,b,bt,at],gr);ctx.save();ctx.shadowColor='#ff634b';ctx.shadowBlur=15;seg(a,b,'#ff8661',4);ctx.restore();seg(at,bt,'#ffba8d95',1.5);
  const lp=P(view.wave,0,small?48:60);ctx.fillStyle='#ffd1a3';ctx.font='bold '+(small?9:11)+'px system-ui';ctx.fillText('RIFT',Math.max(3,lp[0]-8),lp[1]);
 }
 for(let i=0;i<count;i++){
  const p=x.roster[i],n=view.positions[p.id],m=x.reveal?.find(r=>r.id===p.id);
  if((p.hp===0||p.escaped)&&!(x.stage==='reveal'&&(m?.hit||m?.escaped)))continue;
  const z=i+.5,bodyW=Math.max(.5,Math.min(1.4,24/scale)),halfDepth=.31,bob=Math.sin(now/300+i)*1.6,base=small?10:14,top=base+11+bob,color=p.color;
  const shadow=P(n,z,0);ctx.beginPath();ctx.ellipse(shadow[0],shadow[1],Math.min(19,scale*.7+6),7,-.15,0,Math.PI*2);ctx.fillStyle='#0009';ctx.fill();
  // Wedge-shaped hover racer, built from 3D faces with a luminous canopy.
  const rear=n-bodyW*.66,front=n+bodyW*.8,mid=n+bodyW*.08;
  const points=[P(rear,z-halfDepth,base+bob),P(mid,z-halfDepth,base+bob),P(front,z,base+bob),P(mid,z+halfDepth,base+bob),P(rear,z+halfDepth,base+bob)];
  polygon([points[4],points[3],points[2],P(front,z,base-6+bob),P(mid,z+halfDepth,base-6+bob),P(rear,z+halfDepth,base-6+bob)],'#101d31','#091321');
  polygon([points[0],points[1],P(mid,z-halfDepth,top),P(rear,z-halfDepth*.52,top)],color+'aa','#172337');
  polygon([points[0],points[1],points[2],points[3],points[4]],color,'#0a1524');
  polygon([P(rear,z-.15,top),P(mid,z-.17,top),P(front-.1,z,base+5+bob),P(mid,z+.17,top),P(rear,z+.15,top)],'#c8f9ff','#132844');
  polygon([P(rear+.12,z-.12,top+.4),P(mid-.12,z-.13,top+.4),P(mid+.1,z,top+.4),P(mid-.12,z+.13,top+.4),P(rear+.12,z+.12,top+.4)],'#1d4265');
  const exhaust=P(rear,z,base+bob);ctx.save();ctx.shadowColor=color;ctx.shadowBlur=10;seg(P(rear-.6,z,base+bob),exhaust,color,3);ctx.restore();
  if(m?.escaped&&x.stage==='reveal'){ctx.save();ctx.shadowColor='#65ffce';ctx.shadowBlur=18;ctx.beginPath();ctx.ellipse(shadow[0],shadow[1]-9,25,20,0,0,Math.PI*2);ctx.strokeStyle='#65ffce';ctx.lineWidth=3;ctx.stroke();ctx.restore()}
  if(m?.hit&&x.stage==='reveal'){ctx.beginPath();ctx.arc(shadow[0],shadow[1]-12,20+Math.sin(now/100)*4,0,Math.PI*2);ctx.strokeStyle='#ff8f61';ctx.lineWidth=2;ctx.stroke()}
  if(!preview){
   const q=P(n,z,top+9),name=Array.from(p.name).slice(0,small?6:10).join(''),font=small?10:12;
   ctx.font='bold '+font+'px system-ui';ctx.textAlign='center';const tw=Math.min(w-6,ctx.measureText(name).width+10),cx=Math.max(tw/2+2,Math.min(w-tw/2-2,q[0]));
   ctx.fillStyle=p.id===me?'#e1fff6':'#0b1625e8';ctx.beginPath();if(ctx.roundRect){ctx.roundRect(cx-tw/2,q[1]-font-3,tw,font+6,5);ctx.fill()}else ctx.fillRect(cx-tw/2,q[1]-font-3,tw,font+6);ctx.fillStyle=p.id===me?'#163e3d':color;ctx.fillText(name,cx,q[1]-2);ctx.textAlign='left';
  }
 }
 ctx.font='bold '+(small?9:11)+'px system-ui';ctx.fillStyle='#a8c7d8';for(let n=start;n<=end;n++)if(n%5===0){const p=P(n,Z,-22);if(p[1]<h-5)ctx.fillText(String(n),p[0]-6,p[1])}
}
