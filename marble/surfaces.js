// Procedural material library. The same tileable noise supplies fine grains,
// wear, wavelets and broad variations without any network texture requests.
function noiseMap(T, random) {
  const n = 256, data = new Uint8Array(n*n*4);
  for (let i=0; i<data.length; i++) data[i] = random()*256;
  const t = new T.DataTexture(data,n,n);
  t.wrapS = t.wrapT = T.RepeatWrapping;
  t.magFilter = T.LinearFilter;
  t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = t.needsUpdate = true;
  return t;
}

function fissures(T, random) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 1024;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0,0,1024,1024);
  function branch(x,y,a,n,width) {
    for (let i=0;i<n;i++) {
      const l=6+random()*19, nx=x+l*Math.cos(a), ny=y+l*Math.sin(a);
      ctx.strokeStyle='rgba(255,255,255,'+(.28+random()*.56)+')';
      ctx.lineWidth=width*(1-.7*i/n);
      ctx.beginPath();
      ctx.moveTo(x,y);
      ctx.lineTo(nx,ny);
      ctx.stroke();
      if(width>.75 && random()<.23) branch(nx,ny,a+(random()<.5?1:-1)*.7,7,width*.47);
      x=nx; y=ny; a+=random()-.5;
    }
  }
  for(let i=0;i<38;i++) branch(random()*1024,random()*1024,6.28*random(),7+random()*19,.7+1.6*random());
  const tex=new T.CanvasTexture(canvas);
  tex.wrapS=tex.wrapT=T.MirroredRepeatWrapping;
  return tex;
}

const common = `
  uniform sampler2D grainMap;
  uniform float seconds;
  uniform vec3 solar;
  varying vec3 world;
  varying vec2 deckUV;
  vec4 noiseAt(vec2 p){return texture2D(grainMap,p/256.);}
  float fbm(vec2 p){
    return .53*noiseAt(p).x+.27*noiseAt(p*2.13).y+.14*noiseAt(p*4.32).z+.06*noiseAt(p*9.).w;
  }
  float lineAt(float d,float w){
    float a=max(.001,fwidth(d)*.64);
    return 1.-smoothstep(w-a,w+a,abs(d));
  }
`;

const boardwalk = `
  float plank=floor(p.y*2.);
  float seed=noiseAt(vec2(1.5,plank+.5)).r;
  float cut=fract((u+seed*18.)*.184);
  float joint=min(cut,1.-cut)*5.43;
  float seam=.5-abs(fract(p.y*2.)-.5);
  vec2 wood=vec2(p.x+seed*72.,p.y+seed*24.);
  wood.y+=.068*noiseAt(wood*vec2(.47,3.)).r+.012*sin(wood.x*2.);
  float grain=fbm(wood*vec2(1.2,67.));
  float rings=sin(wood.y*123.+grain*6.)*.5+.5;
  float grooves=min(joint,seam*.5);
  float gap=lineAt(grooves,.009);
  float nail=length(vec2(joint-.083,seam*.5-.073));
  float metal=lineAt(nail,.022);
  base=mix(vec3(.275,.112,.052),vec3(.68,.422,.209),.21+seed*.58);
  base*=.47+.59*grain+.18*rings+.3*grit;
  base*=1.-.79*gap-.18*lineAt(grooves-.017,.008);
  base=mix(base,vec3(.07,.041,.019),metal*.8);
  base+=.105*lineAt(grooves-.028,.006)+.29*lineAt(nail,.009);
  wet=smoothstep(.4,.72,broad);
  base*=1.-.26*wet;
  rough=.47-.23*wet+.18*(grain-.5);
  shine=.025+.14*wet;
  bump=(grain-.5)*.24+gap*.27;
`;

const asphalt = `
  float stones=noiseAt(p*73.).b;
  float tire=smoothstep(.2,.54,abs(abs(u)-2.6));
  float loose=fbm(p*5.);
  float tar=lineAt(abs(u)-4.+.17*noiseAt(p*.9).x,.036);
  base=vec3(.075,.089,.113)*(.27+grit*.73+loose*.46+.26*tire-.43*tar);
  base+=.09*smoothstep(.76,.96,stones);
  float yellow=lineAt(abs(u)-.106,.047);
  float lane=lineAt(abs(u)-3.15,.067)*step(2.,mod(p.y,4.));
  float curb=lineAt(edge-.43,.094);
  float crossing=0.;
  CROSSINGS
  float paint=max(max(lane,curb),crossing);
  float wear=.64+.36*smoothstep(.19,.5,loose);
  base=mix(base,vec3(.93,.52,.058),yellow*wear);
  base=mix(base,vec3(.74,.76,.72),paint*wear);
  wet=smoothstep(.36,.6,broad+.09*(1.-tire));
  base*=1.-.4*wet;
  rough=mix(.69,.185,wet)+.13*(grit-.5);
  shine=.038+.245*wet;
  bump=(grit-.5)*(.29-.18*wet)+(loose-.5)*.15;
`;

