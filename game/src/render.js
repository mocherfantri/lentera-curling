// Canvas rendering: dusk arena per sheet, top-down sheet, melt zones
// glowing around lit lanterns, stones, brush trail, HUD, league table.
import {
  W, H, SHEET, HOUSE, HACK, HOG_X, BACK_X, STONE_R, ENDS, STONES_PER_END,
  TEAMS, SHEETS, ICE, RIVALS, MELT_RADIUS, clamp,
} from './config.js';
import { S, stonesLeft, endScore, litStones } from './state.js';

const FONT = '"Segoe UI", system-ui, sans-serif';
export const BUTTONS = {
  quick: { x: 400, y: 500, w: 220, h: 56, label: '▶ QUICK MATCH' },
  season: { x: 660, y: 500, w: 220, h: 56, label: '🏮 SEASON LEAGUE' },
  primary: { x: 500, y: 478, w: 280, h: 58 },
  leagueNext: { x: 500, y: 612, w: 280, h: 54 },
};
function text(c, str, x, y, size, color, align = 'left', weight = 700) {
  c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = color;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillText(str, x, y);
}
function roundRect(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r); c.closePath();
}
function button(c, b, label) {
  c.fillStyle = '#f59e0b'; roundRect(c, b.x, b.y, b.w, b.h, 16); c.fill();
  text(c, label, b.x + b.w / 2, b.y + b.h / 2 + 1, 22, '#451a03', 'center', 900);
}

function arena(c) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, S.sheet.skyA); g.addColorStop(0.55, S.sheet.skyB); g.addColorStop(1, '#140f2c');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const sun = c.createRadialGradient(640, 96, 8, 640, 96, 190);
  sun.addColorStop(0, 'rgba(255,196,86,.95)');
  sun.addColorStop(0.35, 'rgba(244,114,182,.45)');
  sun.addColorStop(1, 'rgba(244,114,182,0)');
  c.fillStyle = sun; c.fillRect(420, -60, 440, 300);
  c.fillStyle = 'rgba(20,12,44,.9)';
  for (const [x, s] of [[36, 1], [1180, 1.15], [150, 0.6], [1090, 0.55]]) {
    c.beginPath(); c.moveTo(x - 34 * s, 150); c.lineTo(x - 18 * s, 92 * s + 30);
    c.lineTo(x - 8 * s, 92 * s + 30); c.lineTo(x, 44 * s + 18);
    c.lineTo(x + 8 * s, 92 * s + 30); c.lineTo(x + 18 * s, 92 * s + 30);
    c.lineTo(x + 34 * s, 150); c.closePath(); c.fill();
  }
  for (let i = 0; i < 26; i++) {
    const x = 40 + i * 48, y = 30 + Math.sin(i * 1.7 + S.time * 0.7) * 5;
    c.fillStyle = i % 2 ? '#fbbf24' : '#fb7185';
    c.beginPath(); c.ellipse(x, y, 6, 8, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(251,191,36,.25)';
    c.beginPath(); c.arc(x, y, 15, 0, 7); c.fill();
  }
}

