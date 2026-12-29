import * as THREE from './three.module.js';
import { STEP, EDGE, HALF_ROAD } from './world.js';

// The sky follows the camera, so the sun and the distant mountain ridge
// keep their bearing even after crossing the entire city.
export function sky(uniforms) {
  const material = new THREE.ShaderMaterial({
    uniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 ray;
      void main() {
        ray = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 ray;
      uniform float period, weather;
      uniform vec3 sunDir, mist;
      float hash(vec2 p) {return fract(sin(mod(dot(p,vec2(13.345,78.233)), 3.14159))*4375.54);}
      float clouds(vec2 p){
        vec2 i=floor(p), f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec3 dir = normalize(ray);
        float h = max(dir.y,0.);
        float glow = length(dir-sunDir);
        vec3 color=mix(vec3(.81,.23,.58),vec3(.21,.10,.43),smoothstep(.01,.37,h));
        color=mix(color,vec3(.016,.027,.116),smoothstep(.22,.78,h));
        color+=vec3(.98,.17,.12)*exp(-glow*6.);
        vec2 p=vec2(atan(dir.x,-dir.z),dir.y);
        float star=hash(floor(p*360.));
        color+=step(.997,star)*smoothstep(.12,.47,h)*(.25+.6*hash(floor(p*360.)+1.));
        float ridge=.021+.016*sin(p.x*31.)+.014*cos(p.x*17.)+.009*sin(p.x*77.);
        if(glow<.116 && (h>.152 || mod(h,.017)>.009-.053*h)){
          color=mix(vec3(1.,.05,.43),vec3(1.,.91,.49),smoothstep(.06,.27,h));
        }
        if(period==1.){
          color=mix(vec3(.83,.95,1.),vec3(.08,.45,.94),smoothstep(.0,.7,h));
          color+=vec3(.48,.38,.21)*exp(-glow*7.);
          color=mix(color,vec3(1.,.99,.86),1.-smoothstep(.056,.06,glow));
        } else if(period==2.){
          color=mix(vec3(.22,.15,.43),vec3(.015,.025,.1),smoothstep(.0,.42,h));
          color+=step(.993,star)*smoothstep(.025,.25,h)*.8;
          color+=vec3(.25,.45,.8)*exp(-glow*12.);
          float moon=(1.-smoothstep(.048,.05,glow))*smoothstep(.041,.044,length(dir-sunDir-vec3(.025,.012,0.)));
          color+=moon*vec3(.72,.86,1.);
        }
        vec3 haze=pow(mist,vec3(1./2.2));
        if(weather>0. || period==1.){
          vec2 q=dir.xz/(h+.13)*2.;
          float cloud=clouds(q)*.58+clouds(q*2.3)*.29+clouds(q*5.8)*.13;
          if(weather>0.){
            vec3 cover=haze*(.47+.86*cloud)+exp(-glow*4.)*.19;
            color=mix(color,cover,weather==1. ? .87 : .72);
          } else color=mix(color,vec3(.99),smoothstep(.57,.9,cloud)*.6);
        }
        if(dir.y < ridge) color=haze*.76;
        gl_FragColor=vec4(pow(color,vec3(2.2)),1.);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(540, 48, 32), material);
  mesh.renderOrder = -2;
  return mesh;
}

// Reproject the reflected skyline through rough, wet asphalt. Paint markings
// in world coordinates so each intersection lines up with the collision map.
export function asphalt(reflection, uniforms) {
  const data = new Uint8Array(256 * 256);
  crypto.getRandomValues(data);
  const noise = new THREE.DataTexture(data, 256, 256, THREE.RedFormat);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.magFilter = THREE.LinearFilter;
  noise.minFilter = THREE.LinearMipMapLinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;
  const material = new THREE.ShaderMaterial({
    uniforms: {
      ...uniforms,
      mirror: { value: reflection },
      noise: { value: noise },
      stepSize: { value: STEP },
      edge: { value: EDGE },
      halfRoad: { value: HALF_ROAD },
    },
    vertexShader: `
      varying vec3 world;
      varying vec4 clip;
      void main() {
        world=(modelMatrix*vec4(position,1.)).xyz;
        clip=projectionMatrix*viewMatrix*vec4(world,1.);
        gl_Position=clip;
      }`,
    fragmentShader: `
      varying vec3 world;
      varying vec4 clip;
      uniform sampler2D noise;
      uniform sampler2D mirror;
      uniform float stepSize,edge,halfRoad,weather,seconds;
      uniform vec3 mist,sunDir,sunlight;
      uniform vec2 carPos;
      float sampleAt(vec2 p) {return texture2D(noise,p/256.).r;}
      float stripe(float x,float width) {
        float aa=max(.008,fwidth(x)*.6);
        return 1.-smoothstep(width-aa,width+aa,abs(x));
      }
      void main(){
        vec2 p=world.xz;
        vec2 r=abs(mod(p+stepSize*.5,stepSize)-stepSize*.5);
        float d=min(r.x,r.y);
        float along=max(r.x,r.y);
        float dist=length(cameraPosition-world);
        float grain=sampleAt(p*29.);
        float patchiness=sampleAt(p*.65)*.68+sampleAt(p*3.)*.32;
        float streak=sampleAt(p*vec2(5.,24.));
        vec2 uv=(clip.xy/clip.w)*vec2(.5,-.5)+.5;
        float gloss=smoothstep(.28,.8,patchiness);
        uv.y+=(streak-.5)*.11+(grain-.5)*.085+(patchiness-.5)*.08;
        uv.x+=(sampleAt(p*13.)-.5)*.008;
        vec2 projected=(clip.xy/clip.w)*vec2(.5,-.5)+.5;
        if(weather==1.){
          // Smooth puddles broken by expanding droplets anchored to the street.
          float age=fract(seconds*1.8+sampleAt(floor(p*1.7)+.5));
          float ring=length(fract(p*1.7)-.5)-age*.46;
          uv=mix(uv,projected,.5+.47*gloss);
          uv.y+=.018*(1.-age)*(1.-smoothstep(.0,.065,abs(ring)));
        }
        vec3 reflected=texture2D(mirror,uv).rgb;
        if(weather==2.){
          vec2 blur=vec2(.018,.052);
          reflected=(reflected+texture2D(mirror,uv+blur).rgb+texture2D(mirror,uv-blur).rgb)/3.;
        }
        float shoulder=step(halfRoad-1.,d);
        vec3 base=mix(vec3(.012,.013,.039),vec3(.046,.042,.087),shoulder);
        float fade=1.-smoothstep(40.,160.,dist);
        float paint=stripe(d-10.15,.11);
        float dash=stripe(d-4.9,.105)*step(5.,mod(along,9.));
        float crosswalk=stripe(along-13.1,1.15)*step(.68,mod(d,1.55))*step(d,10.);
        float stopline=stripe(along-15.,.13)*step(d,10.);
        vec3 line=mix(vec3(.39,.47,.72),vec3(.97,.73,.4),step(9.,d));
        base+=line*(max(paint,dash)*step(14.9,along)+crosswalk*.57+stopline*.62)*fade;
        float center=stripe(d-.17,.065)*step(15.,along);
        base+=center*vec3(1.,.48,.12)*fade;
        base*=.54+.6*grain+.22*patchiness;
        float shine=.045+gloss*.12+streak*.085;
        base+=mist*.067;
        if(weather==1.){
          base*=.65;
          shine=.35+.58*gloss;
        } else if(weather==2.){
          float tire=abs(mod(d,4.9)-2.45);
          float tracks=smoothstep(.17,.5,abs(tire-.91));
          float snow=smoothstep(.15,.82,patchiness+.32*tracks-.14);
          base=mix(base,vec3(.09,.12,.18)+mist*.69+sunlight*.44,snow*.92);
          shine=.24-.16*snow;
        }
        vec3 ray=reflect(normalize(world-cameraPosition),vec3(0.,1.,0.));
        vec2 offset=(ray-sunDir).xy;
        float spec=step(0.,dot(ray,sunDir))*exp(-dot(offset*vec2(4.,1.),offset)*(weather==1. ? 96. : 39.));
        base+=(reflected+sunlight*spec*2.)*shine*mix(1.,.38,shoulder);
        vec2 shadow=p-carPos+sunDir.xz*(.49/sunDir.y);
        shadow.y*=sunDir.y*1.8;
        base*=1.-(1.-smoothstep(.75,1.6,length(shadow)))*(weather==0. ? .52 : .18);
        base+=vec3(.025,.012,.05)*grain*grain;
        gl_FragColor=vec4(mix(base,mist,smoothstep(65.,310.,dist)),1.);
        #include <colorspace_fragment>
      }`,
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(EDGE * 2 + 28, EDGE * 2 + 28), material);
  road.rotation.x = -Math.PI / 2;
  return road;
}
