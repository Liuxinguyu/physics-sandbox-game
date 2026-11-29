import { FIELD, GRID, HZ, TOOLS, clamp, distance } from './config.js';
import { createAudio } from './audio.js';
import { PRESETS, closestPart, insertPreset } from './presets.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { createWorld } from './world.js';

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
const requestedSeed = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isFinite(requestedSeed) ? requestedSeed : 7;
const canvas = document.querySelector('#forge');
const status = document.querySelector('#status');
const renderer = createRenderer(canvas, seed);
const audio = createAudio(seed);
const held = new Set();
const ui = { tool: 'wood', muted: false, drag: null, pointer: null, titleShot: shot === 'start' };
let world = freshWorld();
let pointerId = null;
let last = 0;
let debt = 0;

function freshWorld() {
  return createWorld(seed, (event, text) => {
    audio.play(event);
    if (text) status.textContent = text;
  });
}

function start() {
  world = freshWorld();
  world.screen = 'game';
  ui.tool = 'wood';
  ui.drag = null;
  held.clear();
  status.textContent = 'Build mode. Drag to place a part, or select a preset.';
}

function action(id) {
  if (!id) return;
  if (id === 'start') {
    start();
    audio.play('click');
    return;
  }
  if (world.screen !== 'game') return;
  ui.drag = null;
  if (TOOLS.some(tool => tool.id === id)) ui.tool = id;
  else if (PRESETS.some(preset => preset.id === id)) {
    const count = world.sim.parts.length;
    insertPreset(world.sim, id);
    world.placed += world.sim.parts.length - count;
    if (world.mode === 'play') world.prepareRun(false);
    else world.refreshTower();
    audio.play('place');
    return;
  } else if (id === 'mode') {
    world.mode = world.mode === 'build' ? 'play' : 'build';
    world.paused = false;
    world.throttle = false;
    if (world.mode === 'play') world.prepareRun();
    status.textContent = `${world.mode} mode`;
  } else if (id === 'pause' && world.mode === 'play') world.paused = !world.paused;
  else if (id === 'reset') {
    world.screen = 'results';
    world.throttle = false;
    status.textContent = `Run complete. Score ${world.score()}.`;
  } else if (id === 'clear') {
    world.sim.clear();
    world.load = 0;
    world.effects = [];
    world.goal[0] = 0;
    world.lastSnap = null;
    world.towerHold = 0;
  } else if (id === 'mute') {
    ui.muted = !ui.muted;
    audio.setMuted(ui.muted);
  } else if (['stress', 'wind', 'gravity', 'throttle'].includes(id)) world[id] = !world[id];
  audio.play('click');
}

function anchor(location, magnet = true) {
  if (magnet) {
    let nearest;
    let closest = 13;
    for (const part of world.sim.parts) for (const port of part.ports) {
      const gap = distance(port, location);
      if (gap < closest && port.y >= 166) {
        closest = gap;
        nearest = { x: port.x, y: port.y };
      }
    }
    if (nearest) return nearest;
  }
  return {
    x: clamp(Math.round((location.x - 190) / GRID) * GRID + 190, 190, FIELD.right - 16),
    y: clamp(Math.round((location.y - 99) / GRID) * GRID + 99, 171, FIELD.floor - 7),
  };
}

function draw() {
  renderer.draw(world, ui);
}

function playable(location) {
  return location.x >= FIELD.left && location.x <= FIELD.right && location.y >= 165 && location.y <= FIELD.floor;
}