function sheetIce(c) {
  c.save();
  c.shadowColor = 'rgba(0,0,0,.5)'; c.shadowBlur = 26; c.shadowOffsetY = 10;
  const g = c.createLinearGradient(SHEET.x, 0, SHEET.x + SHEET.w, 0);
  g.addColorStop(0, '#dbeafe'); g.addColorStop(0.6, '#eff6ff'); g.addColorStop(1, '#dbeafe');
  c.fillStyle = g; roundRect(c, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 26); c.fill();
  c.restore();
  c.save(); roundRect(c, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 26); c.clip();
  c.fillStyle = 'rgba(147,197,253,.5)';
  for (let i = 0; i < 260; i++) {
    c.fillRect(SHEET.x + ((i * 173) % SHEET.w), SHEET.y + ((i * 97) % SHEET.h), 2.4, 2.4);
  }
  c.strokeStyle = 'rgba(37,99,235,.45)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(SHEET.x, HOUSE.y); c.lineTo(SHEET.x + SHEET.w, HOUSE.y); c.stroke();
  c.strokeStyle = '#dc2626'; c.lineWidth = 7;
  c.beginPath(); c.moveTo(HOG_X, SHEET.y); c.lineTo(HOG_X, SHEET.y + SHEET.h); c.stroke();
  c.strokeStyle = 'rgba(30,41,59,.55)'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(BACK_X, SHEET.y); c.lineTo(BACK_X, SHEET.y + SHEET.h); c.stroke();
  text(c, 'HOG LINE', HOG_X - 8, SHEET.y + 20, 15, '#b91c1c', 'right');
  c.fillStyle = '#334155'; roundRect(c, HACK.x - 26, HACK.y - 30, 16, 60, 5); c.fill();
  text(c, 'HACK', HACK.x - 18, HACK.y - 52, 15, '#475569', 'center');
  c.fillStyle = 'rgba(251,191,36,.10)';
  c.fillRect(HOG_X, SHEET.y, HOUSE.x - HOUSE.r[0] - HOG_X, SHEET.h);
  text(c, 'GUARD ZONE', (HOG_X + HOUSE.x - HOUSE.r[0]) / 2, SHEET.y + SHEET.h - 20, 14, '#92400e', 'center');
  c.strokeStyle = 'rgba(37,99,235,.4)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(HOUSE.x, SHEET.y); c.lineTo(HOUSE.x, SHEET.y + SHEET.h); c.stroke();
  const rings = ['#2563eb', '#f8fafc', '#dc2626', '#f8fafc'];
  HOUSE.r.forEach((r, i) => {
    c.fillStyle = rings[i]; c.beginPath(); c.arc(HOUSE.x, HOUSE.y, r, 0, 7); c.fill();
  });
  c.strokeStyle = 'rgba(30,41,59,.35)'; c.lineWidth = 2;
  HOUSE.r.forEach(r => { c.beginPath(); c.arc(HOUSE.x, HOUSE.y, r, 0, 7); c.stroke(); });
  c.fillStyle = '#1e293b'; c.beginPath(); c.arc(HOUSE.x, HOUSE.y, 4, 0, 7); c.fill();
  text(c, 'THE HOUSE', HOUSE.x, HOUSE.y + HOUSE.r[0] + 24, 16, '#475569', 'center');
  // MELT ZONES: warm sheen spreading from every lit lantern
  for (const s of litStones()) {
    const pulse = 1 + Math.sin(S.time * 2.4 + s.x) * 0.04;
    const mg = c.createRadialGradient(s.x, s.y, 8, s.x, s.y, MELT_RADIUS * pulse);
    mg.addColorStop(0, 'rgba(251,146,60,.55)');
    mg.addColorStop(0.55, 'rgba(56,189,248,.38)');
    mg.addColorStop(1, 'rgba(56,189,248,0)');
    c.fillStyle = mg;
    c.beginPath(); c.arc(s.x, s.y, MELT_RADIUS * pulse, 0, 7); c.fill();
    c.strokeStyle = 'rgba(234,88,12,.65)'; c.lineWidth = 2.5;
    c.setLineDash([7, 6]);
    c.beginPath(); c.arc(s.x, s.y, MELT_RADIUS * pulse, 0, 7); c.stroke();
    c.setLineDash([]);
  }
  if (litStones().length) {
    text(c, '🏮 MELTED ICE — FAST!', HOUSE.x, SHEET.y + 22, 17, '#c2410c', 'center', 900);
  }
  for (const t of S.brushTrail) {
    c.fillStyle = `rgba(125,211,252,${0.5 * t.life})`;
    c.beginPath(); c.ellipse(t.x, t.y, 26, 10, 0, 0, 7); c.fill();
    c.strokeStyle = `rgba(255,255,255,${0.75 * t.life})`; c.lineWidth = 2;
    for (let k = -2; k <= 2; k++) {
      c.beginPath(); c.moveTo(t.x - 20, t.y + k * 4); c.lineTo(t.x + 20, t.y + k * 4); c.stroke();
    }
  }
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 3;
  roundRect(c, SHEET.x, SHEET.y, SHEET.w, SHEET.h, 26); c.stroke();
}

