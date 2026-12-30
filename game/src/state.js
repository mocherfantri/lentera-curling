// Match + season state and rules, including the lantern twist:
// a stone that stops in the house LIGHTS A LANTERN. The lantern's heat
// melts the ice around it (fast, low-friction zone), so every stone
// parked in the house makes the next draw run longer and curl harder.
// Knock a lit stone out and its lantern dies and the ice refreezes.
import {
  HOUSE, HACK, HOG_X, BACK_X, SHEET, STONE_R, ENDS, STONES_PER_END,
  BASE_FRICTION, SWEEP_FRICTION, MELT_RADIUS, MELT_FRICTION,
  SHEETS, ICE, RIVALS, clamp, dist, rng,
} from './config.js';
import { sfx } from './audio.js';

export const S = {
  mode: 'title', // title | league | aim | charging | sliding | aiAim | endSummary | matchEnd
  paused: false, help: false, shotMode: null, time: 0,
  rival: RIVALS[0], sheet: SHEETS[0], ice: ICE[0], seasonMatch: false,
  end: 1, hammer: 0, score: [0, 0], endScores: [], winner: -1,
  stones: [], thrown: [0, 0], turnTeam: 1,
  aimAngle: 0, curl: 0, power: 0, chargeDir: 1,
  sweeping: false, brushTrail: [], message: '', messageT: 0,
  aiTimer: 0, aiPlan: null, lastEndText: '', lanternsLit: 0, meltNote: '',
  // season league: play all 24 rivals in order, 3 pts win / 1 draw
  season: { next: 0, played: 0, won: 0, drawn: 0, lost: 0, points: 0, results: [] },
};

export function say(text) { S.message = text; S.messageT = 6; }
export function stonesLeft(team) { return STONES_PER_END - S.thrown[team]; }
export function inHouse(s) { return dist(s, HOUSE) <= HOUSE.r[0] + STONE_R * 0.4; }
export function litStones() { return S.stones.filter(s => s.active && s.lit); }
// Is this point inside any lit lantern's melt zone?
export function meltAt(x, y, except = null) {
  for (const s of S.stones) {
    if (!s.active || !s.lit || s === except) continue;
    if (Math.hypot(x - s.x, y - s.y) <= MELT_RADIUS) return s;
  }
  return null;
}
export function frictionAt(x, y, except = null) {
  const base = BASE_FRICTION * S.sheet.friction * S.ice.friction;
  return meltAt(x, y, except) ? Math.min(base, MELT_FRICTION) : base;
}

function pickFixture(rival, seasonMatch) {
  S.rival = rival; S.seasonMatch = seasonMatch;
  S.sheet = SHEETS[rival.sheet];
  S.ice = ICE[Math.floor(rng(rival.id + 7)() * ICE.length)];
}
export function startQuickMatch() {
  pickFixture(RIVALS[Math.floor(Math.random() * RIVALS.length)], false);
  resetMatch();
}
export function startSeasonMatch() {
  if (S.season.next >= RIVALS.length) { S.mode = 'league'; return; }
  pickFixture(RIVALS[S.season.next], true);
  resetMatch();
}
export function resetMatch() {
  S.end = 1; S.hammer = 0; S.score = [0, 0]; S.endScores = []; S.winner = -1;
  startEnd();
  S.mode = S.turnTeam === 0 ? 'aim' : 'aiAim';
  S.aiTimer = 1.0; S.aiPlan = S.turnTeam === 1 ? planAi() : null;
  say(`${S.rival.name} on ${S.sheet.name} — ${S.ice.name}. Park a stone in the house to light a lantern!`);
}
export function startEnd() {
  S.stones = []; S.thrown = [0, 0]; S.brushTrail = []; S.lanternsLit = 0;
  S.turnTeam = 1 - S.hammer;
  S.aimAngle = 0; S.curl = 0; S.power = 0;
}

export function throwStone(team, angle, power, curl) {
  const speed = 235 + 575 * clamp(power, 0, 1);
  const stone = {
    x: HACK.x, y: HACK.y,
    vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    team, curl, active: true, justThrown: true, lit: false, spin: curl * 2.2,
  };
  S.stones.push(stone); S.thrown[team]++;
  S.mode = 'sliding'; S.sweeping = false;
  sfx.throwStone();
  return stone;
}

function resolveRemovals() {
  for (const s of S.stones) {
    if (!s.active) continue;
    if (s.y < SHEET.y + 6 || s.y > SHEET.y + SHEET.h - 6 || s.x > BACK_X) s.active = false;
    else if (s.justThrown && s.x < HOG_X) s.active = false;
    s.justThrown = false;
  }
  S.stones = S.stones.filter(s => s.active);
}

