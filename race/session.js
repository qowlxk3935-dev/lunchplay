import { createNetwork } from './network.js';
import {
  FREE,
  MAX_PLAYERS,
  RACE_SECONDS,
  GATE_RADIUS,
  courses,
  spawn,
  resetCar,
  drive,
  distance,
  angleDelta,
  keys,
  heading,
  clamp,
  SPAWN,
} from './world.js';

const rivals = ['루나', '제로', '카이', '노바', '아라', '레오', '솔'];

// Aim ahead along the current street, braking before the next corner.
// Bots submit the same controls as players and use the same physics.
function botInput({ car, next, index }, gates) {
  const gate = gates[next];
  const previous = gates[next - 1] || SPAWN;
  const lane = ((index % 4) - 1.5) * 2.1;
  const target = previous.x === gate.x
    ? { x: gate.x + lane, z: car.z + clamp(gate.z - car.z, -22, 22) }
    : { x: car.x + clamp(gate.x - car.x, -22, 22), z: gate.z + lane };
  const error = angleDelta(heading(car, target), car.a + car.steer * 0.12);
  const turn = Math.abs(error) < 0.08 ? 0 : error > 0 ? keys.right : keys.left;
  const corner = distance(car, gate) < 45 || Math.abs(error) > 0.27;
  const speed = corner ? 19 : 26 + ((index * 5) % 7) * 2.5;
  const pedal = car.speed < speed ? keys.gas : car.speed > speed + 1 ? keys.reverse : 0;
  return turn | pedal;
}

const HOST = 'host';
const now = () => performance.now() / 1000;
const driver = (id, name, index) => ({
  id,
  name,
  index,
  car: spawn(index),
  buttons: 0,
  next: 0,
  finish: 0,
  reset: 0,
});

export class Session {
  constructor(name, event) {
    this.event = event;
    this.id = HOST;
    this.guestId = null;
    this.drivers = [driver(HOST, name, 0)];
    this.courseId = FREE;
    this.period = 0;
    this.weather = 0;
    this.round = 0;
    this.room = '';
    this.status = '';
    this.startAt = 0;
    this.results = null;
    this.lastTick = now();
    this.lastFrame = 0;
    this.lastInput = 0;
    this.buttons = 0;
  }

  get me() {
    return this.drivers.find((p) => p.id === this.id);
  }
  get host() {
    return this.id === HOST;
  }
  get course() {
    return courses[this.courseId];
  }
  get elapsed() {
    return now() - this.startAt;
  }

  connect(room, name, hosting) {
    this.me.name = name;
    this.room = room;
    const net = createNetwork({
      onJoin: (id) => {
        if (!hosting) net.send(HOST, { type: 'hello', name });
        else
          setTimeout(() => {
            if (!this.drivers.some((p) => p.id === id)) net.disconnect(id);
          }, 5000);
      },
      onData: (id, data) => {
        if (hosting) this.hostReceive(id, data);
        else this.guestReceive(data);
      },
      onLeave: (id) => {
        if (!hosting) this.leave('방장과 연결이 끊겼어요.');
        else {
          const p = this.drivers.find((p) => p.id === id);
          if (!p) return;
          this.drivers = this.drivers.filter((p) => p.id !== id);
          this.event('roster', p.name + ' 님이 나갔어요.');
          this.broadcast();
        }
      },
      onStatus: (status) => {
        if (status === 'failed')
          return this.leave('게임방에 연결할 수 없어요. 방장과 네트워크 상태를 확인해 주세요.');
        this.status = status;
        this.event('status');
      },
    });
    this.net = net;
    if (hosting) net.host(room);
    else net.join(room);
  }

  leave(reason) {
    const name = this.me.name;
    this.net?.close();
    Object.assign(this, new Session(name, this.event));
    this.net = null;
    this.event('leave', reason);
  }

  hostReceive(id, data) {
    const p = this.drivers.find((p) => p.id === id);
    if (!p) {
      if (data.type !== 'hello' || typeof data.name !== 'string' || !data.name.trim()) return;
      if (this.course || this.drivers.length >= MAX_PLAYERS) {
        this.net.send(id, {
          type: 'reject',
          reason: this.course ? '레이스 중이에요. 종료 후 입장해 주세요.' : '게임방이 가득 찼어요.',
        });
        const net = this.net;
        setTimeout(() => net.disconnect(id), 500);
        return;
      }
      const index = Array.from({ length: MAX_PLAYERS }, (_, i) => i).find(
        (i) => !this.drivers.some((d) => d.index === i)
      );
      const guest = driver(id, data.name.trim().slice(0, 12), index);
      this.drivers.push(guest);
      this.net.send(id, { type: 'welcome', id });
      this.broadcast();
      this.event('roster', guest.name + ' 님이 합류했어요.');
    } else if (data.round === this.round) {
      if (data.type === 'drive' && Number.isInteger(data.buttons)) {
        p.buttons = data.buttons & 63;
        p.lastSeen = now();
      }
      if (data.type === 'reset' && (!p.lastReset || now() - p.lastReset > 1)) {
        this.recover(p);
        p.lastReset = now();
      }
    }
  }

