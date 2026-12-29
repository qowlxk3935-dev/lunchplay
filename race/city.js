import * as THREE from './three.module.js';
import { blocks, pads, EDGE, LIMIT, STEP, HALF_ROAD } from './world.js';

function generator(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
const ice = '#39efff',
  rose = '#ff2595',
  sun = '#ffb653',
  violet = '#b784ff';
const colors = [ice, rose, violet, '#56a1ff', sun, '#50ffd4'];
const directions = [
  [0, 1],
  [1, 0],
  [0, -1],
  [-1, 0],
];

// Each tile in the atlas is a complete facade or a sign. Bake the light
// spill and small patterns here instead of drawing individual windows.
function artwork(onReady) {
  const rand = generator(119);
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = 2048;
  const ctx = sheet.getContext('2d');
  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  function tile(i, draw) {
    ctx.save();
    ctx.translate((i % 4) * 512, Math.floor(i / 4) * 512);
    ctx.beginPath();
    ctx.rect(0, 0, 512, 512);
    ctx.clip();
    draw();
    ctx.restore();
  }
  function rect(x, y, w, h, c) {
    ctx.fillStyle = c;
    ctx.fillRect(x, y, w, h);
  }
  function label(text, y, size, c, width = 474) {
    ctx.textAlign = 'center';
    ctx.fillStyle = c;
    ctx.font = '900 ' + size + 'px system-ui, sans-serif';
    ctx.fillText(text, 256, y, width);
  }
  const lightColors = ['#62dfff', '#b99eff', '#ff78a7', '#91acff', '#ffd591', '#09bfdf'];
  for (let i = 0; i < 6; i++)
    tile(i, () => {
      const tint = lightColors[i];
      rect(0, 0, 512, 512, '#101029');
      const cols = [14, 8, 12, 10, 7, 14][i];
      const rows = [23, 14, 26, 17, 11, 24][i];
      const w = 512 / cols,
        h = 512 / rows;
      for (let y = 0; y < rows; y++) {
        const floor = rand();
        for (let x = 0; x < cols; x++) {
          const lit = rand() < 0.31 && floor > 0.2;
          const intensity = lit ? 0.3 + rand() * 0.65 : 0.03 + rand() * 0.1;
          rect(x * w, y * h, w - 2, h - 1, '#191735');
          ctx.globalAlpha = intensity;
          rect(x * w + 2, y * h + 1, w - 5, h * 0.64, rand() < 0.8 ? tint : '#f6dcff');
          rect(x * w + 2, y * h + 1, w - 5, 1, '#fff');
          ctx.globalAlpha = 1;
          if (lit && rand() < 0.45) rect(x * w + 3, y * h + h * 0.3, rand() * w * 0.65, h * 0.45, '#211c4388');
          if (i % 2 === 1) rect(x * w + w / 2, y * h, 3, h, '#0c1124');
        }
        if (y % 5 === 0) rect(0, y * h, 512, 4, '#0b0d1e');
      }
      if (i === 0 || i === 3) {
        for (let x = 0; x < 512; x += 74) rect(x, 0, 7, 512, '#060b21');
      }
      if (i === 2) for (let y = 0; y < 512; y += 128) rect(0, y, 512, 3, rose);
      const g = ctx.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, '#11102c00');
      g.addColorStop(1, '#0a021e8a');
      rect(0, 0, 512, 512, g);
    });
  for (let i = 6; i <= 7; i++)
    tile(i, () => {
      const tint = i === 6 ? ice : rose;
      rect(0, 0, 512, 512, '#0b0e23');
      for (let k = 0; k < 8; k++) {
        const g = ctx.createLinearGradient(0, 180, 0, 495);
        g.addColorStop(0, tint);
        g.addColorStop(0.25, i === 6 ? '#1c66a4' : '#ba1a67');
        g.addColorStop(1, '#111827');
        rect(6 + k * 64, 178, 58, 303, g);
        rect(6 + k * 64, 384, 58, 6, '#16172d');
        for (let j = 0; j < 22; j++) rect(k * 64 + 6, 190 + j * 13, 58, 3, '#01042745');
      }
      ctx.shadowBlur = 19;
      ctx.shadowColor = tint;
      label(i === 6 ? 'N I T R O    24' : '별빛 상가', 121, 70, tint);
      rect(0, 159, 512, 11, '#ecfcff');
      rect(0, 485, 512, 6, tint);
    });
  const signs = ['네온시티', '夜間飛行', '모터클럽', 'LUNA'];
  signs.forEach((s, i) =>
    tile(8 + i, () => {
      const tint = [ice, rose, '#ffb82b', '#e1baff'][i];
      rect(0, 0, 512, 512, '#0c0829');
      ctx.shadowBlur = 26;
      ctx.shadowColor = tint;
      ctx.strokeStyle = tint;
      ctx.lineWidth = 12;
      ctx.strokeRect(20, 14, 472, 484);
      ctx.scale(1, 0.27);
      [...s].forEach((c, j) => label(c, 446 + j * 435, 420, tint, 386));
    })
  );
  for (let i = 0; i < 3; i++)
    tile(12 + i, () => {
      const tint = [rose, ice, '#fc8c2f'][i];
      rect(0, 0, 512, 512, ['#200739', '#0a2040', '#241235'][i]);
      ctx.shadowBlur = 18;
      ctx.shadowColor = tint;
      ctx.strokeStyle = tint;
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.arc(256, 199, 138, 0, Math.PI * 2);
      ctx.stroke();
      ctx.save();
      ctx.translate(206, 149);
      ctx.transform(1, 0, -0.4, 1, 0, 0);
      for (let k = 0; k < 3; k++) rect(10 + k * 51, 0, 36, 100, tint);
      ctx.restore();
      ctx.scale(1, 0.78);
      label(['MIDNIGHT', 'SHIFT', '아케이드'][i], 568, 106, '#fff');
      rect(12, 615, 488, 6, tint);
    });
  const poster = new Image();
  poster.onload = () => {
    tile(15, () => {
      ctx.drawImage(poster, 0, 0, 512, 512);
      for (let y = 0; y < 512; y += 4) rect(0, y, 512, 1, '#1406254a');
    });
    map.needsUpdate = true;
    onReady();
  };
  poster.src = new URL('./visor.webp', import.meta.url);
  return map;
}

