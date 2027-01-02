/* Perspective Canvas renderer for devices without WebGL. It consumes the same
 * host snapshots, camera modes and track geometry; no alternate race physics. */
function marbleLiteScene(T,key){
 const view=marbleView,canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false});
 if(!ctx)throw Error('Canvas 2D unavailable');
 canvas.className='marble-webgl';canvas.setAttribute('aria-label','네온 구슬 레이스 경량 입체 화면');
 const camera=new T.PerspectiveCamera(49,1,.18,650),camPos=new T.Vector3(),look=new T.Vector3(),point=new T.Vector3(),pos=new T.Vector3();
 const c={key,resize:true,level:0,perfAt:0,lastFrame:0,lastRAF:0,ema:0,width:0,height:0,ratio:1,zone:null,mode:null,focusId:null,renderer:{domElement:canvas,setAnimationLoop(){c.stopped=true;cancelAnimationFrame(c.raf)},dispose(){c.stopped=true;cancelAnimationFrame(c.raf)}},scene:{traverse(){}},stopped:false};
 const classic=mCourseId==='classic',beach=mCourseId==='beach',snow=mCourseId==='snow',metro=mCourseId==='city';const accents=mCourse.accents.map(mCourseHex);
 const deckColors=mCourse.deck.map(mCourseHex);const world=[];
 const v=(x,y,z)=>[x,y,z],surface=(z,u,dy=0)=>{const x=mCenter(z)+u*mWidth(z);return v(x,mFloor(x,z)+dy,z)};
 function addDeck(start,end,k){
  const n=Math.ceil((end-start)/2.25),color=accents[k%accents.length];
  for(let j=0;j<n;j++){
   const z=start+(end-start)*j/n,z2=start+(end-start)*(j+1)/n-(j===n-1&&end<(classic?M_ENTRY:M_END)?.001:0),parts=[];
   for(let i=0;i<2;i++){const a=-1+i,b=a+1;parts.push({type:'poly',pts:[surface(z,a),surface(z2,a),surface(z2,b),surface(z,b)],fill:i%2?deckColors[k%3]:deckColors[(k+1)%3]})}
   for(const side of [-1,1]){parts.push({type:'poly',pts:[surface(z,side),surface(z2,side),surface(z2,side,-.5),surface(z,side,-.5)],fill:classic?'#101c32':beach?'#8f673e':snow?'#759cb8':'#929b9e'});parts.push({type:'line',pts:[surface(z,side,.4),surface(z2,side,.4)],color:side<0?color:mCourse.rail,width:.12,glow:true});parts.push({type:'line',pts:[surface(z,side*.94,.045),surface(z2,side*.94,.045)],color,width:.045,glow:true})}
   if(j%2===0&&k!==2&&k!==5)parts.push({type:'line',pts:[surface(z,0,.04),surface((z+z2)*.5,0,.04)],color:metro?'#f7f4e8':'#7b9db2',width:metro?.13:.07});
   if(beach)for(let zz=z+.18;zz<z2;zz+=.33)parts.push({type:'line',pts:[surface(zz,-.98,.022),surface(zz,.98,.022)],color:'#a47e50',width:.025});
   if(snow)for(const side of [-1,1])parts.push({type:'line',pts:[surface(z,side*.37,.03),surface(z2,side*.37,.03)],color:'#e9f8ff',width:.065});
   world.push({z:(z+z2)*.5,parts})
  }
 }
 if(!classic){addDeck(-18,0,0);addDeck(M_END,M_END+18,15)}
 for(let k=0;k<(classic?M_UPPER:16);k++)addDeck(k*M_LEN,(k+1)*M_LEN,k);
 if(classic)addDeck(M_LOWER,M_END,0);
 const bowl=[],rings=[.93,1.5,2.7,4.1,5.4,6.8,8.2,9.4,M_BOWL_R];
 function orbit(r,a,dy=0){return v(M_BOWL_X+Math.cos(a)*r,mBowlY(r)+dy,M_BOWL_Z+Math.sin(a)*r)}
 if(classic)for(let i=0;i<rings.length-1;i++)for(let j=0;j<24;j++){
  const a=j*Math.PI*2/24,b=(j+1)*Math.PI*2/24,r=rings[i],s=rings[i+1];
  bowl.push({type:'poly',pts:[orbit(r,a),orbit(s,a),orbit(s,b),orbit(r,b)],fill:i%2?deckColors[0]:deckColors[1]});
  if(j%1===0)bowl.push({type:'line',pts:[orbit(s,a,.06),orbit(s,b,.06)],color:i%2?'#a77afa':'#e451b7',width:i===rings.length-2?.16:.035,glow:true})
 }
 const laneParts=[];
 if(classic)for(let lane=0;lane<3;lane++)for(let z=M_LUCK+2;z<M_LUCK_OUT-.01;z+=.9){const end=Math.min(M_LUCK_OUT,z+.9),x=mLuckX(lane,z),x2=mLuckX(lane,end),color='#'+mLuckLanes[lane].color.toString(16),pts=[v(x-1.08,mFloor(x,z)+.05,z),v(x2-1.08,mFloor(x2,end)+.05,end),v(x2+1.08,mFloor(x2,end)+.05,end),v(x+1.08,mFloor(x,z)+.05,z)];laneParts.push({type:'poly',pts,fill:['#254c48','#5c5739','#593b51'][lane]});for(const side of [-1,1])laneParts.push({type:'line',pts:[v(x+side*1.07,mFloor(x,z)+.12,z),v(x2+side*1.07,mFloor(x2,end)+.12,end)],color,width:.065,glow:true})}
 const city=[];let seed=17822;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 if(classic||metro)for(const side of [-1,1])for(let z=-30;z<M_END+38;z+=9+rand()*8){const x=(metro?mCenter(z):0)+side*((metro?14:27)+rand()*22),w=4+rand()*6,d=5+rand()*6,h=4+rand()*22,y=metro?mBase(M_clamp(z,0,M_END))-4:-4.8;city.push({x,z,w,d,h,y,lit:rand()>.65?mCourse.rail:mCourse.color,dark:mCourseHex(mCourse.city[Math.floor(rand()*4)])})}
 const pegs=mPegs.map(p=>({...p,h:p.kind==='divider'?1.15:1}));
 const visuals=new Map();
 let W=1,H=1,scale=1,lastSize=0,qualityAt=0,angle=0;const projected=[];
 function project(p){point.set(...p).applyMatrix4(camera.matrixWorldInverse);const d=-point.z;if(d<.24||d>610)return null;point.applyMatrix4(camera.projectionMatrix);return {x:(point.x*.5+.5)*W,y:(.5-point.y*.5)*H,d}}
 function enqueue(part,bias=0){const ps=part.pts.map(project);if(ps.some(p=>!p))return;if(ps.every(p=>p.x<-40)||ps.every(p=>p.x>W+40)||ps.every(p=>p.y<-40)||ps.every(p=>p.y>H+40))return;projected.push({...part,ps,d:ps.reduce((n,p)=>n+p.d,0)/ps.length+bias})}
 function path(ps,close=false){ctx.beginPath();ctx.moveTo(ps[0].x,ps[0].y);for(let i=1;i<ps.length;i++)ctx.lineTo(ps[i].x,ps[i].y);if(close)ctx.closePath()}
 function apparent(d,size){return H*.5/Math.tan(camera.fov*Math.PI/360)*size/Math.max(.3,d)}
 function line(ps,color,width,glow=false){if(!ps||ps.length<2)return;path(ps);ctx.lineCap='round';ctx.lineJoin='round';if(glow){ctx.strokeStyle=color+'35';ctx.lineWidth=width*3.8;ctx.stroke()}ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
 function paint(batch=false){
  if(!batch){projected.sort((a,b)=>b.d-a.d);for(const p of projected){
   if(p.type==='poly'){path(p.ps,true);ctx.fillStyle=p.fill;ctx.fill()}else line(p.ps,p.color,Math.max(.8,apparent(p.d,p.width)),p.glow)
  }}else{
   // One Canvas fill per material and one stroke per color/width band.
   const fillGroups=new Map(),lineGroups=new Map();
   for(const p of projected){if(p.type==='poly'){if(!fillGroups.has(p.fill))fillGroups.set(p.fill,[]);fillGroups.get(p.fill).push(p.ps)}
    else{const width=Math.max(.65,Math.min(12,Math.round(apparent(p.d,p.width)*2)/2)),key=p.color+':'+width+':'+p.glow;if(!lineGroups.has(key))lineGroups.set(key,{color:p.color,width,glow:p.glow,paths:[]});lineGroups.get(key).paths.push(p.ps)}}
   function append(ps,closed){ctx.moveTo(ps[0].x,ps[0].y);for(let i=1;i<ps.length;i++)ctx.lineTo(ps[i].x,ps[i].y);if(closed)ctx.closePath()}
   for(const [fill,paths] of fillGroups){ctx.beginPath();for(const ps of paths)append(ps,true);ctx.fillStyle=fill;ctx.fill()}
   ctx.lineJoin='round';ctx.lineCap='round';
   for(const g of lineGroups.values()){ctx.beginPath();for(const ps of g.paths)append(ps,false);if(g.glow){ctx.strokeStyle=g.color+'38';ctx.lineWidth=g.width*3;ctx.stroke()}ctx.strokeStyle=g.color;ctx.lineWidth=g.width;ctx.stroke()}
  }projected.length=0
 }
 function drawCity(){
  for(const b of city){const {x,z,w,d,h,y}=b,xx=x-w/2,X=x+w/2,zz=z-d/2,Z=z+d/2,Y=y+h;
   if(view.mode!=='overview'&&Math.abs(z-look.z)>(c.level>=2?42:75))continue;const center=project([x,y+h*.5,z]);if(!center||center.x<-W*.3||center.x>W*1.3||center.y<-H*.5||center.y>H*1.7)continue;
   const base=[v(xx,y,zz),v(X,y,zz),v(X,y,Z),v(xx,y,Z)],top=[v(xx,Y,zz),v(X,Y,zz),v(X,Y,Z),v(xx,Y,Z)];
   for(let i=0;i<4;i++){const j=(i+1)%4;enqueue({type:'poly',pts:[base[i],base[j],top[j],top[i]],fill:i%2?b.dark:metro?'#758a9e':'#101932'});enqueue({type:'line',pts:[top[i],top[j]],color:b.lit,width:.07})}
   enqueue({type:'poly',pts:top,fill:metro?'#a8b6c0':'#202a47'});
   const side=x<0?X:xx;for(let yy=y+3;yy<Y-.5;yy+=4)enqueue({type:'line',pts:[v(side,yy,zz+.85),v(side,yy,Z-.85)],color:metro?'#d1e5ef':b.lit,width:.14},-.01)
  }paint(true)
 }
 function landscape(low,high){
  if(classic)return;
  for(let z=Math.max(0,Math.floor(low/5)*5);z<Math.min(M_END,high);z+=5){const z2=Math.min(M_END,z+5);
   for(const side of [-1,1]){const yy=(zz)=>mBase(zz)-(beach&&side<0?1.35:.55),edge=zz=>mCenter(zz)+side*(mWidth(zz)+.28),far=zz=>mCenter(zz)+side*45;
    enqueue({type:'poly',pts:[[edge(z),yy(z),z],[edge(z2),yy(z2),z2],[far(z2),yy(z2)-1,z2],[far(z),yy(z)-1,z]],fill:beach?(side<0?(z%10?'#57c5d0':'#4eb8c8'):'#e7cc95'):snow?(z%10?'#eff7fc':'#e0edf5'):'#aebcc3'});
    if(beach&&side<0){for(let j=0;j<4;j++){const x=edge(z)-3-j*4;enqueue({type:'line',pts:[[x,yy(z)-.1,z+.2],[x-.3,yy(z2)-.2,z2-.3]],color:'#c9f6f2',width:.1})}}
   }
  }paint(true);
  for(let z=Math.max(5,Math.floor(low/10)*10+5);z<Math.min(M_END,high);z+=10)for(const side of [-1,1]){
   if(beach&&side<0)continue;const x=mCenter(z)+side*(mWidth(z)+4.4+2*Math.sin(z)),y=mBase(z)-.56,h=beach?4.8:snow?5.2:3.8;
   enqueue({type:'line',pts:[[x,y,z],[x+.12,y+h,z]],color:beach?'#926440':'#635a4d',width:.3});
   if(beach){for(let j=0;j<7;j++){const a=j*Math.PI*2/7,xx=x+Math.cos(a)*2.5,zz=z+Math.sin(a)*2.5;enqueue({type:'poly',pts:[[x,y+h,z],[xx+.33,y+h-.15,zz],[xx,y+h-1.0,zz],[xx-.35,y+h-.15,zz]],fill:j%2?'#208953':'#45a66b'})}}
   else if(snow){for(let j=0;j<3;j++){const yy=y+1.3+j*1.1,r=1.5-j*.33;enqueue({type:'poly',pts:[[x-r,yy,z],[x,yy+2.5,z],[x+r,yy,z]],fill:'#326452'});enqueue({type:'poly',pts:[[x-r*.74,yy+.4,z-.04],[x,yy+2.55,z-.04],[x+r*.74,yy+.4,z-.04]],fill:'#f7fcff'})}if(z%30===5){const xx=x+side*24;enqueue({type:'poly',pts:[[xx-11,y-4,z+5],[xx,y+17,z+8],[xx+12,y-4,z+5]],fill:'#b3cedf'});enqueue({type:'poly',pts:[[xx-5,y+7,z+6],[xx,y+17,z+8],[xx+5,y+7,z+6]],fill:'#f6fbff'})}}
   else{const pts=Array.from({length:13},(_,i)=>{const a=i*Math.PI/6;return [x+Math.cos(a)*1.35,y+h+Math.sin(a)*1.35,z]});enqueue({type:'poly',pts,fill:'#5c9870'});const xx=mCenter(z)+side*(mWidth(z)+1.45);enqueue({type:'line',pts:[[xx,y,z],[xx,y+3.8,z],[xx-side*.55,y+3.8,z]],color:'#657782',width:.12})}
  }paint(false);
 }
 // Lightweight shading when a browser cannot create a WebGL context.
 function floorLight(low,high){
  for(let z=Math.max(0,Math.floor(low));z<Math.min(high,M_END);z+=2){
   const next=Math.min(M_END,z+2);
   const ps=[surface(z,-1,.01),surface(next,-1,.01),surface(next,1,.01),surface(z,1,.01)].map(project);
   if(ps.some(p=>!p))continue;
   const g=ctx.createLinearGradient(ps[0].x,ps[0].y,ps[3].x,ps[3].y);
   g.addColorStop(0,'#142036bb');g.addColorStop(.11,'#14203649');
   g.addColorStop(.32,beach?'#ffe8b711':'#daefff66');
   g.addColorStop(.47,'#29405d36');g.addColorStop(.72,'#0f1e3926');
   g.addColorStop(.93,'#1a314754');g.addColorStop(1,'#111c2a9a');
   path(ps);ctx.fillStyle=g;ctx.fill();
  }
 }
 function groundShade(p,size,color){
  const floor=mFloor(p.x,p.z),base=project([p.x,floor,p.z]);
  if(!base)return;
  const r=apparent(base.d,size);
  if(r<1||r>W*.3)return;
  const height=Math.max(size,(p.y||floor+size)-floor);
  const tip=project([p.x+(beach?-.84:.84)*height,floor,p.z-height*.61]);
  ctx.save();
  if(tip){
   ctx.translate((tip.x+base.x)/2,(tip.y+base.y)/2);
   ctx.rotate(Math.atan2(tip.y-base.y,tip.x-base.x));
   ctx.scale(r*1.17+Math.hypot(tip.x-base.x,tip.y-base.y)*.59,r*.68);
   const shade=ctx.createRadialGradient(0,0,0,0,0,1);
   shade.addColorStop(0,'#08112ec4');shade.addColorStop(.7,'#16233386');shade.addColorStop(1,'#111d3500');
   ctx.fillStyle=shade;ctx.fillRect(-1,-1,2,2);
  }
  ctx.restore();
  if(!color)return;
  const bounce=project([p.x,floor-height,p.z]);
  if(!bounce)return;
  const g=ctx.createLinearGradient(base.x,base.y,bounce.x,bounce.y+r);
  g.addColorStop(0,color+(beach?'39':'85'));g.addColorStop(1,color+'00');
  ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(bounce.x,bounce.y,r*.98,r*1.04,0,0,Math.PI*2);ctx.fill();
 }
 function ballPaint(p,o){
  const center=project([o.x,o.y,o.z]);if(!center||center.x<-40||center.x>W+40||center.y<-40||center.y>H+40)return;
  const r=Math.max(1.8,apparent(center.d,M_R)),color=marbleColors[p.color][0],x=center.x,y=center.y;
  const pts=o.trail.map(a=>project([a.x,a.y,a.z])).filter(Boolean).reverse();
  if(pts.length>1&&!p.rank){for(let i=1;i<pts.length;i++){const t=i/pts.length;ctx.globalAlpha=t*.54;line([pts[i-1],pts[i]],color,Math.max(1,r*.43*t),true)}ctx.globalAlpha=1;}
  if(p.id===me){ctx.strokeStyle='#b9fff4aa';ctx.lineWidth=Math.max(1,r*.1);ctx.beginPath();ctx.ellipse(x,y,r*1.36,r*1.36,0,0,Math.PI*2);ctx.stroke()}
  if(classic){const halo=ctx.createRadialGradient(x,y,r*.4,x,y,r*1.7);halo.addColorStop(0,color+'55');halo.addColorStop(1,color+'00');ctx.fillStyle=halo;ctx.beginPath();ctx.arc(x,y,r*1.7,0,Math.PI*2);ctx.fill()}
  const grad=ctx.createRadialGradient(x-r*.33,y-r*.43,r*.06,x+r*.1,y+r*.13,r*1.1);grad.addColorStop(0,'#ffffff');grad.addColorStop(.24,color);grad.addColorStop(.62,color);grad.addColorStop(1,'#10142b');ctx.fillStyle=grad;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
  ctx.save();ctx.beginPath();ctx.arc(x,y,r*.97,0,Math.PI*2);ctx.clip();ctx.translate(x,y);
  if(!classic){
   const gloss=ctx.createLinearGradient(0,-r,0,r);
   gloss.addColorStop(0,'#ebfcffcc');gloss.addColorStop(.31,'#c3eaff35');gloss.addColorStop(.46,'#15305057');
   gloss.addColorStop(.51,'#0523439d');gloss.addColorStop(.56,'#a5dfff44');gloss.addColorStop(.85,'#08102f74');gloss.addColorStop(1,'#e1f3ff75');
   ctx.fillStyle=gloss;ctx.fillRect(-r,-r,2*r,2*r);
   ctx.fillStyle='#ffffff88';ctx.beginPath();ctx.ellipse(r*.42,-r*.47,r*.19,r*.08,.76,0,Math.PI*2);ctx.fill();
  }
  ctx.rotate(o.spin);ctx.strokeStyle='#ddf8ffbc';ctx.lineWidth=Math.max(.8,r*.12);ctx.beginPath();ctx.ellipse(0,0,r*.86,r*.34,.38,0,Math.PI*2);ctx.stroke();ctx.restore();
  if(r>4){ctx.fillStyle='#ffffffcf';ctx.beginPath();ctx.ellipse(x-r*.29,y-r*.45,r*.25,r*.105,-.4,0,Math.PI*2);ctx.fill()}
 }
 function obstaclePaint(p){const base=project([p.x,mFloor(p.x,p.z),p.z]),top=project([p.x,mFloor(p.x,p.z)+p.h,p.z]);if(!base||!top)return;const r=apparent(top.d,p.r),color=p.kind==='piston'?'#ff815c':p.kind==='drone'?mCourse.color:p.kind==='divider'?'#a88aff':p.kind==='slider'?'#60f5b9':p.kind==='chicane'?'#ff975e':'#ffbd6a';if(r<.8)return;
  if(!classic&&['beachball','snowball','snowbank','ice','shell','cone','buoy'].includes(p.kind)){
   if(p.kind==='ice'||p.kind==='cone'){ctx.fillStyle=p.kind==='ice'?'#6dbce4':'#f36b25';path([{x:top.x,y:top.y-r*.55},{x:base.x-r,y:base.y},{x:base.x+r,y:base.y}],true);ctx.fill();ctx.fillStyle=p.kind==='ice'?'#d5f5ff':'#fff8e8';path([{x:top.x,y:top.y-r*.55},{x:base.x,y:base.y},{x:base.x-r*.5,y:base.y-r*.2}],true);ctx.fill();return}
   const yy=p.kind==='snowbank'||p.kind==='shell'?base.y-r*.46:p.kind==='buoy'?base.y-r:top.y+r*.85;const color=p.kind==='beachball'?'#f6c947':p.kind==='buoy'?'#f15b43':p.kind==='shell'?'#e9bd8c':'#e8f6ff',g=ctx.createRadialGradient(top.x-r*.35,yy-r*.35,r*.05,top.x,yy,r*1.2);g.addColorStop(0,'#fff');g.addColorStop(.5,color);g.addColorStop(1,p.kind==='snowball'||p.kind==='snowbank'?'#94b9d0':'#a46b57');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(top.x,yy,r,p.kind==='shell'||p.kind==='snowbank'?r*.65:r,0,0,Math.PI*2);ctx.fill();
   if(p.kind==='beachball'||p.kind==='buoy'){ctx.save();ctx.beginPath();ctx.arc(top.x,yy,r,0,Math.PI*2);ctx.clip();ctx.strokeStyle=p.kind==='beachball'?'#35a9d7':'#fff9ed';ctx.lineWidth=r*.62;ctx.beginPath();ctx.ellipse(top.x,yy,r*.42,r*1.05,.58,0,Math.PI*2);ctx.stroke();ctx.restore()}return
  }
  const grad=ctx.createLinearGradient(top.x-r,top.y,top.x+r,top.y);grad.addColorStop(0,'#10182d');grad.addColorStop(.42,'#647b99');grad.addColorStop(1,'#151e37');ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(top.x-r,top.y);ctx.lineTo(base.x-r,base.y);ctx.quadraticCurveTo(base.x,base.y+r*.43,base.x+r,base.y);ctx.lineTo(top.x+r,top.y);ctx.closePath();ctx.fill();
  ctx.fillStyle='#252e47';ctx.strokeStyle=color;ctx.lineWidth=Math.max(1,r*.12);ctx.beginPath();ctx.ellipse(top.x,top.y,r,r*.38,0,0,Math.PI*2);ctx.fill();ctx.stroke()
 }
 function gatePaint(z,label){const xc=mCenter(z),y=mBase(z),w=mWidth(z)+.15,ps=[project([xc-w,y,z]),project([xc-w,y+3.9,z]),project([xc+w,y+3.9,z]),project([xc+w,y,z])];if(ps.some(p=>!p))return;line(ps,mCourse.color,Math.max(1,apparent(ps[1].d,.23)),true);const p=project([xc,y+3.9,z]);if(p){ctx.font='italic 900 '+Math.max(9,apparent(p.d,.67))+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='bottom';ctx.fillStyle='#e7ffff';ctx.fillText(label,p.x,p.y-2)}}
 function resize(now){if(!c.resize&&now-lastSize<300)return;lastSize=now;const el=canvas.parentElement;if(!el)return;const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight),ratio=view.quality==='high'?Math.min(devicePixelRatio||1,1.05):view.quality==='fast'?.58:c.level>=2?.48:c.level===1?.62:.82;if(w!==W||h!==H||scale!==ratio||c.resize){W=w;H=h;scale=ratio;canvas.width=Math.max(2,Math.round(w*scale));canvas.height=Math.max(2,Math.round(h*scale));ctx.setTransform(scale,0,0,scale,0,0);camera.aspect=w/h;camera.fov=camera.aspect<.85?56:49;camera.updateProjectionMatrix();c.resize=false}}
 const fingers=new Map();let pinch=null;const distance=()=>{const a=[...fingers.values()];return a.length===2?Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y):null};
 canvas.addEventListener('pointerdown',e=>{fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});pinch=distance();try{canvas.setPointerCapture(e.pointerId)}catch(_){}});
 canvas.addEventListener('pointermove',e=>{const old=fingers.get(e.pointerId);if(!old)return;fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});const d=distance();if(d!==null&&pinch>0)view.zoom=M_clamp(view.zoom*pinch/Math.max(1,d),.5,2.5);else if(fingers.size===1)view.angle+=(e.clientX-old.x)*.008;pinch=d});
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,e=>{fingers.delete(e.pointerId);pinch=distance()});canvas.addEventListener('wheel',e=>{e.preventDefault();view.zoom=M_clamp(view.zoom*(e.deltaY>0?1.09:.92),.5,2.5)},{passive:false});
 function draw(now){
  if(c.stopped)return;c.raf=requestAnimationFrame(draw);if(view.ctx!==c||view.mode==='map'||!canvas.isConnected||document.hidden)return;
  const x=state?.extra;if(state?.game!=='horse'||!x?.lanes)return;const realGap=c.lastRAF?now-c.lastRAF:16.7;c.lastRAF=now;c.ema=c.ema?c.ema*.94+realGap*.06:realGap;if(c.lastFrame&&now-c.lastFrame<14)return;const wallDt=Math.max(.001,(now-(c.lastFrame||now-16.7))/1000),dt=Math.min(.18,wallDt);c.lastFrame=now;if(!c.perfAt)c.perfAt=now;if(view.quality==='auto'&&now-c.perfAt>1000){if(c.ema>38&&c.level<2){c.level++;c.resize=true}c.perfAt=now}resize(now);
  const frame=mFrame(view.samples,now,mode==='guest'?145:112);if(!frame)return;
  const {a,b,t,time}=frame;
  for(let i=0;i<b.lanes.length;i++){const p=b.lanes[i];if(p.color===null)continue;let o=visuals.get(p.id);if(!o){o={x:p.x,y:p.y,z:p.z,spin:0,trail:[],last:0,speed:0,rank:p.rank};visuals.set(p.id,o)}
   const r=mVisualPosition(a.lanes[i],p,t,pos,frame,i),rank=t<.5?a.lanes[i]?.rank:p.rank;if(rank){r.x=mCenter(M_END)+(rank-(b.lanes.length+1)/2)*.76;r.z=M_END-.35;r.y=mFloor(r.x,r.z)+M_R}
   const d=Math.hypot(r.x-o.x,r.y-o.y,r.z-o.z),cut=d>3.4||o.rank!==rank;o.speed=cut?0:o.speed+(d/wallDt-o.speed)*(1-Math.exp(-dt*10));if(cut||rank||x.stage!=='race')o.trail.length=0;else if(now-o.last>32&&d>.015){o.trail.unshift({x:o.x,y:o.y,z:o.z,at:now});o.last=now;if(o.trail.length>13)o.trail.pop()}
   while(o.trail.length&&now-o.trail.at(-1).at>430)o.trail.pop();o.spin+=cut?0:d/M_R;o.x=r.x;o.y=r.y;o.z=r.z;o.rank=rank;o.phase=(t<.5?a.lanes[i]:p)?.funnel??p.funnel;
  }
  const sorted=marbleSorted(x),live=sorted.find(p=>p.rank===null)||sorted[0];let focus=view.mode==='mine'?x.lanes.find(p=>p.id===me)||live:live;if(view.mode==='auto'){const others=sorted.filter(p=>p.rank===null);focus=others[Math.floor(time/7)%Math.min(3,others.length)]||sorted[0]}if(!focus)return;
  const o=visuals.get(focus.id)||focus,overview=view.mode==='overview',zone=mCameraZone(o.phase??focus.funnel,o.y,overview,x.lanes.every(p=>p.rank!==null||p.funnel===3)),plan=mCameraPlan(zone,o,view.angle,view.zoom),desired=new T.Vector3(...plan.eye),target=new T.Vector3(...plan.target);
  if(c.zone!==zone||c.mode!==view.mode||!c.focusId){camPos.copy(desired);look.copy(target)}const ease=1-Math.exp(-dt*8.3);camPos.lerp(desired,ease);look.lerp(target,ease);camera.position.copy(camPos);camera.lookAt(look);camera.updateMatrixWorld(true);c.zone=zone;c.mode=view.mode;c.focusId=focus.id;
  const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,mCourseHex(mCourse.sky));sky.addColorStop(.45,mCourseHex(mCourse.fog));sky.addColorStop(1,classic?'#080d1d':mCourseHex(mCourse.ground));ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
  const range=overview?300:32*Math.max(1,view.zoom),low=Math.min(o.z,camPos.z,look.z)-range,high=Math.max(o.z,camPos.z,look.z)+range;
  landscape(low,high);drawCity();
  for(const obj of world)if(obj.z>=low&&obj.z<=high){if(zone==='lower'&&obj.z<M_ENTRY&&obj.z>M_ENTRY-10)continue;for(const part of obj.parts)enqueue(part)}
  paint(true);
  if(zone!=='lower'&&zone!=='overview-cutaway'&&high>M_ENTRY-3&&low<M_BOWL_Z+12){for(const part of bowl)enqueue(part);paint(true)}
  if(high>M_LUCK&&low<M_END)for(const part of laneParts)enqueue(part,-.025);
  for(const z0 of [.85,M_END-.86])if(z0>=low&&z0<=high)for(let i=0;i<10;i++)for(let j=0;j<2;j++){const z=z0+j*.55,zt=z+.55,u=-.9+i*.18,w=u+.18;enqueue({type:'poly',pts:[surface(z,u,.045),surface(zt,u,.045),surface(zt,w,.045),surface(z,w,.045)],fill:(i+j)%2?'#121b2d':'#daffff'},-.05)}
  if(mCourseId==='classic')for(let z=110;z<126;z+=2.4)if(z>=low&&z<=high){const p=surface(z,0,.06),l=surface(z-.65,-.24,.06),r=surface(z-.65,.24,.06);enqueue({type:'line',pts:[l,p,r],color:'#5dffa7',width:.10,glow:true},-.02)}
  // Ground effects follow the real floor and the same hit regions as physics.
  for(const f of mCourseHazards.fields){if(f.z<low-8||f.z>high+8)continue;const q=mFieldPose(f,time),color=mFieldTint(f);
   if(f.len){
    const a=f.z-f.len/2,b=f.z+f.len/2,steps=8;
    for(let i=0;i<steps;i++){const z=a+(b-a)*i/steps,z2=a+(b-a)*(i+1)/steps;const p=(zz,side)=>{const x=mCenter(zz)+f.offset+side*f.r;return [x,mFloor(x,zz)+.04,zz]};enqueue({type:'poly',pts:[p(z,-1),p(z2,-1),p(z2,1),p(z,1)],fill:({sand:'#d8af78',wet:'#86cbd0',rough:'#b69b79',hump:'#e7b44f',speed:'#9bb9a1',ice:'#86c7e9',powder:'#f3f8fc',spring:'#bddce9',ski:'#97cce7'})[f.kind]||color},-.02);for(const side of [-1,1])enqueue({type:'line',pts:[p(z,side),p(z2,side)],color,width:.07,glow:true},-.03)}
    const ang=0,ux=Math.sin(ang),uz=Math.cos(ang);
    if(['speed','ice','spring','ski','hump'].includes(f.kind))for(let z=a+1.2;z<b-.5;z+=2.1){const x=mCenter(z)+f.offset,tip=[x+ux*.7,z+uz*.7],points=[-1,1].map(side=>{const xx=x-ux*.58+side*uz*.49,zz=z-uz*.58-side*ux*.49;return [xx,mFloor(xx,zz)+.09,zz]});enqueue({type:'line',pts:[points[0],[tip[0],mFloor(...tip)+.09,tip[1]],points[1]],color,width:.1,glow:true},-.04)}
   }else{
    const ring=(scale)=>Array.from({length:25},(_,i)=>{const a=i*Math.PI*2/24,x=q.x+Math.cos(a)*f.r*scale,z=q.z+Math.sin(a)*f.r*scale;return [x,mFloor(x,z)+.065,z]});
    enqueue({type:'poly',pts:ring(1),fill:f.kind==='shock'?(q.active?'#704532':'#3a2c36'):f.kind==='spring'?'#284c40':'#4a2e69'},-.025);
    for(const scale of [1,.65,.32])enqueue({type:'line',pts:ring(scale),color:q.active?color:'#70515c',width:scale===1?.11:.057,glow:q.active},-.04);
    if(f.kind==='spring')for(const dz of [-.75,0,.75]){const z=q.z+dz,x=q.x;enqueue({type:'line',pts:[[x-.5,mFloor(x-.5,z-.3)+.09,z-.3],[x,mFloor(x,z+.45)+.09,z+.45],[x+.5,mFloor(x+.5,z-.3)+.09,z-.3]],color,width:.12,glow:true},-.05)}
   }
  }
  paint(true);
  if(!classic&&!overview)floorLight(low,high);
  const moving=[];
  for(const o of mSliders)if(o.z>=low&&o.z<=high){const p=mSliderPose(o,time),xc=mCenter(o.z),y=mFloor(xc,o.z)+.1,ends=[project([xc-o.amp-o.r,y,o.z]),project([xc+o.amp+o.r,y,o.z])];if(ends.every(Boolean))line(ends,'#60f5b9',Math.max(1,apparent((ends[0].d+ends[1].d)/2,.09)),true);moving.push({...p,h:1.28,kind:'slider'})}
  for(const g of mCourseHazards.pistons)if(g.z>=low&&g.z<=high){const p=mPistonPose(g,time);moving.push({...p,h:p.height+.14,kind:'piston'})}
  for(const g of mCourseHazards.orbits)if(g.z>=low-2&&g.z<=high+2){const p=mOrbitPose(g,time);moving.push({...p,h:p.r*1.9,kind:beach?'beachball':'snowball'});const ps=[];for(let i=0;i<=30;i++){const a=i*Math.PI*2/30,x=mCenter(g.z)+g.amp*Math.sin(a),z=g.z+g.depth*Math.cos(a),v=project([x,mFloor(x,z)+.07,z]);if(v)ps.push(v)}line(ps,mCourse.color,1.2,true)}
  for(const g of mCourseHazards.waves){if(g.z<low-5||g.z>high+5)continue;const q=mWavePose(g,time),ps=[],crest=[];for(let i=0;i<=16;i++){const x=q.x+(i/8-1)*q.half,z=q.z+.35*Math.sin(i*.58),y=mFloor(x,z);ps.push([x,y+.09,z-.85]);crest.push([x,y+.35*q.power,z])}enqueue({type:'poly',pts:[...ps,...crest.slice().reverse()],fill:'#58c8d5'});enqueue({type:'line',pts:crest,color:'#ecffff',width:.16});}
  for(const g of mCourseHazards.traffic){if(g.z<low||g.z>high)continue;const q=mTrafficPose(g,time),y=mFloor(q.x,q.z),x=q.x,z=q.z,l=g.len+g.r,w=g.r,col=['#df554a','#3da6d7','#e9b83f','#ecf0ef'][g.i%4];
   for(let k=-4;k<=4;k++){const xx=mCenter(z)+k*1.1,zz=z;enqueue({type:'poly',pts:[[xx-.32,mFloor(xx,zz-1)+.03,zz-1],[xx+.32,mFloor(xx,zz-1)+.03,zz-1],[xx+.32,mFloor(xx,zz+1)+.03,zz+1],[xx-.32,mFloor(xx,zz+1)+.03,zz+1]],fill:'#eeeee5'},.15)}
   const box=(a,b,h,base,fill)=>{const pts=[[x-a,base,z-b],[x+a,base,z-b],[x+a,base,z+b],[x-a,base,z+b]],top=pts.map(p=>[p[0],base+h,p[2]]);for(let i=0;i<4;i++){const j=(i+1)%4;enqueue({type:'poly',pts:[pts[i],pts[j],top[j],top[i]],fill:i%2?fill:'#536b77'})}enqueue({type:'poly',pts:top,fill})};box(l,w,.59,y+.18,col);box(g.len*.73,w*.80,.52,y+.77,'#6a9cab');for(const sx of [-1,1])for(const sz of [-1,1]){const a=project([x+sx*g.len*.76,y+.27,z+sz*w]);if(a){const r=apparent(a.d,.25);ctx.fillStyle='#38424b';ctx.beginPath();ctx.arc(a.x,a.y,r,0,Math.PI*2);ctx.fill()}}
  }paint(false);
  const obs=pegs.concat(moving).filter(p=>p.z>=low&&p.z<=high).map(p=>({p,d:project([p.x,mFloor(p.x,p.z)+p.h,p.z])?.d??-1})).sort((a,b)=>b.d-a.d);for(const {p} of obs){if(!classic)groundShade(p,p.r);obstaclePaint(p)}
  for(const b of mBars)if(b.z>=low&&b.z<=high){const p=mBarPose(b,time),y=mBase(b.z)+.55,ux=Math.cos(p.a)*b.len,uz=Math.sin(p.a)*b.len,ends=[project([p.x-ux,y,p.z-uz]),project([p.x+ux,y,p.z+uz])];if(ends.every(Boolean))line(ends,'#ff61b7',Math.max(2,apparent((ends[0].d+ends[1].d)/2,.38)),true)}
  for(const g of mCourseHazards.gates)if(g.z>=low&&g.z<=high){const p=mGatePose(g,time),y=mFloor(p.x,p.z),ends=[project([p.x-g.len,y+p.lift,p.z]),project([p.x+g.len,y+p.lift,p.z])];for(const side of [-1,1]){const x=p.x+side*(g.len+.14),base=mFloor(x,p.z),rail=[project([x,base,p.z]),project([x,base+2.8,p.z])];if(rail.every(Boolean))line(rail,'#ffc866',Math.max(2,apparent(rail[0].d,.25)),true)}if(ends.every(Boolean))line(ends,p.lift<.95?'#ff6172':'#ffce78',Math.max(2,apparent((ends[0].d+ends[1].d)/2,.38)),true)}
  if(mCourseId==='classic')for(const [z,off,col] of [[170,2.1,'#bd8fff'],[177,-1.7,'#55f7f1']])if(z>=low&&z<=high){const x=mCenter(z)+off,y=mFloor(x,z)+1.25,ps=[];for(let i=0;i<=40;i++){const a=i*2*Math.PI/40,pp=project([x+1.3*Math.cos(a),y+1.3*Math.sin(a),z]);if(pp)ps.push(pp)}line(ps,col,Math.max(2,apparent(project([x,y,z])?.d||30,.13)),true)}
  if(low<2)gatePaint(.45,'START');for(const [z,label] of mCourseSigns())if(low<z&&high>z)gatePaint(z,label);if(high>M_END-2)gatePaint(M_END+.12,'FINISH');
  const balls=b.lanes.map(p=>({p,o:visuals.get(p.id)})).filter(({p,o})=>o&&p.color!==null&&o.z>=low&&o.z<=high&&!(zone==='lower'&&o.phase===1)&&!(zone==='bowl'&&o.phase===3&&o.z<M_LUCK)).map(item=>({...item,d:project([item.o.x,item.o.y,item.o.z])?.d??-1})).sort((a,b)=>b.d-a.d);
  if(!classic&&!overview)for(const {p,o} of balls)groundShade(o,M_R,marbleColors[p.color][0]);
  for(const {p,o} of balls)ballPaint(p,o);
  if(now-qualityAt>200){qualityAt=now;const st=$('marbleViewStatus'),label=$('marbleTracking'),speed=$('marbleSpeed');if(st)st.textContent='경량 입체 · '+Math.min(60,Math.round(1000/(c.ema||16.7)))+' FPS';if(label){label.textContent=overview?'전체 트랙':extraName(focus.id)+(focus.id===me?' · MY':'');label.style.setProperty('--focus-color',marbleColors[focus.color][0])}if(speed)speed.textContent=overview?'':focus.rank?'FINISH':Math.round(M_clamp(o.speed||0,0,65)*3.6)+' km/h'}
 }
 c.raf=requestAnimationFrame(draw);return c
}
