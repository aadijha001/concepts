// ============================================================
//  voice.js — read-aloud voice-over using the browser's built-in
//  Speech Synthesis API (free, offline-capable, no API keys).
// ============================================================
const synth = window.speechSynthesis;
export const voiceSupported = !!(synth && window.SpeechSynthesisUtterance);

let voiceName = localStorage.getItem('concepts.voice') || '';
let rate = +(localStorage.getItem('concepts.rate') || 1);
let session = 0;          // bumps on every stop(); stale callbacks compare against it
let markedEl = null;
const listeners = new Set();
export const onSpeakingChange = (fn) => listeners.add(fn);
const emit = (v) => listeners.forEach((f) => f(v));

export function voices() {
  if (!voiceSupported) return [];
  const novelty = /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Good News|Jester|Organ|Superstar|Trinoids|Whisper|Wobble|Zarvox|Deranged|Hysterical|Pipe Organ)\b/i;
  const all = synth.getVoices().filter((v) => !novelty.test(v.name));
  const en = all.filter((v) => /^en/i.test(v.lang));
  return en.length ? en : all;
}
function pickVoice() {
  const vs = voices();
  return vs.find((v) => v.name === voiceName)
    || vs.find((v) => /Google US English|Samantha|Aria|Jenny|Natural|Daniel|Karen/i.test(v.name))
    || vs.find((v) => v.default) || vs[0] || null;
}
export const getVoiceName = () => pickVoice()?.name || '';
export function setVoiceName(n) { voiceName = n; localStorage.setItem('concepts.voice', n); }
export const getRate = () => rate;
export function setRate(r) { rate = r; localStorage.setItem('concepts.rate', String(r)); }

/** turn on-screen text (symbols, Big-O, emoji) into something that sounds right */
export function clean(text) {
  let s = String(text);
  if (/[<&]/.test(s)) { const d = document.createElement('div'); d.innerHTML = s; s = d.textContent; }
  return s
    .replace(/:(?=[A-Za-z])/g, ': ')
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}\u{20E3}]/gu, ' ')
    .replace(/O\(([^)]*)\)/g, ' big O of $1 ')
    .replace(/log₂/g, 'log base 2 ').replace(/²/g, ' squared').replace(/³/g, ' cubed').replace(/ⁿ/g, ' to the n')
    .replace(/10⁸/g, '10 to the 8').replace(/[⁰¹⁴⁵⁶⁷⁸⁹]/g, '')
    .replace(/√/g, ' square root of ').replace(/→|➜|⇒/g, ' to ').replace(/←/g, ' from ').replace(/⇄/g, ' both ways ')
    .replace(/≤/g, ' less than or equal to ').replace(/≥/g, ' greater than or equal to ').replace(/≠/g, ' not equal to ')
    .replace(/×/g, ' times ').replace(/≈|~(?=\d)/g, ' about ').replace(/∞/g, ' infinity ').replace(/−/g, ' minus ')
    .replace(/[✓✔✗✘▲▶◀•·◂]/g, ' ').replace(/\be\.g\./gi, 'for example').replace(/\bi\.e\./gi, 'that is').replace(/\bvs\.?\b/gi, 'versus')
    .replace(/\s+/g, ' ').trim();
}
function chunks(text) {
  const out = [];
  for (const s of text.split(/(?<=[.!?:;])\s+/)) {
    if (!s) continue;
    if (s.length <= 220) { out.push(s); continue; }
    let cur = '';
    for (const w of s.split(' ')) { if ((cur + ' ' + w).length > 200) { out.push(cur); cur = w; } else cur = cur ? cur + ' ' + w : w; }
    if (cur) out.push(cur);
  }
  return out;
}
function mark(el) { unmark(); if (el) { markedEl = el; el.classList.add('reading'); } }
function unmark() { markedEl?.classList.remove('reading'); markedEl = null; }

/** speak one piece of text. Resolves when done (true) or interrupted (false). */
export function speak(text, { el = null, onend = null } = {}) {
  stop();
  return speakIn(session, text, el).then((ok) => { if (ok) { unmark(); emit(false); onend?.(); } return ok; });
}
function speakIn(my, text, el) {
  return new Promise((resolve) => {
    const t = clean(text);
    if (!voiceSupported || !t) return setTimeout(() => resolve(my === session), 0);
    const parts = chunks(t); const v = pickVoice();
    mark(el); emit(true);
    let left = parts.length;
    parts.forEach((p) => {
      const u = new SpeechSynthesisUtterance(p);
      if (v) { u.voice = v; u.lang = v.lang; }
      u.rate = rate;
      u.onend = u.onerror = () => { if (--left === 0) resolve(my === session); };
      synth.speak(u);
    });
  });
}
/** speak a list of {text, el} one after another, moving the highlight */
export async function speakQueue(items) {
  stop(); const my = session;
  for (const it of items) {
    if (my !== session) return false;
    const ok = await speakIn(my, it.text, it.el);
    if (!ok) return false;
  }
  if (my === session) { unmark(); emit(false); }
  return true;
}
export function stop() {
  session++;
  if (voiceSupported) synth.cancel();
  unmark(); emit(false);
}
export const isSpeaking = () => voiceSupported && (synth.speaking || synth.pending);
if (voiceSupported) { synth.getVoices(); window.addEventListener('beforeunload', () => synth.cancel()); }

// ---------- "narrate animations" preference shared by every step player
let narrate = localStorage.getItem('concepts.narrate') === '1';
const narrateListeners = new Set();
export const getNarrate = () => narrate && voiceSupported;
export function setNarrate(v) { narrate = v; localStorage.setItem('concepts.narrate', v ? '1' : '0'); if (!v) stop(); narrateListeners.forEach((f) => f(v)); }
export const onNarrateChange = (fn) => narrateListeners.add(fn);
