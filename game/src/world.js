import { FIELD, HZ, SKY_LINE, TOWER_LINE, makeRandom } from './config.js';
import { createSimulation } from './physics.js';

export const GOALS = [
  { name: 'Sky Tower', tip: '12 joined parts above red line', color: '#ffae85' },
  { name: 'Gap Crosser', tip: 'Drive wheels across the canyon', color: '#83e0cc' },
  { name: 'Sky Breaker', tip: 'Launch a part above cloud line', color: '#c0b7ff' },
];

export function createWorld(seed, notify = () => {}) {
  const sim = createSimulation();
  const random = makeRandom(seed);
  const world = {
    sim, seed, mode: 'build', screen: 'title', gravity: true, wind: false, stress: false,
    throttle: false, paused: false, fps: HZ, time: 0, placed: 0, height: 0, driven: 0,
    goal: [0, 0, 0], earned: [false, false, false], effects: [], firing: 0, load: 0, launchProgress: 0, towerHold: 0, lastSnap: null, snaps: 0,
  };

  function emit(type, x, y, color, count, angle = 0) {
    for (let i = 0; i < count; i++) {
      const direction = type === 'flame' ? angle + (random() - 0.5) * 0.65 : random() * Math.PI * 2;
      const velocity = 1 + random() * (type === 'flame' ? 9 : 6);
      const life = type === 'flame' ? 12 + random() * 10 : 19 + random() * 28;
      world.effects.push({
        type, x, y, color, vx: Math.cos(direction) * velocity, vy: Math.sin(direction) * velocity,
        life, max: life, size: 1.4 + random() * 4,
      });
    }
  }

  world.refreshTower = () => {
    const supported = new Set();
    for (const part of sim.parts) {
      if (part.nodes.some(p => p.y + p.r >= FIELD.floor - 2 && p.y < FIELD.floor &&
        (p.x < FIELD.near || p.x > FIELD.far))) supported.add(part);
    }
    let above = 0;
    for (const part of supported) {
      const neighbors = sim.neighbors(part);
      for (const neighbor of neighbors) supported.add(neighbor);
      if (neighbors.size && part.nodes.reduce((sum, p) => sum + p.y, 0) / part.nodes.length < TOWER_LINE) above++;
    }
    world.goal[0] = above / 12;
  };

  function watchChallenges() {
    world.refreshTower();
    let crossing = world.goal[1];
    for (const part of sim.parts) {
      for (const p of part.nodes) {
        world.height = Math.max(world.height, FIELD.floor - p.y);
        const rise = p.launchFrom - p.y;
        if (rise >= 48 && p.y < SKY_LINE) world.goal[2] = 1;
        world.launchProgress = Math.max(world.launchProgress, Math.min(0.99, rise / Math.max(48, p.launchFrom - SKY_LINE)));
      }
      if (part.kind !== 'wheel') continue;
      const wheel = part.nodes[0];
      if (wheel.grounded && wheel.x < FIELD.near) part.crossedNear = true;
      if (wheel.grounded && wheel.y > FIELD.floor) part.crossedNear = false;
      world.driven = Math.max(world.driven, wheel.x - part.startX);
      if (part.crossedNear && sim.neighbors(part).size) {
        const fraction = (wheel.x - FIELD.near) / (FIELD.far - FIELD.near);
        const landed = wheel.x >= FIELD.far && wheel.grounded && wheel.y < FIELD.floor;
        crossing = Math.max(crossing, landed ? 1 : Math.min(0.99, fraction));
      }
    }
    world.goal[1] = crossing;
    world.towerHold = world.goal[0] >= 1 ? world.towerHold + 1 / HZ : 0;
    for (let i = 0; i < GOALS.length; i++) if (!world.earned[i] && world.goal[i] >= 1 && (i !== 0 || world.towerHold >= 0.45)) {
      world.earned[i] = true;
      emit('confetti', 540 + i * 260, 143, GOALS[i].color, 52);
      notify('success', GOALS[i].name + ' complete');
    }
    if (world.earned.every(Boolean) && world.screen === 'game') {
      world.finishAt ??= world.time + 0.65;
      if (world.time >= world.finishAt) world.screen = 'results';
    }
  }

  world.prepareRun = (reset = true) => {
    for (const part of sim.parts) for (const p of part.nodes) {
      if (!reset && p.launchFrom !== undefined) continue;
      p.launchFrom = p.y;
      p.px = p.x;
      p.py = p.y;
    }
  };

  world.step = (drive = 0, score = true) => {
    world.time += 1 / HZ;
    world.firing = sim.step({ ...world, drive });
    let snapped = false;
    for (const event of sim.events.splice(0)) {
      emit('crack', event.x, event.y, '#ffbd83', 9);
      world.effects.push({ type: 'flash', x: event.x, y: event.y, life: 19, max: 19 });
      world.lastSnap = { x: event.x, y: event.y, time: world.time };
      world.snaps++;
      snapped = true;
    }
    if (snapped && world.screen !== 'title') notify('snap');
    world.load *= 0.93;
    for (const part of sim.parts) {
      world.load = Math.max(world.load, part.stress);
      if (part.firing) {
        const [a, b] = part.nodes;
        emit('flame', a.x, a.y, random() < 0.44 ? '#ffe2a0' : '#ff743f', 3, Math.atan2(a.y - b.y, a.x - b.x));
      }
    }
    if (score) watchChallenges();
    world.effects = world.effects.filter(e => --e.life > 0);
    for (const effect of world.effects) {
      if (effect.type === 'flash') continue;
      effect.x += effect.vx;
      effect.y += effect.vy;
      if (effect.type !== 'flame') effect.vy += 0.15;
    }
  };

  world.score = () => world.placed + Math.floor(world.height / 12) + Math.floor(world.driven / 12);
  return world;
}
