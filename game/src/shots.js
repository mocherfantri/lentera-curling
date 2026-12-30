// Staged screenshot scenes (?shot=cover|league|sweep|score): real game
// state arranged deterministically. Cover = the twist happening: three
// lit lanterns melting the house while you aim the hammer stone.
import { HOUSE, RIVALS, SHEETS, ICE } from './config.js';
import { S, resetMatch } from './state.js';

function place(team, x, y, lit = false) {
  S.stones.push({ x, y, vx: 0, vy: 0, team, curl: 0, active: true, justThrown: false, lit, spin: x * 0.01 });
}
function base() {
  S.rival = RIVALS[23]; // Kirana, the Lantern Champion
  S.sheet = SHEETS[0]; S.ice = ICE[3]; // Lantern Row, Meltwater Sheen
  S.seasonMatch = true;
  S.season = { next: 23, played: 23, won: 15, drawn: 2, lost: 6, points: 47, results: [] };
  resetMatch();
  S.end = 3; S.score = [4, 3]; S.endScores = [[2, 0], [0, 2], [2, 1]]; S.hammer = 0;
}

export function stageShot(name) {
  base();
  S.shotMode = name;
  if (name === 'cover') {
    // three lanterns burning in the house, melt zones overlapping,
    // your hammer stone still to come — the twist in one frame
    place(0, HOUSE.x - 20, HOUSE.y - 30, true);
    place(1, HOUSE.x + 52, HOUSE.y + 38, true);
    place(0, HOUSE.x - 96, HOUSE.y + 66, true);
    place(1, HOUSE.x - 210, HOUSE.y - 64);
    place(1, HOUSE.x + 110, HOUSE.y - 92);
    place(0, HOUSE.x - 286, HOUSE.y + 22);
    S.lanternsLit = 3;
    S.thrown = [3, 3]; S.turnTeam = 0; S.mode = 'aim';
    S.aimAngle = -0.03; S.curl = 1; S.power = 0.34;
    S.message = '3 lanterns lit — the house is melting! Draw soft…';
    S.messageT = 99;
  } else if (name === 'league') {
    S.season.results = RIVALS.slice(0, 23).map((r, i) => ({
      rival: r.name,
      score: i % 4 === 3 ? [3, 5] : i % 7 === 5 ? [4, 4] : [6, 3],
      winner: i % 4 === 3 ? 1 : i % 7 === 5 ? -1 : 0,
    }));
    S.mode = 'league';
  } else if (name === 'sweep') {
    place(0, HOUSE.x - 26, HOUSE.y + 22, true);
    place(1, HOUSE.x + 62, HOUSE.y - 44, true);
    place(1, HOUSE.x - 180, HOUSE.y + 92);
    S.lanternsLit = 2;
    S.stones.push({ x: 648, y: 352, vx: 300, vy: -14, team: 0, curl: 1, active: true, justThrown: true, lit: false, spin: 1 });
    for (let i = 0; i < 26; i++) {
      S.brushTrail.push({ x: 478 + i * 8.5, y: 368 - i * 0.7 + Math.sin(i) * 7, life: 0.45 + i / 44 });
    }
    S.thrown = [4, 3]; S.turnTeam = 0; S.mode = 'sliding'; S.sweeping = true;
    S.message = 'BRUSH! Stretch it into the melt zone…';
    S.messageT = 99;
  } else if (name === 'score') {
    place(0, HOUSE.x - 14, HOUSE.y - 18, true);
    place(0, HOUSE.x + 56, HOUSE.y + 48, true);
    place(1, HOUSE.x - 92, HOUSE.y + 74);
    place(1, HOUSE.x + 124, HOUSE.y - 60);
    place(0, HOUSE.x - 216, HOUSE.y - 44);
    place(1, HOUSE.x - 308, HOUSE.y + 28);
    S.lanternsLit = 2;
    S.thrown = [5, 6]; S.turnTeam = 0; S.mode = 'aim';
    S.aimAngle = 0.012; S.curl = 0; S.power = 0.26;
    S.message = 'Hammer stone: SENJA counting 2, lanterns burning!';
    S.messageT = 99;
  }
}