  broadcast() {
    if (!this.host || !this.net || this.drivers.length === 1) return;
    this.lastFrame = now();
    this.net.broadcast(
      {
        type: 'frame',
        round: this.round,
        course: this.courseId,
        period: this.period,
        weather: this.weather,
        elapsed: this.elapsed,
        drivers: this.drivers.map(({ id, name, index, car, next, finish, reset, buttons, bot }) => ({
          id,
          bot,
          name,
          index,
          car,
          next,
          finish,
          reset,
          buttons: id === HOST ? this.buttons : buttons,
        })),
        results: this.results,
      },
      this.drivers.filter((p) => p.id !== HOST && !p.bot).map((p) => p.id)
    );
  }

  guestReceive(data) {
    if (data.type === 'reject') return this.leave(data.reason);
    if (data.type === 'welcome') {
      this.guestId = data.id;
      return;
    }
    if (data.type !== 'frame' || !Array.isArray(data.drivers) || !data.drivers.some((p) => p.id === this.guestId))
      return;
    const joined = this.id === HOST;
    const changed = joined || data.round !== this.round;
    const newResults = data.results && !this.results;
    const oldCount = this.drivers.length;
    const previousMe = this.me;
    this.id = this.guestId;
    this.round = data.round;
    this.courseId = data.course;
    this.period = [1, 2].includes(data.period) ? data.period : 0;
    this.weather = [1, 2].includes(data.weather) ? data.weather : 0;
    this.startAt = now() - data.elapsed;
    this.results = data.results;
    this.drivers = data.drivers.map((p) => {
      const old = this.drivers.find((d) => d.id === p.id);
      if (changed || !old || old.reset !== p.reset || distance(old.car, p.car) > 8) return p;
      // Smooth small corrections from the host, preserving responsive steering.
      const previous = old.car;
      p.car.x += (previous.x - p.car.x) * 0.48;
      p.car.z += (previous.z - p.car.z) * 0.48;
      p.car.a += angleDelta(previous.a, p.car.a) * 0.48;
      return p;
    });
    this.lastFrame = now();
    if (joined) this.event('joined');
    else if (changed) this.event('round');
    else {
      if (oldCount !== this.drivers.length) this.event('roster');
      if (this.me.next > previousMe.next) this.event(this.me.finish ? 'finish' : 'checkpoint');
      if (this.me.reset !== previousMe.reset) this.event('reset');
    }
    if (newResults) this.event('results');
  }

  setCourse(id, botCount = this.drivers.filter((p) => p.bot).length) {
    if (!this.host) return;
    this.drivers = this.drivers.filter((p) => !p.bot);
    if (id !== FREE) {
      const slots = Array.from({ length: MAX_PLAYERS }, (_, i) => i)
        .filter((i) => !this.drivers.some((p) => p.index === i));
      for (const slot of slots.slice(0, botCount)) {
        this.drivers.push({ ...driver('bot-' + slot, rivals[slot - 1] + ' (봇)', slot), bot: true });
      }
    }
    this.courseId = id;
    this.results = null;
    this.round++;
    this.startAt = now() + 3;
    for (const p of this.drivers) {
      p.finish = 0;
      p.next = 0;
      p.buttons = 0;
      if (this.course) p.car = spawn(p.index, true);
    }
    this.event('round');
    this.broadcast();
  }

  recover(p = this.me) {
    if (p.finish || (this.course && this.elapsed < 0)) return;
    if (!this.host) {
      this.net.send(HOST, { type: 'reset', round: this.round });
      return;
    }
    resetCar(p.car, p.index, this.course, p.next);
    p.reset++;
    if (p === this.me) this.event('reset');
    this.broadcast();
  }

  input(buttons) {
    if (this.buttons === buttons && now() - this.lastInput < 0.075) return;
    this.buttons = buttons;
    this.lastInput = now();
    if (!this.host) this.net.send(HOST, { type: 'drive', round: this.round, buttons });
  }

  order() {
    const gates = this.course.gates;
    return [...this.drivers].sort((a, b) => {
      if (a.finish && b.finish) return a.finish - b.finish;
      if (a.next !== b.next) return b.next - a.next;
      return distance(a.car, gates[a.next]) - distance(b.car, gates[b.next]);
    });
  }

  tick() {
    const time = now(),
      elapsed = this.elapsed;
    let dt = Math.min(time - this.lastTick, 1);
    this.lastTick = time;
    if (!this.host) dt = Math.min(dt, Math.max(0, 0.16 - (time - this.lastFrame - dt)));
    if (this.course) dt = Math.min(dt, elapsed);
    if (this.results) dt = 0;
    const me = this.me;
    while (dt > 0) {
      const step = Math.min(1 / 60, dt);
      dt -= step;
      for (const p of this.drivers) {
        if (p.finish) continue;
        if (this.host && p.bot) p.buttons = botInput(p, this.course.gates);
        else if (this.host && time - p.lastSeen > 0.75) p.buttons = 0;
        const hit = drive(p.car, p === me ? this.buttons : p.buttons, step);
        if (p === me && hit) this.event('impact');
        if (!this.host || !this.course) continue;
        const gates = this.course.gates;
        if (distance(p.car, gates[p.next]) < GATE_RADIUS) {
          p.next++;
          if (p.next === gates.length) {
            p.finish = elapsed - dt;
            p.car.speed = 0;
            p.car.boost = false;
          }
          if (p === me) this.event(p.finish ? 'finish' : 'checkpoint');
        }
      }
    }
    if (!this.host) return;
    if (this.course && !this.results && (elapsed >= RACE_SECONDS || this.drivers.every((p) => p.finish))) {
      this.results = this.order().map(({ name, index, finish }) => ({ name, index, finish }));
      this.event('results');
    }
    if (time - this.lastFrame >= 0.05) this.broadcast();
  }
}