// Batch by block so that distant street furniture can be culled separately.
class Batch {
  constructor() {
    this.boxes = [];
    this.verts = [];
    this.uv = [];
  }
  box(x, y, z, w, h, d, color, angle = 0) {
    this.boxes.push({ x, y, z, w, h, d, color, angle });
  }
  panel(x, y, z, face, w, h, tile) {
    const [nx, nz] = directions[face];
    const u = (tile % 4) * 0.25,
      v = 1 - Math.floor(tile / 4) * 0.25;
    for (const [s, t] of [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 0],
      [1, 1],
      [0, 1],
    ]) {
      this.verts.push(x + nz * w * (s - 0.5), y + h * (t - 0.5), z - nx * w * (s - 0.5));
      this.uv.push(u + 0.002 + 0.246 * s, v - 0.248 + 0.246 * t);
    }
  }
  build(parent, material) {
    const dummy = new THREE.Object3D();
    const mesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(),
      new THREE.MeshBasicMaterial(),
      this.boxes.length
    );
    const color = new THREE.Color();
    this.boxes.forEach(({ x, y, z, w, h, d, color: c, angle }, i) => {
      dummy.position.set(x, y, z);
      dummy.scale.set(w, h, d);
      dummy.rotation.y = angle;
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, color.set(c));
    });
    parent.add(mesh);
    if (this.verts.length) {
      const panels = new THREE.BufferGeometry();
      panels.setAttribute('position', new THREE.Float32BufferAttribute(this.verts, 3));
      panels.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
      parent.add(new THREE.Mesh(panels, material));
    }
  }
}

