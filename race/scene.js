import * as THREE from './three.module.js';
import { createCar } from './car.js';
import { sky, asphalt } from './road.js';
import { atmosphere } from './weather.js';
import { buildCity } from './city.js';
import { PAINT, angleDelta, blocks, clamp, distance, heading } from './world.js';

function gateModel() {
  const gate = new THREE.Group();
  const bar = (x, y, z, w, h, d, color) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color }));
    mesh.position.set(x, y, z);
    gate.add(mesh);
  };
  for (const side of [-1, 1]) {
    bar(side * 10, 3.8, 0, 0.66, 7.6, 0.66, '#161836');
    bar(side * 10, 3.8, 0, 0.41, 7.6, 0.72, '#3dffee');
    for (let k = 0; k < 4; k++) bar(side * 10, k + 0.3, 0, 0.72, 0.25, 0.8, '#fff');
    for (let k = 0; k < 3; k++) bar(side * 4, 0.04, k * 0.78, 7.92, 0.05, 0.34, '#68ffef');
  }
  bar(0, 7.6, 0, 20.6, 0.56, 0.5, '#66fff4');
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d');
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const title = new THREE.Mesh(
    new THREE.PlaneGeometry(11, 2.06),
    new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide })
  );
  title.position.set(0, 7.75, 0.28);
  gate.add(title);
  gate.userData.label = (text) => {
    ctx.fillStyle = '#52ffeb';
    ctx.fillRect(0, 0, 512, 96);
    ctx.fillStyle = '#080921';
    ctx.textAlign = 'center';
    ctx.font = 'italic 900 62px sans-serif';
    ctx.fillText(text, 256, 72, 482);
    map.needsUpdate = true;
  };
  return gate;
}

