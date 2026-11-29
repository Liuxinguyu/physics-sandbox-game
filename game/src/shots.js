import { FIELD, point } from './config.js';
import { bridge, cart, tower } from './presets.js';

export function stageShot(name, world) {
  const sim = world.sim;
  sim.clear();
  world.screen = name === 'start' ? 'title' : 'game';
  world.mode = 'build';
  let drag = null;
  if (name === 'build') {
    tower(sim, 468, 5);
    cart(sim, 721);
    drag = { a: point(521, 351), b: point(550, 291) };
  } else if (name === 'collapse') {
    tower(sim, 505, 8, true);
    bridge(sim);
    for (const [x, y] of [[596, 171], [636, 190], [574, 213], [681, 227]]) {
      sim.add('block', point(x, y), point(x + 36, y + 31), { attach: false });
    }
    world.mode = 'play';
    world.stress = true;
    world.wind = true;
    world.prepareRun();
    for (let i = 0; i < 31; i++) world.step();
  } else if (name === 'flight') {
    cart(sim, 688);
    world.mode = 'play';
    world.prepareRun();
    for (let i = 0; i < 100; i++) {
      world.throttle = i >= 11;
      world.step(1);
      const wheel = sim.parts.find(p => p.kind === 'wheel').nodes[0];
      if (wheel.x > 918) break;
    }
  } else {
    tower(sim, 479, 8);
    bridge(sim, 767, 347);
    sim.add('rope', point(518, 247), point(571, 354));
    sim.add('ball', point(570, 368), point(591, 368));
    world.wind = true;
    world.prepareRun();
    for (let i = 0; i < 13; i++) world.step(0, false);
  }
  world.placed = sim.parts.length;
  if (world.mode === 'build') world.refreshTower();
  return { drag };
}