function street(batch, block, face, accent, rand) {
  const [nx, nz] = directions[face];
  const size = block.size;
  const x = block.x + (nx * size) / 2,
    z = block.z + (nz * size) / 2;
  const vertical = !!nx;
  function box(offset, out, y, w, h, d, color) {
    batch.box(
      x + offset * nz + nx * out,
      y,
      z - offset * nx + nz * out,
      vertical ? d : w,
      h,
      vertical ? w : d,
      color
    );
  }
  function panel(offset, out, y, w, h, tile) {
    batch.panel(x + offset * nz + nx * out, y, z - offset * nx + nz * out, face, w, h, tile);
  }
  box(0, 0.12, 0.16, size, 0.32, 0.34, '#464266');
  box(0, 0.2, 0.29, size, 0.054, 0.24, accent);
  if (block.water) {
    box(0, 0.05, 0.56, size, 0.85, 0.38, '#202444');
    box(0, 0.05, 1, size, 0.08, 0.42, ice);
    return;
  }
  if (block.i < -1 && !block.plaza) {
    // Amber lanterns outline the night market.
    for (let k = -4; k <= 4; k++) {
      box(k * 8, -1.24, 5.3, 0.09, 1, 0.09, '#10081b');
      box(k * 8, -1.24, 4.8, 0.86, 1.18, 0.86, '#fc5039');
      box(k * 8, -1.24, 4.8, 0.88, 0.65, 0.88, '#ffc257');
    }
  }
  // Storefronts, set back behind a lit sidewalk.
  const n = size > 40 ? 6 : 2;
  const w = (size - 6) / n;
  for (let i = 0; i < n; i++) {
    const pos = (i - (n - 1) / 2) * w;
    box(pos, -3.4, 3.15, w, 6.3, 1.9, '#111329');
    panel(pos, -2.4, 2.85, w - 0.74, 5.45, (i + (face === 3 ? 1 : 0)) % 3 === 0 ? 7 : 6);
    box(pos, -2.32, 5.85, w - 0.3, 0.13, 0.58, accent);
    box(pos, -2.4, 0.95, w - 0.6, 0.06, 0.4, '#433879');
  }
  if (block.plaza) return;
  const side = face === 1 ? 1 : -1;
  const isStart = block.j === 0 && ((block.i === 0 && face === 3) || (block.i === -1 && face === 1));
  const tile = isStart ? (side === 1 ? 13 : 15) : 12 + Math.floor(rand() * 4);
  const offset = isStart ? side * 7 : (rand() - 0.5) * 36;
  box(offset, -2.36, 14, 14.9, 14.9, 1, '#06081e');
  box(offset, -1.82, 14, 14.6, 14.6, 0.1, accent);
  panel(offset, -1.74, 14, 14.3, 14.3, tile);
  for (const k of [-1, 1]) {
    const pos = k * (isStart && side * k < 0 ? 14 : 31);
    box(pos, -1.68, 13.5, 4.1, 19, 1.5, '#100d26');
    panel(pos, -0.89, 13.5, 4, 18.8, isStart ? (side === 1 ? 8 : 9) : 8 + Math.floor(rand() * 4));
    box(pos, -1.68, 23.1, 4.1, 0.2, 1.5, accent);
  }
  for (let i = -1; i <= 1; i++) {
    const p = i * 34 + 5;
    box(p, -0.59, 3.9, 0.22, 7.8, 0.25, '#252447');
    box(p, -0.55, 3.6, 0.085, 6, 0.26, accent);
    box(p, 0.8, 7.8, 0.2, 0.17, 3.1, '#2d2f4e');
    box(p, 1.6, 7.7, 0.37, 0.11, 1.8, '#b0edff');
    box(p, -0.55, 0.51, 0.58, 1, 0.58, '#232142');
    box(p, -0.55, 0.8, 0.62, 0.24, 0.62, accent);
  }
  // Cantilevered signals by each intersection.
  box(-41, -0.6, 3.25, 0.22, 6.5, 0.22, '#312446');
  box(-41, 2.2, 6.5, 0.22, 0.22, 6, '#312446');
  box(-41, 4, 6.24, 0.58, 0.86, 2.5, '#101226');
  for (let i = 0; i < 3; i++) box(-41, 3.28 + i * 0.72, 6.23, 0.6, 0.37, 0.42, i === 2 ? '#41ffbe' : '#543458');
}