// Soft glow from the bright lights, sampled from progressively smaller mip levels.
function postProcess(texture, period) {
  const pass = new THREE.Scene();
  const material = new THREE.ShaderMaterial({
    uniforms: { period, image: { value: texture }, nitro: { value: 0 } },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv=uv;
        gl_Position=vec4(position.xy,0.,1.);
      }`,
    fragmentShader: `
      uniform sampler2D image;
      uniform float nitro, period;
      varying vec2 vUv;
      vec3 glow(float level){
        vec3 c=texture2D(image,vUv,level).rgb;
        return max(c-.115,0.);
      }
      void main(){
        vec2 p=vUv-.5;
        vec3 c=texture2D(image,vUv).rgb;
        c+=(period==1. ? .36 : 1.)*(.28*glow(2.)+.37*glow(4.)+.39*glow(5.));
        c/=1.+c*.25;
        c+=nitro*length(p)*vec3(.0,.064,.14);
        c*=1.07-.95*dot(p,p);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  pass.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
  return { pass, material };
}

export function createScene(canvas, labels) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: false, powerPreference: 'high-performance' });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(57, 1, 0.15, 650);
  const mirrorCam = camera.clone();
  const mirror = new THREE.WebGLRenderTarget(2, 2);
  const base = new THREE.WebGLRenderTarget(2, 2, {
    generateMipmaps: true,
    minFilter: THREE.LinearMipMapLinearFilter,
  });
  const climate = atmosphere(scene);
  const { pass, material } = postProcess(base.texture, climate.uniforms.period);
  const screenCam = new THREE.Camera();
  const road = asphalt(mirror.texture, climate.uniforms),
    dome = sky(climate.uniforms);
  scene.add(dome, road);
  let previousFrame = '';
  const animateCity = buildCity(scene, () => {
    previousFrame = '';
  });
  climate.illuminate(scene);
  const gate = gateModel();
  scene.add(gate);
  const vehicles = new Map();
  const cache = new Map();
  const point = new THREE.Vector3();
  let width = 0,
    height = 0,
    ratio = 1,
    camAngle = 0,
    dolly = 0,
    lastGate = '',
    view = 0;
  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(1.65, devicePixelRatio, Math.sqrt(2050000 / (width * height))) * ratio;
    const w = Math.max(2, Math.floor(width * scale)),
      h = Math.max(2, Math.floor(height * scale));
    renderer.setSize(w, h, false);
    base.setSize(w, h);
    mirror.setSize(Math.ceil(w * 0.42), Math.ceil(h * 0.42));
    camera.aspect = width / height;
  }
  resize();

  function drawVehicle(driver, local, dt) {
    const { id, name, car, index } = driver;
    let model = vehicles.get(id);
    if (!model) {
      if (!cache.has(index)) {
        const vehicle = createCar(PAINT[index]);
        climate.illuminate(vehicle);
        cache.set(index, vehicle);
      }
      const mesh = cache.get(index);
      const tag = document.createElement('div');
      tag.className = 'nametag';
      tag.style.setProperty('--paint', PAINT[index]);
      labels.appendChild(tag);
      model = { mesh, tag };
      scene.add(mesh);
      vehicles.set(id, model);
    }
    const { mesh, tag } = model;
    mesh.position.set(car.x, 0, car.z);
    mesh.rotation.y = -car.a;
    mesh.userData.update(dt, car.speed, car.steer, car.brake, car.boost);
    mesh.visible = local || distance(car, camera.position) > 2.6;
    tag.hidden = true;
    if (local || !mesh.visible || distance(car, camera.position) > 95) return;
    point.set(car.x, 2.15, car.z).project(camera);
    if (Math.abs(point.x) > 1 || Math.abs(point.y) > 1 || point.z > 1 || point.z < 0) return;
    tag.hidden = false;
    tag.textContent = name;
    tag.style.transform =
      'translate(' +
      ((point.x + 1) * width) / 2 +
      'px,' +
      ((1 - point.y) * height) / 2 +
      'px) translate(-50%,-100%)';
  }
  function follow(car, dt, snap) {
    const target = car.a - car.slip * 0.54;
    camAngle += angleDelta(target, camAngle) * (snap ? 1 : 1 - Math.exp(-dt * 9));
    dolly += ((car.boost ? 1 : 0) - dolly) * (1 - Math.exp(-dt * 5));
    const fov = 57 + Math.max(0, 1 - camera.aspect) * 34 + Math.abs(car.speed) * 0.102 + dolly * 6;
    camera.fov = fov;
    camera.updateProjectionMatrix();
    const backX = -Math.sin(camAngle),
      backZ = Math.cos(camAngle);
    let arm = (view ? 10 : 7.1) + Math.max(0, 1 - camera.aspect) * 2.6;
    // Shorten the chase arm before the camera could enter a building.
    for (const b of blocks) {
      if (Math.abs(b.x - car.x) > 60 || Math.abs(b.z - car.z) > 60) continue;
      const half = b.size / 2 + 0.4;
      for (let i = 1; i < arm; i += 0.45) {
        if (Math.abs(car.x + i * backX - b.x) < half && Math.abs(car.z + i * backZ - b.z) < half) {
          arm = i - 0.5;
          break;
        }
      }
    }
    const lift = Math.max(0, 6.6 - arm);
    const pitch = (view ? 0.237 : 0.064) + lift * 0.139;
    camera.position.set(car.x + backX * arm, (view ? 4.7 : 2.28) + lift * 0.23, car.z + backZ * arm);
    camera.rotation.set(-pitch, -camAngle, 0, 'YXZ');
    camera.updateMatrixWorld();
    mirrorCam.position.copy(camera.position);
    mirrorCam.position.y *= -1;
    mirrorCam.rotation.set(pitch, -camAngle, 0, 'YXZ');
    mirrorCam.projectionMatrix.copy(camera.projectionMatrix);
  }
  function draw(players, me, course, dt, time, snap, period = 0, weather = 0) {
    const resized = canvas.clientWidth !== width || canvas.clientHeight !== height;
    if (resized) resize();
    // Keep the last composited frame while parked away from the train.
    const parked =
      weather === 0 &&
      players.length === 1 &&
      !me.car.speed &&
      Math.abs(me.car.slip) < 0.001 &&
      Math.abs(angleDelta(camAngle, me.car.a)) < 0.001 &&
      dolly < 0.01 &&
      me.car.z > -50 &&
      me.car.z < 160;
    const key = parked ? [period, me.car.x, me.car.z, me.car.a, view, me.next, me.car.brake].join() : '';
    if (parked && key === previousFrame && !snap && !resized) return;
    previousFrame = key;
    climate.update(period, weather, time, me.car);
    follow(me.car, dt, snap);
    animateCity(time, camera.position);
    const target = course?.gates[me.next];
    gate.visible = !!target;
    const gateKey = target && [course.name, me.next].join();
    if (target && lastGate !== gateKey) {
      gate.position.set(target.x, 0, target.z);
      const prev = course.gates[me.next - 1] || { x: 0, z: 78 };
      gate.rotation.y = -heading(prev, target);
      gate.userData.label(me.next === course.gates.length - 1 ? 'FINISH' : 'CHECKPOINT  ' + (me.next + 1));
    }
    lastGate = gateKey;
    for (const [id, { mesh, tag }] of vehicles) {
      if (!players.some((p) => p.id === id)) {
        tag.remove();
        scene.remove(mesh);
        vehicles.delete(id);
      }
    }
    for (const p of players) drawVehicle(p, p === me, dt);
    climate.particles.visible = false;
    road.visible = false;
    dome.position.copy(mirrorCam.position);
    renderer.setRenderTarget(mirror);
    renderer.render(scene, mirrorCam);
    climate.particles.visible = weather !== 0;
    road.visible = true;
    dome.position.copy(camera.position);
    renderer.setRenderTarget(base);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    material.uniforms.nitro.value = dolly;
    renderer.render(pass, screenCam);
    return true;
  }
  return {
    draw,
    changeView() {
      view = 1 - view;
    },
    lowerResolution() {
      if (ratio > 0.58) {
        ratio *= 0.82;
        width = 0;
      }
    },
  };
}
