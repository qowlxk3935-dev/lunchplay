import * as THREE from './three.module.js';
import { STEP, EDGE, HALF_ROAD } from './world.js';

// The sky follows the camera, so the sun and the distant mountain ridge
// keep their bearing even after crossing the entire city.
export function sky() {
  const material = new THREE.ShaderMaterial({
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
      float hash(vec2 p) {return fract(sin(mod(dot(p,vec2(13.345,78.233)), 3.14159))*4375.54);}
      void main(){
        vec3 dir = normalize(ray);
        float h = max(dir.y,0.);
        float glow = length(dir-vec3(0.,.144,-.99));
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
        if(dir.y < ridge) color=vec3(.33,.13,.43);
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
export function asphalt(reflection) {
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
      uniform float stepSize,edge,halfRoad;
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
        vec3 reflected=texture2D(mirror,uv).rgb;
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
        base+=reflected*(.19+gloss*.33+streak*.24)*mix(1.,.38,shoulder);
        base+=vec3(.025,.012,.05)*grain*grain;
        gl_FragColor=vec4(mix(base,vec3(.19,.056,.29),smoothstep(65.,310.,dist)),1.);
        #include <colorspace_fragment>
      }`,
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(EDGE * 2 + 28, EDGE * 2 + 28), material);
  road.rotation.x = -Math.PI / 2;
  return road;
}
