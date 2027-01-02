// Shared lighting rig for the three outdoor tracks. Everything is local to a
// single viewer, including the environment probe and reflection buffers.
import { makeSurfaces } from './surfaces.js';
import { populate, trafficCar } from './scenery.js';

export function daylight(T, renderer, scene, mobile) {
  const beach = mCourseId === 'beach', snow = mCourseId === 'snow';
  const sun = new T.DirectionalLight(beach ? 0xffdfa6 : snow ? 0xfff3dd : 0xffe5c0, beach ? 3.1 : 2.9);
  const direction = new T.Vector3(beach ? 1 : -1, snow ? 1.02 : 1.22, beach ? .64 : .72).normalize();
  const skyLight = new T.HemisphereLight(snow ? 0x94ceff : 0xadd7ff, beach ? 0xf5af7e : 0x8696b0, .68);
  scene.add(sun, sun.target, skyLight);
  sun.layers.enable(1);
  skyLight.layers.enable(1);
  scene.fog = new T.FogExp2(beach ? 0xaedceb : snow ? 0xc3dbf0 : 0xcad9ea, snow ? .018 : .015);
  renderer.toneMappingExposure = beach ? .97 : snow ? .88 : 1;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  sun.castShadow = true;
  const shadow = sun.shadow;
  Object.assign(shadow.camera, { left: -16, right: 16, bottom: -16, top: 16, near: .5, far: 85 });
  shadow.camera.updateProjectionMatrix();
  shadow.normalBias = .025;
  shadow.bias = -.00018;

  let seed = 783291;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const mirror = new T.WebGLRenderTarget(2, 2, {
    generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter,
  });
  const mirrorCam = new T.PerspectiveCamera();
  mirrorCam.layers.set(1);
  const projection = new T.Matrix4(), strength = { value: 0 }, clock = { value: 0 };
  const surfaces = makeSurfaces(T, random, direction, clock, projection, mirror.texture, strength);
  const dome = new T.Mesh(new T.SphereGeometry(550, 32, 16), surfaces.sky);
  dome.renderOrder = -5;
  const skyGroup = new T.Group();
  skyGroup.add(dome);
  scene.add(skyGroup);
  let probe;
  function moveLight(point) {
    sun.target.position.copy(point);
    sun.position.copy(point).addScaledVector(direction, 43);
  }

  function prepare(chunks) {
    scene.traverse(o => {
      if (!o.isMesh) return;
      const mat = o.material;
      if (mat.isMeshStandardMaterial) {
        o.receiveShadow = true;
        o.castShadow = !mat.userData.ground && !mat.transparent && !mat.vertexColors;
        mat.shadowSide = T.DoubleSide;
        mat.envMapIntensity = mat.metalness > .26 ? .77 : .36;
      }
      if (!mat.userData.ground && !mat.transparent) o.layers.enable(1);
    });
    // Capture actual facades, trees, sky and colored rails once at track level.
    // A filtered probe is cheap to sample even for the full field of marbles.
    const size = mobile ? 64 : 128;
    const cube = new T.WebGLCubeRenderTarget(size);
    const cam = new T.CubeCamera(.12, 640, cube);
    cam.position.set(mCenter(13), mBase(13) + 1.4, 13);
    dome.position.copy(cam.position);
    moveLight(cam.position);
    const generator = new T.PMREMGenerator(renderer);
    for (const ch of chunks) ch.mesh.visible = ch.start < 46 && ch.end > -20;
    try {
      cam.update(renderer, scene);
      probe = generator.fromCubemap(cube.texture);
      scene.environment = probe.texture;
    } finally {
      for (const ch of chunks) ch.mesh.visible = true;
      cube.dispose();
      generator.dispose();
    }
    renderer.shadowMap.enabled = true;
  }

  const normal = new T.Vector3(), forward = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  function align(object, p, y) {
    const d = .025;
    const slope = M_clamp((mFloor(p.x, p.z + d) - mFloor(p.x, p.z - d)) / (2*d), -.8, .8);
    normal.set((mFloor(p.x-d,p.z)-mFloor(p.x+d,p.z))/(2*d), 1, -slope).normalize();
    object.quaternion.setFromUnitVectors(forward.set(0,0,1), normal);
    object.position.y = y + .018;
  }

  function update(camera, target, time, overview, quality, level) {
    clock.value = time;
    const economy = quality === 'fast' || (quality === 'auto' && level > 0);
    const resolution = economy ? 512 : quality === 'high' && !mobile ? 2048 : 1024;
    if (shadow.mapSize.x !== resolution) {
      shadow.map?.dispose();
      shadow.map = null;
      shadow.mapSize.setScalar(resolution);
    }
    moveLight(target);
    dome.position.copy(camera.position);
    // The overview looks down from above the whole course, well outside the
    // chase camera's shadow volume. Don't let the distance haze hide it.
    scene.fog.density = overview ? .00065 : snow ? .018 : .015;
    strength.value = 0;
    renderer.shadowMap.autoUpdate = true;
    if (overview || economy) return;

    // Mirror about the local grade. Only above-surface meshes are on layer 1;
    // never sample the render target while writing it.
    const z = target.z;
    const slope = M_clamp((mBase(z+.15)-mBase(z-.15))/.30, -.7,.4);
    normal.set(0,1,-slope).normalize();
    const height = normal.y * (camera.position.y - mBase(z)) + normal.z * (camera.position.z - z);
    if (height < .12) return;
    const w = Math.max(2, Math.floor(Math.min(renderer.domElement.width*.52, mobile ? 320 : 640)));
    const h = Math.max(2, Math.floor(w / camera.aspect));
    mirror.setSize(w,h);
    mirrorCam.position.copy(camera.position).addScaledVector(normal, -2*height);
    forward.subVectors(target,camera.position).reflect(normal).add(mirrorCam.position);
    mirrorCam.up.copy(up).reflect(normal);
    mirrorCam.lookAt(forward);
    mirrorCam.projectionMatrix.copy(camera.projectionMatrix);
    mirrorCam.updateMatrixWorld();
    projection.multiplyMatrices(mirrorCam.projectionMatrix, mirrorCam.matrixWorldInverse);
    renderer.setRenderTarget(mirror);
    renderer.render(scene, mirrorCam);
    renderer.setRenderTarget(null);
    // Reuse the shadow map produced in the mirror pass.
    renderer.shadowMap.autoUpdate = false;
    strength.value = 1;
  }

  return {
    trafficCar, deck: surfaces.deck, marble: surfaces.marble, align, prepare, update,
    buildScenery: tools => populate(T, tools, surfaces, random),
    dispose() {
      shadow.dispose();
      mirror.dispose();
      surfaces.dispose();
      probe?.dispose();
    },
  };
}