function stone(c, s) {
  const teamColor = s.team === 0 ? TEAMS[0].color : S.rival.color;
  const teamDark = s.team === 0 ? TEAMS[0].dark : '#0f172a';
  if (s.lit) {
    const glow = c.createRadialGradient(s.x, s.y, 4, s.x, s.y, 58);
    glow.addColorStop(0, 'rgba(255,214,100,.95)');
    glow.addColorStop(0.5, 'rgba(251,146,60,.45)');
    glow.addColorStop(1, 'rgba(251,146,60,0)');
    c.fillStyle = glow; c.beginPath(); c.arc(s.x, s.y, 58, 0, 7); c.fill();
  }
  c.fillStyle = 'rgba(15,23,42,.28)';
  c.beginPath(); c.ellipse(s.x + 4, s.y + 7, STONE_R, STONE_R * 0.72, 0, 0, 7); c.fill();
  const g = c.createRadialGradient(s.x - 6, s.y - 7, 3, s.x, s.y, STONE_R + 2);
  g.addColorStop(0, '#f8fafc'); g.addColorStop(0.65, '#94a3b8'); g.addColorStop(1, '#475569');
  c.fillStyle = g; c.beginPath(); c.arc(s.x, s.y, STONE_R, 0, 7); c.fill();
  c.strokeStyle = s.lit ? '#ea580c' : '#334155'; c.lineWidth = s.lit ? 3.5 : 2; c.stroke();
  c.fillStyle = teamColor; c.beginPath(); c.arc(s.x, s.y, 10.5, 0, 7); c.fill();
  c.strokeStyle = teamDark; c.lineWidth = 3;
  const spin = s.spin + (Math.hypot(s.vx, s.vy) > 5 ? S.time * 1.6 : 0);
  c.beginPath(); c.arc(s.x, s.y, 6.5, spin, spin + 3.6); c.stroke();
  if (s.lit) {
    // the little lantern burning on top of the stone
    const fy = s.y - 30 + Math.sin(S.time * 3 + s.x) * 2;
    c.strokeStyle = '#92400e'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(s.x, s.y - 12); c.lineTo(s.x, fy + 8); c.stroke();
    c.fillStyle = '#fbbf24';
    c.beginPath(); c.ellipse(s.x, fy, 8, 11, 0, 0, 7); c.fill();
    c.fillStyle = '#fff7ed';
    c.beginPath(); c.ellipse(s.x, fy, 3.5, 5.5, 0, 0, 7); c.fill();
    c.strokeStyle = '#b45309'; c.lineWidth = 1.6;
    c.beginPath(); c.ellipse(s.x, fy, 8, 11, 0, 0, 7); c.stroke();
  }
}

function aimGuide(c) {
  if (S.mode !== 'aim' && S.mode !== 'charging' && S.mode !== 'aiAim') return;
  const angle = S.mode === 'aiAim' && S.aiPlan ? S.aiPlan.angle : S.aimAngle;
  const curl = S.mode === 'aiAim' && S.aiPlan ? S.aiPlan.curl : S.curl;
  let x = HACK.x, y = HACK.y, vx = Math.cos(angle), vy = Math.sin(angle);
  c.fillStyle = S.mode === 'aiAim' ? 'rgba(20,184,166,.85)' : 'rgba(245,158,11,.9)';
  for (let i = 0; i < 46; i++) {
    const bend = curl * 0.0016 * (i / 46);
    const nvx = vx - vy * bend * 14, nvy = vy + vx * bend * 14;
    const m = Math.hypot(nvx, nvy); vx = nvx / m; vy = nvy / m;
    x += vx * 17; y += vy * 17;
    if (i % 2 === 0) { c.beginPath(); c.arc(x, y, 3.4, 0, 7); c.fill(); }
  }
  stone(c, { x: HACK.x, y: HACK.y, team: S.turnTeam, vx: 0, vy: 0, spin: 0, lit: false });
}