function skyscraper(batch, x, z, w, h, style, accent, rand) {
  const crown = rand() > 0.55;
  batch.box(x, h * 0.5 + 3, z, w, h, w, '#101029');
  const levels = Math.ceil(h / 50);
  for (let f = 0; f < 4; f++) {
    const [nx, nz] = directions[f];
    for (let level = 0; level < levels; level++) {
      batch.panel(
        x + nx * (w * 0.5 + 0.04),
        3 + ((level + 0.5) * h) / levels,
        z + nz * (w * 0.5 + 0.04),
        f,
        w,
        h / levels,
        style
      );
    }
    const side = w / 2 - 0.48;
    batch.box(x + nx * side + nz * side, h * 0.5 + 3, z + nz * side - nx * side, 1.3, h, 1.3, '#101331');
  }
  if (crown) {
    batch.box(x, h + 5, z, w * 0.8, 5, w * 0.8, '#232143');
    batch.box(x, h + 7.5, z, w * 0.8, 0.48, w * 0.8, accent);
    batch.box(x, h + 13, z, 0.65, 14, 0.65, '#100d29');
    batch.box(x, h + 20, z, 0.85, 1.1, 0.85, '#ff3873');
    for (let k = 0; k < 3; k++) batch.box(x, h + 2 - k * 2.3, z, w + 0.75, 0.47, w + 0.75, accent);
  } else {
    batch.box(x, h + 3, z, w + 0.2, 0.72, w + 0.2, accent);
    batch.box(x + w * 0.5, h * 0.5 + 5, z + w * 0.5, 0.55, h - 4, 0.55, accent);
    batch.box(x - w * 0.5, h * 0.5 + 5, z - w * 0.5, 0.55, h - 4, 0.55, accent);
  }
}

function blockDetails(batch, block, rand) {
  const { x, z, i, j, size, water, plaza } = block;
  batch.box(x, water ? 0.02 : 0.1, z, size, water ? 0.08 : 0.2, size, water ? '#126997' : '#302949');
  if (!water) {
    batch.box(x, 3.8, z, size - 6, 7, size - 6, '#14132c');
    if (plaza) {
      skyscraper(batch, x, z, 27, 122, 0, ice, rand);
      for (let k = 0; k < 6; k++) batch.box(x, 11 + k * 3, z, 33, 0.42, 33, rose, k * 0.08);
    } else {
      for (const dx of [-1, 1])
        for (const dz of [-1, 1]) {
          const style = Math.floor(rand() * 6);
          let height = 23 + Math.floor(rand() ** 1.45 * 90);
          if (Math.abs(x + dx * 20) < 40 && j < 0) height = Math.min(height, 20 + rand() * 9);
          const wide = 29 + rand() * 9;
          skyscraper(batch, x + dx * 20, z + dz * 20, wide, height, style, colors[style], rand);
        }
    }
  }
}

function harborWheel(scene) {
  const wheel = new THREE.Group();
  wheel.position.set(-STEP * 1.5, 42, STEP * 3.5);
  for (const [radius, color] of [
    [39, ice],
    [36, rose],
    [8, violet],
  ]) {
    wheel.add(
      new THREE.Mesh(new THREE.TorusGeometry(radius, 0.43, 5, 84), new THREE.MeshBasicMaterial({ color }))
    );
  }
  const arm = new THREE.BoxGeometry(0.26, 38, 0.3);
  const pod = new THREE.BoxGeometry(3.6, 2.8, 3.4);
  const trim = new THREE.MeshBasicMaterial({ color: '#bba3ff' });
  const light = new THREE.MeshBasicMaterial({ color: '#ff679e' });
  const cabins = [];
  for (let i = 0; i < 24; i++) {
    const spoke = new THREE.Group();
    spoke.rotation.z = (i * Math.PI) / 12;
    const metal = new THREE.Mesh(arm, trim);
    metal.position.y = 19;
    const cabin = new THREE.Mesh(pod, light);
    cabin.position.y = 39;
    spoke.add(metal, cabin);
    cabins.push(cabin);
    wheel.add(spoke);
  }
  scene.add(wheel);
  return (time) => {
    wheel.rotation.z = time * 0.077;
    for (const cabin of cabins) cabin.rotation.z = -cabin.parent.rotation.z - wheel.rotation.z;
  };
}

