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
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.17;
 renderer.domElement.className='marble-webgl';renderer.domElement.setAttribute('aria-label','네온 구슬 레이스 3D');
 const scene=new T.Scene();scene.background=new T.Color(0x070919);scene.fog=new T.FogExp2(0x090b20,.0046);
 const camera=new T.PerspectiveCamera(49,1,.1,650);
 const mat=(color,roughness=.42,metalness=.22,extras={})=>new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide,...extras});
 const glow=color=>new T.MeshBasicMaterial({color,toneMapped:false});
 const mesh=(geo,m,x=0,y=0,z=0,parent=scene)=>{const o=new T.Mesh(geo,m);o.position.set(x,y,z);parent.add(o);return o};
 const box=(w,h,d,m,x,y,z,parent=scene)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,parent);
 const tube=(pts,r,m,segments=Math.max(8,pts.length*2),parent=scene)=>mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts),segments,r,6,false),m,0,0,0,parent);
 const accents=[0x42f5ed,0x52adff,0x9c80ff,0xff4cad,0xffac65,0x8d7dff,0x6affac,0x42d8ff,0x64b7ff,0xd57bff,0xff649c,0x44f5e3,0x53f8bc,0xfe8c50],accentMats=accents.map(glow);
 const cyan=glow(0x49f8f1),pink=glow(0xff429e),white=glow(0xdafaff),violet=glow(0xab7aff),amber=glow(0xffb45a);
 const steel=mat(0x16203b,.29,.68),sideSteel=mat(0x202b46,.43,.55),black=mat(0x0a0f22,.48,.42),rail=mat(0x3b4d70,.23,.72),pegBody=mat(0x253249,.25,.62);
 const deckMats=[mat(0x253450,.38,.53),mat(0x292840,.39,.55),mat(0x203746,.36,.52)];
 const hemi=new T.HemisphereLight(0xb5d9ff,0x352061,1.55);scene.add(hemi);
 const keyLight=new T.DirectionalLight(0xe6f8ff,2.6);keyLight.position.set(-36,66,-27);scene.add(keyLight);
 const rimLight=new T.DirectionalLight(0xc58bff,1.65);rimLight.position.set(30,28,60);scene.add(rimLight);
 const fill=new T.DirectionalLight(0x47edff,.75);fill.position.set(-22,12,65);scene.add(fill);
 // Low-resolution procedural studio reflections: bright softboxes, no external textures.
 let envTarget=null;
 try{
  const studio=new T.Scene();studio.background=new T.Color(0x17213c);
  const panel=(x,y,z,w,h,col)=>{const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:col,side:T.DoubleSide}));p.position.set(x,y,z);p.lookAt(0,0,0);studio.add(p)};
  panel(-6,5,1,7,3,0xe7faff);panel(5,2,-4,2,8,0x4adfff);panel(1,6,4,7,2,0xf0b1ff);panel(0,-5,1,8,3,0x29314c);
  const pmrem=new T.PMREMGenerator(renderer);envTarget=pmrem.fromScene(studio,.055,.1,40);scene.environment=envTarget.texture;pmrem.dispose();studio.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});
 }catch(_){}
 // Faint night-city skyline under the suspended course. Single instanced
 // batches provide dimensional scenery without hundreds of draw calls.
 const city=new T.Group();scene.add(city);
 let seed=193877;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const buildings=[],windows=[],caps=[],columns=[];
 for(const side of [-1,1])for(let row=0;row<2;row++)for(let z=-32;z<M_END+34;z+=12+rand()*8){
  const x=side*(28+row*27+rand()*11),w=5.2+rand()*6.2,d=5.5+rand()*7,h=4+rand()*(row?27:14);
  buildings.push({x,y:-4.8+h/2,z,w,h,d,color:[0x101b37,0x172541,0x1b203a,0x20253f][Math.floor(rand()*4)]});
  caps.push({x,y:-4.8+h+.035,z,w:w*.9,h:.11,d:d*.87,color:rand()>.73?0xb54a9a:0x327795});
  for(let j=1;j<h-1;j+=2.2){for(let k=0;k<3;k++){if(rand()>.58)continue;windows.push({x:x-side*(w/2+.012),y:-4.8+j,z:z+(k-1)*d*.26,w:.035,h:.67,d:d*.145,color:rand()>.72?0xd564bd:rand()>.34?0x4688bc:0xdab582});}}
  if(rand()>.34)columns.push({x:x-side*(w/2+.025),y:-4.8+h*.52,z:z-d*.39,w:.055,h:h*.82,d:.08,color:rand()>.5?0x559ee7:0xbf52bd});
 }
 function boxes(items,material){if(!items.length)return;const batch=new T.InstancedMesh(new T.BoxGeometry(1,1,1),material,items.length),o=new T.Object3D();items.forEach((b,i)=>{o.position.set(b.x,b.y,b.z);o.scale.set(b.w,b.h,b.d);o.updateMatrix();batch.setMatrixAt(i,o.matrix);batch.setColorAt(i,new T.Color(b.color))});batch.instanceMatrix.needsUpdate=true;batch.instanceColor.needsUpdate=true;batch.computeBoundingSphere();city.add(batch)}
 boxes(buildings,mat(0xffffff,.7,.25));boxes(windows,new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}));boxes(caps.concat(columns),new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}));
 const ground=box(195,.3,M_END+110,mat(0x0b1027,.72,.23),0,-5.05,M_END/2);
 const grid=new T.GridHelper(365,73,0x213455,0x18233d);grid.position.set(0,-4.85,M_END/2);grid.material.transparent=true;grid.material.opacity=.38;scene.add(grid);
 // Segment meshes use the exact same curve and banked floor as physics.
 function deck(start,end,material,accent,steps=32){
  const cross=10,verts=[],index=[],skirt=[],si=[];
  const samples=[];
  for(let j=0;j<=steps;j++){const z=start+(end-start)*j/steps-(j===steps&&end<M_ENTRY?.0001:0),w=mWidth(z),xc=mCenter(z);samples.push(z);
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
 for(let k=0;k<M_UPPER;k++){
  const start=k*M_LEN,end=(k+1)*M_LEN;deck(start,end,deckMats[k%3],accentMats[k]);
  const z=start+8.7,h=mBase(z);
  for(const side of [-1,1]){const x=mCenter(z)+side*(mWidth(z)-1.1);box(.85,h+4.7,.85,black,x,(h-4.7)/2,z);box(.085,h+4,.105,accentMats[k],x+side*.45,(h-4.8)/2,z+.12)}
  // Track seam plates and thin illuminated dashes provide visible motion cues.
  for(let z=start+1.7;z<end-.6;z+=2.9){for(const side of [-1,1]){const x=mCenter(z)+side*(mWidth(z)-.81);const dash=box(.085,.027,.83,accentMats[k],x,mFloor(x,z)+.023,z);dash.rotation.y=Math.atan((mCenter(z+.07)-mCenter(z-.07))/.14)}
   if(k!==2&&k!==5){const x=mCenter(z);box(.07,.022,.92,steel,x,mFloor(x,z)+.021,z)}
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
  const cv=document.createElement('canvas');cv.width=512;cv.height=100;const ctx=cv.getContext('2d');ctx.fillStyle='#11172b';ctx.fillRect(0,0,512,100);ctx.strokeStyle='#35e8f5';ctx.lineWidth=5;ctx.strokeRect(5,5,502,90);ctx.fillStyle='#eaffff';ctx.font='italic 900 60px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,256,52);
  const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;const m=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide,toneMapped:false});mesh(new T.PlaneGeometry(4.85,.95),m,xc,base+height+.04,z-.376,group);const back=mesh(new T.PlaneGeometry(4.85,.95),m,xc,base+height+.04,z+.376,group);back.rotation.y=Math.PI;
 }
 gate(.45,'START',cyan);gate(216.3,'SLIDE',accentMats[12]);gate(234.3,'S-CURVE',accentMats[13]);gate(M_END+.12,'FINISH',cyan);
 const bowlObjects=[],bowlMat=mat(0x352d59,.23,.52);
 const profile=Array.from({length:23},(_,i)=>{const r=.92+(M_BOWL_R-.92)*i/22;return new T.Vector2(r,mBowlY(r)-M_RIM_Y)});
 bowlObjects.push(mesh(new T.LatheGeometry(profile,80),bowlMat,M_BOWL_X,M_RIM_Y,M_BOWL_Z));
 for(const [i,r] of [M_BOWL_R,9.35,8.15,6.8,5.4,4.05,2.7,1.04].entries()){
  const m=i===0?cyan:i===7?pink:i%2?violet:pink,n=mesh(new T.TorusGeometry(r,i===0?.135:i===7?.085:.035,6,80),m,M_BOWL_X,mBowlY(r)+.052,M_BOWL_Z);n.rotation.x=Math.PI/2;bowlObjects.push(n)
 }
 const rimWall=mesh(new T.CylinderGeometry(M_BOWL_R+.08,M_BOWL_R+.08,.65,64,1,true),mat(0x8d6abf,.25,.15,{transparent:true,opacity:.24,depthWrite:false}),M_BOWL_X,M_RIM_Y+.27,M_BOWL_Z);bowlObjects.push(rimWall);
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
 // Physical bumpers have illuminated rims and reflective metallic sides.
 for(const p of mPegs){const h=p.kind==='divider'?1.15:1.0,y=mFloor(p.x,p.z),m=p.kind==='divider'?violet:p.kind==='chicane'?accentMats[13]:amber;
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
 for(let z=110;z<126;z+=2.15){const x=mCenter(z),y=mFloor(x,z)+.034;for(const side of [-1,1]){const bar=box(.13,.032,2.1,accentMats[6],x+side*.63,y,z);bar.rotation.y=side*.72}}
 for(const [z,off,m] of [[170,2.1,violet],[177,-1.7,cyan]]){const x=mCenter(z)+off,y=mFloor(x,z)+1.25;mesh(new T.TorusGeometry(1.3,.19,10,44),steel,x,y,z);mesh(new T.TorusGeometry(1.32,.08,8,44),m,x,y,z-.1);mesh(new T.TorusGeometry(1.12,.035,6,44),m,x,y,z-.12)}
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
   city.visible=q.city;grid.visible=q.city;
   if(now-c.lastHUD>150){c.lastHUD=now;const label=$('marbleTracking');if(label){label.textContent=(overview?'전체 트랙':extraName(focus.id))+(focus.id===me&&!overview?' · MY':'');label.style.setProperty('--focus-color',marbleColors[focus.color][0])}const sp=$('marbleSpeed');if(sp)sp.textContent=overview?'':focus.rank?'FINISH':Math.round(M_clamp(obj?.speed||0,0,65)*3.6)+' km/h'}
   if(q.bloom){renderer.setRenderTarget(targetRT);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(post,screenCam)}else renderer.render(scene,camera);
  }catch(err){console.warn('Neon Marble viewer:',err);if(v.ctx===c){marbleDispose();v.key=key;v.failed=true;marbleMount()}}
 });
 return c;
}