function runGame() {
  stageShot('start', world);
  const bindings = {
    KeyB: 'mode', Space: 'pause', KeyR: 'reset', KeyC: 'clear', KeyG: 'gravity',
    KeyW: 'wind', KeyV: 'stress', KeyM: 'mute', KeyF: 'throttle',
  };
  window.addEventListener('keydown', event => {
    const { code } = event;
    const tool = /^Digit[1-9]$/.test(code) ? TOOLS[Number(code.at(-1)) - 1].id : null;
    if (!tool && !bindings[code] && !['Enter', 'ArrowLeft', 'ArrowRight'].includes(code)) return;
    event.preventDefault();
    audio.unlock();
    held.add(code);
    if (event.repeat) return;
    if (world.screen !== 'game' && (code === 'Enter' || code === 'Space')) action('start');
    else action(tool ?? bindings[code]);
    draw();
  });
  window.addEventListener('keyup', event => held.delete(event.code));
  window.addEventListener('blur', () => held.clear());
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && world.mode === 'play') {
      world.paused = true;
      audio.setThrust(false);
    }
  });

  canvas.addEventListener('pointerdown', event => {
    if (event.button !== 0 || pointerId !== null) return;
    audio.unlock();
    const location = renderer.pointer(event);
    ui.pointer = location;
    const id = renderer.buttonAt(location);
    if (id) {
      action(id);
      draw();
      return;
    }
    if (world.screen !== 'game' || world.mode !== 'build' || !playable(location)) return;
    if (ui.tool === 'erase') {
      const part = closestPart(world.sim.parts, location);
      if (part && world.sim.remove(part)) {
        world.refreshTower();
        audio.play('place');
      }
      return;
    }
    const p = anchor(location);
    ui.drag = { a: p, b: p };
    pointerId = event.pointerId;
    canvas.setPointerCapture(pointerId);
  });
  canvas.addEventListener('pointermove', event => {
    ui.pointer = renderer.pointer(event);
    if (ui.drag && event.pointerId === pointerId) ui.drag.b = anchor(ui.pointer, !['wheel', 'ball'].includes(ui.tool));
    canvas.style.cursor = renderer.buttonAt(ui.pointer) ? 'pointer' : playable(ui.pointer) && world.screen === 'game' && world.mode === 'build' ? 'crosshair' : 'default';
  });
  canvas.addEventListener('pointerleave', () => { ui.pointer = null; });
  function endDrag(event) {
    if (event.pointerId !== pointerId) return;
    const drag = ui.drag;
    pointerId = null;
    ui.drag = null;
    if (event.type !== 'pointerup' || !drag || world.mode !== 'build' || world.screen !== 'game') return;
    const a = drag.a;
    const round = ui.tool === 'wheel' || ui.tool === 'ball';
    let b = anchor(renderer.pointer(event), !round);
    if (!round && distance(a, b) < 8) b = { x: a.x + (a.x > FIELD.right - 62 ? -48 : 48), y: a.y };
    if (world.sim.add(ui.tool, a, b)) {
      world.placed++;
      world.refreshTower();
      audio.play('place');
      status.textContent = `${world.sim.parts.length} parts placed`;
    }
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);
  canvas.addEventListener('lostpointercapture', endDrag);

  let frames = 0;
  let sample = 0;
  function frame(now) {
    const elapsed = last ? Math.min((now - last) / 1000, 0.125) : 0;
    last = now;
    frames++;
    if (!sample) sample = now;
    if (now - sample >= 500) {
      world.fps = Math.round(frames * 1000 / (now - sample));
      frames = 0;
      sample = now;
    }
    const drive = Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft'));
    const title = world.screen === 'title';
    debt = title || world.screen === 'game' && world.mode === 'play' && !world.paused ? debt + elapsed : 0;
    while (debt >= 1 / HZ && world.screen !== 'results') {
      world.step(title ? 0 : drive, !title);
      debt -= 1 / HZ;
    }
    audio.setThrust(world.screen === 'game' && world.mode === 'play' && !world.paused && world.throttle && world.firing > 0);
    draw();
    requestAnimationFrame(frame);
  }
  draw();
  requestAnimationFrame(frame);
}

if (['start', 'build', 'collapse', 'flight'].includes(shot)) {
  const scene = stageShot(shot, world);
  ui.drag = scene.drag;
  window.addEventListener('resize', draw);
  requestAnimationFrame(() => {
    draw();
    requestAnimationFrame(() => {
      draw();
      window.__shotReady = true;
    });
  });
} else runGame();