function hud(c) {
  c.fillStyle = 'rgba(15,10,36,.82)'; roundRect(c, 300, 44, 680, 92, 16); c.fill();
  c.strokeStyle = 'rgba(251,191,36,.55)'; c.lineWidth = 2;
  roundRect(c, 300, 44, 680, 92, 16); c.stroke();
  const names = ['SENJA', S.rival.name.toUpperCase()];
  const lights = [TEAMS[0].light, '#99f6e4'];
  const colors = [TEAMS[0].color, S.rival.color];
  names.forEach((name, i) => {
    const x = i === 0 ? 445 : 835;
    text(c, name, x, 66, 25, lights[i], 'center', 900);
    text(c, String(S.score[i]), x, 96, 32, '#fff', 'center', 900);
    for (let k = 0; k < STONES_PER_END; k++) {
      c.fillStyle = k < stonesLeft(i) ? colors[i] : 'rgba(255,255,255,.18)';
      c.beginPath(); c.arc(x - 55 + k * 22, 122, 7, 0, 7); c.fill();
    }
  });
  text(c, `END ${S.end} / ${ENDS}`, 640, 72, 24, '#fff', 'center', 900);
  const live = endScore();
  text(c, live.team < 0 ? 'house empty' : `${names[live.team]} counting ${live.points}`,
    640, 96, 17, '#e2e8f0', 'center');
  text(c, `HAMMER: ${names[S.hammer]}`, 640, 118, 14, '#fbbf24', 'center', 900);
  // sheet / ice / lantern strip
  c.fillStyle = 'rgba(15,10,36,.78)'; roundRect(c, 70, 44, 218, 92, 14); c.fill();
  text(c, S.sheet.name, 84, 66, 17, '#fde68a');
  text(c, `${S.ice.name}`, 84, 90, 15, '#bae6fd');
  text(c, `🏮 lanterns lit: ${S.lanternsLit}`, 84, 114, 16,
    S.lanternsLit ? '#fdba74' : 'rgba(255,255,255,.6)', 'left', 900);
  if (S.seasonMatch) {
    c.fillStyle = 'rgba(15,10,36,.78)'; roundRect(c, 992, 44, 218, 92, 14); c.fill();
    text(c, 'SEASON LEAGUE', 1006, 66, 15, '#fde68a');
    text(c, `match ${S.season.played + 1} of 24`, 1006, 90, 15, '#e2e8f0');
    text(c, `${S.season.points} pts · ${S.season.won}W ${S.season.drawn}D ${S.season.lost}L`,
      1006, 114, 15, '#e2e8f0');
  }
  if (S.messageT > 0 && S.message) {
    c.fillStyle = 'rgba(15,10,36,.78)'; roundRect(c, 312, 636, 656, 40, 12); c.fill();
    text(c, S.message, 640, 657, 16.5, '#fef3c7', 'center');
  }
  text(c, 'Mouse aim · hold mouse/Space = power · A/D curl · hold Shift/mouse while sliding = brush · P pause · H help · L league · V sound',
    640, 702, 15, 'rgba(255,255,255,.75)', 'center', 600);
  if (S.mode === 'aim' || S.mode === 'charging') {
    c.fillStyle = 'rgba(15,10,36,.8)'; roundRect(c, 70, 636, 268, 46, 12); c.fill();
    text(c, 'POWER', 86, 652, 14, '#fde68a');
    c.fillStyle = 'rgba(255,255,255,.16)'; roundRect(c, 86, 664, 236, 12, 6); c.fill();
    const pg = c.createLinearGradient(86, 0, 322, 0);
    pg.addColorStop(0, '#22c55e'); pg.addColorStop(0.55, '#f59e0b'); pg.addColorStop(1, '#ef4444');
    c.fillStyle = pg; roundRect(c, 86, 664, 236 * clamp(S.power, 0, 1), 12, 6); c.fill();
    text(c, `CURL ${S.curl === 0 ? 'straight' : S.curl < 0 ? '< left' : 'right >'}`,
      1010, 652, 16, '#bae6fd');
    if (S.mode === 'aim') text(c, 'hold to charge...', 1010, 676, 15, 'rgba(255,255,255,.7)');
  }
  if (S.mode === 'sliding' && S.stones.some(s => s.justThrown && s.team === 0)) {
    c.fillStyle = 'rgba(15,10,36,.72)'; roundRect(c, 380, 158, 520, 38, 12); c.fill();
    text(c, S.sweeping ? 'BRUSHING! stone runs farther...' : 'Hold Shift / mouse to BRUSH your stone',
      640, 178, 19, S.sweeping ? '#7dd3fc' : '#fff', 'center', 900);
  }
}

