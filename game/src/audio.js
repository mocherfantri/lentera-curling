// Procedural WebAudio: ice rumble, stone clacks, brush, lantern chime, gong.
let ctx = null, muted = false;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = freq;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  o.connect(g).connect(c.destination); o.start(); o.stop(c.currentTime + dur);
}
function noise(dur, gain, freq) {
  if (muted) return;
  const c = ac(); if (!c) return;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = c.createGain(); g.gain.value = gain;
  src.connect(f).connect(g).connect(c.destination); src.start();
}
export const sfx = {
  click: () => tone(660, 0.07, 'triangle', 0.08),
  throwStone: () => noise(0.5, 0.10, 320),
  clack: (v = 0.6) => { tone(190 + v * 160, 0.09, 'square', 0.05 + v * 0.08); noise(0.05, 0.06 * v, 2400); },
  brush: () => noise(0.12, 0.045, 1800),
  lantern: () => { tone(1180, 0.35, 'sine', 0.10); tone(1770, 0.45, 'sine', 0.06); },
  melt: () => noise(0.4, 0.05, 900),
  score: () => { tone(523, 0.18, 'triangle', 0.10); tone(784, 0.28, 'triangle', 0.10); },
  gong: () => tone(196, 1.4, 'sine', 0.16, 98),
  toggleMute: () => { muted = !muted; return muted; },
  get muted() { return muted; },
};
