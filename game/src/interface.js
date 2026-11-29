import { HZ, LIMIT, TOOLS, clamp } from './config.js';
import { disk, polygon, stroke } from './landscape.js';
import { PRESETS } from './presets.js';
import { GOALS } from './world.js';

const ivory = '#f7e9dc';
const dim = '#a2afc6';
const copper = '#ffad7c';
const mono = 'ui-monospace, monospace';

export function label(ctx, value, x, y, size = 13, color = ivory, weight = 600, family = mono) {
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
}

export function panel(ctx, x, y, w, h, fill, edge, radius = 8) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (edge) {
    ctx.strokeStyle = edge;
    ctx.lineWidth = 1;
    ctx.stroke();
  }
}

function toolIcon(ctx, id, x, y, color) {
  ctx.save();
  ctx.translate(x, y);
  if (id === 'wheel' || id === 'ball') {
    disk(ctx, 0, 0, 10, color);
    disk(ctx, 0, 0, id === 'wheel' ? 7 : 5, '#243143');
    if (id === 'wheel') for (const angle of [0, Math.PI / 3, Math.PI * 2 / 3]) {
      ctx.rotate(angle);
      stroke(ctx, [[-7, 0], [7, 0]], color, 1.5);
      ctx.rotate(-angle);
    }
    disk(ctx, 0, 0, 2.7, color);
  } else if (id === 'block') {
    polygon(ctx, [[-9, -8], [9, -8], [9, 8], [-9, 8]], color);
    stroke(ctx, [[-7, -6], [7, 6], [7, -6], [-7, 6]], '#593544', 1.4);
  } else if (id === 'rocket') {
    polygon(ctx, [[-9, 6], [-11, 1], [1, -8], [12, -9], [7, 1], [-4, 9]], color);
    stroke(ctx, [[-10, 5], [-14, 9]], '#ffd38d', 2.6);
  } else if (id === 'rope' || id === 'spring') {
    const points = id === 'rope' ? [[-11, -7], [-6, 6], [1, 7], [7, -5], [11, -7]]
      : [[-12, 0], [-8, -7], [-4, 7], [0, -7], [4, 7], [8, -7], [12, 0]];
    stroke(ctx, points, color, 2.5);
  } else {
    ctx.rotate(-0.43);
    ctx.fillStyle = color;
    ctx.fillRect(-12, -4.5, 24, 9);
    if (id === 'erase') {
      ctx.fillStyle = '#f6d4da';
      ctx.fillRect(1, -4.5, 11, 9);
    } else {
      disk(ctx, -8, 0, 1.5, '#253342');
      disk(ctx, 8, 0, 1.5, '#253342');
      stroke(ctx, [[-3, 1], [4, 1]], '#283144', 1);
    }
  }
  ctx.restore();
}

