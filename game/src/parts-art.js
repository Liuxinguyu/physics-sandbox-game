import { MATERIAL, clamp } from './config.js';
import { disk, polygon, stroke } from './landscape.js';

export function stressColor(load) {
  return `hsl(${Math.round(140 - clamp(load, 0, 1) * 134)} 86% 63%)`;
}

export function drawPart(ctx, part, stress = false) {
  const { kind, nodes } = part;
  const material = MATERIAL[kind];
  const base = stress ? stressColor(part.stress) : material.color;
  if (kind === 'wheel' || kind === 'ball') {
    const { x, y } = nodes[0];
    const r = part.radius;
    disk(ctx, x, y + 3, r + 2, '#080e19');
    disk(ctx, x, y, r + 1, kind === 'wheel' ? '#151c2a' : '#302437');
    disk(ctx, x, y, r - 3, kind === 'wheel' ? '#46576d' : base);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(part.angle);
    if (kind === 'wheel') {
      disk(ctx, 0, 0, r * 0.67, '#202b3b');
      for (let i = 0; i < 8; i++) {
        ctx.rotate(Math.PI * 0.25);
        stroke(ctx, [[0, -r + 1], [0, -r + 4]], '#adc4db', 1.5);
        stroke(ctx, [[0, -4], [0, -r * 0.6]], base, 2);
      }
      disk(ctx, 0, 0, 5, '#f8bd7e');
      disk(ctx, 0, 0, 2, '#412b40');
    } else {
      stroke(ctx, [[-r * 0.66, 0], [0, -r * 0.65], [r * 0.66, 0], [0, r * 0.65], [-r * 0.66, 0]], '#fff1b7', 1.5);
      disk(ctx, 0, 0, r * 0.28, '#9f5250');
    }
    ctx.restore();
    return;
  }
  const a = nodes[0];
  const b = nodes.at(-1);
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (kind === 'block') {
    const corners = nodes.map(p => [p.x, p.y]);
    polygon(ctx, corners, base);
    stroke(ctx, [...corners, corners[0]], '#31273a', 3);
    stroke(ctx, [corners[0], corners[2]], '#603847', 2);
    stroke(ctx, [corners[1], corners[3]], '#603847', 2);
    for (const p of nodes) disk(ctx, p.x, p.y, 3.2, '#f9cf9d');
    return;
  }
  if (kind === 'rope') {
    const points = nodes.map(p => [p.x, p.y]);
    stroke(ctx, points, '#20223a', 6);
    stroke(ctx, points, base, 3);
    for (const p of nodes) disk(ctx, p.x, p.y, 2.6, '#9a7771');
    return;
  }
  ctx.save();
  ctx.translate(a.x, a.y);
  ctx.rotate(Math.atan2(b.y - a.y, b.x - a.x));
  if (kind === 'rocket') {
    polygon(ctx, [[0, -8], [8, -12], [length * 0.77, -12], [length, -4], [length + 3, 0], [length, 4], [length * 0.77, 12], [8, 12], [0, 8]], '#232134');
    polygon(ctx, [[6, -8], [length * 0.77, -9], [length, 0], [length * 0.77, 9], [6, 8]], base);
    stroke(ctx, [[10, -5], [length * 0.73, -5]], '#ffe4ac', 2);
    ctx.fillStyle = part.firing ? '#fff0a4' : '#687f95';
    ctx.fillRect(-5, -5, 10, 10);
    if (part.firing) {
      polygon(ctx, [[-7, -6], [-29, -4], [-56, 1], [-26, 5], [-7, 7]], '#ff8049');
      polygon(ctx, [[-6, -3], [-32, 0], [-6, 4]], '#fff2b0');
    }
    for (const x of [length * 0.33, length * 0.45]) stroke(ctx, [[x, -7], [x, 7]], '#813c4b', 2);
  } else if (kind === 'spring') {
    const coil = [[0, 0]];
    for (let i = 1; i < 16; i++) coil.push([i * length / 16, i % 2 ? -7 : 7]);
    coil.push([length, 0]);
    stroke(ctx, coil, '#201d38', 5);
    stroke(ctx, coil, base, 2.5);
  } else {
    ctx.fillStyle = '#242437';
    ctx.beginPath();
    ctx.roundRect(-5, -8, length + 10, 16, 4);
    ctx.fill();
    ctx.fillStyle = base;
    ctx.fillRect(-3, -6, length + 6, 12);
    ctx.fillStyle = '#ffffff52';
    ctx.fillRect(-2, -6, length + 4, 2);
    ctx.fillStyle = '#311c3e55';
    ctx.fillRect(-2, 3, length + 4, 3);
    for (let x = 12; x < length - 7; x += kind === 'steel' ? 18 : 25) {
      if (kind === 'steel') disk(ctx, x, 0, 2, '#36556a');
      else stroke(ctx, [[x - 5, 1], [x + 1, -1], [x + 10, -1]], '#70445488', 1.3);
    }
  }
  for (const x of [0, length]) {
    disk(ctx, x, 0, 3.6, '#25263b');
    disk(ctx, x, 0, 1.6, '#fff1c2');
  }
  ctx.restore();
}
