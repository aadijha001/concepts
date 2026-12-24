// ============================================================
//  audio-ui.js — topbar audio controls, read-aloud mode,
//  "listen to this lesson", per-section speaker buttons.
// ============================================================
import { $, $$, el, esc } from './core.js';
import { ICONS } from './icons.js';
import { sfx, isMuted, setMuted, getVolume, setVolume } from './sound.js';
import * as voice from './voice.js';

const READABLE = '.kc, p, li, .tldr, .callout, .mini-card, .q-title, .explain, h1, h2, h3, h4, .msg-text, .viz-msg, .tbl tr, .tc-sum, .group-title';
const IGNORE = 'button, input, select, textarea, a, label, svg, .pg-grid, .bits, .board, .opt, .controls, .speak-btn';
const CLICKY = '.btn, .tab, .sb-item, .card-choice, .bit:not(.ro), .node.click, .srv, .sec-card, .topic-card, .path-step, .nav-card, .sb-head';
let readMode = localStorage.getItem('concepts.readmode') === '1';

const textOf = (node) => (node?.innerText || node?.textContent || '').trim();

function setReadMode(v) {
  readMode = v; localStorage.setItem('concepts.readmode', v ? '1' : '0');
  document.body.classList.toggle('read-mode', v);
  $('#readBtn')?.classList.toggle('on', v);
  const cb = $('#ap-read'); if (cb) cb.checked = v;
  if (!v) voice.stop();
}

function buildPanel() {
  const p = $('#audioPanel');
  const vs = voice.voices(), cur = voice.getVoiceName();
  p.innerHTML = `
    <div class="ap-title">Sound and voice</div>
    <label class="ap-row"><input type="checkbox" id="ap-sfx" ${isMuted() ? '' : 'checked'}> Sound effects</label>
    <label class="ap-row">Volume <input type="range" id="ap-vol" min="0" max="1" step="0.05" value="${getVolume()}"></label>
    <div class="ap-sep"></div>
    ${voice.voiceSupported ? `
    <label class="ap-row"><input type="checkbox" id="ap-read" ${readMode ? 'checked' : ''}> Read-aloud mode <span class="muted small">(click any text)</span></label>
    <label class="ap-row"><input type="checkbox" id="ap-narr" ${voice.getNarrate() ? 'checked' : ''}> Narrate animation steps</label>
    <label class="ap-row">Voice <select id="ap-voice" style="max-width:190px">${vs.map((v) => `<option value="${esc(v.name)}" ${v.name === cur ? 'selected' : ''}>${esc(v.name)} (${v.lang})</option>`).join('') || '<option>default</option>'}</select></label>
    <label class="ap-row">Speed <input type="range" id="ap-rate" min="0.6" max="1.6" step="0.1" value="${voice.getRate()}"> <b id="ap-rv">${voice.getRate().toFixed(1)}×</b></label>
    <button class="btn small" id="ap-test">Test voice</button>` : '<div class="muted small">Your browser doesn\'t support speech synthesis — try Chrome, Edge or Safari.</div>'}
    <div class="muted small" style="margin-top:8px">Everything runs in your browser — free, no account.</div>`;
  $('#ap-sfx', p).addEventListener('change', (e) => { setMuted(!e.target.checked); $('#audioBtn').innerHTML = isMuted() ? ICONS.muted : ICONS.sound; });
  $('#ap-vol', p).addEventListener('input', (e) => setVolume(+e.target.value));
  $('#ap-vol', p).addEventListener('change', () => sfx.good());
  if (!voice.voiceSupported) return;
  $('#ap-read', p).addEventListener('change', (e) => setReadMode(e.target.checked));
  $('#ap-narr', p).addEventListener('change', (e) => voice.setNarrate(e.target.checked));
  $('#ap-voice', p).addEventListener('change', (e) => { voice.setVoiceName(e.target.value); voice.speak('Hi! This is how I sound.'); });
  $('#ap-rate', p).addEventListener('input', (e) => { voice.setRate(+e.target.value); $('#ap-rv', p).textContent = (+e.target.value).toFixed(1) + '×'; });
  $('#ap-test', p).addEventListener('click', () => voice.speak('A stack is last in, first out. Big O of n log n beats big O of n squared.'));
}