// After every slide: stones at rest in the house light lanterns;
// stones knocked out of the house lose theirs and the melt refreezes.
function updateLanterns() {
  let lit = 0, newly = 0, died = 0;
  for (const s of S.stones) {
    const shouldLight = s.active && inHouse(s) && Math.hypot(s.vx, s.vy) === 0;
    if (shouldLight && !s.lit) { s.lit = true; newly++; }
    if (!shouldLight && s.lit) { s.lit = false; died++; }
    if (s.lit) lit++;
  }
  S.lanternsLit = lit;
  if (newly > 0) {
    sfx.lantern(); sfx.melt();
    S.meltNote = `${lit} lantern${lit > 1 ? 's' : ''} lit — the house ice is melting!`;
    say(S.meltNote);
  } else if (died > 0) {
    S.meltNote = lit ? `${lit} lantern${lit > 1 ? 's' : ''} still burning.` : 'All lanterns out — the ice refreezes.';
    say(S.meltNote);
  }
}

export function endScore() {
  const inPlay = S.stones.filter(inHouse)
    .map(s => ({ team: s.team, d: dist(s, HOUSE) })).sort((a, b) => a.d - b.d);
  if (!inPlay.length) return { team: -1, points: 0 };
  const team = inPlay[0].team; let points = 0;
  for (const s of inPlay) { if (s.team === team) points++; else break; }
  return { team, points };
}

function finishEnd() {
  const { team, points } = endScore();
  if (team >= 0) { S.score[team] += points; S.hammer = 1 - team; }
  S.endScores.push(team >= 0 ? [team === 0 ? points : 0, team === 1 ? points : 0] : [0, 0]);
  S.lastEndText = team < 0
    ? `End ${S.end}: blank end — no score, hammer stays.`
    : `End ${S.end}: ${team === 0 ? 'SENJA' : S.rival.name.toUpperCase()} scores ${points}.`;
  sfx.score();
  if (S.end >= ENDS) {
    S.winner = S.score[0] === S.score[1] ? -1 : (S.score[0] > S.score[1] ? 0 : 1);
    S.mode = 'matchEnd'; sfx.gong();
    if (S.seasonMatch) recordSeasonResult();
  } else S.mode = 'endSummary';
}
function recordSeasonResult() {
  const r = S.season;
  r.played++; r.next++;
  if (S.winner === 0) { r.won++; r.points += 3; }
  else if (S.winner === -1) { r.drawn++; r.points += 1; }
  else r.lost++;
  r.results.push({ rival: S.rival.name, score: [...S.score], winner: S.winner });
  try { localStorage.setItem('lentera-season', JSON.stringify(r)); } catch { /* offline file: fine */ }
}
export function loadSeason() {
  try {
    const raw = localStorage.getItem('lentera-season');
    if (raw) S.season = { ...S.season, ...JSON.parse(raw) };
  } catch { /* no storage: fresh season */ }
}
export function nextEnd() {
  S.end++; startEnd();
  S.mode = S.turnTeam === 0 ? 'aim' : 'aiAim';
  S.aiTimer = 1.1; S.aiPlan = S.turnTeam === 1 ? planAi() : null;
  say(`End ${S.end} — ${S.hammer === 0 ? 'you hold' : S.rival.name + ' holds'} the hammer.`);
}

function afterSlide() {
  resolveRemovals();
  updateLanterns();
  if (S.thrown[0] >= STONES_PER_END && S.thrown[1] >= STONES_PER_END) { finishEnd(); return; }
  S.turnTeam = 1 - S.turnTeam;
  S.aimAngle = 0; S.curl = 0; S.power = 0;
  if (S.turnTeam === 0) { S.mode = 'aim'; say('Your stone. Melted ice runs fast — ease off near lit lanterns.'); }
  else { S.mode = 'aiAim'; S.aiTimer = 1.15; S.aiPlan = planAi(); }
}