function overlay(c, title, lines, btnLabel) {
  c.fillStyle = 'rgba(12,8,32,.68)'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(24,16,54,.94)'; roundRect(c, 300, 130, 680, 450, 24); c.fill();
  c.strokeStyle = '#f59e0b'; c.lineWidth = 3; roundRect(c, 300, 130, 680, 450, 24); c.stroke();
  text(c, title, 640, 196, 44, '#fde68a', 'center', 900);
  lines.forEach((l, i) => text(c, l, 640, 254 + i * 33, 19.5, '#e2e8f0', 'center', 600));
  if (btnLabel) button(c, BUTTONS.primary, btnLabel);
}

function titleScreen(c) {
  c.fillStyle = 'rgba(12,8,32,.55)'; c.fillRect(0, 0, W, H);
  text(c, '🏮 LENTERA 🏮', 640, 196, 64, '#fde68a', 'center', 900);
  text(c, 'Every stone that stops in the house lights a lantern —', 640, 252, 24, '#fff', 'center', 800);
  text(c, 'and lit lanterns melt the ice, so the house gets faster', 640, 284, 24, '#fff', 'center', 800);
  text(c, 'and slippier with every stone you park in it.', 640, 316, 24, '#fff', 'center', 800);
  text(c, '24 rivals · 12 sheets · 6 ice conditions · a full season league',
    640, 362, 22, '#fdba74', 'center', 900);
  text(c, 'Knock a lit stone out and its lantern dies. Closest stone scores. Hammer throws last.',
    640, 398, 18, '#e2e8f0', 'center', 600);
  text(c, `Season: ${S.season.played}/24 played · ${S.season.points} pts` +
    (S.season.next < 24 ? ` · next: ${RIVALS[S.season.next].name} (${RIVALS[S.season.next].title})` : ' · season complete!'),
    640, 440, 18, '#bae6fd', 'center', 700);
  button(c, BUTTONS.quick, BUTTONS.quick.label);
  button(c, BUTTONS.season, BUTTONS.season.label);
}

