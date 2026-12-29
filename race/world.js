export const STEP = 110;
export const EDGE = STEP * 4;
export const LIMIT = EDGE + 11;
export const HALF_ROAD = 12;
export const GATE_RADIUS = 16;
export const MAX_PLAYERS = 8;
export const PAINT = ['#e5efff', '#f52f91', '#2ee9ff', '#ffae25', '#a692ff', '#7cffbb', '#ff5647', '#388bff'];
export const SPAWN = { x: 0, z: 78, a: 0 };
export const FREE = -1;
export const RACE_SECONDS = 180;

export const courses = [
  {
    name: '네온 루프',
    gates: [
      [0, 0],
      [0, -2],
      [2, -2],
      [2, 1],
      [0, 1],
      [0, 0],
    ],
  },
  {
    name: '항구 스프린트',
    gates: [
      [0, 0],
      [-2, 0],
      [-2, 2],
      [-4, 2],
      [-4, 4],
      [1, 4],
      [1, 2],
      [0, 2],
      [0, 0],
    ],
  },
  {
    name: '메트로 그랑프리',
    gates: [
      [0, -1],
      [1, -1],
      [1, -4],
      [4, -4],
      [4, 3],
      [2, 3],
      [2, 1],
      [-3, 1],
      [-3, -2],
      [-1, -2],
      [-1, 0],
      [0, 0],
    ],
  },
].map((course) => {
  let previous = SPAWN,
    distance = 0;
  const gates = course.gates.map(([col, row]) => {
    const x = col * STEP,
      z = row * STEP;
    distance += Math.hypot(x - previous.x, z - previous.z);
    previous = { x, z };
    return previous;
  });
  return { name: course.name, gates, distance };
});

export function district({ x, z }) {
  if (z > STEP * 2) return '루나 하버';
  if (z < -STEP * 2) return '스카이라인';
  if (x < -STEP) return '미드나잇 마켓';
  if (x > STEP) return '일렉트릭 파크';
  return '네온 시티';
}

// The renderer, collision solver and minimap share one plan in metres.
export const blocks = [];
export const pads = [];
for (let i = -4; i < 4; i++) {
  for (let j = -4; j < 4; j++) {
    const water = j === 3 && i !== 1;
    const plaza = (i === 1 && j === 0) || (i === -3 && j === -2);
    const inset = plaza ? 36 : HALF_ROAD;
    blocks.push({
      x: (i + 0.5) * STEP,
      z: (j + 0.5) * STEP,
      i,
      j,
      water,
      plaza,
      size: STEP - inset * 2,
    });
    if ((i * 5 + j) % 3 === 0 && (i || j)) {
      pads.push({ x: i * STEP, z: (j + 0.5) * STEP });
    }
  }
}

export function heading(from, to) {
  return Math.atan2(to.x - from.x, from.z - to.z);
}
export const angleDelta = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);

export function spawn(index, grid = false) {
  const x = grid ? ((index % 4) - 1.5) * 4 : [0, -4, 4, 8, -8, 0, 4, -4][index];
  const z = SPAWN.z + (grid ? Math.floor(index / 4) : Math.floor(index / 5)) * 7;
  return {
    x,
    z,
    a: 0,
    speed: 0,
    slip: 0,
    steer: 0,
    energy: 1,
    empty: false,
    boost: false,
    brake: false,
    drift: false,
    pad: 0,
  };
}

export function resetCar(car, index, course, next) {
  const fresh = spawn(index, !!course);
  if (course && next > 0 && next < course.gates.length) {
    const previous = course.gates[next - 1];
    Object.assign(fresh, previous, { a: heading(previous, course.gates[next]), energy: car.energy });
  }
  Object.assign(car, fresh);
}

export const keys = { gas: 1, reverse: 2, left: 4, right: 8, boost: 16, drift: 32 };

function collide(car) {
  const x = clamp(car.x, -LIMIT, LIMIT);
  const z = clamp(car.z, -LIMIT, LIMIT);
  let hit = x !== car.x || z !== car.z;
  car.x = x;
  car.z = z;
  const i = Math.floor(x / STEP) + 4;
  const j = Math.floor(z / STEP) + 4;
  if (i >= 0 && i < 8 && j >= 0 && j < 8) {
    const block = blocks[i * 8 + j];
    const margin = block.size / 2 + 1.65;
    const dx = x - block.x,
      dz = z - block.z;
    if (Math.abs(dx) < margin && Math.abs(dz) < margin) {
      if (Math.abs(dx) > Math.abs(dz)) car.x = block.x + Math.sign(dx) * margin;
      else car.z = block.z + Math.sign(dz) * margin;
      hit = true;
    }
  }
  if (hit) {
    car.slip = 0;
    car.speed *= -0.18;
  }
  return hit;
}

// Substep at <= 1/60 s so narrow turns and collisions survive slow frames.
export function drive(car, buttons, dt) {
  const gas = !!(buttons & keys.gas),
    reverse = !!(buttons & keys.reverse);
  const turn = Number(!!(buttons & keys.right)) - Number(!!(buttons & keys.left));
  const speed = Math.abs(car.speed);
  car.brake = reverse && car.speed > 0.5;
  car.drift = !!(buttons & keys.drift) && speed > 6;
  car.steer += (turn - car.steer) * (1 - Math.exp(-dt * 13));
  car.pad = Math.max(0, car.pad - dt);
  if (!car.pad && car.speed > 4 && pads.some((p) => Math.abs(p.x - car.x) < 3.5 && Math.abs(p.z - car.z) < 2.8)) {
    car.pad = 1.25;
    car.energy = 1;
  }
  car.boost = !reverse && (car.pad > 0 || (!!(buttons & keys.boost) && car.energy > 0 && !car.empty));
  car.energy = clamp(car.energy + dt * (car.boost ? -0.32 : car.drift ? 0.32 : 0.105), 0, 1);
  if (!car.energy) car.empty = true;
  if (car.energy > 0.24) car.empty = false;
  if (car.boost) car.speed += 33 * dt;
  else if (reverse) car.speed -= (car.speed > 0 ? 28 : 11) * dt;
  else if (gas) car.speed += (car.speed < 0 ? 32 : 16) * dt;
  else car.speed -= Math.sign(car.speed) * Math.min(speed, 5.5 * dt);
  car.speed *= Math.exp(-dt * (0.07 + (car.drift ? 0.56 : 0.08 * Math.abs(car.steer))));
  if (!car.boost && car.speed > 46) car.speed = Math.max(46, car.speed - 14 * dt);
  car.speed = clamp(car.speed, -14, 66);
  const steering = car.steer * Math.sign(car.speed) * Math.min(1, speed / 6);
  car.a += dt * steering * (car.drift ? 2.65 : 2.2 - Math.min(speed, 50) * 0.021);
  if (!turn && speed > 4) {
    const axis = Math.round(car.a / (Math.PI / 2)) * (Math.PI / 2);
    if (Math.abs(axis - car.a) < 0.135) car.a += (axis - car.a) * dt * 6;
  }
  car.slip += ((car.drift ? 0.57 : 0.055) * steering - car.slip) * dt * (car.drift ? 5 : 9);
  car.x += Math.sin(car.a - car.slip) * car.speed * dt;
  car.z -= Math.cos(car.a - car.slip) * car.speed * dt;
  const impact = collide(car);
  return impact && speed > 6;
}