export function drawInterface(ctx, world, ui) {
  const buttons = [];
  function button(id, value, x, y, w, h, active = false) {
    buttons.push({ id, x, y, w, h });
    const hot = ui.pointer && ui.pointer.x >= x && ui.pointer.x <= x + w && ui.pointer.y >= y && ui.pointer.y <= y + h;
    panel(ctx, x, y, w, h, active ? (hot ? '#ffd3a8' : '#ffb586') : hot ? '#304661' : '#17253a', active ? '#ffd6aa' : '#344760', 5);
    label(ctx, value, x + 9, y + (h + 8) / 2, 12, active ? '#242139' : ivory, 800);
  }

  panel(ctx, 19, 15, 1241, 65, '#101b2d', '#30415a');
  polygon(ctx, [[36, 33], [49, 25], [62, 33], [62, 48], [49, 56], [36, 48]], '#ffae7e');
  stroke(ctx, [[42, 37], [56, 37], [49, 37], [49, 48]], '#25223a', 2.6);
  label(ctx, 'TUMBLEWORKS', 73, 43, 20, ivory, 900, 'system-ui');
  label(ctx, 'GRAVITY FORGE', 74, 62, 11, copper, 800);

  const stats = [
    ['PARTS', `${world.sim.parts.length} / ${LIMIT}`], ['FPS', String(world.fps)],
    ['PEAK LOAD', `${Math.round(world.load * 100)}%`], ['RUN TIME', `${world.time.toFixed(1)}s`],
    ['SCORE', String(world.score())],
  ];
  const statX = [237, 339, 402, 511, 600];
  stats.forEach(([heading, value], i) => {
    const x = statX[i];
    stroke(ctx, [[x - 10, 27], [x - 10, 67]], '#314057');
    label(ctx, heading, x, 36, 10, dim);
    label(ctx, value, x, 58, 17, i === 2 && world.load > 0.87 ? '#ffa183' : ivory, 800);
  });
  const load = ctx.createLinearGradient(402, 0, 479, 0);
  load.addColorStop(0, '#68d9aa');
  load.addColorStop(0.55, '#f5cf78');
  load.addColorStop(1, '#ff795b');
  panel(ctx, 402, 65, 77, 3, '#33425b');
  if (world.load > 0.01) panel(ctx, 402, 65, 77 * clamp(world.load, 0, 1), 3, load);
  button('mode', world.mode === 'build' ? '▶ PLAY  B' : '■ BUILD  B', 680, 29, 100, 35, world.mode === 'play');
  button('pause', world.paused ? 'RESUME' : 'PAUSE', 788, 29, 68, 35, world.paused);
  button('gravity', 'G  GRAV', 864, 29, 71, 35, world.gravity);
  button('wind', 'W  WIND', 943, 29, 70, 35, world.wind);
  button('stress', 'V  STRESS', 1021, 29, 88, 35, world.stress);
  button('mute', ui.muted ? 'M  MUTED' : 'M  AUDIO', 1117, 29, 83, 35, ui.muted);
  button('reset', '↺ R', 1208, 29, 40, 35);

  panel(ctx, 19, 92, 148, 604, '#101b2d', '#30415a');
  label(ctx, 'BUILD TOOLS', 32, 114, 13, copper, 900);
  TOOLS.forEach((tool, i) => {
    const x = 29;
    const y = 124 + i * 43;
    const selected = ui.tool === tool.id;
    buttons.push({ id: tool.id, x, y, w: 128, h: 38 });
    panel(ctx, x, y, 128, 38, selected ? '#334057' : '#17243a', selected ? '#ffb586' : '#253750', 5);
    toolIcon(ctx, tool.id, 49, y + 19, tool.color);
    label(ctx, tool.label, 68, y + 15, 12, ivory, 800, 'system-ui');
    const count = world.sim.parts.reduce((sum, p) => sum + Number(p.kind === tool.id), 0);
    label(ctx, tool.mass ? `${count}× · ${tool.mass} kg` : 'Remove part', 68, y + 30, 10, dim);
    label(ctx, String(i + 1), 140, y + 15, 10, selected ? copper : dim);
  });
  label(ctx, 'PRESETS', 32, 530, 13, copper, 900);
  PRESETS.forEach((preset, i) => button(preset.id, `${preset.mark}  ${preset.label}`, 29, 540 + i * 29, 128, 26));
  button('clear', 'C  CLEAR FIELD', 29, 661, 128, 25);

  const positions = [193, 546, 899];
  GOALS.forEach((goal, i) => {
    const x = positions[i];
    const y = 103;
    const earned = world.earned[i];
    const progress = earned ? '✓ BADGE' : i === 0 ? `${Math.min(12, Math.round(world.goal[0] * 12))} / 12`
      : i === 1 ? `${Math.round(world.goal[1] * 100)}%` : `${Math.floor(world.launchProgress * 100)}% BOOST`;
    panel(ctx, x, y, 340, 57, '#101a2de8', earned ? goal.color : '#435471');
    polygon(ctx, [[x + 10, y + 26], [x + 19, y + 17], [x + 28, y + 26], [x + 19, y + 35]], goal.color);
    label(ctx, goal.name.toUpperCase(), x + 37, y + 22, 14, ivory, 900, 'system-ui');
    label(ctx, goal.tip, x + 37, y + 42, 12, dim, 650, 'system-ui');
    panel(ctx, x + 247, y + 12, 82, 23, '#25344b');
    ctx.textAlign = 'center';
    label(ctx, progress, x + 288, y + 28, 11, goal.color, 800);
    ctx.textAlign = 'left';
    if (world.goal[i] > 0) panel(ctx, x + 37, y + 51, 288 * clamp(world.goal[i], 0, 1), 2, goal.color);
  });

  panel(ctx, 194, 660, 605, 25, '#121c2eee', '#455370', 5);
  const hint = world.mode === 'build' ? 'DRAG  Place part     •     Ends auto-weld     •     12 px grid'
    : world.paused ? 'SIMULATION PAUSED    •    SPACE to resume'
      : '← →  Drive wheels     •     F  Toggle thrusters     •     SPACE  Pause';
  label(ctx, hint, 207, 677, 12, ivory, 650);
  label(ctx, 'TWIN RIM CANYON', 892, 654, 12, '#d2a6a2', 800);
  panel(ctx, 1101, 660, 137, 25, '#121c2eee', '#455370', 5);
  disk(ctx, 1113, 672, 3.4, world.mode === 'build' ? '#a8d9fe' : world.paused ? '#f8c782' : '#7fe0bd');
  label(ctx, world.mode === 'build' ? 'BUILD MODE' : world.paused ? 'PAUSED' : 'SIMULATION', 1123, 677, 12, ivory, 800);

  if (world.screen === 'title' || world.screen === 'results') {
    buttons.length = 0;
    const isTitle = world.screen === 'title';
    const x = isTitle ? (ui.titleShot ? 677 : 552) : 415;
    const y = isTitle ? 225 : 230;
    const width = isTitle ? 552 : 580;
    panel(ctx, x + 5, y + 8, width, 316, '#080d19a0', null, 14);
    panel(ctx, x, y, width, 316, '#111b2bf5', '#9b726f', 12);
    stroke(ctx, [[x + 24, y + 2], [x + 171, y + 2]], copper, 3);
    if (isTitle) {
      label(ctx, 'GRAVITY FORGE', x + 25, y + 37, 17, copper, 900);
      label(ctx, 'TUMBLEWORKS', x + 22, y + 109, 63, ivory, 950, 'system-ui');
      label(ctx, `2D SANDBOX  /  9 TOOLS  /  ${LIMIT} PARTS  /  ${HZ} Hz VERLET`, x + 26, y + 137, 13, '#c9bfe6', 750);
      stroke(ctx, [[x + 25, y + 152], [x + width - 25, y + 152]], '#485170');
      label(ctx, 'HOW TO PLAY', x + 26, y + 178, 13, copper, 900);
      label(ctx, 'Drag parts together to weld. Test your build with Play.', x + 26, y + 202, 16, ivory, 550, 'system-ui');
      label(ctx, 'Drive with ← → and fire thrusters with F.', x + 26, y + 225, 16, ivory, 550, 'system-ui');
      button('start', '▶ START BUILDING', x + 26, y + 252, 170, 39, true);
      label(ctx, 'ENTER', x + 211, y + 277, 12, dim, 750);
    } else {
      label(ctx, 'RUN RESULTS', x + 26, y + 39, 15, copper, 900);
      label(ctx, world.earned.every(Boolean) ? 'All badges earned' : 'Run complete', x + 23, y + 97, 47, ivory, 900, 'system-ui');
      label(ctx, `SCORE ${world.score()}   /   BADGES ${world.earned.filter(Boolean).length} / 3`, x + 26, y + 132, 17, '#c9bfe6', 800);
      stroke(ctx, [[x + 25, y + 154], [x + width - 25, y + 154]], '#485170');
      label(ctx, `Placed ${world.placed}  ·  Height ${Math.floor(world.height)} px  ·  Driven ${Math.floor(world.driven)} px`, x + 26, y + 189, 15, ivory, 650, 'system-ui');
      button('start', '↺ RESTART', x + 26, y + 236, 123, 40, true);
      label(ctx, 'ENTER', x + 164, y + 261, 12, dim, 750);
    }
  }
  return buttons;
}
