export const WIDTH = 1280;
export const HEIGHT = 720;
export const FIELD = { left: 178, right: 1260, top: 92, floor: 618, near: 828, far: 1068, bottom: 696 };
export const GRID = 12;
export const LIMIT = 240;
export const HZ = 60;
export const SKY_LINE = 190;
export const TOWER_LINE = 374;

export const TOOLS = [
  { id: 'wood', label: 'Beam', mass: 2, color: '#efad65', radius: 7 },
  { id: 'steel', label: 'Steel Beam', mass: 5, color: '#9dd9ec', radius: 7 },
  { id: 'block', label: 'Block', mass: 8, color: '#d39169', radius: 8 },
  { id: 'wheel', label: 'Wheel', mass: 3, color: '#a7b5c8', radius: 18 },
  { id: 'rope', label: 'Rope', mass: 1, color: '#eed5a1', radius: 3 },
  { id: 'rocket', label: 'Thruster', mass: 4, color: '#ff8257', radius: 9 },
  { id: 'ball', label: 'Ball', mass: 2, color: '#f5cf76', radius: 13 },
  { id: 'spring', label: 'Spring', mass: 2, color: '#bdb0ff', radius: 4 },
  { id: 'erase', label: 'Eraser', mass: 0, color: '#fd8ca9', radius: 0 },
];
export const MATERIAL = Object.fromEntries(TOOLS.map(tool => [tool.id, tool]));
export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const lerp = (a, b, t) => a + (b - a) * t;
export const distance = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
export const point = (x, y) => ({ x, y });

export function makeRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
