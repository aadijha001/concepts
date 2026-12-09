// ============================================================
//  sound.js — tiny synthesized sound effects (Web Audio API).
//  No audio files, no services: every sound is generated live.
// ============================================================
let ctx = null;
let muted = localStorage.getItem('concepts.muted') === '1';
let volume = +(localStorage.getItem('concepts.volume') ?? 0.6);

function ac() {
  if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; ctx = new AC(); }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur = 0.08, { type = 'sine', gain = 0.15, at = 0, slide = 0 } = {}) {
  if (muted || volume <= 0) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + at;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain * volume), t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(c.destination);
  o.start(t); o.stop(t + dur + 0.03);
}

function noise(dur = 0.25, { gain = 0.06, at = 0, from = 400, to = 2400 } = {}) {
  if (muted || volume <= 0) return;
  const c = ac(); if (!c) return;
  const t = c.currentTime + at;
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const src = c.createBufferSource(); src.buffer = buf;
  const f = c.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2;
  f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain * volume, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(c.destination); src.start(t); src.stop(t + dur);
}

export const sfx = {
  click: () => tone(660, 0.045, { type: 'triangle', gain: 0.07 }),
  tick: (p = 0) => tone(420 + p * 420, 0.045, { type: 'sine', gain: 0.07 }),
  pop: () => tone(280, 0.1, { type: 'sine', gain: 0.13, slide: 520 }),
  drop: () => tone(620, 0.12, { type: 'sine', gain: 0.11, slide: -380 }),
  swap: () => { tone(540, 0.05, { type: 'square', gain: 0.035 }); tone(400, 0.05, { type: 'square', gain: 0.035, at: 0.055 }); },
  good: () => { tone(660, 0.09, { type: 'triangle', gain: 0.1 }); tone(990, 0.12, { type: 'triangle', gain: 0.1, at: 0.07 }); },
  bad: () => tone(200, 0.2, { type: 'sawtooth', gain: 0.05, slide: -70 }),
  success: () => [523, 659, 784].forEach((f, i) => tone(f, 0.16, { type: 'triangle', gain: 0.12, at: i * 0.08 })),
  fanfare: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0.2, { type: 'triangle', gain: 0.12, at: i * 0.09 })),
  whoosh: () => noise(0.22, { gain: 0.05 }),
};

/** pick a sound for a player frame from its message */
export function frameSound(msg = '', progress = 0, last = false) {
  if (last) return sfx.success();
  const m = String(msg);
  if (/❌|✘|fail|collision|429|dead end|backtrack|attacked|not found|overflow|underflow|skip/i.test(m)) return sfx.bad();
  if (/🎉|✅|🎯|found|new best|in place|done|sorted|valid/i.test(m)) return sfx.good();
  if (/swap/i.test(m)) return sfx.swap();
  if (/\bpush|enqueue|insert|add /i.test(m)) return sfx.pop();
  if (/\bpop|dequeue|remove|evict/i.test(m)) return sfx.drop();
  return sfx.tick(progress);
}

export const isMuted = () => muted;
export function setMuted(v) { muted = v; localStorage.setItem('concepts.muted', v ? '1' : '0'); if (!v) sfx.click(); }
export const getVolume = () => volume;
export function setVolume(v) { volume = v; localStorage.setItem('concepts.volume', String(v)); }
