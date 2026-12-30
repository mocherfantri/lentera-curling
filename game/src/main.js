// LENTERA — boot, input (mouse + keyboard), main loop.
import { W, H, HACK, clamp } from './config.js';
import {
  S, startQuickMatch, startSeasonMatch, throwStone, nextEnd, update, loadSeason,
} from './state.js';
import { draw, BUTTONS } from './render.js';
import { stageShot } from './shots.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
loadSeason();
const shot = new URLSearchParams(location.search).get('shot');
if (shot) stageShot(shot);

function toGame(e) {
  const r = canvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height };
}
const inRect = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

function primaryAction() {
  sfx.click();
  if (S.help) { S.help = false; return; }
  if (S.mode === 'endSummary') nextEnd();
  else if (S.mode === 'matchEnd') {
    if (S.seasonMatch) S.mode = 'league'; else startQuickMatch();
  } else if (S.mode === 'league') {
    if (S.season.next < 24) startSeasonMatch(); else S.mode = 'title';
  }
}

canvas.addEventListener('mousemove', e => {
  if (S.mode !== 'aim' && S.mode !== 'charging') return;
  const p = toGame(e);
  S.aimAngle = clamp(Math.atan2(p.y - HACK.y, Math.max(60, p.x - HACK.x)), -0.32, 0.32);
});
canvas.addEventListener('mousedown', e => {
  const p = toGame(e);
  if (S.help) { if (inRect(p, BUTTONS.primary)) primaryAction(); return; }
  if (S.mode === 'title') {
    if (inRect(p, BUTTONS.quick)) { sfx.click(); startQuickMatch(); }
    else if (inRect(p, BUTTONS.season)) { sfx.click(); S.mode = 'league'; }
    return;
  }
  if (S.mode === 'league') { if (inRect(p, BUTTONS.leagueNext)) primaryAction(); return; }
  if (S.mode === 'endSummary' || S.mode === 'matchEnd') {
    if (inRect(p, BUTTONS.primary)) primaryAction();
    return;
  }
  if (S.mode === 'aim') { S.mode = 'charging'; S.power = 0; S.chargeDir = 1; }
  else if (S.mode === 'sliding') S.sweeping = true;
});
window.addEventListener('mouseup', () => {
  if (S.mode === 'charging') throwStone(0, S.aimAngle, S.power, S.curl);
  S.sweeping = false;
});
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (k === 'p' || k === 'escape') S.paused = !S.paused;
  else if (k === 'h') S.help = !S.help;
  else if (k === 'v') sfx.toggleMute();
  else if (k === 'l' && S.mode !== 'sliding' && S.mode !== 'charging') S.mode = 'league';
  else if (k === 'q' && S.mode === 'title') startQuickMatch();
  else if (k === 'r' && S.mode !== 'title' && S.mode !== 'league') {
    if (S.seasonMatch) startSeasonMatch(); else startQuickMatch();
  } else if (k === 'enter') {
    if (S.mode === 'title') S.mode = 'league'; else primaryAction();
  } else if (k === 'a' || k === 'arrowleft') S.curl = clamp(S.curl - 1, -1, 1);
  else if (k === 'd' || k === 'arrowright') S.curl = clamp(S.curl + 1, -1, 1);
  else if (k === 'shift') S.sweeping = true;
  else if (k === ' ' && !e.repeat) {
    e.preventDefault();
    if (S.mode === 'aim') { S.mode = 'charging'; S.power = 0; S.chargeDir = 1; }
    else if (S.mode === 'sliding') S.sweeping = true;
    else if (S.mode === 'title') startQuickMatch();
    else primaryAction();
  }
});
window.addEventListener('keyup', e => {
  const k = e.key.toLowerCase();
  if (k === 'shift') S.sweeping = false;
  if (k === ' ' && S.mode === 'charging') throwStone(0, S.aimAngle, S.power, S.curl);
  if (k === ' ') S.sweeping = false;
});

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!S.shotMode) update(dt); else S.time += dt;
  draw(ctx);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// hooks for the headless playtest (not used by the game itself)
window.__game = { S, startQuickMatch, startSeasonMatch, throwStone, nextEnd, update, stageShot };
