import { blocks, EDGE, STEP, LIMIT, pads, PAINT, SPAWN, clamp } from './world.js';

export function drawMap(canvas, course, drivers = [], me = null, zoom = false) {
  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  const range = zoom ? 185 : LIMIT + 32;
  const scale = size / (range * 2);
  const centerX = zoom ? clamp(me.car.x, -EDGE + range * 0.52, EDGE - range * 0.52) : 0;
  const centerZ = zoom ? clamp(me.car.z, -EDGE + range * 0.52, EDGE - range * 0.52) : 0;
  ctx.fillStyle = '#080e2b';
  ctx.fillRect(0, 0, size, size);
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.scale(scale, scale);
  ctx.translate(-centerX, -centerZ);
  ctx.fillStyle = '#485779';
  ctx.fillRect(-LIMIT, -LIMIT, 2 * LIMIT, 2 * LIMIT);
  for (const b of blocks) {
    ctx.fillStyle = b.water ? '#154867' : b.plaza ? '#282753' : '#131938';
    ctx.fillRect(b.x - b.size / 2, b.z - b.size / 2, b.size, b.size);
  }
  ctx.beginPath();
  for (let i = -EDGE; i <= EDGE; i += STEP) {
    ctx.moveTo(i, -LIMIT);
    ctx.lineTo(i, LIMIT);
    ctx.moveTo(-LIMIT, i);
    ctx.lineTo(LIMIT, i);
  }
  ctx.strokeStyle = '#8190b4';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = '#53c4ef';
  for (const p of pads) ctx.fillRect(p.x - 4, p.z - 5, 8, 10);
  function dot(pos, r, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(pos.x, pos.z, r, 0, Math.PI * 2);
    ctx.fill();
  }
  if (course) {
    const next = me?.next || 0;
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(SPAWN.x, SPAWN.z);
    for (const p of course.gates) ctx.lineTo(p.x, p.z);
    ctx.strokeStyle = '#fc45ae';
    ctx.lineWidth = zoom ? 7 : 14;
    ctx.stroke();
    for (const p of course.gates) dot(p, zoom ? 6 : 12, '#ff8aca');
    const target = course.gates[next];
    if (target) {
      dot(target, zoom ? 12 : 21, '#061931');
      dot(target, zoom ? 9 : 18, '#6cffee');
    }
  }
  for (const p of drivers) {
    if (p === me) continue;
    dot(p.car, zoom ? 9 : 16, '#111531');
    dot(p.car, zoom ? 6 : 12, PAINT[p.index]);
  }
  if (me) {
    ctx.translate(me.car.x, me.car.z);
    ctx.rotate(me.car.a);
    if (!zoom) ctx.scale(1.7, 1.7);
    ctx.fillStyle = '#64fff2';
    ctx.strokeStyle = '#07132d';
    ctx.lineWidth = 3;
    ctx.shadowBlur = 12;
    ctx.shadowColor = '#50fffa';
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.lineTo(13, 13);
    ctx.lineTo(0, 8);
    ctx.lineTo(-13, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  if (zoom) {
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 25px sans-serif';
    ctx.fillText('N', 26, 46);
  }
}

export function drawGauge(canvas, kmh) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 480, 420);
  ctx.save();
  ctx.translate(240, 225);
  const back = ctx.createRadialGradient(0, 0, 30, 0, 0, 210);
  back.addColorStop(0, '#050b24da');
  back.addColorStop(1, '#050b2410');
  ctx.fillStyle = back;
  ctx.fillRect(-220, -220, 440, 440);
  const angle = (i) => Math.PI * (0.79 + (i * 1.42) / 60);
  for (let i = 0; i <= 60; i++) {
    const active = i <= kmh / 4;
    ctx.beginPath();
    ctx.arc(0, 0, 196, angle(i), angle(i) + 0.052);
    ctx.lineWidth = i % 5 === 0 ? 26 : 16;
    ctx.strokeStyle = active ? (i > 45 ? '#ff459a' : '#55fff7') : i > 45 ? '#ff458ea0' : '#cedbfb8c';
    ctx.stroke();
  }
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#ffffff90';
  ctx.beginPath();
  ctx.arc(0, 0, 169, angle(0), angle(61));
  ctx.stroke();
  ctx.restore();
}
