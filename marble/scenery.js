// Model the grade beyond the track and blend its edges into each landscape.
export function populate(T, tools, surfaces, random) {
  const {mesh,box,tube,mat,glow}=tools;
  const beach=mCourseId==='beach',snow=mCourseId==='snow',city=mCourseId==='city';
  function terrain(side,start,stop){
    const verts=[],uv=[],idx=[],sea=beach&&side<0;
    const rows=24, cols=26;
    for(let j=0;j<=rows;j++){
      const z=start+(stop-start)*j/rows;
      for(let i=0;i<=cols;i++){
        const d=i<12?i*.88:10.56+(i-12)**1.72;
        const x=mCenter(z)+side*(mWidth(z)-.14+d);
        const y=mBase(z)-(sea?1.05:city?.23:.36);
        const roll=Math.sin(z*.33+x*.37)+.53*Math.cos(z*.77-x*.48);
        const drift=snow?.81:beach?.36:.0;
        const lift=sea?.11*roll:drift*(roll*.43+.032*d)*Math.min(1,d*.32);
        verts.push(x,y+lift,z);
        uv.push(z,d);
        if(i<cols&&j<rows){
          const k=j*(cols+1)+i;
          idx.push(k,k+cols+1,k+1,k+1,k+cols+1,k+cols+2);
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);
    g.computeVertexNormals();
    mesh(g,sea?surfaces.ocean:surfaces.land);
  }
  for(const side of [-1,1])for(let z=-54;z<M_END+54;z+=18)terrain(side,z,z+18);

  const bark=mat(beach?0x906043:0x503d33,.87,.02);
  const foliage=[0x245533,0x497630,0x709638].map(c=>mat(c,.8,0));
  const basicSnow=mat(0xe5f4ff,.85,0);
  const stone=mat(snow?0x687584:0x99857a,.89,0);
  const dark=mat(0x1c2730,.4,.52);
  const paint=mat(0xfff3dc,.57,.08);
  const red=mat(0xde4126,.46,.04);
  const slate=mat(0x374f59,.45,.4);
  const timbers=mat(0x82462b,.72,0);
  const amber=glow(0xffb653);
  const pick=a=>a[Math.floor(random()*a.length)];
  const vec=(...p)=>new T.Vector3(...p);

  function rock(x,y,z,r,material){
    const obj=mesh(new T.IcosahedronGeometry(1,1),material,x,y,z);
    obj.rotation.set(random(),random()*4,random());
    obj.scale.set(r*(.8+random()*.6),r*(.45+random()*.5),r*(.65+random()*.7));
  }

  // Split leaflets along a curved spine give palms readable silhouettes
  // and let narrow streaks of sunlight through the canopy.
  function palm(x,y,z,h){
    const dx=(random()-.65)*1.77, dz=(random()-.5)*1.1;
    tube([vec(x,y-.95,z),vec(x+dx*.62,y+h*.43,z+dz*.32),vec(x+dx,y+h,z+dz)],.164,bark,10);
    x+=dx; z+=dz; y+=h;
    for(let i=0;i<4;i++)rock(x+Math.sin(i*1.57)*.21,y-.18,z+Math.cos(i*1.57)*.21,.23,timbers);
    for(let j=0;j<12;j++){
      const a=j*2.4+z,ax=Math.sin(a),az=Math.cos(a);
      const r=(2.2+random()*1.38)*(j<9?1:.66);
      const lift=j<9?-.85-random()*.89:random()*1.4;
      const verts=[],idx=[];
      const leaf=(t,w,fall)=>{
        const d=t*r;
        verts.push(x+ax*d+az*w,y+Math.sin(t*2.9)*1.05+lift*t-fall,z+az*d-ax*w);
      };
      for(let i=0;i<15;i++){
        const t=i/15,b=(i+1)/15,w=.43*Math.sin(Math.PI*(.12+.86*t));
        for(const s of [-1,1]){
          const k=verts.length/3;
          leaf(t,0,0);leaf(b,0,0);leaf(b+.07,w*s,.22);
          leaf(t+.071+random()*.039,w*s,.19+random()*.13);
          idx.push(k,k+1,k+2,k,k+2,k+3);
        }
      }
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
      g.setIndex(idx);g.computeVertexNormals();mesh(g,pick(foliage));
    }
    for(let k=0;k<7;k++)rock(x-dx+random()*1.8-1,y-h,z-dz+random()*2-1,.25+random()*.6,pick(foliage));
  }

  function parasol(x,y,z){
    mesh(new T.CylinderGeometry(.05,.062,3.35,9),bark,x,y+.88,z);
    const stripe=random()>.5?red:slate;
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6;
      mesh(new T.SphereGeometry(1.65,3,5,a,Math.PI/6,0,1.31),i%2?paint:stripe,x,y+2.2,z).scale.y=.33;
    }
    for(const s of [-1,1]){
      box(1,.17,2.22,paint,x+s*.74,y+.18,z+1.48);
      box(.88,.105,1.38,stripe,x+s*.74,y+.29,z+1.85);
      box(.94,.14,1.13,paint,x+s*.74,y+.49,z+.76).rotation.x=.51;
    }
  }

  function boat(x,y,z){
    const s=.74+random()*.93;
    const hull=mesh(new T.SphereGeometry(s,14,6,0,Math.PI*2,Math.PI/2,Math.PI/2),paint,x,y+.27,z);
    hull.scale.set(.95,.66,2.25);
    box(.08,5*s,.08,slate,x,y+2.81*s,z);
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute([
      x,y+.74*s,z,x,y+5.31*s,z,x+.36*s,y+1.01*s,z+2.05*s,
      x,y+.72*s,z-.16*s,x,y+4.1*s,z-.12*s,x+.14*s,y+.85*s,z-1.81*s
    ],3));
    g.computeVertexNormals();mesh(g,paint);
    box(.06,.34,.97,red,x,y+5*s,z+.47);
  }

  // Snow collects on the outer tiers of the spruce branches.
  const fir=mat(0x173f39,.89,.02);
  function spruce(x,y,z,h,close){
    const r=h*.23;
    mesh(new T.CylinderGeometry(.085,.173,h*.72,6),bark,x,y+h*.23,z);
    for(let tier=0;tier<(close?6:3);tier++){
      const t=tier/(close?6:3),w=r*(1-.75*t), l=h*(close?.31:.49)*(1-.36*t);
      const yy=y+h*(.26+t*.78);
      const count=close?11:6;
      const branches=Array.from({length:count},()=>[.72+random()*.42, random()*.19]);
      for(let k=0;k<2;k++){
        const verts=[];
        for(let n=0;n<count;n++){
          const [radius,hang]=branches[n],a=n*Math.PI*2/count+tier*1.3;
          const point=(dist,angle,up)=>{
            const span=w*dist*(k?.9:1);
            verts.push(Math.sin(a+angle)*span,l*(up+k*.083),Math.cos(a+angle)*span);
          };
          const bend=2.91/count;
          for(const s of [-1,1]){
            point(0,0,.61);
            point(radius,0,-.33-hang);
            point(.49,s*bend,-.26);
            point(.49,s*bend,-.26);
            point(radius,0,-.33-hang);
            point(radius*.82,s*bend*.687,-.48-hang);
          }
        }
        const g=new T.BufferGeometry();
        g.setAttribute('position',new T.Float32BufferAttribute(verts,3));
        g.computeVertexNormals();mesh(g,k?basicSnow:fir,x,yy,z);
      }
    }
  }
  function chalet(x,y,z){
    box(5,4.4,5,timbers,x,y+.95,z);
    for(const s of [-1,1]){
      box(3.77,.41,6.32,slate,x+s*1.55,y+3.35,z).rotation.z=-s*.53;
      box(3.86,.46,6.4,basicSnow,x+s*1.55,y+3.72,z).rotation.z=-s*.53;
      for(let i=-1;i<=1;i++){
        box(.08,.94,.76,amber,x+s*2.5,y+1.56,z+i*1.5);
        box(.13,.095,.99,basicSnow,x+s*2.52,y+1.09,z+i*1.5);
        box(.9,.94,.08,amber,x+i*1.54,y+1.56,z+s*2.5);
      }
    }
    box(.61,2,.79,stone,x+1.62,y+4.04,z-1.17);
  }

  // A continuous ridgeline, with snow determined by elevation and slope.
  // Kept separate from small track chunks to avoid horizon pop-in.
  const distant=new T.Group();
  const distantMat=mat(0xffffff,.95,0,{vertexColors:true});
  function ridge(side,offset,height,phase){
    const verts=[],idx=[],colors=[];
    const n=198, rows=16;
    for(let i=0;i<=n;i++){
      const z=i*2-54;
      const top=height*(.72+.22*Math.sin(z*.132+phase)+.11*Math.cos(z*.331)+.09*random());
      for(let j=0;j<=rows;j++){
        const t=j/rows;
        const noise=(random()-.5)*height*.088;
        const y=mBase(z)-2+top*Math.pow(t,1.37)+noise;
        const x=side*(offset+t*height*(1.15+.17*Math.cos(z*.24))+noise);
        verts.push(x,y,z);
        if(i<n&&j<rows){
          const k=i*(rows+1)+j;idx.push(k,k+rows+1,k+1,k+1,k+rows+1,k+rows+2);
        }
      }
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();
    const normal=g.attributes.normal;
    for(let i=0;i<normal.count;i++){
      const t=(i%(rows+1))/rows;
      const col=snow?(Math.abs(normal.getY(i))>.62-t*.21+random()*.22||t>.94?0xe3f3ff:0x566276):pick([0x3e755a,0x39786a,0x528666]);
      colors.push(...new T.Color(col).toArray());
    }
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    mesh(g,distantMat,0,0,0,distant);
  }
  if(!city){
    tools.scene.add(distant);
    for(const s of [-1,1]){
      ridge(s,snow?13:s>0?17:47,snow?24:8,s);
      ridge(s,snow?26:59,snow?42:11,s+1);
    }
  }

  if(beach){
    for(let z=-6;z<M_END+18;z+=5+random()*5){
      const x=mCenter(z)+mWidth(z)+2.1+random()*3,y=mBase(z)-.3;
      palm(x,y,z,4.55+random()*3.27);
      if(random()>.4)parasol(x+.22,mBase(z+3.13)-.25,z+3.13);
      if(random()>.29)palm(x+4.7,y,z+3.7,6.21+random()*3);
      for(let j=0;j<4;j++)rock(mCenter(z)-mWidth(z)-.17-random()*1.2,mBase(z)-.95,z+random()*2.6,.39+random()*.64,stone);
    }
    for(let z=7;z<M_END+15;z+=21+random()*16)boat(mCenter(z)-21-random()*14,mBase(z)-1,z);
  }
  if(snow){
    for(const s of [-1,1])for(let z=-6;z<M_END+18;z+=3.2+random()*3.88){
      const x=mCenter(z)+s*(mWidth(z)+2.94+random()*2),y=mBase(z)-.56;
      spruce(x,y,z,4.1+random()*5,true);
      if(random()<.17)chalet(x+s*4.8,y,z+1);
      else for(let i=0;i<3;i++)spruce(x+s*(3+random()*8),y,z+random()*5,3+random()*7,false);
      for(let i=0;i<4;i++){
        const xx=x-s*(.69+random()*2.58),zz=z+random()*3;
        rock(xx,mBase(zz)-.55,zz,.58+random()*.84,i===0?stone:basicSnow);
      }
    }
  }
  if(city){
    // Recessed window bands, metal mullions and varying blinds on every
    // elevation. World coordinates keep the glass scale consistent by floor.
    const facades=[0x375369,0x294053,0x6d8796,0x516172].map(color=>{
      const m=mat(color,.18,.53);
      m.onBeforeCompile=s=>{
        s.vertexShader='varying vec3 facade;\n'+s.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\nfacade=(modelMatrix*vec4(position,1.)).xyz;');
        s.fragmentShader='varying vec3 facade;\n'+s.fragmentShader.replace('#include <color_fragment>',`
          vec2 uv=vec2((facade.x+facade.z)/1.45,facade.y/2.45);
          vec2 windowCell=floor(uv);
          float shade=fract(sin(dot(windowCell,vec2(7.514,16.837)))*7398.12);
          vec2 strip=abs(fract(uv)-.5);
          float beam=smoothstep(.285,.31,strip.y);
          float frame=max(beam,smoothstep(.435,.465,strip.x));
          diffuseColor.rgb*=.32+.9*shade;
          if(shade<.08)diffuseColor.rgb=vec3(.81,.55,.29);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.27,.294,.31),frame);
          diffuseColor.rgb*=1.-.77*smoothstep(.265,.305,strip.y)*(1.-beam);
          diffuseColor.rgb+=.19*smoothstep(.38,.395,strip.y);
        `).replace('#include <roughnessmap_fragment>','float roughnessFactor=.11+.42*frame;');
      };
      return m;
    });
    const shrubs=[0x23563c,0x56833b,0x385f30].map(c=>mat(c,.88,.03));
    const lamp=glow(0xfff2d0),signal=glow(0xff2810);
    for(const side of [-1,1]){
      for(let row=0;row<2;row++)for(let z=-30;z<M_END+40;z+=10+random()*3){
        const w=7+random()*5,d=8+random(),h=10+random()*13+row*18;
        const x=mCenter(z)+side*(13.5+row*14+w/2),y=mBase(z)-2;
        box(w,h,d,pick(facades),x,y+h/2,z);
        box(w+.17,.28,d+.22,slate,x,y+h,z);
        box(w*.45,1.7,d*.54,dark,x,y+h+.85,z);
        if(row)continue;
        const edge=x-side*w/2;
        for(const zo of [-1,1])box(.42,h,.39,slate,edge,y+h*.5,z+zo*d*.47);
        for(let a=4.8;a<h-.4;a+=7.35)box(w+.44,.22,d+.33,paint,x,y+a,z);
        box(2,.25,d*.87,pick([red,amber,slate]),edge-side*.71,y+4.73,z);
        for(let j=-2;j<=2;j++)box(.47,4.1,.24,slate,edge-side*.3,y+2.24,z+j*1.68);
      }
      for(let z=-3;z<M_END+10;z+=6+random()*3){
        const u=mCenter(z)+side*mWidth(z),x=u+side*4.1,y=mBase(z)-.29;
        const lampX=u+side*1.16;
        mesh(new T.CylinderGeometry(.061,.123,4.47,9),slate,lampX,y+2.15,z);
        box(.31,.54,.32,dark,lampX,y+.18,z);
        box(1.6,.17,.29,slate,lampX-side*.67,y+4.32,z);
        box(.87,.09,.25,lamp,lampX-side*.97,y+4.22,z);
        box(2.22,.51,3.15,slate,x,y+.16,z);
        box(1.95,.2,2.91,pick(shrubs),x,y+.47,z);
        const h=2.65+random();
        mesh(new T.CylinderGeometry(.085,.19,h,8),bark,x,y+h/2,z);
        for(let j=0;j<11;j++){
          const a=2.4*j;
          rock(x+.94*Math.sin(a),y+h+random()*1.83,z+.94*Math.cos(a),.75+random()*.61,pick(shrubs));
        }
      }
      for(const g of mCourseHazards.traffic){
        const z=g.z-1.74,x=mCenter(z)+side*(mWidth(z)+.55),y=mBase(z);
        mesh(new T.CylinderGeometry(.055,.095,2.56,8),dark,x,y+1,z);
        box(.46,1.13,.4,dark,x,y+2.38,z);
        for(let i=0;i<3;i++)mesh(new T.SphereGeometry(.126,12,7),i===2?signal:slate,x,y+2.03+i*.35,z-.202);
      }
    }
  }
}

// Each profile describes the half-width of a horizontal slice, viewed along
// the crossing direction. Dimensions stay inside the host's collision capsule.
export function trafficCar(T, {mesh,box,mat,glow}, g, obj) {
  const paint=mat([0xd92919,0x1678ba,0xf7a019,0xe8ebef][g.i%4],.215,.39);
  const tire=mat(0x121720,.82,.02), trim=mat(0x8898a8,.24,.79);
  const glass=mat(0x162539,.11,.63);
  const len=g.len+g.r, width=g.r;
  function body(rings,finish) {
    const verts=[],idx=[];
    for(const [z,y,l,w] of rings){
      for(const [a,b] of [[1,.72],[.91,1],[-.91,1],[-1,.72],[-1,-.72],[-.91,-1],[.91,-1],[1,-.72]]){
        verts.push((z+l*a)*len,y,w*b*width);
      }
    }
    const end=verts.length/3-8;
    for(let i=0;i<end;i++){
      const k=i%8===7?i-7:i+1;
      idx.push(i,i+8,k,k,i+8,k+8);
    }
    for(let i=1;i<7;i++)idx.push(end,end+i+1,end+i);
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(verts,3));
    geo.setIndex(idx);geo.computeVertexNormals();mesh(geo,finish,0,0,0,obj);
  }
  body([[0,.16,.92,.84],[0,.27,1,.98],[0,.57,.99,1],[-.01,.66,.94,.97],[-.05,.74,.8,.87]],paint);
  body([[-.06,.71,.715,.878],[-.11,1.056,.427,.758]],glass);
  body([[-.11,1.05,.45,.78],[-.11,1.11,.39,.68]],paint);
  const front=glow(0xfff4d6),rear=glow(0xff2f20);
  box(.032,.175,width*1.17,tire,len,.385,0,obj);
  box(.03,.11,width*.64,trim,-len,.396,0,obj);
  for(const s of [-1,1]){
    box(.075,.346,.038,paint,-.14, .87, s*width*.813,obj).rotation.x=-s*.207;
    box(1.53*len,.078,.036,tire,0,.238,s*width*.981,obj);
    for(const a of [-1,1]){
      const x=a*len*.643;
      mesh(new T.CylinderGeometry(.279,.279,.209,20),tire,x,.277,s*width*.925,obj).rotation.x=Math.PI/2;
      mesh(new T.CylinderGeometry(.173,.173,.025,12),trim,x,.277,s*(width*.925+.11),obj).rotation.x=Math.PI/2;
      box(.055,.129,.286,a>0?front:rear,a*len*.963,.548,s*width*.787,obj).rotation.y=s*a*.593;
    }
  }
}
