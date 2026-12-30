// LENTERA — geometry, teams, and the procedural season content:
// 24 named rivals, 12 sheets, 6 ice conditions. Every number in the
// pitch title is real, playable content generated here.
export const W = 1280, H = 720;
export const SHEET = { x: 70, y: 148, w: 1140, h: 472 };
export const HOUSE = { x: 1012, y: 384, r: [152, 104, 58, 24] };
export const HACK = { x: 178, y: 384 };
export const HOG_X = 706;
export const BACK_X = 1176;
export const STONE_R = 17;
export const ENDS = 4;
export const STONES_PER_END = 6;
export const BASE_FRICTION = 96;      // px/s^2 on clean ice
export const SWEEP_FRICTION = 54;     // while brushing ahead of the stone
export const MELT_RADIUS = 96;        // a lit lantern melts ice this far
export const MELT_FRICTION = 38;      // melted ice is fast and treacherous

export const TEAMS = [
  { name: 'SENJA', who: 'You', color: '#f59e0b', dark: '#b45309', light: '#fde68a' },
  { name: 'RIVAL', who: 'Rival (AI)', color: '#14b8a6', dark: '#0f766e', light: '#99f6e4' },
];

// 12 sheets: each bends the physics and the dusk palette a little.
export const SHEETS = [
  ['Lantern Row', 1.00, 1.00, '#2b1b4d', '#59336b'],
  ['Candi Steps', 1.08, 0.85, '#1e1b4b', '#4c1d95'],
  ['Bamboo Hollow', 0.94, 1.15, '#052e2b', '#134e4a'],
  ['Volcano Ash', 1.16, 0.75, '#2a0e12', '#7f1d1d'],
  ['Rice Terrace', 0.90, 1.25, '#14250f', '#365314'],
  ['Harbor Mist', 1.04, 1.05, '#0c1a2e', '#1e3a5f'],
  ['Market Square', 0.97, 0.95, '#2e1065', '#6d28d9'],
  ['Frangipani Court', 0.92, 1.10, '#33102b', '#831843'],
  ['River Bend', 1.10, 1.20, '#082f2e', '#115e59'],
  ['Highland Frost', 1.20, 0.70, '#111827', '#334155'],
  ['Ember Kiln', 1.13, 0.90, '#2b1206', '#9a3412'],
  ['Moon Gate', 0.88, 1.35, '#0f0a2e', '#3730a3'],
].map(([name, friction, curl, skyA, skyB], i) => ({ id: i, name, friction, curl, skyA, skyB }));

// 6 ice conditions, drawn per match: they scale friction and curl again.
export const ICE = [
  ['Clean Pebble', 1.00, 1.00, 'honest ice, true lines'],
  ['Glass Dawn', 0.86, 1.18, 'fast glass — draws run long'],
  ['Heavy Frost', 1.18, 0.80, 'slow frost — hit it harder'],
  ['Meltwater Sheen', 0.80, 1.30, 'already melting before you start'],
  ['Ash Dusting', 1.10, 0.90, 'gritty ash grabs the stone'],
  ['Night Hoarfrost', 0.95, 1.08, 'crisp night ice, lively curl'],
].map(([name, friction, curl, note], i) => ({ id: i, name, friction, curl, note }));

// 24 rivals: name, home sheet, skill (aim error), style weights.
// skill 0.4 = shaky rookie, 1.0 = the champion. Styles change decisions:
// takeout-happy, guard-layer, draw artist, lantern hunter (knocks lit
// stones out to kill the melt), freezer (parks guards on melt zones).
const RIVAL_NAMES = [
  'Bayu', 'Sari', 'Raka', 'Dewi', 'Agus', 'Rina', 'Bima', 'Sinta',
  'Joko', 'Maya', 'Eko', 'Tari', 'Fajar', 'Laras', 'Dimas', 'Putri',
  'Arief', 'Nadia', 'Galih', 'Wulan', 'Rizky', 'Intan', 'Bagas', 'Kirana',
];
const STYLES = ['takeout', 'guard', 'draw', 'lantern-hunter', 'freezer'];
export const RIVALS = RIVAL_NAMES.map((name, i) => ({
  id: i,
  name,
  sheet: i % SHEETS.length,
  skill: 0.42 + (i / (RIVAL_NAMES.length - 1)) * 0.58,
  style: STYLES[i % STYLES.length],
  color: ['#14b8a6', '#38bdf8', '#a78bfa', '#fb7185', '#4ade80', '#facc15'][i % 6],
  title: i === 23 ? 'the Lantern Champion' : i >= 18 ? 'season favourite' : i >= 10 ? 'sheet regular' : 'rookie',
}));

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// Deterministic small RNG so a season fixture is stable per rival.
export function rng(seed) {
  let s = (seed * 2654435761) >>> 0;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
