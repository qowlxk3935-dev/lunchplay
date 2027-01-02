/* Original Neon Marble courses. All positions are deterministic from the room's map ID.
   Physics, WebGL, Canvas and map view consume the same obstacle poses. */
const marbleCourses={
 classic:{name:'네온 시티',en:'NEON CITY',desc:'프로펠러 · 포털 · 깔때기',color:'#56e9ee',rail:'#ff429e',sky:0x070919,fog:0x090b20,deck:[0x253450,0x292840,0x203746],city:[0x101b37,0x172541,0x1b203a,0x20253f],thumb:'cover.webp',accents:[0x42f5ed,0x52adff,0x9c80ff,0xff4cad,0xffac65,0x8d7dff,0x6affac,0x42d8ff,0x64b7ff,0xd57bff,0xff649c,0x44f5e3,0x53f8bc,0xfe8c50]},
 reactor:{name:'마그네틱 리액터',en:'MAGNETIC REACTOR',desc:'자기장 · 펄스 게이트 · 궤도 범퍼',color:'#cc78ff',rail:'#ff55bb',sky:0x100a24,fog:0x1d1034,deck:[0x332848,0x392345,0x24324d],city:[0x211736,0x291c40,0x302344,0x1b2340],thumb:'reactor.webp',accents:[0xb378ff,0xff51c2,0xcbe96c,0x9d7dff,0xf670d9,0xb55bff,0xcbe96c,0xff5db9,0x8d8bff,0xfb86e5,0x66f4e2,0xbb66ff,0xe3a6ff,0xf16bb3],
  stages:['리액터 진입로','자기장 분기','펄스 게이트','궤도 범퍼','반자력 구간','자기장 협곡','과충전 레인','펄스 방벽','Orbit 링','극성 반전','리액터 스프린트','가변 게이트','궤도 회피','리액터 탈출'],
  curve:z=>7.9*Math.sin(z*.038)+3.8*Math.sin(z*.092+.5)-1.8+1.5*Math.sin(z*.155),wide:[1,5,8],narrow:[2,7,11],bank:[5,9],drops:[95,166],
  signs:[[36.3,'PULSE'],[108.4,'OVERLOAD'],[198.1,'POLARITY']],
  pegs:[[21,-3.4,.68],[26,3.2,.76],[68,-3.1,.7],[70,3.3,.68],[105,-3.3,.7],[146,3.5,.75],[197,-3.4,.7],[231,3.3,.74],[244,-2.3,.65]],
  sliders:[[82,3.2,1.42,.8,.78],[207,3.4,-1.55,1.5,.7]],bars:[[99,3.2,1.4,.3,true],[226,3.4,-1.4,1.9,false]],
  gates:[[42,-1.9,2.45,1.48,.3],[49,1.8,2.5,1.6,2.0],[131,0,3.3,1.7,1.6],[141,-1.5,2.55,1.9,.2],[201,1.5,2.7,1.45,1.8],[211,-1.6,2.55,1.5,3.6]],
  orbits:[[58,2.9,1.65,1.3,.4,.78],[64,2.6,1.7,-1.15,1.7,.85],[151,3.1,1.8,1.35,2.1,.78],[157,2.7,1.65,-1.25,.4,.87],[235,2.8,1.4,1.6,1.3,.76]],
  fields:[{kind:'magnet',z:27,offset:-2.3,r:3.3,power:3.7,rate:1.4,phase:0},{kind:'magnet',z:33,offset:2.2,r:3.1,power:3.8,rate:1.3,phase:2.8},{kind:'magnet',z:91,offset:-2,r:3.8,power:4.4,rate:1.1,phase:1},{kind:'magnet',z:104,offset:2.25,r:3.7,power:3.9,rate:1.25,phase:2.7},{kind:'flow',z:116,offset:0,r:2.4,len:11,pushZ:4.3,pushX:0},{kind:'magnet',z:172,offset:0,r:3.65,power:-4.1,rate:1.5,phase:0},{kind:'shock',z:182,offset:-2.3,r:2,rate:2.3,phase:1},{kind:'shock',z:187,offset:2.25,r:2,rate:2.5,phase:2.9},{kind:'flow',z:242,offset:0,r:2.3,len:12,pushZ:3.6,pushX:0}]},
 foundry:{name:'크롬 파운드리',en:'CHROME FOUNDRY',desc:'유압 피스톤 · 충격파 · 역주행 벨트',color:'#ffb65a',rail:'#ff654e',sky:0x180e18,fog:0x29151d,deck:[0x3a302d,0x39303b,0x2d353f],city:[0x2b1f2c,0x33282d,0x392727,0x242634],thumb:'foundry.webp',accents:[0xffad56,0xff6c5c,0xffd46c,0xfa9265,0xe9ab7b,0xff5a52,0xffad45,0xffd071,0xe99063,0xff6658,0xf3c178,0xff9053,0xffba6a,0xef7655],
  stages:['용광로 진입','유압 프레스','교차 벨트','충격파 패널','산업용 게이트','2단 프레스','가열 구간','역주행 벨트','용광로 협곡','교차 피스톤','크롬 가속로','용광로 방벽','충격파 회피','파운드리 출구'],
  curve:z=>6.8*Math.sin(z*.058)+2.9*Math.sin(z*.137)+1.7*Math.sin(z*.024),wide:[1,5,9],narrow:[3,7,12],bank:[8,12],drops:[88,159],
  signs:[[18.4,'PRESS'],[113.1,'REVERSE BELT'],[211,'HEAT GATES']],
  pegs:[[20,-3.7,.6],[31,3.8,.65],[59,3.6,.75],[68,-3.5,.72],[103,-3.5,.7],[143,3.6,.7],[159,-3.5,.75],[181,3.5,.75],[237,-2.5,.7]],
  sliders:[[72,3.4,1.6,.9,.82],[146,3.1,-1.5,2.2,.8],[244,3.05,1.7,.7,.8]],bars:[[174,3.6,-1.3,.2,true],[199,3.6,1.6,1.2,false]],
  pistons:[[24,-2.6,.98,1.75,.4],[29,2.4,1.04,1.8,2.2],[35,0,.92,2.1,3.5],[92,-2.5,1.05,1.75,.9],[98,2.6,1.02,1.8,2.8],[105,0,1.02,1.55,1.9],[165,-2.6,.94,1.7,.7],[170,2.5,.99,1.8,3],[185,0,1.08,1.7,2.2],[231,-2.1,.98,1.9,1.5],[235,2.1,.98,1.7,3.1]],
  gates:[[77,-1.6,2.8,1.5,.5],[83,1.6,2.65,1.6,2.5],[206,-1.7,2.65,1.8,1.5],[214,1.7,2.6,1.6,.7]],
  fields:[{kind:'flow',z:41,offset:-2.5,r:1.85,len:9,pushX:1.3,pushZ:-1.25},{kind:'flow',z:47,offset:2.4,r:1.9,len:10,pushX:-.9,pushZ:3.5},{kind:'shock',z:58,offset:-1.9,r:2.15,rate:2.5,phase:0},{kind:'shock',z:64,offset:1.65,r:2.2,rate:2.7,phase:2.1},{kind:'flow',z:120,offset:-2.35,r:2.05,len:12,pushX:.5,pushZ:-2.8},{kind:'flow',z:122,offset:2.35,r:2,len:12,pushX:-.5,pushZ:3.4},{kind:'shock',z:153,offset:0,r:3.1,rate:2.4,phase:1.5},{kind:'flow',z:191,offset:0,r:2.65,len:10,pushZ:4.4,pushX:0},{kind:'shock',z:220,offset:-2.4,r:2,rate:2.8,phase:2.3},{kind:'shock',z:225,offset:2.4,r:2,rate:2.6,phase:.8}]},
 skyway:{name:'아크 스카이웨이',en:'ARC SKYWAY',desc:'점프 패드 · 바람 레인 · 공중 드론',color:'#50dfff',rail:'#73a8ff',sky:0x07192c,fog:0x102d46,deck:[0x1c3950,0x20364d,0x234456],city:[0x122c44,0x19344b,0x18304e,0x243851],thumb:'skyway.webp',accents:[0x5ef3ff,0x56b8ff,0x75ffe7,0x83b5ff,0x45e7ff,0xb2ffeb,0x60ddff,0x8daaff,0x55f4c6,0x7e96ff,0x42cfff,0x85ffe9,0x4bd9ff,0x94c2ff],
  stages:['고가도로 진입','바람 가속로','공중 드론','점프 터널','스카이 커브','횡풍 레인','드론 스윙','도약 교차로','고속 네온 터널','풍압 협곡','공중 게이트','터보 레인','최종 도약','하늘길 스프린트'],
  curve:z=>9.1*Math.sin(z*.034)+3.8*Math.sin(z*.105)-.9*Math.sin(z*.178),wide:[1,3,7],narrow:[4,9,13],bank:[4,9,13],drops:[87,166],
  signs:[[36.5,'DRONE ZONE'],[72.3,'SKY CURVE'],[198.4,'TURBO']],
  pegs:[[33,-3.4,.65],[51,3.4,.7],[81,-2.7,.7],[89,2.7,.7],[142,3.6,.7],[176,-3.1,.7],[238,2.1,.7]],
  sliders:[[115,3.3,1.3,1.1,.75],[208,3.15,-1.55,2.1,.73]],bars:[[66,3.4,1.55,.9,false],[181,3.15,-1.2,1.5,true]],
  gates:[[145,-2.15,2.12,1.65,.8],[155,2.15,2.12,1.55,2.4],[187,-1.6,2.7,1.45,.7],[195,1.6,2.7,1.5,2.3]],
  orbits:[[42,2.9,1.6,1.6,.7,.74],[49,2.4,1.8,-1.5,2.3,.74],[112,3.0,1.6,1.45,2.1,.75],[121,3.4,1.3,-1.55,.8,.82],[168,2.4,1.8,1.75,.2,.8],[229,2.6,1.5,1.65,1.8,.71]],
  fields:[{kind:'flow',z:27,offset:0,r:3.9,len:12,pushZ:3.9,pushX:1.8},{kind:'spring',z:58,offset:-2.25,r:2.05},{kind:'spring',z:64,offset:2.2,r:2.05},{kind:'flow',z:96,offset:0,r:4.7,len:11,pushZ:1.2,pushX:-3.0},{kind:'flow',z:103,offset:0,r:4.5,len:9,pushZ:1.0,pushX:2.8},{kind:'spring',z:130,offset:0,r:2.65},{kind:'spring',z:136,offset:2.9,r:1.75},{kind:'flow',z:160,offset:0,r:2.7,len:10,pushZ:4.5,pushX:0},{kind:'flow',z:175,offset:0,r:4.7,len:9,pushZ:1.2,pushX:2.4},{kind:'flow',z:205,offset:0,r:2.8,len:11,pushZ:4.2,pushX:0},{kind:'spring',z:224,offset:-1.7,r:2.2},{kind:'spring',z:231,offset:1.7,r:2.2},{kind:'flow',z:243,offset:0,r:3.25,len:12,pushZ:4.1,pushX:0}]}
};
let mCourseId='classic',mCourse=marbleCourses.classic;
let mCourseHazards={gates:[],pistons:[],orbits:[],fields:[]};
const mFieldColor={magnet:'#dc7bff',flow:'#55ebff',spring:'#9dff96',shock:'#ffb653'};
function mCourseSigns(){return mCourseId==='classic'?[[216.3,'SLIDE'],[234.3,'S-CURVE']]:mCourse.signs}
function mCourseHex(color){return '#'+color.toString(16).padStart(6,'0')}
function mCourseBuild(){
 const c=mCourse;return {gates:(c.gates||[]).map(([z,offset,len,rate,phase])=>({z,offset,len,rate,phase})),pistons:(c.pistons||[]).map(([z,offset,r,rate,phase])=>({z,offset,r,rate,phase})),orbits:(c.orbits||[]).map(([z,amp,depth,rate,phase,r])=>({z,amp,depth,rate,phase,r})),fields:(c.fields||[]).map((f,i)=>({...f,i}))}
}
function mGatePose(g,t){const x=mCenter(g.z)+g.offset,lift=.35+2.02*(.5+.5*Math.sin(t*g.rate+g.phase));return {x,z:g.z,lift}}
function mPistonPose(g,t){const x=mCenter(g.z)+g.offset,phase=.5+.5*Math.sin(t*g.rate+g.phase),height=.1+1.35*phase*phase;return{x,z:g.z,height,r:g.r}}
function mOrbitPose(g,t){const a=t*g.rate+g.phase;return{x:mCenter(g.z)+g.amp*Math.sin(a),z:g.z+g.depth*Math.cos(a),vx:g.amp*g.rate*Math.cos(a),vz:-g.depth*g.rate*Math.sin(a),r:g.r}}
function mFieldPose(f,t){return{x:mCenter(f.z)+f.offset,z:f.z,active:f.kind!=='shock'||Math.sin(t*f.rate+f.phase)>.12,pulse:.5+.5*Math.sin(t*(f.rate||2)+ (f.phase||0)),r:f.r}}
function mFieldTint(f){return f.kind==='flow'&&f.pushZ<0?'#ff7884':mFieldColor[f.kind]}
function mCourseFieldForces(p,x,dt,ground){
 if(!ground)return;
 for(const f of mCourseHazards.fields){
  if(Math.abs(p.z-f.z)>Math.max(f.r,(f.len||0)/2)+.6)continue;
  const q=mFieldPose(f,x.time),dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);
  const inside=f.kind==='flow'?Math.abs(dz)<f.len/2&&Math.abs(p.x-mCenter(p.z)-f.offset)<f.r:d<f.r;
  if(!inside)continue;
  const bit=1<<f.i,first=!(p.courseMarks&bit);
  if(f.kind==='flow'){p.vx+=(f.pushX||0)*dt;p.vz+=f.pushZ*dt;if(f.pushZ>0)p.courseBoost=x.time+.7;if(first)marbleLog(p,f.pushZ<0?'역방향 벨트! 감속':'가속 바람 레인!');p.courseMarks|=bit}
  if(f.kind==='magnet'){const force=f.power*(.55+.45*q.pulse)*Math.max(.18,1-d/f.r);p.vx+=dx/Math.max(.35,d)*force*dt;p.vz+=dz/Math.max(.35,d)*force*.75*dt;if(first)marbleLog(p,f.power<0?'반자력장! 바깥으로 밀려납니다':'자기장! 구슬이 끌려갑니다');p.courseMarks|=bit}
  if(f.kind==='spring'&&first){p.courseMarks|=bit;p.vy=4.4;p.vz+=1.05;p.ground=false;p.courseBoost=x.time+.65;marbleLog(p,'점프 패드! 높이 도약!')}
  if(f.kind==='shock'&&q.active&&first){p.courseMarks|=bit;p.vz*=.42;p.vx+=dx>0?-2.15:2.15;p.vy=1.65;p.ground=false;mHit(p,x,'충격파에 튕겼어요!')}
 }
}
function mCourseContacts(p,x){
 for(const g of mCourseHazards.gates)if(Math.abs(g.z-p.z)<1.2){const q=mGatePose(g,x.time),ox=M_clamp(p.x,q.x-g.len,q.x+g.len),height=mFloor(ox,g.z)+q.lift;if(Math.abs(p.y-height)<M_R+.22)mBounce(p,ox,g.z,.27,0,0,x,'펄스 게이트와 충돌!')}
 for(const g of mCourseHazards.pistons)if(Math.abs(g.z-p.z)<g.r+M_R+.1){const q=mPistonPose(g,x.time);if(q.height>.46&&p.y<mFloor(q.x,q.z)+q.height+M_R)mBounce(p,q.x,q.z,q.r,0,0,x,'유압 피스톤에 튕겼어요!')}
 for(const g of mCourseHazards.orbits)if(Math.abs(g.z-p.z)<g.depth+g.r+M_R+.2){const q=mOrbitPose(g,x.time);mBounce(p,q.x,q.z,q.r,q.vx,q.vz,x,'궤도 드론과 충돌!')}
}
function marbleCourseChooser(x,host){
 const chosen=x.mapChoice||'random',rows=[['random',{name:'랜덤 맵',en:'RANDOM',desc:'네 가지 맵 중 무작위 선택',color:'#a3c3ff',thumb:null}],...Object.entries(marbleCourses)];
 return '<div class="marble-course-heading"><strong>레이스 맵</strong><span>'+ (host?'방장이 맵을 선택합니다':'방장의 맵 선택을 기다려요')+'</span></div><div class="marble-course-grid">'+rows.map(([key,c])=>'<button type="button" class="marble-course '+(key===chosen?'is-selected':'')+'" style="--course-accent:'+c.color+'" data-extra="marble-course" data-value="'+key+'" aria-pressed="'+(key===chosen)+'" '+(!host?'disabled':'')+'><span class="marble-course-image '+(!c.thumb?'random':'')+'">'+(c.thumb?'<img src="marble/'+c.thumb+'" alt="" loading="eager">':'<span>?</span>')+'</span><span class="marble-course-copy"><small>'+c.en+'</small><b>'+c.name+'</b><em>'+c.desc+'</em></span>'+(key===chosen?'<span class="marble-course-check">✓</span>':'')+'</button>').join('')+'</div>'
}
