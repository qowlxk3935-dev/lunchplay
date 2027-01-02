/* Original Neon Marble renderer. The host's existing rolling-sphere physics
 * remains the sole authority for positions, collisions and finishing order. */
function marbleNeonQuality(q,mobile,level=0){
 const dpr=typeof window!=='undefined'?window.devicePixelRatio||1:1;
 if(q==='fast'||q==='auto'&&level>=2)return {ratio:mobile?.71:.82,fps:q==='fast'?60:30,range:33,bloom:false,trails:true,city:true};
 if(q==='high')return {ratio:Math.min(dpr,1.5),fps:60,range:65,bloom:true,trails:true,city:true};
 return {ratio:level===1?.84:mobile?1:Math.min(dpr,1.23),fps:60,range:level===1?35:43,bloom:level===0||!mobile,trails:true,city:true};
}
function marbleNeonScene(T,key){
 const mobile=mMobile(),v=marbleView;
 const renderer=new T.WebGLRenderer({antialias:false,alpha:false,powerPreference:'high-performance'});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=mCourseId==='classic'?1.17:1.04;
 renderer.domElement.className='marble-webgl';renderer.domElement.setAttribute('aria-label','네온 구슬 레이스 3D');
 const scene=new T.Scene();scene.background=new T.Color(mCourse.sky);scene.fog=new T.FogExp2(mCourse.fog,.0046);
 const camera=new T.PerspectiveCamera(49,1,.1,650);
 const mat=(color,roughness=.42,metalness=.22,extras={})=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,...extras});
 const glow=color=>new T.MeshBasicMaterial({color,toneMapped:false});
 const mesh=(geo,m,x=0,y=0,z=0,parent=scene)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o};
 const box=(w,h,d,m,x,y,z,parent=scene)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,parent);
 const tube=(pts,r,m,segments=Math.max(8,pts.length*2),parent=scene)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),segments,r,6,false),m,0,0,0,parent);
 const accents=mCourse.accents,accentMats=accents.map(glow);
 const cyan=glow(mCourse.color),pink=glow(mCourse.rail),white=glow(0xdafaff),violet=glow(0xab7aff),amber=glow(0xffb45a);
 const classic=mCourseId==='classic',beach=mCourseId==='beach',snow=mCourseId==='snow',metro=mCourseId==='city';
 const steel=mat(classic?0x16203b:beach?0x94673d:snow?0x8fb6cb:0x747f86,classic?.29:.45,classic?.68:.15),sideSteel=mat(classic?0x202b46:beach?0x825b38:snow?0x648dab:0x919a9c,classic?.43:.48,classic?.55:.25),black=mat(classic?0x0a0f22:beach?0x745635:snow?0x536c80:0x49545a,.48,.42),rail=mat(classic?0x3b4d70:beach?0xb7824c:snow?0xe6f8ff:0xc8cdd1,classic?.23:.32,classic?.72:.3),pegBody=mat(0x253249,.25,.62);
 const deckMats=mCourse.deck.map(c=>mat(c,classic?.38:beach?.75:snow?.19:.85,classic?.53:snow?.18:.06));
 const hemi=new T.HemisphereLight(classic?0xb5d9ff:0xe6f6ff,classic?0x352061:beach?0xb09b69:0xa8bbc6,classic?1.55:2.1);scene.add(hemi);
 const keyLight=new T.DirectionalLight(classic?0xe6f8ff:beach?0xffecd0:0xfff6e6,classic?2.6:2.25);keyLight.position.set(-36,66,-27);scene.add(keyLight);
 const rimLight=new T.DirectionalLight(mCourse.rail,classic?1.65:.6);rimLight.position.set(30,28,60);scene.add(rimLight);
 const fill=new T.DirectionalLight(classic?mCourse.color:0xe1f4ff,classic?.75:.35);fill.position.set(-22,12,65);scene.add(fill);
 // Low-resolution procedural studio reflections: bright softboxes, no external textures.
 let envTarget=null;
 try{
  const studio=new T.Scene();studio.background=new T.Color(classic?0x17213c:0xa2c4db);
  const panel=(x,y,z,w,h,col)=>{const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:col,side:T.DoubleSide}));p.position.set(x,y,z);p.lookAt(0,0,0);studio.add(p)};
  panel(-6,5,1,7,3,0xe7faff);panel(5,2,-4,2,8,classic?0x4adfff:0xc4edff);panel(1,6,4,7,2,classic?0xf0b1ff:0xffecca);panel(0,-5,1,8,3,0x29314c);
  const pmrem=new T.PMREMGenerator(renderer);envTarget=pmrem.fromScene(studio,.055,.1,40);scene.environment=envTarget.texture;pmrem.dispose();studio.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
 }catch(_){}
 // Faint night-city skyline under the suspended course. Single instanced
 // batches provide dimensional scenery without hundreds of draw calls.
 const city=new T.Group();scene.add(city);
 let seed=193877;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const buildings=[],windows=[],caps=[],columns=[];
 if(classic||metro)for(const side of [-1,1])for(let row=0;row<2;row++)for(let z=-32;z<M_END+34;z+=12+rand()*8){
  const gy=metro?mBase(M_clamp(z,0,M_END))-4:-4.8,x=(metro?mCenter(z):0)+side*((metro?14:28)+row*27+rand()*11),w=5.2+rand()*6.2,d=5.5+rand()*7,h=4+rand()*(row?27:14);
  buildings.push({x,y:gy+h/2,z,w,h,d,color:mCourse.city[Math.floor(rand()*4)]});
  caps.push({x,y:gy+h+.035,z,w:w*.9,h:.11,d:d*.87,color:rand()>.73?mCourse.rail:mCourse.color});
  for(let j=1;j<h-1;j+=2.2){for(let k=0;k<3;k++){if(rand()>.58)continue;windows.push({x:x-side*(w/2+.012),y:gy+j,z:z+(k-1)*d*.26,w:.035,h:.67,d:d*.145,color:metro?(rand()>.5?0xb6d8e7:0x55788e):rand()>.72?0xd564bd:rand()>.34?0x4688bc:0xdab582});}}
  if(rand()>.34)columns.push({x:x-side*(w/2+.025),y:gy+h*.52,z:z-d*.39,w:.055,h:h*.82,d:.08,color:rand()>.5?0x559ee7:0xbf52bd});
 }
 function boxes(items,material){if(!items.length)return;const batch=new T.InstancedMesh(new T.BoxGeometry(1,1,1),material,items.length),o=new T.Object3D();items.forEach((b,i)=>{o.position.set(b.x,b.y,b.z);o.scale.set(b.w,b.h,b.d);o.updateMatrix();batch.setMatrixAt(i,o.matrix);batch.setColorAt(i,new T.Color(b.color))});batch.instanceMatrix.needsUpdate=true;batch.instanceColor.needsUpdate=true;batch.computeBoundingSphere();city.add(batch)}
 boxes(buildings,mat(0xffffff,.7,.25));boxes(windows,new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}));boxes(caps.concat(columns),new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}));
 const ground=box(195,.3,M_END+110,mat(classic?mCourse.sky:mCourse.ground,.72,.23),0,-5.05,M_END/2);
 const grid=new T.GridHelper(365,73,0x213455,0x18233d);grid.position.set(0,-4.85,M_END/2);grid.material.transparent=true;grid.material.opacity=.38;scene.add(grid);
 // Segment meshes use the exact same curve and banked floor as physics.
 function deck(start,end,material,accent,steps=32){
  const cross=10,verts=[],index=[],skirt=[],si=[];
  const samples=[];
  for(let j=0;j<=steps;j++){const z=start+(end-start)*j/steps-(j===steps&&end<(classic?M_ENTRY:M_END)?.0001:0),w=mWidth(z),xc=mCenter(z);samples.push(z);
   for(let i=0;i<=cross;i++){const x=xc+(i/cross*2-1)*w;verts.push(x,mFloor(x,z),z)}
  }
  for(let j=0;j<steps;j++)for(let i=0;i<cross;i++){const a=j*(cross+1)+i,b=a+cross+1;index.push(a,b,a+1,a+1,b,b+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(index);g.computeVertexNormals();mesh(g,material);
  for(const side of [-1,1]){
   const points=[],led=[],inner=[],edge=[],base=skirt.length/3;
   for(const z of samples){const x=mCenter(z)+side*mWidth(z),y=mFloor(x,z);skirt.push(x,y,z,x,y-.46,z);
    points.push(new T.Vector3(x,y+.37,z));led.push(new T.Vector3(x-side*.025,y+.48,z));edge.push(new T.Vector3(x,y-.39,z));
    const xi=x-side*.31;inner.push(new T.Vector3(xi,mFloor(xi,z)+.026,z));
   }
   for(let j=0;j<steps;j++){const a=base+j*2;si.push(a,a+1,a+2,a+1,a+3,a+2)}
   tube(points,.16,rail,steps*2);tube(led,.055,side<0?accent:pink,steps*2);tube(edge,.075,sideSteel,steps*2);tube(inner,.026,accent,steps*2);
  }
  const sg=new T.BufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute(skirt,3));sg.setIndex(si);sg.computeVertexNormals();mesh(sg,sideSteel);
 }
 for(let k=0;k<(classic?M_UPPER:16);k++){
  const start=k*M_LEN,end=(k+1)*M_LEN;deck(start,end,deckMats[k%3],accentMats[k]);
  const z=start+8.7,h=mBase(z);
  for(const side of [-1,1]){const x=mCenter(z)+side*(mWidth(z)-1.1);box(.85,h+4.7,.85,black,x,(h-4.7)/2,z);box(.085,h+4,.105,accentMats[k],x+side*.45,(h-4.8)/2,z+.12)}
  // Track seam plates and thin illuminated dashes provide visible motion cues.
  for(let z=start+1.7;z<end-.6;z+=2.9){for(const side of [-1,1]){const x=mCenter(z)+side*(mWidth(z)-.81);const dash=box(.085,.027,.83,accentMats[k],x,mFloor(x,z)+.023,z);dash.rotation.y=Math.atan((mCenter(z+.07)-mCenter(z-.07))/.14)}
   if(k!==2&&k!==5){const x=mCenter(z);box(.07,.022,.92,metro?white:steel,x,mFloor(x,z)+.021,z)}
   if(beach){for(let j=-4;j<=4;j++){const zz=z+j*.31;if(zz<=start||zz>=end)continue;const xx=mCenter(zz);box(mWidth(zz)*1.96,.027,.027,steel,xx,mFloor(xx,zz)+.018,zz)}}
   if(snow){const xx=mCenter(z);for(const side of [-1,1])box(.09,.024,1.4,white,xx+side*2,mFloor(xx+side*2,z)+.018,z)}
  }
 }
 // High-visibility checkered start, portal gates, terminal gantry.
 function checker(z0,width,cells){for(let i=0;i<cells;i++)for(let j=0;j<2;j++){const z=z0+j*.55,x=mCenter(z)+(i-(cells-1)/2)*width/cells;box(width/cells,.028,.55,(i+j)%2?black:white,x,mFloor(x,z)+.025,z)}}
 checker(.85,10,10);checker(M_END-.86,8.8,10);
 const gates=[];
 function gate(z,label,accent){
  const group=new T.Group();scene.add(group);gates.push(group);const xc=mCenter(z),base=mBase(z),w=mWidth(z),height=3.9;
  for(const side of [-1,1]){box(.47,height,.76,steel,xc+side*(w+.14),base+height/2,z,group);box(.12,height-.35,.8,accent,xc+side*(w-.05),base+height/2,z,group);box(.82,.18,1.05,black,xc+side*(w+.14),base+.09,z,group)}
  box(w*2+.75,.48,.72,steel,xc,base+height,z,group);box(w*2+.5,.065,.74,accent,xc,base+height-.245,z,group);
  const cv=document.createElement('canvas');cv.width=512;cv.height=100;const ctx=cv.getContext('2d');ctx.fillStyle='#11172b';ctx.fillRect(0,0,512,100);ctx.strokeStyle=mCourse.color;ctx.lineWidth=5;ctx.strokeRect(5,5,502,90);ctx.fillStyle='#eaffff';ctx.font='italic 900 60px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,256,52);
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const m=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,toneMapped:false});mesh(new T.PlaneGeometry(4.85,.95),m,xc,base+height+.04,z-.376,group);const back=mesh(new T.PlaneGeometry(4.85,.95),m,xc,base+height+.04,z+.376,group);back.rotation.y=Math.PI;
 }
 gate(.45,'START',cyan);for(const [z,label] of mCourseSigns())gate(z,label,accentMats[mStage(z)]);gate(M_END+.12,'FINISH',cyan);
 const bowlObjects=[],bowlMat=mat(mCourseId==='classic'?0x352d59:mCourse.deck[1],.23,.52);
 if(classic){const profile=Array.from({length:23},(_,i)=>{const r=.92+(M_BOWL_R-.92)*i/22;return new T.Vector2(r,mBowlY(r)-M_RIM_Y)});
 bowlObjects.push(mesh(new T.LatheGeometry(profile,80),bowlMat,M_BOWL_X,M_RIM_Y,M_BOWL_Z));
 for(const [i,r] of [M_BOWL_R,9.35,8.15,6.8,5.4,4.05,2.7,1.04].entries()){
  const m=i===0?cyan:i===7?pink:i%2?violet:pink,n=mesh(new T.TorusGeometry(r,i===0?.135:i===7?.085:.035,6,80),m,M_BOWL_X,mBowlY(r)+.052,M_BOWL_Z);n.rotation.x=Math.PI/2;bowlObjects.push(n)
 }
 const rimWall=mesh(new T.CylinderGeometry(M_BOWL_R+.08,M_BOWL_R+.08,.65,64,1,true),mat(0x8d6abf,.25,.15,{transparent:true,opacity:classic?.24:.42,depthWrite:false}),M_BOWL_X,M_RIM_Y+.27,M_BOWL_Z);bowlObjects.push(rimWall);
 const bowlOuter=mesh(new T.TorusGeometry(M_BOWL_R,.29,8,80),steel,M_BOWL_X,M_RIM_Y-.18,M_BOWL_Z);bowlOuter.rotation.x=Math.PI/2;bowlObjects.push(bowlOuter);
 deck(M_LOWER,M_END,deckMats[0],cyan,48);
 for(const z of [M_LOWER+4,M_LOWER+14,M_LOWER+24])for(const side of [-1,1]){const h=mBase(z),x=mCenter(z)+side*3.9;box(.64,h+4.7,.67,black,x,(h-4.7)/2,z)}
 // Three colored luck lanes (the lane geometry still follows mLuckX).
 const luckMats=mLuckLanes.map(l=>mat(l.color,.39,.42,{emissive:l.color,emissiveIntensity:.11}));
 const luckGlow=mLuckLanes.map(l=>glow(l.color));
 for(let lane=0;lane<3;lane++){
  const verts=[],idx=[],steps=42;
  for(let j=0;j<=steps;j++){const z=M_LUCK+2+(M_LUCK_OUT-M_LUCK-2)*j/steps,xc=mLuckX(lane,z);for(const side of [-1,1])verts.push(xc+side*1.08,mFloor(xc,z)+.035,z)}
  for(let j=0;j<steps;j++){const a=j*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals();mesh(geo,luckMats[lane]);
  for(const side of [-1,1]){const pts=[];for(let j=0;j<=steps;j++){const z=M_LUCK+2+(M_LUCK_OUT-M_LUCK-2)*j/steps,xc=mLuckX(lane,z)+side*1.09;pts.push(new T.Vector3(xc,mFloor(xc,z)+.12,z))}tube(pts,.049,luckGlow[lane],42)}
  for(const z of [M_LUCK+2.3,M_LUCK+5.8,M_LUCK+9.3,M_LUCK_OUT-.7]){const xc=mLuckX(lane,z);box(1.65,.035,.19,black,xc,mFloor(xc,z)+.075,z)}
 }
 for(let i=0;i<4;i++){const z=M_LUCK-1.5+i*.4;box(8.5,.035,.22,violet,mCenter(z),mFloor(mCenter(z),z)+.045,z)}
 }
 // Physical bumpers have illuminated rims and reflective metallic sides.
 for(const p of mPegs){const h=p.kind==='divider'?1.15:1.0,y=mFloor(p.x,p.z),m=p.kind==='divider'?violet:p.kind==='chicane'?accentMats[13]:amber;
  if(!classic){
   if(p.kind==='cone'){box(p.r*1.7,.13,p.r*1.7,black,p.x,y+.07,p.z);mesh(new T.ConeGeometry(p.r,1.55,20),mat(0xf16a23,.5,.03),p.x,y+.82,p.z);mesh(new T.CylinderGeometry(p.r*.37,p.r*.57,.23,20),mat(0xfff8ed),p.x,y+.76,p.z)}
   else if(p.kind==='ice'){const a=mesh(new T.OctahedronGeometry(p.r,0),mat(0xa4e0ff,.13,.35),p.x,y+.78,p.z);a.scale.y=1.62;a.rotation.y=p.z}
   else if(p.kind==='snowbank'){const a=mesh(new T.SphereGeometry(p.r,14,10),mat(0xf4fbff,.74,.02),p.x,y+.38,p.z);a.scale.y=.76}
   else if(p.kind==='buoy'){mesh(new T.CylinderGeometry(p.r*.78,p.r,.68,18),mat(0xf4593d),p.x,y+.34,p.z);mesh(new T.SphereGeometry(p.r*.78,18,12),mat(0xfff6e3),p.x,y+.66,p.z);mesh(new T.CylinderGeometry(.13,.15,.45,12),mat(0xf4593d),p.x,y+1.32,p.z)}
   else {const a=mesh(new T.SphereGeometry(p.r,12,8),mat(0xf4d2a5,.68,.08),p.x,y+.4,p.z);a.scale.set(1,.62,.82);a.rotation.y=p.z;for(let j=-2;j<=2;j++){const l=box(.045,.045,p.r*1.33,mat(0xc48d66),p.x+j*p.r*.24,y+.77,p.z);l.rotation.y=j*.23}}
   continue
  }
  mesh(new T.CylinderGeometry(p.r,p.r*.96,h,20),pegBody,p.x,y+h*.5,p.z);
  mesh(new T.CylinderGeometry(p.r*.9,p.r*.94,.09,20),steel,p.x,y+h,p.z);
  for(const height of [.18,h-.035]){const ring=mesh(new T.TorusGeometry(p.r*.98,.055,6,20),m,p.x,y+height,p.z);ring.rotation.x=Math.PI/2}
 }
 // The moving bumpers slide along illuminated rails. Collision positions
 // are evaluated from the same clock and pose function in both viewers.
 const sliders=mSliders.map(o=>{
  const group=new T.Group(),x=mCenter(o.z),y=mFloor(x,o.z);scene.add(group);
  box(o.amp*2+o.r*2,.10,.42,steel,x,y+.055,o.z);
  for(const dz of [-.17,.17])box(o.amp*2+o.r*2,.035,.045,accentMats[12],x,y+.12,o.z+dz);
  mesh(new T.CylinderGeometry(o.r,o.r*.91,1.28,24),pegBody,0,.64,0,group);
  mesh(new T.CylinderGeometry(o.r*.9,o.r*.91,.14,24),steel,0,1.28,0,group);
  for(const yy of [.22,.78,1.31]){const ring=mesh(new T.TorusGeometry(o.r*.94,.065,6,24),accentMats[12],0,yy,0,group);ring.rotation.x=Math.PI/2}
  group.position.set(x,y,o.z);return {o,group}
 });
 const bars=mBars.map(b=>{const obj=new T.Group();scene.add(obj);obj.position.set(mCenter(b.z),mBase(b.z)+.55,b.z);
  box(2*b.len,.45,.48,steel,0,0,0,obj);box(2*b.len,.09,.49,pink,0,.21,0,obj);
  for(const side of [-1,1])mesh(new T.SphereGeometry(.26,14,10),amber,side*b.len,0,0,obj);
  return {b,obj}
 });
 // Boost arrows align to the direction of travel.
 if(mCourseId==='classic')for(let z=110;z<126;z+=2.15){const x=mCenter(z),y=mFloor(x,z)+.034;for(const side of [-1,1]){const bar=box(.13,.032,2.1,accentMats[6],x+side*.63,y,z);bar.rotation.y=side*.72}}
 if(mCourseId==='classic')for(const [z,off,m] of [[170,2.1,violet],[177,-1.7,cyan]]){const x=mCenter(z)+off,y=mFloor(x,z)+1.25;mesh(new T.TorusGeometry(1.3,.19,10,44),steel,x,y,z);mesh(new T.TorusGeometry(1.32,.08,8,44),m,x,y,z-.1);mesh(new T.TorusGeometry(1.12,.035,6,44),m,x,y,z-.12)}
 // Course-specific mechanical obstacles. Their animated poses are identical to the host collision geometry.
 const gateGold=glow(0xffd26b),gateRed=glow(0xff536a),coilGlow=glow(mCourse.color),hotMetal=mat(0x653c31,.31,.63),hazardGroups=[];
 const worldRing=(xc,z,rx,rz,dy,m,parent=scene)=>{const pts=[];for(let i=0;i<=36;i++){const a=i*Math.PI*2/36,zz=z+Math.sin(a)*rz,xx=xc+Math.cos(a)*rx;pts.push(new T.Vector3(xx,mFloor(xx,zz)+dy,zz))}return tube(pts,.045,m,54,parent)};
 const pulseGates=mCourseHazards.gates.map(g=>{
  const x=mCenter(g.z)+g.offset,base=mFloor(x,g.z),obj=new T.Group();scene.add(obj);
  for(const side of [-1,1]){const xx=x+side*(g.len+.14),y=mFloor(xx,g.z);box(.32,2.8,.44,steel,xx,y+1.34,g.z);box(.07,2.54,.46,gateGold,xx,y+1.34,g.z-.02);box(.72,.1,.85,black,xx,y+.07,g.z)}
  box(g.len*2,.42,.52,steel,0,0,0,obj);const beam=box(g.len*2,.11,.55,gateRed,0,-.14,0,obj);
  for(const side of [-1,1])box(.3,.49,.56,gateGold,side*(g.len-.15),0,0,obj);
  obj.position.set(x,base+.35,g.z);hazardGroups.push({obj,z:g.z});return {g,obj,beam}
 });
 const pistons=mCourseHazards.pistons.map(g=>{
  const x=mCenter(g.z)+g.offset,y=mFloor(x,g.z),obj=new T.Group();scene.add(obj);
  mesh(new T.CylinderGeometry(g.r*1.18,g.r*1.2,.12,24),black,x,y+.06,g.z);worldRing(x,g.z,g.r*1.1,g.r*1.1,.075,gateGold);
  const body=mesh(new T.CylinderGeometry(g.r*.77,g.r*.82,1,20),rail,0,.5,0,obj),head=mesh(new T.CylinderGeometry(g.r,g.r*.98,.17,24),hotMetal,0,1,0,obj),ring=mesh(new T.TorusGeometry(g.r*.93,.063,6,24),gateRed,0,1.09,0,obj);ring.rotation.x=Math.PI/2;
  obj.position.set(x,y,g.z);hazardGroups.push({obj,z:g.z});return {g,obj,body,head,ring}
 });
 const drones=mCourseHazards.orbits.map(g=>{
  const x=mCenter(g.z);worldRing(x,g.z,g.amp,g.depth,.06,coilGlow);
  const obj=new T.Group();scene.add(obj);mesh(new T.SphereGeometry(g.r,24,16),mat(beach?0xfff7e5:0xf4faff,.32,.06),0,g.r,0,obj);if(beach){for(let i=0;i<6;i++){const stripe=mesh(new T.SphereGeometry(g.r*1.01,7,16,i*Math.PI/3+.08,.45),mat([0xe84537,0x30a5d4,0xf7c54c][i%3],.36,.05),0,g.r,0,obj)}}
  const ring=mesh(new T.TorusGeometry(g.r*1.006,.026,8,28),coilGlow,0,g.r,0,obj);ring.rotation.x=Math.PI/2;
  hazardGroups.push({obj,z:g.z});return {g,obj,ring}
 });
 const fields=mCourseHazards.fields.map(f=>{
  const q=mFieldPose(f,0),col=mFieldTint(f),m=new T.MeshBasicMaterial({color:col,transparent:true,opacity:classic?.24:.42,depthWrite:false,side:T.DoubleSide,toneMapped:false}),bright=glow(col),obj=new T.Group();scene.add(obj);
  if(f.len){
   const verts=[],idx=[],n=12;
   for(let i=0;i<=n;i++){const z=f.z-f.len/2+i*f.len/n,xc=mCenter(z)+f.offset;for(const side of [-1,1]){const x=xc+side*f.r;verts.push(x,mFloor(x,z)+.032,z)}}
   for(let i=0;i<n;i++){const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(idx);mesh(geo,m,0,0,0,obj);
   for(const side of [-1,1]){const pts=[];for(let i=0;i<=n;i++){const z=f.z-f.len/2+i*f.len/n,x=mCenter(z)+f.offset+side*f.r;pts.push(new T.Vector3(x,mFloor(x,z)+.07,z))}tube(pts,.048,bright,n*2,obj)}
   const angle=0,ux=Math.sin(angle),uz=Math.cos(angle);
   if(['speed','ice','spring','ski','hump'].includes(f.kind))for(let z=f.z-f.len/2+1;z<f.z+f.len/2-.6;z+=2.25){const x=mCenter(z)+f.offset,tip=[x+ux*.7,z+uz*.7];for(const sign of [-1,1]){const ex=x-ux*.63+sign*uz*.53,ez=z-uz*.63-sign*ux*.53;tube([new T.Vector3(ex,mFloor(ex,ez)+.06,ez),new T.Vector3(tip[0],mFloor(...tip)+.06,tip[1])],.065,bright,8,obj)}}
  }else{
   const verts=[q.x,mFloor(q.x,q.z)+.04,q.z],idx=[];
   for(let i=0;i<=36;i++){const a=i*Math.PI*2/36,z=q.z+Math.sin(a)*f.r,x=q.x+Math.cos(a)*f.r;verts.push(x,mFloor(x,z)+.04,z);if(i<36)idx.push(0,i+1,i+2)}
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(idx);mesh(geo,m,0,0,0,obj);
   for(const scale of [1,.65,.32])worldRing(q.x,q.z,f.r*scale,f.r*scale,.075,bright,obj);
   if(f.kind==='spring'){for(let i=-1;i<=1;i++){const z=q.z+i*.75,x=q.x,y=mFloor(x,z)+.08;const a=box(.13,.055,1.32,bright,x-.37,y,z,obj),b=box(.13,.055,1.32,bright,x+.37,y,z,obj);a.rotation.y=.76;b.rotation.y=-.76}}
   if(f.kind==='magnet'){for(const side of [-1,1]){const z=q.z,x=q.x+side*f.r*.88,y=mFloor(x,z);mesh(new T.CylinderGeometry(.34,.46,.4,16),steel,x,y+.2,z,obj);const ring=mesh(new T.TorusGeometry(.34,.05,6,16),bright,x,y+.42,z,obj);ring.rotation.x=Math.PI/2}}
  }hazardGroups.push({obj,z:f.z});return {f,obj,m}
 });
 // Physical waves and moving road vehicles, driven by the host pose.
 const waves=mCourseHazards.waves.map(g=>{const obj=new T.Group();scene.add(obj);const water=mat(0x40c8d9,.22,.03,{transparent:true,opacity:.66,depthWrite:false}),foam=mat(0xf3ffff,.5,0);const crest=mesh(new T.SphereGeometry(1,28,9),water,0,.13,0,obj);crest.scale.set(1,.43,1.2);const line=mesh(new T.SphereGeometry(1,28,9),foam,0,.44,.15,obj);line.scale.set(1,.13,.25);hazardGroups.push({obj,z:g.z});return {g,obj}});
 const cars=mCourseHazards.traffic.map(g=>{const obj=new T.Group();scene.add(obj);const m=mat([0xdf4e45,0x38a9d6,0xf2b83f,0xf3f5f0][g.i%4],.26,.3),glass=mat(0x23495e,.15,.35);box(2*(g.len+g.r),.60,g.r*2,m,0,.52,0,obj);box(g.len*1.45,.55,g.r*1.68,glass,0,1.06,0,obj);box(g.len*1.24,.10,g.r*1.6,m,0,1.36,0,obj);for(const sx of [-1,1])for(const sz of [-1,1]){const wheel=mesh(new T.CylinderGeometry(.28,.28,.15,14),black,sx*g.len*.74,.27,sz*g.r,obj);wheel.rotation.x=Math.PI/2;box(.06,.17,.25,sx>0?white:gateRed,sx*(g.len+g.r),.59,sz*g.r*.65,obj)}hazardGroups.push({obj,z:g.z});return {g,obj}});
 // Terrain follows the grade so the course is embedded in a recognizable landscape.
 if(!classic){
  const groundMats=beach?[mat(0x45becb,.47,.05),mat(0xe9ce96,.83,0)]:snow?[mat(0xf2f8fc,.84,0),mat(0xe0edf5,.89,0)]:[mat(0xb9c4c7,.85,0),mat(0xb9c4c7,.85,0)];
  for(const side of [-1,1])for(let a=0;a<M_END;a+=18){const verts=[],idx=[];for(let j=0;j<=9;j++){const z=a+j*2,near=mCenter(z)+side*(mWidth(z)+.28),far=mCenter(z)+side*37,y=mBase(z)-(beach&&side<0?1.35:.55);verts.push(near,y,z,far,y-(metro?1:beach?.6:3),z);if(j<9){const i=j*2;idx.push(i,i+2,i+1,i+1,i+2,i+3)}}const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));geo.setIndex(idx);geo.computeVertexNormals();mesh(geo,groundMats[side<0?0:1]);}
  const trunk=mat(beach?0x98613c:0x67564b,.83,0),leaf=mat(beach?0x27864d:0x285e50,.8,0),snowCap=mat(0xf7fcff,.87,0),sand=mat(0xe9ce96,.85,0);
  for(let z=5;z<M_END;z+=beach?10:snow?9:14)for(const side of [-1,1]){if(beach&&side<0){const x=mCenter(z)-mWidth(z)-5,y=mBase(z)-1.24;for(let j=0;j<3;j++){const a=box(.055,.025,3.2,snowCap,x-j*2.9,y-.035,z+j*.6);a.rotation.y=.13}continue}const x=mCenter(z)+side*(mWidth(z)+3.5+rand()*5),y=mBase(z)-.6,h=(beach?4.0:snow?4.8:3.1)+rand()*2;
   if(beach){const t=mesh(new T.CylinderGeometry(.15,.24,h,9),trunk,x,y+h/2,z);t.rotation.z=.08;for(let j=0;j<7;j++){const a=j*Math.PI*2/7,frond=mesh(new T.SphereGeometry(1,10,6),leaf,x+Math.cos(a)*1.17,y+h-.13,z+Math.sin(a)*1.17);frond.scale.set(1.95,.15,.47);frond.rotation.y=-a;frond.rotation.z=-.17}if(z%3<1){const xx=x+2;mesh(new T.CylinderGeometry(.055,.055,2.4,8),trunk,xx,y+1.2,z+1.5);mesh(new T.ConeGeometry(1.8,.65,16),mat(0xed7660,.63,0),xx,y+2.48,z+1.5)}}
   else if(snow){mesh(new T.CylinderGeometry(.16,.24,h*.75,9),trunk,x,y+h*.37,z);for(let j=0;j<3;j++){const r=(1.3-j*.32)*(h/5),yy=y+h*(.39+j*.22);mesh(new T.ConeGeometry(r,h*.49,11),leaf,x,yy,z);mesh(new T.ConeGeometry(r*.83,h*.37,11),snowCap,x,yy+h*.12,z)}if(z%4<1){const a=mesh(new T.ConeGeometry(9+rand()*5,18+rand()*15,6),snowCap,x+side*22,y+3,z+3);a.rotation.y=rand()*3}}
   else{mesh(new T.CylinderGeometry(.17,.24,h*.85,10),trunk,x,y+h*.42,z);mesh(new T.SphereGeometry(1.45,12,9),leaf,x,y+h*.84,z);const xx=mCenter(z)+side*(mWidth(z)+1.45);mesh(new T.CylinderGeometry(.08,.11,3.8,8),steel,xx,y+1.9,z);box(.75,.14,.5,white,xx-side*.28,y+3.75,z)}
  }
  if(metro)for(const g of mCourseHazards.traffic){for(let k=-4;k<=4;k++){const xx=mCenter(g.z)+k*1.1;box(.66,.035,2.3,white,xx,mFloor(xx,g.z)+.027,g.z)}}
 }
 const excluded=new Set([ground,...bowlObjects]);const chunks=marbleMergeStatic(T,scene,excluded);
 // A lightweight mip-map bloom pass rather than a chain of expensive full-screen effects.
 const targetRT=new T.WebGLRenderTarget(2,2,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,depthBuffer:true});
 const post=new T.Scene(),screenCam=new T.Camera();
 const postMat=new T.ShaderMaterial({uniforms:{image:{value:targetRT.texture},strength:{value:.69}},depthTest:false,depthWrite:false,vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:`
 varying vec2 vUv;uniform sampler2D image;uniform float strength;
 vec3 bright(float l){return max(texture2D(image,vUv,l).rgb-vec3(.19),vec3(0.));}
 void main(){vec2 p=vUv-.5;vec3 c=texture2D(image,vUv).rgb;
 c+=strength*(.35*bright(2.)+.42*bright(3.5)+.31*bright(5.));
 c=c/(1.+c*.12);c*=1.04-.36*dot(p,p);gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`});
 post.add(new T.Mesh(new T.PlaneGeometry(2,2),postMat));
 const sphere=new T.SphereGeometry(M_R,24,16),stripeGeo=new T.TorusGeometry(M_R*.963,.025,6,32),shadowGeo=new T.PlaneGeometry(M_R*3.25,M_R*3.25);
 const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=64;const sctx=shadowCanvas.getContext('2d'),grad=sctx.createRadialGradient(32,32,1,32,32,32);grad.addColorStop(0,'rgba(1,4,15,.8)');grad.addColorStop(.46,'rgba(1,4,15,.53)');grad.addColorStop(1,'rgba(1,4,15,0)');sctx.fillStyle=grad;sctx.fillRect(0,0,64,64);const shadowTex=new T.CanvasTexture(shadowCanvas);
 const shadowMat=new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 const balls=new Map(),ownRing=mesh(new T.TorusGeometry(M_R*1.75,.034,6,36),white);ownRing.rotation.x=Math.PI/2;ownRing.visible=false;
 const TAIL=16;
 function createTrail(color){
  const geo=new T.BufferGeometry(),vertices=new Float32Array(TAIL*6),alpha=new Float32Array(TAIL*2),across=new Float32Array(TAIL*2),indices=[];
  for(let i=0;i<TAIL;i++){across[i*2]=-1;across[i*2+1]=1;if(i<TAIL-1)indices.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)}
  geo.setAttribute('position',new T.BufferAttribute(vertices,3).setUsage(T.DynamicDrawUsage));geo.setAttribute('fade',new T.BufferAttribute(alpha,1).setUsage(T.DynamicDrawUsage));geo.setAttribute('across',new T.BufferAttribute(across,1));geo.setIndex(indices);geo.setDrawRange(0,0);
  const material=new T.ShaderMaterial({uniforms:{tint:{value:new T.Color(color)}},transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,
   vertexShader:'attribute float fade;attribute float across;varying float f;varying float s;void main(){f=fade;s=across;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform vec3 tint;varying float f;varying float s;void main(){float a=pow(max(0.,1.-abs(s)),.85)*f;gl_FragColor=vec4(tint, a*.81);
   #include <colorspace_fragment>
   }`});
  const trail=mesh(geo,material);trail.frustumCulled=false;trail.visible=false;return {trail,history:[],last:0,geo,vertices,alpha}
 }
 function addBall(p){
  const color=marbleColors[p.color][0],body=new T.MeshPhysicalMaterial({color,metalness:.48,roughness:.17,clearcoat:1,clearcoatRoughness:.13,emissive:color,emissiveIntensity:.075,envMapIntensity:1.18});
  const ball=mesh(sphere,body,p.x,p.y,p.z);
  const stripeMat=glow(new T.Color(color).lerp(new T.Color(0xffffff),.72));
  const stripe=new T.Mesh(stripeGeo,stripeMat);stripe.rotation.x=Math.PI/2;ball.add(stripe);
  const stripe2=new T.Mesh(stripeGeo,stripeMat);stripe2.rotation.y=Math.PI/2;stripe2.scale.setScalar(.996);ball.add(stripe2);
  const shadow=mesh(shadowGeo,shadowMat,p.x,mFloor(p.x,p.z)+.026,p.z);shadow.rotation.x=-Math.PI/2;
  const obj={ball,shadow,trace:createTrail(color),speed:0,phase:p.funnel,rank:p.rank};balls.set(p.id,obj);return obj
 }
 function updateTrail(obj,pos,now,cut,enabled){
  const tr=obj.trace,a=tr.history;if(cut||!enabled){a.length=0;tr.last=0;tr.trail.visible=false;return}
  if(!a.length||now-tr.last>=32){a.unshift({x:pos.x,y:pos.y,z:pos.z,at:now});tr.last=now;if(a.length>=TAIL)a.pop()}
  while(a.length&&now-a.at(-1).at>460)a.pop();
  const pts=[{x:pos.x,y:pos.y,z:pos.z,at:now},...a],n=Math.min(pts.length,TAIL);if(n<3||obj.speed<.7){tr.trail.visible=false;return}
  for(let i=0;i<n;i++){const p=pts[i],a=pts[Math.max(0,i-1)],b=pts[Math.min(n-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),sx=d>.0001?-dz/d:1,sz=d>.0001?dx/d:0,fade=Math.max(0,1-(now-p.at)/460),w=.025+.24*fade;
   for(let j=0;j<2;j++){const k=(i*2+j)*3,sign=j?1:-1;tr.vertices[k]=p.x+sx*w*sign;tr.vertices[k+1]=p.y;tr.vertices[k+2]=p.z+sz*w*sign;tr.alpha[i*2+j]=fade*.62}
  }tr.geo.attributes.position.needsUpdate=true;tr.geo.attributes.fade.needsUpdate=true;tr.geo.setDrawRange(0,(n-1)*6);tr.trail.visible=true;
 }
 const c={renderer,scene,camera,bars,balls,key,chunks,bowlObjects,mobile,level:0,perfAt:0,lastRAF:0,ema:0,resize:true,width:0,height:0,ratio:0,target:new T.Vector3(),cameraPos:new T.Vector3(),lastFrame:0,focusId:null,desired:new T.Vector3(),look:new T.Vector3(),visual:new T.Vector3(),rollAxis:new T.Vector3(),lastInfo:0,lastHUD:0,post,targetRT,envTarget,shadowTex,disposeEffects(){targetRT.dispose();envTarget?.dispose();shadowTex.dispose();post.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});for(const g of gates)g.traverse(o=>o.material?.map?.dispose())}};
 // The same wheel, drag and camera modes remain available; pinch adjusts zoom on touchscreens.
 const fingers=new Map();let pinch=null;
 const distance=()=>{const a=[...fingers.values()];return a.length===2?Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y):null};
 renderer.domElement.addEventListener('pointerdown',e=>{fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});pinch=distance();try{renderer.domElement.setPointerCapture(e.pointerId)}catch(_){}});
 renderer.domElement.addEventListener('pointermove',e=>{const old=fingers.get(e.pointerId);if(!old)return;fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});const d=distance();if(d!==null&&pinch>0)v.zoom=M_clamp(v.zoom*pinch/Math.max(1,d),.5,2.5);else if(fingers.size===1)v.angle+=(e.clientX-old.x)*.008;pinch=d});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])renderer.domElement.addEventListener(event,e=>{fingers.delete(e.pointerId);pinch=distance()});
 renderer.domElement.addEventListener('wheel',e=>{e.preventDefault();v.zoom=M_clamp(v.zoom*(e.deltaY>0?1.09:.92),.5,2.5)},{passive:false});
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();if(v.ctx===c){marbleDispose();v.key=key;v.failed=true;marbleMount()}});
 renderer.setAnimationLoop(()=>{
  if(v.ctx!==c||v.mode==='map'||!renderer.domElement.isConnected||document.hidden)return;
  const x=state?.extra;if(state?.game!=='horse'||!x?.lanes)return;
  try{
   const now=performance.now(),rafGap=c.lastRAF?now-c.lastRAF:16.7;c.lastRAF=now;
   if(rafGap<300)c.ema=c.ema?c.ema*.94+rafGap*.06:rafGap;
   if(!c.perfAt)c.perfAt=now;if(v.quality==='auto'&&now-c.perfAt>2300){if(c.ema>(c.level===0?23:33)&&c.level<2){c.level++;c.resize=true}c.perfAt=now}
   const q=marbleNeonQuality(v.quality,mobile,c.level),period=1000/q.fps;if(c.lastFrame&&now-c.lastFrame<period-3)return;
   const dt=Math.min(.14,Math.max(.001,(now-(c.lastFrame||now-16.7))/1000));c.lastFrame=now;
   const el=renderer.domElement.parentElement;
   if(c.resize||!c.width||now-c.lastInfo>500){
    const w=Math.max(1,el.clientWidth),h=Math.max(1,el.clientHeight);
    if(c.resize||w!==c.width||h!==c.height||c.ratio!==q.ratio){c.width=w;c.height=h;c.ratio=q.ratio;renderer.setPixelRatio(q.ratio);renderer.setSize(w,h,false);targetRT.setSize(Math.max(2,Math.floor(w*q.ratio)),Math.max(2,Math.floor(h*q.ratio)));camera.aspect=w/h;camera.fov=camera.aspect<.85?56:49;camera.updateProjectionMatrix();c.resize=false}
    c.lastInfo=now;const status=$('marbleViewStatus');if(status)status.textContent='3D LIVE · '+(v.quality==='auto'?(c.level===0?'자동':c.level===1?'절약':'부드럽게'):v.quality==='fast'?'부드럽게':'고화질')+' · '+Math.min(q.fps,Math.round(1000/(c.ema||16.7)))+' FPS';
   }
   const frame=mFrame(v.samples,now,mode==='guest'?145:112);if(!frame)return;const {a,b,t,time}=frame;
   for(let i=0;i<b.lanes.length;i++){
    const p=b.lanes[i];if(p.color===null)continue;const obj=balls.get(p.id)||addBall(p),pos=mVisualPosition(a.lanes[i],p,t,c.visual,frame,i);
    const visualRank=t<.5?a.lanes[i]?.rank:p.rank;if(visualRank){pos.x=mCenter(M_END)+(visualRank-(b.lanes.length+1)/2)*.76;pos.z=M_END-.35;pos.y=mFloor(pos.x,pos.z)+M_R}
    const dx=pos.x-obj.ball.position.x,dy=pos.y-obj.ball.position.y,dz=pos.z-obj.ball.position.z,dist=Math.hypot(dx,dy,dz),groundDist=Math.hypot(dx,dz),cut=dist>3.4||obj.rank!==visualRank;
    obj.speed=cut?0:obj.speed+(dist/dt-obj.speed)*(1-Math.exp(-dt*10));
    obj.ball.position.copy(pos);if(!cut&&groundDist>.0001){c.rollAxis.set(dz,0,-dx).normalize();obj.ball.rotateOnWorldAxis(c.rollAxis,groundDist/M_R)}
    obj.rank=visualRank;const phase=(t<.5?a.lanes[i]:p)?.funnel??p.funnel;
    obj.shadow.visible=phase!==2;const floorY=phase===1?mBowlY(Math.hypot(pos.x-M_BOWL_X,pos.z-M_BOWL_Z)):mFloor(pos.x,pos.z);
    obj.shadow.position.set(pos.x,floorY+.027,pos.z);obj.shadow.scale.setScalar(phase===2?0:Math.max(.55,1-Math.max(0,pos.y-floorY-M_R)*.12));
    updateTrail(obj,pos,now,cut||!!visualRank,x.stage==='race'&&q.trails);obj.phase=phase;
   }
   for(const {o,group} of sliders){const p=mSliderPose(o,time);group.position.x=p.x;group.position.y=mFloor(p.x,p.z)}
   for(const {b,obj} of bars){const p=mBarPose(b,time);obj.position.x=p.x;obj.rotation.y=-p.a}
   for(const {g,obj,beam} of pulseGates){const p=mGatePose(g,time);obj.position.set(p.x,mFloor(p.x,p.z)+p.lift,p.z);beam.material=p.lift<.95?gateRed:gateGold}
   for(const {g,obj,body,head,ring} of pistons){const p=mPistonPose(g,time);body.scale.y=Math.max(.06,p.height);body.position.y=p.height/2;head.position.y=p.height;ring.position.y=p.height+.09}
   for(const {g,obj,ring} of drones){const p=mOrbitPose(g,time);obj.position.set(p.x,mFloor(p.x,p.z),p.z);ring.rotation.z=time*2}
   for(const {g,obj} of waves){const p=mWavePose(g,time);obj.position.set(p.x,mBase(p.z)+.1,p.z);obj.scale.x=p.half;obj.scale.y=p.power}
   for(const {g,obj} of cars){const p=mTrafficPose(g,time);obj.position.set(p.x,mFloor(p.x,p.z),p.z);obj.rotation.y=p.vx<0?Math.PI:0}
   for(const {f,m} of fields){const p=mFieldPose(f,time);m.opacity=f.kind==='shock'?(p.active?.52:.095):f.kind==='magnet'?.18+.16*p.pulse:.22+.09*p.pulse}
   const sorted=marbleSorted(x),live=sorted.find(p=>p.rank===null)||sorted[0];let focus=v.mode==='mine'?x.lanes.find(p=>p.id===me)||live:live;
   if(v.mode==='auto'){const o=sorted.filter(p=>p.rank===null);focus=o.length?o[Math.floor(time/7)%Math.min(o.length,3)]:sorted[0]}
   if(!focus)return;const obj=balls.get(focus.id),pos=obj?.ball.position||focus,overview=v.mode==='overview';
   const visualPhase=obj?.phase??focus.funnel,allBelow=x.lanes.every(p=>p.rank!==null||p.funnel===3),zone=mCameraZone(visualPhase,pos.y,overview,allBelow);
   const plan=mCameraPlan(zone,pos,v.angle,v.zoom),target=c.look.set(...plan.target),desired=c.desired.set(...plan.eye);
   mBowlCutaway(c.bowlObjects,zone);
   if(!c.focusId||c.mode!==v.mode||c.zone!==zone){c.cameraPos.copy(desired);c.target.copy(target)}
   c.focusId=focus.id;c.mode=v.mode;c.zone=zone;
   const ease=1-Math.exp(-dt*8.3);c.cameraPos.lerp(desired,ease);c.target.lerp(target,ease);camera.position.copy(c.cameraPos);camera.lookAt(c.target);
   ownRing.visible=!overview&&focus.id===me&&obj&&obj.phase!==2&&focus.rank===null; if(ownRing.visible){ownRing.position.set(pos.x,obj.shadow.position.y+.014,pos.z)}
   const range=q.range*Math.max(1,v.zoom),low=Math.min(pos.z,c.target.z,c.cameraPos.z)-range,high=Math.max(pos.z,c.target.z,c.cameraPos.z)+range;
   for(const ch of chunks)ch.mesh.visible=overview||ch.end>=low&&ch.start<=high;
   for(const h of hazardGroups)h.obj.visible=overview||h.z>=low-8&&h.z<=high+8;
   city.visible=q.city;grid.visible=q.city&&classic;
   if(now-c.lastHUD>150){c.lastHUD=now;const label=$('marbleTracking');if(label){label.textContent=(overview?'전체 트랙':extraName(focus.id))+(focus.id===me&&!overview?' · MY':'');label.style.setProperty('--focus-color',marbleColors[focus.color][0])}const sp=$('marbleSpeed');if(sp)sp.textContent=overview?'':focus.rank?'FINISH':Math.round(M_clamp(obj?.speed||0,0,65)*3.6)+' km/h'}
   if(q.bloom&&classic){renderer.setRenderTarget(targetRT);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(post,screenCam)}else renderer.render(scene,camera);
  }catch(err){console.warn('Neon Marble viewer:',err);if(v.ctx===c){marbleDispose();v.key=key;v.failed=true;marbleMount()}}
 });
 return c;
}
