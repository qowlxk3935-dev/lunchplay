import * as THREE from './three.module.js';

// Sunset, daylight and moonlight. Colors are shared by the sky, fog and road.
const periods = [
  { sun: [0, .144, -.99], fog: '#76428b', light: '#ff945c', intensity: .15 },
  { sun: [.085, .37, -1], fog: '#91bfdf', light: '#fff2cf', intensity: .48 },
  { sun: [-.09, .27, -1], fog: '#232657', light: '#88aaff', intensity: .055 },
];

export function atmosphere(scene) {
  scene.fog = new THREE.FogExp2();
  const uniforms = {
    period: { value: 0 }, weather: { value: 0 }, seconds: { value: 0 },
    sunDir: { value: new THREE.Vector3() }, sunlight: { value: new THREE.Color() },
    mist: { value: scene.fog.color }, carPos: { value: new THREE.Vector2() },
  };
  const particles = precipitation(uniforms);
  scene.add(particles);
  const overcast = new THREE.Color();
  function update(period, weather, time, car) {
    const preset = periods[period] || periods[0];
    uniforms.period.value = period;
    uniforms.weather.value = weather;
    uniforms.seconds.value = time % 4096;
    uniforms.carPos.value.set(car.x, car.z);
    uniforms.sunDir.value.fromArray(preset.sun).normalize();
    uniforms.sunlight.value.set(preset.light).multiplyScalar(preset.intensity * [1, .14, .38][weather]);
    scene.fog.density = [.0056, .009, .012][weather];
    overcast.set(weather === 1 ? '#445671' : '#b4cadd').multiplyScalar([.54, 1, .2][period]);
    scene.fog.color.set(preset.fog).lerp(overcast, weather ? .72 : 0);
  }

  // Light the existing unlit neon artwork without washing out luminous signs.
  function illuminate(root) {
    root.traverse(({ material }) => {
      if (!material?.isMeshBasicMaterial || material.transparent) return;
      material.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = 'varying vec3 surface;\n' + shader.vertexShader.replace(
          '#include <project_vertex>', `
          #include <project_vertex>
          surface = (vec4(mvPosition.xyz,0.) * viewMatrix).xyz;`);
        shader.fragmentShader = 'varying vec3 surface; uniform vec3 sunlight, sunDir, mist;\n' +
          shader.fragmentShader.replace('#include <color_fragment>', `
          #include <color_fragment>
          vec3 face = normalize(cross(dFdx(surface), dFdy(surface)));
          float facing = max(0.,dot(face,sunDir));
          diffuseColor.rgb += (.095 * mist + sunlight * facing * .28)
            * (1. - diffuseColor.rgb);`);
      };
    });
  }
  return { uniforms, update, particles, illuminate };
}

function precipitation(uniforms) {
  const geometry = new THREE.BufferGeometry();
  const seeds = new Float32Array(3600 * 3);
  for (let i = 0; i < seeds.length; i++) seeds[i] = Math.random() * 32;
  geometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3));
  const material = new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `
      uniform float seconds, weather;
      varying float opacity;
      void main(){
        bool rain = weather == 1.;
        float drift = sin(seconds*1.6 + position.y)*.7;
        vec3 wind = rain ? vec3(2.,-21.,0.) : vec3(.55,-1.65,0.);
        vec3 pos = position + seconds * wind;
        if (!rain) pos.x += drift;
        vec3 span = vec3(32.,16.,32.);
        vec3 delta = mod(pos-cameraPosition,span)-span*.5;
        pos = cameraPosition + delta;
        vec4 mv = viewMatrix*vec4(pos,1.);
        gl_Position = projectionMatrix*mv;
        gl_PointSize = clamp((rain ? 96. : 23.) / max(1.,-mv.z), 2., rain ? 39. : 9.);
        opacity = smoothstep(.05,.7,pos.y) * smoothstep(.6,2.,-mv.z)
          * (1.-smoothstep(9.,16.,length(delta)));
      }`,
    fragmentShader: `
      uniform float weather;
      varying float opacity;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float a=weather==1. ? .49*(1.-smoothstep(.01,.079,abs(p.x-.14*p.y)))
                            : .88*(1.-smoothstep(.16,.5,length(p)));
        gl_FragColor=vec4(.78,.9,1.,a*opacity);
      }`,
  });
  const points = new THREE.Points(geometry, material);
  points.frustumCulled = false;
  return points;
}