export function initAudioUI() {
  const tr = $('.top-right'), theme = $('#themeBtn');
  if (voice.voiceSupported) tr.insertBefore(el(`<button class="btn icon" id="readBtn" title="Read-aloud mode: click any text to hear it">${ICONS.read}</button>`), theme);
  tr.insertBefore(el(`<div class="audio-wrap"><button class="btn icon" id="audioBtn" title="Sound & voice settings">${isMuted() ? ICONS.muted : ICONS.sound}</button><div class="audio-panel" id="audioPanel"></div></div>`), theme);
  document.body.appendChild(el(`<div class="speak-pill" id="speakPill"><span class="eq"><i></i><i></i><i></i></span><span>Reading aloud…</span><button class="btn small" id="speakStop">■ Stop</button></div>`));

  $('#audioBtn').addEventListener('click', (e) => { e.stopPropagation(); const p = $('#audioPanel'); const open = !p.classList.contains('show'); if (open) buildPanel(); p.classList.toggle('show', open); });
  $('#audioPanel').addEventListener('click', (e) => e.stopPropagation());
  document.addEventListener('click', () => $('#audioPanel').classList.remove('show'));
  $('#readBtn')?.addEventListener('click', () => { setReadMode(!readMode); if (readMode) voice.speak('Read aloud mode on. Click any text to hear it.'); });
  $('#speakStop').addEventListener('click', () => voice.stop());
  voice.onSpeakingChange((v) => {
    $('#speakPill').classList.toggle('show', v);
    if (!v) $$('.listen-btn.on').forEach((b) => { b.classList.remove('on'); b.innerHTML = 'Listen to this lesson'; });
  });
  if (window.speechSynthesis) window.speechSynthesis.onvoiceschanged = () => { if ($('#audioPanel').classList.contains('show')) buildPanel(); };

  // read-aloud mode: click any text block
  document.addEventListener('click', (e) => {
    if (!readMode) return;
    if (e.target.closest(IGNORE) || !e.target.closest('#main')) return;
    const r = e.target.closest(READABLE); if (!r) return;
    if (r.classList.contains('reading')) return voice.stop();
    voice.speak(textOf(r), { el: r });
  });
  // subtle click sound for anything interactive
  document.addEventListener('click', (e) => { if (e.target.closest(CLICKY) && !e.target.closest('.opt, #audioBtn')) sfx.click(); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') voice.stop(); });
  setReadMode(readMode);
}

/** add the "Listen" button and per-section speaker icons to a rendered topic page */
export function enhanceTopic(main) {
  if (!voice.voiceSupported) return;
  const body = $('.t-body', main); if (!body) return;
  const isText = (n) => n.matches('p, ul, ol, .callout, .mini-cards, .tldr');
  const pieces = (n) => {
    if (n.matches('ul, ol')) return $$(':scope > li', n).map((li) => ({ text: textOf(li), el: li }));
    if (n.matches('.mini-cards')) return $$('.mini-card', n).map((c) => ({ text: textOf(c), el: c }));
    return [{ text: textOf(n), el: n }];
  };
  // section speakers
  $$(':scope > h3', body).forEach((h) => {
    const b = el(`<button class="speak-btn" title="Read this section aloud">${ICONS.sound}</button>`);
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      const items = [{ text: textOf(h), el: h }];
      for (let n = h.nextElementSibling; n && n.tagName !== 'H3'; n = n.nextElementSibling) if (isText(n)) items.push(...pieces(n));
      voice.speakQueue(items);
    });
    h.appendChild(b);
  });
  const tldr = $('.tldr', main);
  if (tldr) { const b = el(`<button class="speak-btn" title="Read aloud">${ICONS.sound}</button>`); b.addEventListener('click', (e) => { e.stopPropagation(); voice.speak(textOf(tldr), { el: tldr }); }); tldr.appendChild(b); }
  // whole lesson
  const head = $('.t-head > div:last-child', main);
  const lb = el(`<button class="btn small listen-btn">Listen to this lesson</button>`);
  lb.addEventListener('click', async () => {
    if (lb.classList.contains('on')) return voice.stop();
    const items = [{ text: textOf($('h1', main)), el: $('h1', main) }];
    if (tldr) items.push({ text: textOf(tldr), el: tldr });
    for (const n of body.children) { if (n.tagName === 'H3') items.push({ text: textOf(n), el: n }); else if (isText(n)) items.push(...pieces(n)); }
    const p = voice.speakQueue(items);
    lb.classList.add('on'); lb.innerHTML = '■ Stop listening';
    await p;
  });
  head.appendChild(lb);
}

export const stopVoice = () => voice.stop();
