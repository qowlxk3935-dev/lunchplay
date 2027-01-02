/* Course definitions shared by host physics, both perspective renderers and 2D map.
 * The classic neon course retains its original funnel and three luck lanes.
 * All other courses are continuous, with environment-specific physical finishes. */
const marbleCourses={
 classic:{name:'네온 시티',en:'NEON CITY',desc:'프로펠러 · 포털 · 깔때기',final:'깔때기와 세 갈래 운명의 길',color:'#56e9ee',rail:'#ff429e',sky:0x070919,fog:0x090b20,ground:0x0b1027,deck:[0x253450,0x292840,0x203746],city:[0x101b37,0x172541,0x1b203a,0x20253f],thumb:'cover.webp',accents:[0x42f5ed,0x52adff,0x9c80ff,0xff4cad,0xffac65,0x8d7dff,0x6affac,0x42d8ff,0x64b7ff,0xd57bff,0xff649c,0x44f5e3,0x53f8bc,0xfe8c50]},
 beach:{name:'코랄 비치',en:'CORAL BEACH',desc:'비치볼 · 바다 물결 · 젖은 모래',final:'조수 물결을 뚫는 해변 질주',color:'#f4b957',rail:'#f6e5ba',sky:0x8bcfe9,fog:0xc9e8ef,ground:0x45b8c9,deck:[0xb99564,0xc5a778,0xd1b782],city:[0xe1d0a5,0xe8b17a,0xf0d6a1,0xa2c9bf],thumb:'beach.webp',accents:[0xffcc70,0x57b8bf,0xf18b69,0x77c9bb,0xf1bc65,0xf7dd9c,0x36b6c5,0xf09868,0xedae5a,0x57b9c3,0xf2d79d,0xf18f72,0x82d1cf,0xffcc73,0x4cbbc5,0xf4d798],
 stages:['해변 산책로','비치볼 놀이터','조개 모래길','파도 산책로','야자수 커브','물웅덩이','부표 슬라럼','조수 보드워크','해안 가속로','부표 구간','젖은 모래길','해안 데크','파도 갈림 커브','해변 언덕','밀물 구간','해변 피니시'],
 curve:z=>6.4*Math.sin(z*.039)+3.4*Math.sin(z*.096+.45)+1.6*Math.sin(z*.153),wide:[1,3,7,14,15],narrow:[4,9,12],bank:[4,12],drops:[90,162],height:43,slope:.132,signs:[[36,'SAND'],[108,'BUOYS'],[252,'TIDE']],
 pegs:[[23,-3.5,.76,'buoy'],[30,3.5,.8,'buoy'],[41,-2.4,.86,'shell'],[47,2.9,.81,'shell'],[53,-3.5,.68,'shell'],[113,-3.4,.75,'buoy'],[117,0,.79,'buoy'],[123,3.4,.75,'buoy'],[165,3.2,.84,'buoy'],[172,-3.3,.75,'buoy'],[198,-2.7,.75,'shell'],[213,2.7,.75,'shell'],[241,-3.1,.7,'buoy'],[279,3.4,.75,'buoy']],
 orbits:[[27,2.7,1.5,1.4,.5,1.0],[34,2.8,1.3,-1.3,2,1.05],[86,3.1,1.5,1.25,1.1,.95],[170,2.8,1.6,1.42,.6,1.05],[237,2.75,1.5,1.3,2.1,1.0]],
 waves:[[58,3.1,1.35,.4,1],[67,3.2,1.5,2.2,-1],[132,3.2,1.1,1,1],[143,2.7,1.3,3,-1],[224,2.7,1.48,1,1],[257,2.7,1.55,.7,-1],[267,3.2,1.35,2.4,1],[277,2.8,1.4,3.1,-1]],
 fields:[{kind:'sand',z:45,offset:0,r:3,len:10},{kind:'wet',z:96,offset:-2.1,r:2.2,len:9},{kind:'wet',z:101,offset:2.25,r:2.1,len:9},{kind:'speed',z:151,offset:0,r:2.5,len:10},{kind:'sand',z:186,offset:0,r:3.6,len:12},{kind:'wet',z:253,offset:0,r:2.6,len:7},{kind:'sand',z:271,offset:-2.1,r:1.9,len:9},{kind:'speed',z:283,offset:1.45,r:2.1,len:8}]},
 city:{name:'메트로 다운타운',en:'METRO DOWNTOWN',desc:'교차 차량 · 차단기 · 공사 구간',final:'연속 교차로와 마지막 신호등',color:'#f8b84e',rail:'#e5e9e8',sky:0x91b9db,fog:0xd3deea,ground:0x97a19e,deck:[0x555d64,0x626a71,0x4b535a],city:[0x9aaebd,0x7c99af,0xc0c8c9,0x829bac],thumb:'city.webp',accents:[0xf3c45b,0xf3e9d7,0xf6a748,0xeaece8,0xe3b857,0xd4e0e5,0xf2b85a,0xf5f0d8,0xe6c257,0xf3efe2,0xe6b247,0xe0e7eb,0xf39c45,0xf5df91,0xf9c564,0xe4e5e4],
 stages:['도심 진입','차량 교차로','공사 슬라럼','신호 차단기','빌딩 커브','과속 방지턱','택배 교차로','도심 고가길','공사 진입','회전 차단봉','신호 교차로','자유 주행','차량 밀집 구간','도심 내리막','최종 교차로','신호등 스프린트'],
 curve:z=>5.2*Math.sin(z*.057)+2.5*Math.sin(z*.124)+2.5*Math.sin(z*.024),wide:[1,6,10,14],narrow:[2,4,8,12],bank:[4,8],drops:[90,162],height:45.5,slope:.139,signs:[[18,'CROSSING'],[144,'ROAD WORK'],[252,'LAST CROSSING']],
 pegs:[[43,-3.5,.63,'cone'],[47,-1.2,.64,'cone'],[51,2.9,.64,'cone'],[55,3.9,.64,'cone'],[146,-3.5,.75,'cone'],[151,0,.7,'cone'],[156,3.6,.7,'cone'],[193,-3.5,.65,'cone'],[218,3.2,.65,'cone'],[235,-2.7,.67,'cone']],
 traffic:[[24,4.5,1.18,.4,1.0,.64],[32,4.4,-1.14,2.3,1.05,.66],[115,4.5,1.35,.8,1.12,.66],[123,4.4,-1.25,2.1,1.0,.65],[181,4.5,1.28,.7,1.14,.67],[187,4.4,-1.3,3.1,1.05,.65],[219,4.5,1.15,1.1,1.1,.67],[226,4.5,-1.26,2.4,1.07,.67],[258,4.5,1.36,.2,1.1,.67],[266,4.3,-1.25,1.6,1.15,.67],[275,4.5,1.28,2.8,1.0,.66]],
 gates:[[62,-1.45,2.6,1.5,.3],[69,1.45,2.55,1.45,2.7],[169,-1.45,2.6,1.55,1.2],[177,1.35,2.65,1.45,2.2],[281,0,3.95,1.36,1.8]],
 bars:[[162,3.1,1.35,.5,false],[207,3.4,-1.2,.8,false]],
 fields:[{kind:'rough',z:48,offset:0,r:2.8,len:11},{kind:'hump',z:94,offset:0,r:3.9,len:2.5},{kind:'hump',z:100,offset:0,r:3.9,len:2.5},{kind:'speed',z:134,offset:0,r:2.65,len:10},{kind:'rough',z:152,offset:0,r:2.8,len:10},{kind:'speed',z:199,offset:0,r:2.6,len:9},{kind:'hump',z:241,offset:0,r:3.6,len:2.4},{kind:'speed',z:285,offset:0,r:3.8,len:6}]},
 snow:{name:'알파인 스노우',en:'ALPINE SNOW',desc:'빙판 · 눈덩이 · 스키 점프',final:'빙판 내리막과 대형 스키 점프',color:'#82c9ff',rail:'#d5eff8',sky:0xa4d1ef,fog:0xe4f0f9,ground:0xe5edf4,deck:[0xb4d9ed,0xcfe7f5,0xa0c8e4],city:[0xc5d8e7,0xaac0d4,0xe2edf6,0xb2c9db],thumb:'snow.webp',accents:[0xf3fbff,0x8bc6e9,0xb6e0f6,0x79b6dd,0xe2eff9,0x9bd3f1,0xf2fbff,0x8bc6e9,0xc4e2f2,0x9bc7e6,0xeff7ff,0x90c6e4,0xc1e2f4,0x85c7f4,0xf1fbff,0x97d0ed],
 stages:['설산 출발','얼음 슬라럼','눈덩이 협곡','눈밭 지름길','빙판 커브','눈보라','동굴 입구','눈덩이 구간','급경사 빙판','파우더 코너','스키 훈련장','눈덩이 충돌','빙하 급커브','스키 활강로','대형 점프대','착지 스프린트'],
 curve:z=>8.2*Math.sin(z*.034)+3.6*Math.sin(z*.109)-.75*Math.sin(z*.178),wide:[1,3,7,13,15],narrow:[4,9,12],bank:[4,9,12],drops:[90,162],height:52,slope:.159,signs:[[36,'SNOWBALLS'],[144,'BLACK ICE'],[252,'SKI JUMP']],
 pegs:[[23,-3.3,.78,'ice'],[28,2.1,.78,'ice'],[33,-2.6,.8,'ice'],[45,3.4,.9,'snowbank'],[71,-3.3,.8,'snowbank'],[86,2.3,.65,'ice'],[94,-2.3,.65,'ice'],[112,3.5,.75,'ice'],[147,-3.3,.72,'ice'],[154,2.7,.72,'ice'],[181,-3.2,.8,'snowbank'],[216,2.7,.75,'ice'],[231,-2.6,.78,'ice'],[246,3.3,.78,'snowbank'],[282,-3.25,.8,'snowbank']],
 orbits:[[43,2.9,1.65,1.25,.4,1.1],[51,2.7,1.6,-1.32,1.7,1.2],[133,3.0,1.5,1.2,.5,1.1],[140,2.7,1.55,-1.2,2.1,1.15],[203,3.1,1.65,1.3,1.4,1.25],[211,2.8,1.55,-1.25,3,.99],[241,3,1.5,1.27,2.1,1.12]],
 fields:[{kind:'ice',z:27,offset:0,r:4.5,len:15},{kind:'powder',z:62,offset:0,r:3.7,len:10},{kind:'ice',z:82,offset:0,r:4.4,len:12},{kind:'powder',z:99,offset:-2.1,r:2.0,len:10},{kind:'ice',z:120,offset:0,r:4.3,len:11},{kind:'ice',z:151,offset:0,r:4.8,len:16},{kind:'powder',z:166,offset:2.0,r:2.3,len:11},{kind:'spring',z:190,offset:0,r:3.3,len:3.2},{kind:'ice',z:224,offset:0,r:4.2,len:14},{kind:'ice',z:259,offset:0,r:5.1,len:13},{kind:'ski',z:270,offset:0,r:6,len:3.2},{kind:'ice',z:282,offset:0,r:4.95,len:12}]}
};
let mCourseId='classic',mCourse=marbleCourses.classic;
let mCourseHazards={gates:[],pistons:[],orbits:[],fields:[],waves:[],traffic:[]};
const mFieldColor={sand:'#dfb477',wet:'#63c5d1',speed:'#88cb84',rough:'#e2ab65',hump:'#f5cb5d',ice:'#7abee9',powder:'#f0f8ff',spring:'#a7d6ee',ski:'#6cc6ee'};
function mCourseSigns(){return mCourseId==='classic'?[[216.3,'SLIDE'],[234.3,'S-CURVE']]:mCourse.signs}
function mCourseHex(color){return '#'+color.toString(16).padStart(6,'0')}
function mCourseBuild(){
 const c=mCourse;return {gates:(c.gates||[]).map(([z,offset,len,rate,phase])=>({z,offset,len,rate,phase})),pistons:[],orbits:(c.orbits||[]).map(([z,amp,depth,rate,phase,r])=>({z,amp,depth,rate,phase,r})),fields:(c.fields||[]).map((f,i)=>({...f,i})),waves:(c.waves||[]).map(([z,travel,rate,phase,side],i)=>({z,travel,rate,phase,side,i})),traffic:(c.traffic||[]).map(([z,amp,rate,phase,len,r],i)=>({z,amp,rate,phase,len,r,i}))}
}
function mGatePose(g,t){const x=mCenter(g.z)+g.offset,lift=.35+2.02*(.5+.5*Math.sin(t*g.rate+g.phase));return {x,z:g.z,lift}}
function mPistonPose(g,t){return{x:mCenter(g.z)+g.offset,z:g.z,height:0,r:g.r}}
function mOrbitPose(g,t){const a=t*g.rate+g.phase;return{x:mCenter(g.z)+g.amp*Math.sin(a),z:g.z+g.depth*Math.cos(a),vx:g.amp*g.rate*Math.cos(a),vz:-g.depth*g.rate*Math.sin(a),r:g.r}}
function mTrafficPose(g,t){const a=t*g.rate+g.phase;return{x:mCenter(g.z)+g.amp*Math.sin(a),z:g.z,vx:g.amp*g.rate*Math.cos(a),len:g.len,r:g.r}}
function mWavePose(g,t){const a=t*g.rate+g.phase,z=g.z+g.travel*Math.sin(a);return{x:mCenter(z),z,half:mWidth(z),power:.45+.55*Math.abs(Math.cos(a)),vx:g.side*(1.7+1.8*Math.abs(Math.cos(a))),vz:Math.cos(a)*g.travel*g.rate}}
function mFieldPose(f,t){return{x:mCenter(f.z)+f.offset,z:f.z,active:true,pulse:.5+.5*Math.sin(t*1.8+f.i),r:f.r}}
function mFieldTint(f){return mFieldColor[f.kind]||'#88c6e9'}
function mCourseHeight(v){
 const c=mCourse;let h=c.height-c.slope*v-(v>=c.drops[0]?1.4:0)-(v>=c.drops[1]?1.35:0);
 if(mCourseId==='beach')h+=.47*Math.sin(v*.12);
 if(mCourseId==='snow'&&v>=259){const d=v-259;h+=d<10?d*.22:d<20?2.2-(d-10)*.42:-2;}
 return h;
}
function mCourseFieldForces(p,x,dt,ground){
 if(!ground)return;
 for(const f of mCourseHazards.fields){
  if(Math.abs(p.z-f.z)>f.len/2+.3||Math.abs(p.x-mCenter(p.z)-f.offset)>=f.r)continue;
  const bit=1<<f.i,first=!(p.courseMarks&bit);
  if(f.kind==='sand'||f.kind==='powder'||f.kind==='rough'){p.vz*=Math.exp(-(f.kind==='powder'?.60:.46)*dt);p.vx*=Math.exp(-.75*dt);if(first)marbleLog(p,f.kind==='powder'?'푹신한 눈에 빠져 감속!':f.kind==='sand'?'모래밭에서 감속!':'공사 구간에서 감속!')}
  if(f.kind==='wet'){p.vx+=2.3*Math.sin(x.time*2+f.i)*dt;p.vz*=Math.exp(-.28*dt);if(first)marbleLog(p,'젖은 모래에서 미끄러졌어요!')}
  if(f.kind==='ice'){p.vz+=2.5*dt;p.vx+=2.5*Math.sin(x.time*1.6+p.no+f.i)*dt;p.vx*=Math.exp(.28*dt);p.courseBoost=x.time+.8;if(first)marbleLog(p,'빙판 질주! 크게 미끄러집니다')}
  if(f.kind==='speed'){p.vz+=3.1*dt;p.courseBoost=x.time+.65;if(first)marbleLog(p,'빠른 주행 구간!')}
  if((f.kind==='spring'||f.kind==='ski'||f.kind==='hump')&&first){p.vy=f.kind==='ski'?5.4:f.kind==='spring'?3.9:2.6;p.vz+=f.kind==='ski'?2.25:f.kind==='spring'?.9:.15;p.ground=false;p.courseBoost=x.time+(f.kind==='ski'?1.8:.65);marbleLog(p,f.kind==='ski'?'대형 스키 점프! 공중으로 날아갑니다':f.kind==='spring'?'눈 언덕 점프!':'과속 방지턱을 넘어갑니다')}
  p.courseMarks|=bit;
 }
 for(const g of mCourseHazards.waves){if(Math.abs(p.z-g.z)>g.travel+2.2)continue;const q=mWavePose(g,x.time);if(Math.abs(p.z-q.z)<1.28){p.vx+=q.vx*dt*2.4;p.vz+=Math.sign(q.vz)*q.power*2.8*dt;p.vz*=Math.exp(-.22*dt);const bit=1<<g.i;if(!(p.waveMarks&bit)){p.waveMarks|=bit;marbleLog(p,'파도에 휩쓸렸어요!')}}}
}
function mCourseContacts(p,x){
 for(const g of mCourseHazards.gates)if(Math.abs(g.z-p.z)<1.2){const q=mGatePose(g,x.time),ox=M_clamp(p.x,q.x-g.len,q.x+g.len),height=mFloor(q.x,g.z)+q.lift;if(Math.abs(p.y-height)<M_R+.22)mBounce(p,ox,g.z,.27,0,0,x,'차단기에 부딪혔어요!')}
 for(const g of mCourseHazards.orbits)if(Math.abs(g.z-p.z)<g.depth+g.r+M_R+.2){const q=mOrbitPose(g,x.time);mBounce(p,q.x,q.z,q.r,q.vx,q.vz,x,mCourseId==='beach'?'비치볼과 충돌!':'굴러오는 눈덩이와 충돌!')}
 for(const g of mCourseHazards.traffic)if(Math.abs(g.z-p.z)<g.r+M_R+.1){const q=mTrafficPose(g,x.time);if(p.y-mFloor(p.x,p.z)<1.45)mBounce(p,M_clamp(p.x,q.x-q.len,q.x+q.len),q.z,q.r,q.vx,0,x,'교차 차량에 튕겼어요!')}
}
function marbleCourseChooser(x,host){
 const chosen=x.mapChoice||'random',rows=[['random',{name:'랜덤 맵',en:'RANDOM',desc:'네 가지 맵 중 무작위 선택',color:'#a3c3ff',thumb:null}],...Object.entries(marbleCourses)];
 return '<div class="marble-course-heading"><strong>레이스 맵</strong><span>'+ (host?'방장이 맵을 선택합니다':'방장의 맵 선택을 기다려요')+'</span></div><div class="marble-course-grid">'+rows.map(([key,c])=>'<button type="button" class="marble-course '+(key===chosen?'is-selected':'')+'" style="--course-accent:'+c.color+'" data-extra="marble-course" data-value="'+key+'" aria-pressed="'+(key===chosen)+'" '+(!host?'disabled':'')+'><span class="marble-course-image '+(!c.thumb?'random':'')+'">'+(c.thumb?'<img src="marble/'+c.thumb+'" alt="" loading="eager">':'<span>?</span>')+'</span><span class="marble-course-copy"><small>'+c.en+'</small><b>'+c.name+'</b><em>'+c.desc+'</em>'+(c.final?'<small class="marble-course-final">FINISH · '+c.final+'</small>':'')+'</span>'+(key===chosen?'<span class="marble-course-check">✓</span>':'')+'</button>').join('')+'</div>'
}
