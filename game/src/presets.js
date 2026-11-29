import { FIELD, distance, point } from './config.js';

export const PRESETS = [
  { id: 'tower', label: 'Tower', mark: '▥' },
  { id: 'bridge', label: 'Bridge', mark: '⌒' },
  { id: 'catapult', label: 'Catapult', mark: '↗' },
  { id: 'cart', label: 'Rocket Cart', mark: '➤' },
];

export function tower(sim, x = 460, levels = 8, unstable = false) {
  const foot = FIELD.floor - 7;
  const put = (kind, ax, ay, bx, by) => sim.add(kind, point(ax, ay), point(bx, by), { jointLimit: unstable && kind === 'wood' ? 3.1 : undefined });
  let left = x - 88;
  let right = x + 88;
  let y = foot;
  put('steel', left, y, right, y);
  for (let i = 0; i < levels; i++) {
    const top = y - 52;
    const lean = unstable ? i * 9 - 8 : 0;
    const l = left + 7 + lean;
    const r = right - 7 + lean;
    put('wood', left, y, l, top);
    put('wood', right, y, r, top);
    put('wood', l, top, r, top);
    if (!unstable || i % 2 === 0) {
      if (i % 2 === 0) put('wood', left, y, r, top);
      else put('wood', right, y, l, top);
    }
    left = l;
    right = r;
    y = top;
  }
  put('steel', left, y, right, y);
}

export function bridge(sim, start = FIELD.near - 40, width = FIELD.far - FIELD.near + 80) {
  const floor = FIELD.floor - 8;
  const put = (kind, x, y, a, b) => sim.add(kind, point(x, y), point(a, b));
  for (let i = 0; i < 5; i++) {
    const a = start + i * width / 5;
    const b = a + width / 5;
    const high = a + width / 10;
    put('steel', a, floor, b, floor);
    put('wood', a, floor, high, floor - 47);
    put('wood', high, floor - 47, b, floor);
    if (i) put('steel', high - width / 5, floor - 47, high, floor - 47);
  }
}

export function cart(sim, x = 640, y = FIELD.floor - 23) {
  const put = (kind, ax, ay, bx, by) => sim.add(kind, point(x + ax, y + ay), point(x + bx, y + by));
  put('steel', -58, 0, 38, 0);
  put('steel', -35, -48, 61, -48);
  put('wood', -35, -48, 38, 0);
  put('wood', -58, 0, 61, -48);
  put('rocket', -58, 0, -35, -48);
  put('rocket', 38, 0, 61, -48);
  put('wheel', -58, 0, -80, 0);
  put('wheel', 38, 0, 60, 0);
}

export function catapult(sim) {
  const put = (kind, x, y, a, b) => sim.add(kind, point(x, y), point(a, b));
  const y = FIELD.floor - 7;
  put('wood', 405, y, 615, y);
  put('steel', 405, y, 501, y - 75);
  put('steel', 615, y, 501, y - 75);
  put('wood', 501, y - 75, 636, y - 48);
  put('steel', 636, y - 48, 667, y - 63);
  put('spring', 615, y, 636, y - 48);
  put('rocket', 620, y - 20, 636, y - 48);
  put('ball', 638, y - 79, 650, y - 79);
}

export function insertPreset(sim, id) {
  if (id === 'tower') tower(sim);
  if (id === 'bridge') bridge(sim);
  if (id === 'catapult') catapult(sim);
  if (id === 'cart') cart(sim);
}

export function closestPart(parts, target) {
  let nearest = null;
  let best = 23;
  for (const part of [...parts].reverse()) {
    let gap = distance(part.nodes[0], target) - (part.radius ?? 0);
    if (part.kind === 'block') {
      const inside = part.nodes.every((a, i) => {
        const b = part.nodes[(i + 1) % 4];
        return (b.x - a.x) * (target.y - a.y) - (b.y - a.y) * (target.x - a.x) >= 0;
      });
      if (inside) gap = 0;
    }
    const count = part.kind === 'block' ? part.nodes.length : part.nodes.length - 1;
    for (let i = 0; i < count; i++) {
      const a = part.nodes[i];
      const b = part.nodes[(i + 1) % part.nodes.length];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const t = Math.max(0, Math.min(1, ((target.x - a.x) * dx + (target.y - a.y) * dy) / (dx * dx + dy * dy || 1)));
      gap = Math.min(gap, Math.hypot(target.x - a.x - t * dx, target.y - a.y - t * dy));
    }
    if (gap < best) {
      best = gap;
      nearest = part;
    }
  }
  return nearest;
}