const ice = `
  vec2 fissure=p*.094;
  float crack=texture2D(veins,fissure).r;
  float buried=texture2D(veins,fissure*1.56+.31+V.xz*.007,1.5).r;
  float drift=fbm(p*vec2(1.,.36));
  float powder=smoothstep(.51,.76,drift*.8+.16*broad+.45*(1.-smoothstep(.0,1.28,edge)));
  vec3 blue=mix(vec3(.042,.22,.39),vec3(.29,.61,.76),broad);
  base=blue+buried*.55+crack*.78+.06*noiseAt(p*vec2(28.,3.)).y;
  base=mix(base,vec3(.79,.88,.94)*(.7+grit*.52),powder);
  base+=.46*step(.932,noiseAt(p*41.).r);
  base+=.18*lineAt(abs(u)-2.,.038)*step(1.65,mod(p.y,3.));
  wet=1.-powder;
  rough=mix(.125,.75,powder)+.08*grit;
  shine=.075+.34*wet;
  bump=(grit-.5)*(.03+powder*.35)+.07*crack;
`;

export function makeSurfaces(T, random, sun, time, projection, reflection, strength) {
  const snow=mCourseId==='snow', beach=mCourseId==='beach';
  const noise=noiseMap(T,random), veins=snow?fissures(T,random):null;
  const uniforms={
    grainMap:{value:noise}, seconds:time, solar:{value:sun}, veins:{value:veins},
    projected:{value:projection}, reflection:{value:reflection}, mirrorAmount:strength,
  };
  const sky=new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms,
    vertexShader:`varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:common+`
      varying vec3 ray;
      void main(){
        vec3 d=normalize(ray);
        float h=max(d.y,0.);
        float glow=max(dot(d,solar),0.);
        vec2 q=d.xz/(h+.07)*3.6;
        float cloud=smoothstep(.47,.72,fbm(q)+.14*(fbm(q*3.)-.5));
        vec3 horizon=vec3(.53,.81,1.24);
        vec3 c=mix(horizon,vec3(.045,.29,.68),smoothstep(.0,.58,h));
        c=mix(c,vec3(1.2,1.31,1.4),cloud*.83*smoothstep(0.,.18,h));
        c+=vec3(1.,.8,.53)*(.43*pow(glow,7.)+1.4*pow(glow,120.)+9.*pow(glow,1800.));
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });

  // Physical materials keep Three's shadowing, light response and tone mapping.
  // The material-specific shader supplies albedo, micro-normal and roughness.
  function surface(name, code, extras='') {
    const m=new T.MeshStandardMaterial({side:T.DoubleSide});
    m.userData.ground=true;
    m.customProgramCacheKey=()=>name;
    m.onBeforeCompile=s=>{
      Object.assign(s.uniforms,uniforms);
      s.vertexShader='varying vec3 world; varying vec2 deckUV;\n'+s.vertexShader.replace(
        '#include <begin_vertex>',`#include <begin_vertex>
        world=(modelMatrix*vec4(position,1.)).xyz; deckUV=uv;`);
      s.fragmentShader=common+extras+s.fragmentShader
        .replace('#include <map_fragment>',`
          vec2 p=world.xz;
          vec3 V=normalize(cameraPosition-world);
          float u=deckUV.x, edge=deckUV.y;
          float broad=fbm(p*.59);
          float grit=noiseAt(p*29.).r;
          float rough=.8,shine=0.,bump=0.,wet=0.;
          vec3 base;
          ${code}
          diffuseColor.rgb=base;`)
        .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(rough,.065,1.);')
        .replace('#include <normal_fragment_maps>',`
          vec3 micro=vec3(bump,(grit-.5)*rough*.08,bump*(noiseAt(p*18.).g-.5));
          normal=normalize(normal+mat3(viewMatrix)*micro);`);
      if(name==='deck')s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
          vec4 coord=projected*vec4(world,1.);
          vec2 st=.5+.5*coord.xy/max(.01,coord.w);
          float facing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
          float fade=1.-smoothstep(13.,31.,distance(world,cameraPosition));
          float boundary=min(min(st.x,st.y),min(1.-st.x,1.-st.y));
          st+=micro.xz*.043+vec2(.0,(grit-.5)*.021)*rough;
          vec3 mirrorColor=texture2D(reflection,st,rough*3.).rgb;
          float weight=(shine+.33*pow(facing,3.))*fade*mirrorAmount*smoothstep(.0,.06,boundary);
          outgoingLight=mix(outgoingLight,mirrorColor,weight);
          #include <opaque_fragment>`);
    };
    return m;
  }

  const crossing=mCourseHazards.traffic.map(g =>
    `crossing=max(crossing,lineAt(p.y-${g.z}.0,1.17));`).join('\n')+
    'crossing*=lineAt(mod(u+.55,1.1)-.55,.33);';
  const deck=surface('deck',(snow?ice:beach?boardwalk:asphalt.replace('CROSSINGS',crossing))+`
    float border=lineAt(edge-.34,.046);
    float dash=lineAt(edge-.79,.052)*step(2.,mod(p.y,2.9));
    base=mix(base,vec3(.96,.92,.71),.8*max(border,dash));
    base*=.59+.41*smoothstep(0.,.78,edge);
    float flag=min(abs(p.y-1.15),abs(p.y-287.38));
    float checker=mod(floor(u/.54)+floor(p.y/.54),2.);
    base=mix(base,mix(vec3(.014,.018,.023),vec3(.92),checker),lineAt(flag,.54));
  `,`uniform sampler2D reflection,veins; uniform mat4 projected; uniform float mirrorAmount;\n`);

  const land=surface('land',snow?`
    base=vec3(.77,.865,.955)*(.61+.47*broad+.23*grit);
    base+=.38*step(.915,grit);
    bump=(grit-.5)*.23;
  `:beach?`
    float ripples=sin(p.x*24.+7.*fbm(p*1.58)+p.y*3.)*.045;
    base=vec3(.83,.62,.364)*(.53+.51*broad+.31*grit+ripples);
    bump=(grit-.5)*.27+ripples;
  `:`
    vec2 d=abs(fract(p*.68)-.5);
    float grout=lineAt(.5-max(d.x,d.y),.009);
    base=vec3(.39,.395,.385)*(.52+.4*broad+.28*grit-.41*grout);
    bump=(grit-.5)*.17;
  `);
  const ocean=beach?surface('surf',`
    float swell=fbm(p*vec2(1.7,.54)+seconds*vec2(.54,.72));
    float ripple=fbm(p*vec2(6.,2.3)-seconds*.92);
    float distanceToShore=deckUV.y+1.85*swell;
    float crest=sin(distanceToShore*2.48+seconds*1.13);
    float foam=smoothstep(.76,1.14,crest*.56+ripple*.74+.76*exp(-distanceToShore*.75));
    base=mix(vec3(.032,.57,.55),vec3(.006,.069,.22),smoothstep(2.,28.,distanceToShore));
    base*=.57+swell*.53+.2*grit;
    base+=vec3(.024,.16,.134)*smoothstep(.52,.79,ripple);
    base=mix(base,vec3(.97,1.,1.),foam);
    base+=step(.8,ripple)*.95;
    bump=(swell-.5)*.68+(ripple-.5)*.41;
    rough=.156+foam*.65;
  `):null;

  function marble(color) {
    const m=new T.MeshPhysicalMaterial({
      color,metalness:.36,roughness:.105,clearcoat:1,clearcoatRoughness:.055,envMapIntensity:1.23,
    });
    m.onBeforeCompile=s=>{
      s.vertexShader='varying vec3 localPoint;\n'+s.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\nlocalPoint=position;');
      s.fragmentShader='uniform mat4 modelMatrix; varying vec3 localPoint;\n'+s.fragmentShader.replace('#include <color_fragment>',`
        vec3 pt=normalize(localPoint);
        float curve=abs(pt.y+.28*sin(pt.x*3.1+pt.z*2.));
        float band=1.-smoothstep(.066,.097,curve);
        float hairline=1.-smoothstep(.009,.032,abs(curve-.16));
        diffuseColor.rgb=mix(pow(diffuseColor.rgb,vec3(1.36)),vec3(.98,.96,.87),.87*band+.65*hairline);
        diffuseColor.rgb*=.41+.59*smoothstep(-1.,.1,(mat3(modelMatrix)*pt).y);`);
    };
    return m;
  }
  return {sky,deck,land,ocean,marble,dispose(){noise.dispose();veins?.dispose()}};
}