// Rival AI: skill scales aim error; style changes the chosen shot.
// Lantern hunters target your lit stones; freezers guard the melt.
export function planAi() {
  const r = S.rival;
  const errAmp = 0.045 * (1.15 - r.skill);
  const err = () => (Math.random() - 0.5) * 2 * errAmp;
  const aimAt = (tx, ty, power, curl = 0) => ({
    angle: Math.atan2(ty - HACK.y, tx - HACK.x) + err(),
    power: clamp(power + (Math.random() - 0.5) * 0.07 * (1.15 - r.skill), 0.05, 1),
    curl,
  });
  const mine = S.stones.filter(s => s.team === 1 && inHouse(s));
  const yours = S.stones.filter(s => s.team === 0 && inHouse(s))
    .sort((a, b) => dist(a, HOUSE) - dist(b, HOUSE));
  const yourLit = yours.filter(s => s.lit);
  const meltDrag = litStones().length ? 0.92 : 1; // melted house: throw softer
  if (r.style === 'lantern-hunter' && yourLit.length && Math.random() < 0.85) {
    return { ...aimAt(yourLit[0].x, yourLit[0].y, 0.80), label: `${r.name} hunts your lantern!` };
  }
  if (yours.length && (!mine.length || dist(yours[0], HOUSE) < Math.min(...mine.map(s => dist(s, HOUSE))))) {
    const p = r.style === 'takeout' ? 0.88 : r.style === 'draw' ? 0.35 : 0.65;
    if (Math.random() < p) return { ...aimAt(yours[0].x, yours[0].y, 0.78), label: `${r.name} goes for the takeout…` };
  }
  if (mine.length && (r.style === 'guard' || r.style === 'freezer') && Math.random() < 0.6) {
    const g = mine.sort((a, b) => dist(a, HOUSE) - dist(b, HOUSE))[0];
    const gx = r.style === 'freezer' && litStones().length ? g.x - 70 : g.x - 150;
    return { ...aimAt(gx, g.y + (Math.random() - 0.5) * 60, 0.30), label: `${r.name} lays a guard…` };
  }
  const tx = HOUSE.x + (Math.random() - 0.5) * 90;
  const ty = HOUSE.y + (Math.random() - 0.5) * 130;
  return { ...aimAt(tx, ty, 0.335 * meltDrag), label: `${r.name} draws toward the button…` };
}

export function stepPhysics(dt) {
  let anyMoving = false;
  for (const s of S.stones) {
    if (!s.active) continue;
    const speed = Math.hypot(s.vx, s.vy);
    if (speed <= 0) continue;
    anyMoving = true;
    const inMelt = !!meltAt(s.x, s.y, s);
    if (s.curl) {
      // curl bites harder on melted ice — the twist changes your line
      const bend = s.curl * 40 * S.sheet.curl * S.ice.curl
        * (inMelt ? 1.7 : 1) * (1 - Math.min(speed, 750) / 1050);
      s.vx += (-s.vy / speed) * bend * dt;
      s.vy += (s.vx / speed) * bend * dt;
    }
    let decel = frictionAt(s.x, s.y, s);
    if (S.sweeping && s.justThrown) decel = Math.min(decel, SWEEP_FRICTION);
    const ns = Math.max(0, speed - decel * dt);
    if (ns === 0) { s.vx = 0; s.vy = 0; } else { s.vx *= ns / speed; s.vy *= ns / speed; }
    s.x += s.vx * dt; s.y += s.vy * dt;
    if (S.sweeping && s.justThrown && ns > 60) {
      S.brushTrail.push({ x: s.x + (s.vx / (ns || 1)) * 34, y: s.y + (s.vy / (ns || 1)) * 34, life: 1 });
      if (Math.random() < 0.25) sfx.brush();
    }
  }
  for (let i = 0; i < S.stones.length; i++) for (let j = i + 1; j < S.stones.length; j++) {
    const a = S.stones[i], b = S.stones[j];
    if (!a.active || !b.active) continue;
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = STONE_R * 2;
    if (d === 0 || d >= min) continue;
    const nx = dx / d, ny = dy / d, push = (min - d) / 2;
    a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
    const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
    if (rel > 0) {
      const imp = rel * 0.94;
      a.vx -= imp * nx; a.vy -= imp * ny; b.vx += imp * nx; b.vy += imp * ny;
      a.justThrown = false; b.justThrown = false;
      if (a.lit && Math.hypot(a.vx, a.vy) > 30) a.lit = false; // knocked loose: lantern dies
      if (b.lit && Math.hypot(b.vx, b.vy) > 30) b.lit = false;
      sfx.clack(clamp(rel / 420, 0.25, 1));
    }
  }
  for (const t of S.brushTrail) t.life -= dt * 0.35;
  S.brushTrail = S.brushTrail.filter(t => t.life > 0);
  if (!anyMoving && S.mode === 'sliding') afterSlide();
}

export function update(dt) {
  S.time += dt;
  if (S.messageT > 0) S.messageT -= dt;
  if (S.paused) return;
  if (S.mode === 'charging') {
    S.power += S.chargeDir * dt * 0.85;
    if (S.power >= 1) { S.power = 1; S.chargeDir = -1; }
    if (S.power <= 0) { S.power = 0; S.chargeDir = 1; }
  } else if (S.mode === 'sliding') {
    for (let i = 0; i < 4 && S.mode === 'sliding'; i++) stepPhysics(dt / 4);
  } else if (S.mode === 'aiAim') {
    S.aiTimer -= dt;
    if (S.aiTimer <= 0 && S.aiPlan) {
      say(S.aiPlan.label);
      throwStone(1, S.aiPlan.angle, S.aiPlan.power, S.aiPlan.curl);
      S.aiPlan = null;
    }
  }
}
