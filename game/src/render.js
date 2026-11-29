import { FIELD, HEIGHT, HZ, MATERIAL, SKY_LINE, TOWER_LINE, WIDTH, distance } from './config.js';
import { createLandscape, disk, stroke } from './landscape.js';
import { drawPart } from './parts-art.js';
import { drawInterface, label, panel } from './interface.js';

export function createRenderer(canvas, seed) {
  const ctx = canvas.getContext('2d');
  const landscape = createLandscape(seed);
  let viewport;
  let buttons = [];

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = Math.round(rect.width * ratio);
    canvas.height = Math.round(rect.height * ratio);
    const scale = Math.min(canvas.width / WIDTH, canvas.height / HEIGHT);
    viewport = { ratio, scale, x: (canvas.width - WIDTH * scale) / 2, y: (canvas.height - HEIGHT * scale) / 2 };
  }

  function pointer(event) {
    const rect = canvas.getBoundingClientRect();
    const { ratio, scale, x, y } = viewport;
    return { x: ((event.clientX - rect.left) * ratio - x) / scale, y: ((event.clientY - rect.top) * ratio - y) / scale };
  }

  function buttonAt(p) {
    return buttons.find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h)?.id;
  }

  function drawEffects(effects) {
    for (const e of effects) {
      ctx.globalAlpha = Math.min(1, e.life / e.max * 1.6);
      if (e.type === 'flash') {
        const radius = 17 + (1 - e.life / e.max) * 15;
        ctx.beginPath();
        ctx.arc(e.x, e.y, radius, 0, Math.PI * 2);
        ctx.strokeStyle = '#ffae78';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        stroke(ctx, [[e.x - 11, e.y + 13], [e.x + 2, e.y - 2], [e.x - 4, e.y - 1], [e.x + 11, e.y - 14]], '#fff2cc', 3);
      } else if (e.type === 'flame') {
        stroke(ctx, [[e.x, e.y], [e.x - e.vx * 1.4, e.y - e.vy * 1.4]], e.color, e.size);
      } else {
        ctx.fillStyle = e.type === 'confetti' && e.size < 3 ? '#fbe5b1' : e.color;
        ctx.fillRect(e.x, e.y, e.size, e.type === 'confetti' ? e.size * 1.7 : e.size);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawPreview(drag, tool) {
    const { a, b } = drag;
    const material = MATERIAL[tool];
    const length = distance(a, b);
    ctx.setLineDash([7, 5]);
    if (tool === 'wheel' || tool === 'ball') {
      ctx.beginPath();
      ctx.arc(a.x, a.y, Math.min(30, Math.max(10, length || material.radius)), 0, Math.PI * 2);
      ctx.strokeStyle = material.color;
      ctx.stroke();
    } else if (tool === 'block') {
      ctx.strokeStyle = material.color;
      ctx.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
    } else {
      stroke(ctx, [[a.x, a.y], [b.x, b.y]], '#101929', 11);
      stroke(ctx, [[a.x, a.y], [b.x, b.y]], '#ffeac0', 7);
    }
    ctx.setLineDash([]);
    for (const p of [a, b]) {
      disk(ctx, p.x, p.y, 6.5, '#ffe2a9');
      disk(ctx, p.x, p.y, 3, '#1c2940');
    }
    const x = Math.min(1115, b.x + 11);
    const y = Math.max(167, b.y - 32);
    panel(ctx, x, y, 124, 24, '#14213a', '#ffcd97', 4);
    label(ctx, `${material.label}  ${Math.round(length)} px`, x + 7, y + 16, 11, '#ffe2b5', 800);
  }

  function drawTelemetry(world) {
    if (world.screen !== 'game' || world.mode !== 'play') return;
    const snap = world.lastSnap;
    if (world.stress && snap && world.time - snap.time < 0.55 && snap.y > 175) {
      const x = Math.min(FIELD.right - 169, snap.x + 44);
      const y = Math.max(181, snap.y - 32);
      stroke(ctx, [[snap.x + 12, snap.y - 5], [x - 11, y + 12], [x, y + 12]], '#ffb68b');
      panel(ctx, x, y, 155, 24, '#302339', '#ba776d', 5);
      label(ctx, `${world.snaps} JOINT${world.snaps === 1 ? '' : 'S'} SNAPPED`, x + 8, y + 16, 11, '#ffbb93', 800);
    }
    if (!world.firing) return;
    const axle = world.sim.parts.find(part => part.kind === 'wheel'
      && part.nodes[0].x >= FIELD.near && part.nodes[0].x <= FIELD.far
      && !part.nodes[0].grounded)?.nodes[0];
    if (!axle || axle.y < 205 || axle.y > FIELD.floor - 60) return;
    const x = Math.max(202, axle.x - 179);
    const y = axle.y - 65;
    const speed = Math.round(Math.hypot(axle.x - axle.px, axle.y - axle.py) * HZ);
    const height = Math.round(FIELD.floor - axle.y - axle.r);
    stroke(ctx, [[x + 139, y + 16], [axle.x - 25, y + 16], [axle.x - 9, axle.y - 16]], '#8ce2cc90');
    panel(ctx, x, y, 139, 47, '#142337', '#557782', 5);
    label(ctx, 'AIRBORNE', x + 9, y + 16, 11, '#a1f1d4', 850);
    label(ctx, `${height} px ↑  ${speed} px/s`, x + 9, y + 34, 11, '#e2e8f5', 650);
  }

  function draw(world, ui) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#080d18';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(viewport.scale, 0, 0, viewport.scale, viewport.x, viewport.y);
    ctx.fillStyle = '#0b1322';
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    panel(ctx, FIELD.left, FIELD.top, 1082, 604, '#141d31', '#3c4b65', 9);
    ctx.save();
    ctx.clip();
    landscape(ctx, world);
    panel(ctx, 194, SKY_LINE - 12, 118, 23, '#222940', '#736693', 4);
    label(ctx, 'CLOUD LINE', 205, SKY_LINE + 3, 12, '#e0cdff', 800);
    panel(ctx, 194, TOWER_LINE - 12, 118, 23, '#36293d', '#9e5f66', 4);
    label(ctx, 'HEIGHT LINE', 205, TOWER_LINE + 3, 12, '#ffb29d', 800);
    for (const part of world.sim.parts) if (part.kind !== 'wheel') drawPart(ctx, part, world.stress);
    for (const part of world.sim.parts) if (part.kind === 'wheel') drawPart(ctx, part, world.stress);
    drawEffects(world.effects);
    drawTelemetry(world);
    if (ui.drag) drawPreview(ui.drag, ui.tool);
    ctx.restore();
    buttons = drawInterface(ctx, world, ui);
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, pointer, buttonAt };
}
