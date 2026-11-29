import { FIELD, LIMIT, MATERIAL, clamp, distance, lerp } from './config.js';

export function createSimulation() {
  const parts = [];
  let particles = [];
  let links = [];
  let connections = new Map();
  const events = [];
  let rebuildConnections = true;

  function particle(x, y, radius, mass, owner) {
    const p = { x, y, px: x, py: y, r: radius, inv: 1 / mass, owner, grounded: false };
    particles.push(p);
    owner.nodes.push(p);
    return p;
  }

  function link(a, b, { rest = distance(a, b), stiffness = 1, limit = Infinity, slack = false } = {}) {
    links.push({ a, b, rest, stiffness, limit, slack, strain: 0, broken: false });
  }

  function weld(port, priorParts) {
    for (const other of priorParts) {
      for (const socket of other.ports) {
        if (distance(socket, port) > 9) continue;
        const steel = port.owner.kind === 'steel' || other.kind === 'steel';
        link(port, socket, { rest: 0, limit: Math.min(steel ? 16 : 10, port.owner.jointLimit ?? Infinity, other.jointLimit ?? Infinity) });
      }
    }
  }

  function add(kind, a, b, options = {}) {
    if (parts.length >= LIMIT || !MATERIAL[kind]?.mass) return null;
    const material = MATERIAL[kind];
    const part = { kind, nodes: [], ports: [], stress: 0, angle: 0, firing: false, flexible: kind === 'rope', ...options };
    const length = distance(a, b);
    const count = kind === 'rope' ? clamp(Math.ceil(length / 20), 2, 10)
      : kind === 'wood' || kind === 'steel' ? clamp(Math.ceil(length / 33), 1, 7) : 1;
    const node = (x, y, total, radius = material.radius) => particle(x, y, radius, material.mass / total, part);
    if (kind === 'wheel' || kind === 'ball') {
      part.radius = kind === 'wheel' ? clamp(length || 18, 13, 30) : clamp(length || 13, 9, 26);
      const center = node(a.x, a.y, 1, part.radius);
      if (kind === 'wheel') part.ports.push(center);
      part.startX = a.x;
      part.crossedNear = false;
    } else if (kind === 'block') {
      const dx = clamp(Math.abs(b.x - a.x) || 24, 24, 96);
      const dy = clamp(Math.abs(b.y - a.y) || 24, 24, 72);
      const x = Math.min(a.x, a.x + Math.sign(b.x - a.x || 1) * dx);
      const y = Math.min(a.y, a.y + Math.sign(b.y - a.y || 1) * dy);
      for (const [ox, oy] of [[0, 0], [dx, 0], [dx, dy], [0, dy]]) part.ports.push(node(x + ox, y + oy, 4));
      for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) link(part.nodes[i], part.nodes[j]);
    } else {
      for (let i = 0; i <= count; i++) node(lerp(a.x, b.x, i / count), lerp(a.y, b.y, i / count), count + 1);
      const first = part.nodes[0];
      const last = part.nodes.at(-1);
      part.ports.push(first, last);
      for (let i = 1; i <= count; i++) {
        const previous = part.nodes[i - 1];
        const next = part.nodes[i];
        if (kind === 'spring') link(previous, next, { stiffness: 0.065, limit: 95 });
        else if (kind === 'rope') link(previous, next, { slack: true, limit: 23 });
        else {
          link(previous, next);
          if (i > 1) link(first, next);
          if (i < count - 1 && i > 0) link(next, last);
        }
      }
    }
    if (options.attach !== false) for (const port of part.ports) weld(port, parts);
    parts.push(part);
    rebuildConnections = true;
    return part;
  }

  function remove(part) {
    const index = parts.indexOf(part);
    if (index === -1) return false;
    parts.splice(index, 1);
    rebuildConnections = true;
    particles = particles.filter(p => p.owner !== part);
    links = links.filter(l => l.a.owner !== part && l.b.owner !== part);
    return true;
  }

  function clear() {
    parts.length = 0;
    events.length = 0;
    particles = [];
    links = [];
    connections.clear();
  }

  function contain(p) {
    p.x = clamp(p.x, FIELD.left + p.r, FIELD.right - p.r);
    const overRim = p.y < FIELD.floor + 6;
    const bank = p.x < FIELD.near || p.x > FIELD.far;
    const ground = overRim && bank ? FIELD.floor : FIELD.bottom;
    if (p.y + p.r >= ground - 0.04) {
      p.y = ground - p.r;
      p.grounded = true;
    }
    if (p.y > FIELD.floor + 4 && p.y < FIELD.bottom && !overRim) {
      p.x = clamp(p.x, FIELD.near + p.r, FIELD.far - p.r);
    }
    p.y = Math.max(-780, p.y);
  }

  function solveLink(l) {
    const { a, b } = l;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    const error = len - l.rest;
    if (len < 0.00001 || (l.slack && error < 0)) return;
    const stress = Number.isFinite(l.limit) ? Math.abs(error) / l.limit : Math.abs(error) / (4 + l.rest * 0.24);
    l.strain = Math.max(l.strain, stress);
    if (stress > 1 && Number.isFinite(l.limit)) {
      l.broken = true;
      events.push({ type: 'snap', x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
      return;
    }
    const correction = error * l.stiffness / (len * (a.inv + b.inv));
    a.x += dx * correction * a.inv;
    a.y += dy * correction * a.inv;
    b.x -= dx * correction * b.inv;
    b.y -= dy * correction * b.inv;
  }

  // Hash disc contacts independently of the weld graph. Structural parts use welds for load transfer.
  function indexConnections() {
    connections = new Map();
    rebuildConnections = false;
    for (const { a, b } of links) {
      if (a.owner === b.owner) continue;
      if (!connections.has(a.owner)) connections.set(a.owner, new Set());
      if (!connections.has(b.owner)) connections.set(b.owner, new Set());
      connections.get(a.owner).add(b.owner);
      connections.get(b.owner).add(a.owner);
    }
  }

  function contacts() {
    const bins = new Map();
    for (const p of particles) {
      const x = Math.floor(p.x / 64);
      const y = Math.floor(p.y / 64);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        for (const q of bins.get((y + dy) * 64 + x + dx) ?? []) {
          if (q.owner === p.owner || (!q.owner.radius && !p.owner.radius && q.owner.kind !== 'block' && p.owner.kind !== 'block')) continue;
          if (connections.get(p.owner)?.has(q.owner)) continue;
          const vx = p.x - q.x;
          const vy = p.y - q.y;
          const gap = p.r + q.r;
          const squared = vx * vx + vy * vy;
          if (squared >= gap * gap) continue;
          const length = Math.sqrt(squared);
          const nx = length ? vx / length : 1;
          const ny = length ? vy / length : 0;
          const shift = (gap - length) / (p.inv + q.inv);
          if (p.owner.kind === 'wheel' && ny < -0.55) p.grounded = true;
          if (q.owner.kind === 'wheel' && ny > 0.55) q.grounded = true;
          p.x += nx * shift * p.inv;
          p.y += ny * shift * p.inv;
          q.x -= nx * shift * q.inv;
          q.y -= ny * shift * q.inv;
        }
      }
      const key = y * 64 + x;
      if (!bins.has(key)) bins.set(key, []);
      bins.get(key).push(p);
    }
  }

  function step({ gravity, wind, drive, throttle, time }) {
    if (rebuildConnections) indexConnections();
    let active = 0;
    for (const part of parts) {
      part.firing = part.kind === 'rocket' && throttle;
      part.ax = 0;
      part.ay = 0;
      if (part.firing) {
        const [a, b] = part.nodes;
        const len = Math.max(distance(a, b), 1);
        part.ax = (b.x - a.x) / len * 2.5;
        part.ay = (b.y - a.y) / len * 2.5;
        active++;
      }
      part.stress *= 0.88;
    }
    for (const p of particles) {
      const vx = clamp((p.x - p.px) * (p.grounded && p.owner.kind !== 'wheel' ? 0.83 : 0.993), -30, 30);
      const vy = clamp((p.y - p.py) * 0.993, -30, 30);
      p.px = p.x;
      p.py = p.y;
      const traction = p.owner.kind === 'wheel' && p.grounded ? drive * 1.3 : 0;
      p.x += vx + p.owner.ax + traction + (wind ? Math.sin(time * 2.2 + p.y / 145) * 0.14 : 0);
      p.y += vy + p.owner.ay + (gravity ? 0.33 : 0);
      p.grounded = false;
    }
    for (const l of links) l.strain = 0;
    for (let pass = 0; pass < 9; pass++) {
      for (const l of links) if (!l.broken) solveLink(l);
      for (const p of particles) contain(p);
      if (pass === 2 || pass === 6) contacts();
    }
    for (const l of links) {
      l.a.owner.stress = Math.max(l.strain, l.a.owner.stress);
      l.b.owner.stress = Math.max(l.strain, l.b.owner.stress);
    }
    if (events.length) {
      links = links.filter(l => !l.broken);
      indexConnections();
    }
    for (const part of parts) if (part.radius) {
      const p = part.nodes[0];
      part.angle += (p.x - p.px) / part.radius;
    }
    return active;
  }

  return { parts, events, add, remove, clear, step, neighbors(part) {
    if (rebuildConnections) indexConnections();
    return connections.get(part) ?? [];
  } };
}