function leagueScreen(c) {
  c.fillStyle = 'rgba(12,8,32,.78)'; c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(24,16,54,.96)'; roundRect(c, 90, 40, 1100, 640, 24); c.fill();
  c.strokeStyle = '#f59e0b'; c.lineWidth = 3; roundRect(c, 90, 40, 1100, 640, 24); c.stroke();
  text(c, '🏮 SEASON LEAGUE — 24 RIVALS, 12 SHEETS, 6 ICE CONDITIONS', 640, 76, 26, '#fde68a', 'center', 900);
  text(c, `You: ${S.season.points} pts · ${S.season.won}W ${S.season.drawn}D ${S.season.lost}L · ${S.season.played}/24 played`,
    640, 108, 19, '#bae6fd', 'center', 800);
  RIVALS.forEach((r, i) => {
    const col = i % 3, row = Math.floor(i / 3);
    const x = 128 + col * 356, y = 150 + row * 52;
    const done = S.season.results[i];
    const isNext = i === S.season.next;
    c.fillStyle = isNext ? 'rgba(245,158,11,.28)' : 'rgba(255,255,255,.06)';
    roundRect(c, x - 12, y - 20, 340, 44, 10); c.fill();
    c.fillStyle = r.color; c.beginPath(); c.arc(x + 8, y + 2, 9, 0, 7); c.fill();
    text(c, `${i + 1}. ${r.name}`, x + 28, y - 6, 17, '#fff');
    text(c, `${SHEETS[r.sheet].name} · ${r.style}`, x + 28, y + 13, 13.5, 'rgba(255,255,255,.65)');
    text(c, done ? `${done.score[0]}–${done.score[1]} ${done.winner === 0 ? 'W' : done.winner === -1 ? 'D' : 'L'}`
      : isNext ? 'NEXT ▶' : `skill ${Math.round(r.skill * 100)}`,
      x + 316, y + 2, 15, done ? (done.winner === 0 ? '#4ade80' : '#fca5a5') : '#fdba74', 'right', 900);
  });
  text(c, `Sheets: ${SHEETS.slice(0, 6).map(s => s.name).join(' · ')}`, 640, 570, 14, 'rgba(255,255,255,.6)', 'center', 600);
  text(c, SHEETS.slice(6).map(s => s.name).join(' · '), 640, 592, 14, 'rgba(255,255,255,.6)', 'center', 600);
  button(c, BUTTONS.leagueNext,
    S.season.next < 24 ? `▶ PLAY ${RIVALS[S.season.next].name.toUpperCase()}` : '↻ SEASON DONE — TITLE');
}

export function draw(c) {
  arena(c); sheetIce(c);
  for (const s of S.stones) if (s.active) stone(c, s);
  aimGuide(c);
  if (S.mode === 'title') titleScreen(c);
  else if (S.mode === 'league') leagueScreen(c);
  else {
    hud(c);
    if (S.mode === 'endSummary') overlay(c, `END ${S.end} DONE`, [
      S.lastEndText,
      `Score — SENJA ${S.score[0]} : ${S.score[1]} ${S.rival.name.toUpperCase()}`,
      `Next end: ${S.hammer === 0 ? 'you hold' : S.rival.name + ' holds'} the hammer.`,
      'Lanterns reset with the new end — fresh ice, for now.',
    ], `▶  END ${S.end + 1}`);
    else if (S.mode === 'matchEnd') overlay(c,
      S.winner < 0 ? 'A DRAW AT DUSK' : S.winner === 0 ? '🏆 SENJA WINS!' : `${S.rival.name.toUpperCase()} WINS`, [
        `Final score — SENJA ${S.score[0]} : ${S.score[1]} ${S.rival.name.toUpperCase()}`,
        S.endScores.map((e, i) => `End ${i + 1}: ${e[0]}–${e[1]}`).join('   '),
        S.seasonMatch
          ? `Season: ${S.season.points} pts · ${S.season.played}/24 played` +
            (S.season.next < 24 ? ` · next rival ${RIVALS[S.season.next].name}` : ' · season complete!')
          : 'The lanterns are lit. One more match?',
      ], S.seasonMatch ? '🏮 LEAGUE TABLE' : '↻  PLAY AGAIN');
  }
  if (S.help) overlay(c, 'HOW TO PLAY', [
    'Mouse: aim · hold mouse/Space: charge power, release to throw',
    'A / D: curl left / right (the stone bends as it slows)',
    '🏮 A stone stopping in the house LIGHTS A LANTERN.',
    'Lit lanterns MELT the ice around them: stones run faster',
    'and curl harder through melt zones. Ease off your draws!',
    'Knock a lit stone out: its lantern dies, the ice refreezes.',
    'Hold Shift/mouse while sliding: brush (less friction).',
    'Only the closest-stone team scores. Hammer = last stone.',
    `Season league: beat all ${RIVALS.length} rivals across ${SHEETS.length} sheets, ${ICE.length} ice conditions.`,
  ], 'CLOSE (H)');
  if (S.paused) overlay(c, 'PAUSED', ['Press P to keep curling.'], null);
}