export function buildCity(scene, onReady) {
  const rand = generator(954);
  const material = new THREE.MeshBasicMaterial({ map: artwork(onReady) });
  const neighborhoods = [];
  for (const block of blocks) {
    const { x, z, i, j } = block;
    const batch = new Batch();
    const towers = new THREE.Group(),
      streetLevel = new THREE.Group();
    blockDetails(batch, block, rand);
    batch.build(towers, material);
    const details = new Batch();
    const accent = i < -1 ? sun : i >= 1 ? '#6affba' : colors[Math.abs(i * 3 + j * 5) % colors.length];
    for (let face = 0; face < 4; face++) {
      const downtown = i === 0 || i === -1;
      street(details, block, face, downtown && face === 1 ? ice : downtown && face === 3 ? rose : accent, rand);
    }
    details.build(streetLevel, material);
    scene.add(towers, streetLevel);
    neighborhoods.push({ x, z, towers, streetLevel });
  }
  const features = new Batch();
  const spin = harborWheel(scene);
  features.box(-STEP * 1.5, 21, STEP * 3.5, 3, 42, 4, '#303558');
  // Illuminated canopy on the park avenue.
  for (let k = 0; k < 9; k++) {
    const z = STEP * 0.18 + k * 9;
    const c = k % 2 ? ice : '#91ffa7';
    for (const side of [-1, 1]) {
      features.box(2 * STEP + side * 12.4, 5, z, 0.5, 10, 0.8, c);
    }
    features.box(2 * STEP, 10, z, 25, 0.3, 0.8, c);
  }
  for (const { x, z } of pads) {
    features.box(x, 0.014, z, 7, 0.02, 5.6, '#174667');
    for (let i = -1; i <= 1; i++)
      for (let side of [-1, 1]) {
        features.box(x + side * 1.55, 0.032, z + i * 1.6, 3.4, 0.02, 0.44, '#55fff7', -side * 0.31);
      }
  }
  for (const [nx, nz] of directions) {
    const w = LIMIT * 2 + 2;
    features.box(nx * (LIMIT + 1), 0.75, nz * (LIMIT + 1), nx ? 1 : w, 1.5, nz ? 1 : w, '#262c51');
    features.box(nx * (LIMIT + 1), 1.53, nz * (LIMIT + 1), nx ? 1 : w, 0.13, nz ? 1 : w, rose);
    for (let k = -18; k <= 18; k++) {
      const p = EDGE + 44 + rand() * 50;
      if ((nz === 1 && Math.abs(k) < 13) || (nz === -1 && Math.abs(k) <= 1)) continue;
      skyscraper(
        features,
        nx * p + nz * k * 27,
        nz * p - nx * k * 27,
        22,
        20 + rand() * 94,
        k % 2 ? 1 : 0,
        ice,
        rand
      );
    }
  }
  // A raised metro line crosses the city and continues beyond its edge.
  const lineZ = -STEP * 1.52;
  features.box(0, 9, lineZ, 1020, 1.3, 7, '#181938');
  features.box(0, 9, lineZ, 1020, 0.18, 7.2, violet);
  for (let i = -4; i <= 4; i++) {
    for (const dx of [-1, 1]) features.box(i * STEP + dx * (HALF_ROAD + 1), 4.5, lineZ, 1.6, 9, 3, '#2e2453');
  }
  features.build(scene, material);
  const train = new THREE.Group(),
    cars = new Batch();
  for (let i = 0; i < 5; i++) {
    cars.box(i * 17, 11.2, lineZ, 16.7, 3, 3.6, '#716d97');
    cars.box(i * 17, 11.3, lineZ, 16.8, 1.5, 3.65, '#171d46');
    for (let j = -4; j <= 4; j++) cars.box(i * 17 + j * 1.7, 11.3, lineZ, 1.48, 1.2, 3.72, '#7efbff');
    cars.box(i * 17, 10.3, lineZ, 16.7, 0.2, 3.8, rose);
  }
  cars.build(train, material);
  scene.add(train);
  return (time, position) => {
    spin(time);
    train.position.x = ((time * 21) % 1100) - 590;
    for (const { x, z, towers, streetLevel } of neighborhoods) {
      const distance = Math.hypot(x - position.x, z - position.z);
      streetLevel.visible = distance < 215;
      towers.visible = distance < 442;
    }
  };
}
