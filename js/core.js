// ============================================================
//  core.js — tiny toolkit shared by every topic:
//  DOM helpers, step-player, renderers (array, bars, graph, tree,
//  grid), quiz, tabs, code highlighter, architecture diagrams.
// ============================================================

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
export const randArr = (n, a = 1, b = 99) => Array.from({ length: n }, () => rand(a, b));
export const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = rand(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const parseNums = (s) => String(s).split(/[\s,]+/).filter(Boolean).map(Number).filter((x) => Number.isFinite(x));
export const clone = (x) => JSON.parse(JSON.stringify(x));

import { sfx, frameSound } from './sound.js';
import * as voice from './voice.js';

// ---------- lifecycle: everything registered here is torn down on navigation
const cleanups = [];
export function onCleanup(fn) { cleanups.push(fn); }
export function runCleanups() { while (cleanups.length) { try { cleanups.pop()(); } catch (e) { console.error(e); } } }

/** setInterval that dies when `owner` leaves the DOM or on navigation */
export function every(ms, fn, owner) {
  const id = setInterval(() => { if (owner && !owner.isConnected) return clearInterval(id); fn(); }, ms);
  onCleanup(() => clearInterval(id));
  return () => clearInterval(id);
}
/** requestAnimationFrame loop that dies with its owner */
export function loop(fn, owner) {
  let alive = true, id;
  const tick = (ts) => { if (!alive) return; if (owner && !owner.isConnected) return; fn(ts); id = requestAnimationFrame(tick); };
  id = requestAnimationFrame(tick);
  const stop = () => { alive = false; cancelAnimationFrame(id); };
  onCleanup(stop);
  return stop;
}

/** thrown by animations whose DOM was torn down by navigation; swallowed globally */
export class Cancelled extends Error {}
window.addEventListener('unhandledrejection', (e) => { if (e.reason instanceof Cancelled) e.preventDefault(); });

// ---------- toast
export function toast(msg, kind = '') {
  const t = el(`<div class="toast ${kind}">${msg}</div>`);
  document.body.appendChild(t);
  requestAnimationFrame(() => t.classList.add('show'));
  setTimeout(() => { t.classList.remove('show'); setTimeout(() => t.remove(), 300); }, 2200);
}

// ---------- syntax highlighter (good enough for Python / JS / Java-ish)
const KW = new Set(('def return if elif else for while in not and or is class import from as with try except finally raise lambda None True False ' +
  'self pass break continue yield const let var function new this null undefined true false of typeof interface extends implements ' +
  'public private protected static void int boolean string async await super abstract override final throw throws catch switch case default nonlocal global FROM RUN COPY CMD WORKDIR EXPOSE ENV').split(' '));
export function hl(code) {
  return esc(code).replace(/(#(?![\w]*;).*$|\/\/.*$)|(&quot;.*?&quot;|'[^'\n]*'|`[^`]*`)|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)\b(?=(\s*\())?/gm,
    (m, c, s, n, w, call) => c ? `<span class="tk-c">${c}</span>` : s ? `<span class="tk-s">${s}</span>` : n ? `<span class="tk-n">${n}</span>`
      : KW.has(w) ? `<span class="tk-k">${w}</span>` : call ? `<span class="tk-f">${w}</span>` : /^[A-Z]/.test(w) ? `<span class="tk-t">${w}</span>` : w);
}
export const codeBlock = (code, lang = '') => `<div class="codewrap">${lang ? `<span class="lang">${lang}</span>` : ''}<pre class="code">${hl(code.trim())}</pre></div>`;

// ============================================================
//  Player — step through precomputed frames
//  frame = { msg, line, ...whatever render() needs }
// ============================================================
export class Player {
  constructor(host, { render, code = null, speed = 5, onFrame = null, height = null } = {}) {
    this.render = render; this.onFrame = onFrame; this.frames = []; this.i = 0; this.timer = null; this.speed = speed; this.playing = false;
    host.innerHTML = '';
    this.root = el(`<div class="player">
      <div class="player-main ${code ? 'with-code' : ''}">
        <div class="stage" ${height ? `style="min-height:${height}px"` : ''}></div>
        ${code ? `<pre class="pcode">${code.trim().split('\n').map((l, i) => `<div class="pl" data-l="${i + 1}"><span class="ln">${i + 1}</span>${hl(l) || ' '}</div>`).join('')}</pre>` : ''}
      </div>
      <div class="msg"><span class="msg-dot"></span><span class="msg-text">Press play ▶ or step through →</span></div>
      <div class="controls">
        <button class="btn icon" data-a="reset" title="Restart">⟲</button>
        <button class="btn icon" data-a="prev" title="Step back">‹</button>
        <button class="btn primary play" data-a="play">▶ Play</button>
        <button class="btn icon" data-a="next" title="Step forward">›</button>
        <input type="range" class="scrub" min="0" max="0" value="0" aria-label="timeline">
        <span class="count mono">0/0</span>
        ${voice.voiceSupported ? `<button class="btn icon narr" data-a="narr" title="Narrate each step out loud">🗣️</button>` : ''}
        <label class="speed" title="Speed">🐢<input type="range" min="1" max="10" value="${speed}">🐇</label>
      </div></div>`);
    host.appendChild(this.root);
    this.stage = $('.stage', this.root);
    this.msgEl = $('.msg-text', this.root);
    this.scrub = $('.scrub', this.root);
    this.countEl = $('.count', this.root);
    this.playBtn = $('.play', this.root);
    this.codeLines = $$('.pl', this.root);
    this.root.addEventListener('click', (e) => {
      const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return;
      if (a === 'play') this.playing ? this.pause() : this.play();
      if (a === 'next') { this.pause(); this.show(this.i + 1); }
      if (a === 'prev') { this.pause(); this.show(this.i - 1); }
      if (a === 'reset') { this.pause(); this.show(0); }
      if (a === 'narr') { voice.setNarrate(!voice.getNarrate()); if (voice.getNarrate()) voice.speak(this.frames[this.i]?.msg ?? '', { el: this.msgEl }); }
    });
    this.scrub.addEventListener('input', () => { this.pause(); this.show(+this.scrub.value, true); });
    const syncNarr = () => $('.narr', this.root)?.classList.toggle('on', voice.getNarrate());
    voice.onNarrateChange(syncNarr); syncNarr();
    $('.speed input', this.root).addEventListener('input', (e) => { this.speed = +e.target.value; });
    onCleanup(() => this.pause());
  }
  load(frames) {
    this.pause();
    this.frames = frames.length ? frames : [{ msg: 'Nothing to show' }];
    this.scrub.max = this.frames.length - 1;
    this.show(0, true);
    return this;
  }
  show(i, quiet = false) {
    if (!this.frames.length) return;
    const prev = this.i;
    this.i = clamp(i, 0, this.frames.length - 1);
    const f = this.frames[this.i];
    this.render(this.stage, f, this.i);
    this.msgEl.innerHTML = f.msg ?? '';
    this.scrub.value = this.i;
    this.countEl.textContent = `${this.i + 1}/${this.frames.length}`;
    const lines = [].concat(f.line ?? []);
    this.codeLines.forEach((l) => l.classList.toggle('on', lines.includes(+l.dataset.l)));
    this.root.classList.toggle('done', this.i === this.frames.length - 1);
    this.onFrame?.(f, this.i);
    if (!quiet && prev !== this.i) {
      const n = this.frames.length;
      frameSound(f.msg, this.i / Math.max(1, n - 1), this.i === n - 1 && n > 1);
      if (voice.getNarrate() && !this.playing) voice.speak(f.msg ?? '', { el: this.msgEl });
    }
  }
  delay() { return 2000 * Math.pow(0.68, this.speed); }
  play() {
    if (this.i >= this.frames.length - 1) this.show(0);
    this.playing = true; this.playBtn.innerHTML = '❚❚ Pause';
    const tick = () => {
      if (!this.root.isConnected) return this.pause();
      if (this.i >= this.frames.length - 1) return this.pause();
      this.show(this.i + 1);
      if (voice.getNarrate()) voice.speak(this.frames[this.i].msg ?? '', { el: this.msgEl, onend: () => { if (this.playing) this.timer = setTimeout(tick, 150); } });
      else this.timer = setTimeout(tick, this.delay());
    };
    this.timer = setTimeout(tick, this.delay());
  }
  pause() { clearTimeout(this.timer); if (this.playing && voice.getNarrate()) voice.stop(); this.playing = false; if (this.playBtn) this.playBtn.innerHTML = '▶ Play'; }
}

/** Fire-and-forget animation of frames into a stage (used for quick op animations). */
export function animate(stage, frames, render, ms = 380, msgEl = null) {
  let cancelled = false;
  const p = (async () => {
    for (const f of frames) {
      if (cancelled || !stage.isConnected) return false;
      render(stage, f);
      if (msgEl) msgEl.innerHTML = f.msg ?? '';
      await sleep(f.wait ?? ms);
    }
    return true;
  })();
  p.cancel = () => (cancelled = true);
  return p;
}

// ============================================================
//  Renderers
// ============================================================
/** boxes in a row. cls: {i: 'active'|'cmp'|'done'|'dim'|'swap'|'found'}, ptrs: {label: index}, win: [l, r] */
export function arrHTML(arr, { cls = {}, ptrs = {}, win = null, idx = true, label = '', small = false, cellW = null } = {}) {
  const p = {};
  for (const [k, v] of Object.entries(ptrs)) if (v != null && v >= 0 && v < arr.length) (p[v] = p[v] || []).push(k);
  return `<div class="arr-wrap">${label ? `<div class="arr-label">${label}</div>` : ''}<div class="arr ${small ? 'small' : ''}">${arr.map((x, i) => `
    <div class="cw">
      <div class="cell ${cls[i] || ''} ${win && i >= win[0] && i <= win[1] ? 'win' : ''}" ${cellW ? `style="min-width:${cellW}px"` : ''}>${x === null || x === undefined ? '' : x}</div>
      ${idx ? `<div class="idx">${i}</div>` : ''}
      <div class="ptr">${(p[i] || []).map((n) => `<span>${n}</span>`).join('')}</div>
    </div>`).join('')}</div></div>`;
}

/** vertical bars for sorting */
export function barsHTML(arr, cls = {}, { max = null, showVal = true } = {}) {
  const m = max ?? Math.max(1, ...arr);
  return `<div class="bars">${arr.map((v, i) => `<div class="bar ${cls[i] || ''}" style="height:${Math.max(4, (v / m) * 100)}%">${showVal && arr.length <= 24 ? `<span>${v}</span>` : ''}</div>`).join('')}</div>`;
}

/** graph as SVG. nodes [{id,x,y,label}], edges [{u,v,w}] */
export function graphSVG({ nodes, edges, directed = false, nodeCls = {}, edgeCls = {}, badges = {}, w = 600, h = 340, r = 18, showW = true, cls = '' }) {
  const N = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const ek = (u, v) => edgeCls[`${u}-${v}`] ?? (directed ? '' : edgeCls[`${v}-${u}`] ?? '');
  let s = `<svg class="graph ${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet">`;
  if (directed) s += `<defs><marker id="arrowhead" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke"/></marker></defs>`;
  for (const e of edges) {
    const a = N[e.u], b = N[e.v]; if (!a || !b) continue;
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1;
    const x1 = a.x + (dx / L) * r, y1 = a.y + (dy / L) * r, x2 = b.x - (dx / L) * (r + (directed ? 2 : 0)), y2 = b.y - (dy / L) * (r + (directed ? 2 : 0));
    s += `<line class="edge ${ek(e.u, e.v)}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" ${directed ? 'marker-end="url(#arrowhead)"' : ''}/>`;
    if (showW && e.w != null) {
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      s += `<g class="ew ${ek(e.u, e.v)}"><rect x="${mx - 11}" y="${my - 10}" width="22" height="20" rx="6"/><text x="${mx}" y="${my}" dy="0.35em">${e.w}</text></g>`;
    }
  }
  for (const n of nodes) {
    s += `<g class="node ${nodeCls[n.id] || ''}" data-id="${n.id}" transform="translate(${n.x},${n.y})"><circle r="${r}"/><text dy="0.35em">${n.label ?? n.id}</text>${badges[n.id] != null ? `<text class="badge" y="${-r - 8}">${badges[n.id]}</text>` : ''}</g>`;
  }
  return s + '</svg>';
}

/** layout a binary tree {id, val, left, right} using in-order x positions */
export function layoutBinary(root, { w = 640, h = 280, pad = 28 } = {}) {
  const list = []; let x = 0, maxD = 0;
  (function walk(n, d) { if (!n) return; walk(n.left, d + 1); list.push({ n, d, x: x++ }); maxD = Math.max(maxD, d); walk(n.right, d + 1); })(root, 0);
  const sx = list.length > 1 ? (w - 2 * pad) / (list.length - 1) : 0;
  const sy = maxD ? Math.min(64, (h - 2 * pad) / maxD) : 0;
  const nodes = list.map((o) => ({ id: o.n.id, label: o.n.val, x: list.length > 1 ? pad + o.x * sx : w / 2, y: pad + o.d * sy }));
  const edges = [];
  list.forEach(({ n }) => { if (n.left) edges.push({ u: n.id, v: n.left.id }); if (n.right) edges.push({ u: n.id, v: n.right.id }); });
  return { nodes, edges, h: Math.max(h, pad * 2 + maxD * sy) };
}
/** layout an n-ary tree (leaves spaced evenly, parents centred) */
export function layoutNary(root, kids, { w = 640, h = 300, pad = 24, label = (n) => n.label } = {}) {
  const list = []; let leaf = 0, maxD = 0;
  (function walk(n, d) {
    const ch = kids(n) || []; n.__d = d; maxD = Math.max(maxD, d);
    ch.forEach((c) => walk(c, d + 1));
    n.__x = ch.length ? (ch[0].__x + ch[ch.length - 1].__x) / 2 : leaf++;
    list.push(n);
  })(root, 0);
  const sx = leaf > 1 ? (w - 2 * pad) / (leaf - 1) : 0;
  const sy = maxD ? (h - 2 * pad) / maxD : 0;
  const nodes = list.map((n) => ({ id: n.id, label: label(n), x: leaf > 1 ? pad + n.__x * sx : w / 2, y: pad + n.__d * sy, ref: n }));
  const edges = [];
  list.forEach((n) => (kids(n) || []).forEach((c) => edges.push({ u: n.id, v: c.id })));
  return { nodes, edges };
}

/** grid/table. fn(r,c) -> {txt, cls} */
export function gridHTML(rows, cols, fn, { rowHead = null, colHead = null, corner = '' } = {}) {
  let s = '<table class="grid">';
  if (colHead) s += `<tr><th class="corner">${corner}</th>${colHead.map((h) => `<th>${h}</th>`).join('')}</tr>`;
  for (let r = 0; r < rows; r++) {
    s += '<tr>' + (rowHead ? `<th>${rowHead[r]}</th>` : '');
    for (let c = 0; c < cols; c++) { const o = fn(r, c) || {}; s += `<td class="${o.cls || ''}" data-r="${r}" data-c="${c}">${o.txt ?? ''}</td>`; }
    s += '</tr>';
  }
  return s + '</table>';
}

/** vertical stack drawing; top of stack is last element */
export function stackHTML(items, { cls = {}, label = 'stack', empty = 'empty' } = {}) {
  return `<div class="vstack"><div class="vstack-items">${items.length ? items.map((x, i) => `<div class="vitem ${cls[i] || ''}">${x}${i === items.length - 1 ? '<span class="top-tag">top</span>' : ''}</div>`).join('') : `<div class="vempty">${empty}</div>`}</div><div class="vstack-label">${label}</div></div>`;
}

// ============================================================
//  Quiz
// ============================================================
export function mountQuiz(host, qs, onDone) {
  let answered = 0, correct = 0;
  host.innerHTML = `<div class="quiz">${qs.map((q, qi) => `
    <div class="q" data-q="${qi}">
      <div class="q-title"><span class="q-num">Q${qi + 1}</span><span>${q.q}</span></div>
      ${q.code ? codeBlock(q.code) : ''}
      <div class="opts">${q.o.map((o, oi) => `<button class="opt" data-o="${oi}"><span class="opt-l">${'ABCDE'[oi]}</span>${o}</button>`).join('')}</div>
      <div class="explain"></div>
    </div>`).join('')}<div class="quiz-score"></div></div>`;
  host.addEventListener('click', (e) => {
    const b = e.target.closest('.opt'); if (!b) return;
    const qEl = b.closest('.q'); if (qEl.classList.contains('answered')) return;
    const q = qs[+qEl.dataset.q], o = +b.dataset.o;
    qEl.classList.add('answered');
    $$('.opt', qEl).forEach((x, i) => x.classList.add(i === q.a ? 'right' : i === o ? 'wrong' : 'off'));
    answered++; if (o === q.a) { correct++; sfx.success(); } else sfx.bad();
    $('.explain', qEl).innerHTML = `<b>${o === q.a ? '✅ Correct!' : '❌ Not quite.'}</b> ${q.e || ''}`;
    const sc = $('.quiz-score', host);
    sc.innerHTML = `Score: <b>${correct}/${answered}</b>${answered === qs.length ? (correct === qs.length ? ' — perfect! 🎉' : ' — <button class="btn small retry">Retry</button>') : ''}`;
    if (answered === qs.length) { onDone?.(correct, qs.length); $('.retry', sc)?.addEventListener('click', () => mountQuiz(host, qs, onDone)); }
  });
}

// ============================================================
//  Tabs
// ============================================================
export function tabs(host, list, { start = 0 } = {}) {
  host.innerHTML = `<div class="tabs"><div class="tab-bar">${list.map((t, i) => `<button class="tab" data-i="${i}">${t.label}</button>`).join('')}</div><div class="tab-body"></div></div>`;
  const body = $('.tab-body', host);
  const show = (i) => {
    $$('.tab', host).forEach((b) => b.classList.toggle('on', +b.dataset.i === i));
    body.innerHTML = '';
    const inner = el('<div class="tab-inner"></div>'); body.appendChild(inner);
    list[i].mount(inner);
  };
  $('.tab-bar', host).addEventListener('click', (e) => { const b = e.target.closest('.tab'); if (b) show(+b.dataset.i); });
  show(start);
  return { show };
}

// ============================================================
//  Architecture diagram with clickable boxes + animated packets
// ============================================================
export function arch(host, { nodes, edges, w = 820, h = 380, info = true, intro = 'Click any component to learn what it does.' }) {
  const N = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const BW = 124, BH = 50;
  let s = `<svg class="arch" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet">
    <defs><marker id="archarrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke"/></marker></defs>`;
  const clip = (a, b) => { // point on a's box border toward b
    const dx = b.x - a.x, dy = b.y - a.y; const sx = Math.abs(dx) / (BW / 2 + 4), sy = Math.abs(dy) / (BH / 2 + 4); const k = Math.max(sx, sy) || 1;
    return [a.x + dx / k, a.y + dy / k];
  };
  for (const [u, v, label, opts = {}] of edges) {
    const a = N[u], b = N[v]; const [x1, y1] = clip(a, b), [x2, y2] = clip(b, a);
    s += `<line class="aedge ${opts.dashed ? 'dashed' : ''}" data-e="${u}-${v}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" marker-end="url(#archarrow)" ${opts.both ? 'marker-start="url(#archarrow)"' : ''}/>`;
    if (label) s += `<text class="alabel" x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 6}">${label}</text>`;
  }
  for (const n of nodes) {
    s += `<g class="anode ${n.kind || ''}" data-id="${n.id}" transform="translate(${n.x - BW / 2},${n.y - BH / 2})">
      <rect width="${BW}" height="${BH}" rx="12"/><text x="${BW / 2}" y="${n.sub ? 21 : 26}" dy="0.35em">${n.icon ? n.icon + ' ' : ''}${n.label}</text>
      ${n.sub ? `<text class="asub" x="${BW / 2}" y="37" dy="0.35em">${n.sub}</text>` : ''}</g>`;
  }
  s += `<g class="packets"></g></svg>`;
  host.innerHTML = `<div class="arch-wrap">${s}${info ? `<div class="arch-info"><div class="muted">${intro}</div></div>` : ''}</div>`;
  const svg = $('svg', host), pk = $('.packets', svg), infoEl = $('.arch-info', host);
  if (info) svg.addEventListener('click', (e) => {
    const g = e.target.closest('.anode'); if (!g) return;
    $$('.anode', svg).forEach((x) => x.classList.toggle('sel', x === g));
    const n = N[g.dataset.id];
    infoEl.innerHTML = `<h4>${n.icon || ''} ${n.label}</h4><div>${n.info || ''}</div>`;
  });
  const api = {
    svg,
    mark(id, cls, on = true) { $(`.anode[data-id="${id}"]`, svg)?.classList.toggle(cls, on); },
    clearMarks(cls) { $$(`.anode.${cls}`, svg).forEach((x) => x.classList.remove(cls)); },
    async send(path, { cls = '', ms = 520, label = '' } = {}) {
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      dot.setAttribute('class', `packet ${cls}`);
      dot.innerHTML = `<circle r="8"/>${label ? `<text dy="0.35em">${label}</text>` : ''}`;
      pk.appendChild(dot);
      for (let i = 0; i < path.length - 1; i++) {
        if (!svg.isConnected) { dot.remove(); throw new Cancelled(); }
        const a = N[path[i]], b = N[path[i + 1]];
        const t0 = performance.now();
        await new Promise((res) => {
          const step = (t) => {
            if (!svg.isConnected) return res();
            const k = Math.min(1, (t - t0) / ms), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
            dot.setAttribute('transform', `translate(${a.x + (b.x - a.x) * e},${a.y + (b.y - a.y) * e})`);
            k < 1 ? requestAnimationFrame(step) : res();
          };
          requestAnimationFrame(step);
        });
        api.mark(path[i + 1], 'ping'); setTimeout(() => api.mark(path[i + 1], 'ping', false), 300);
      }
      dot.remove();
      if (!svg.isConnected) throw new Cancelled();
    },
  };
  return api;
}

// ---------- small UI helpers
export const callout = (html, kind = 'info') => `<div class="callout ${kind}">${html}</div>`;
export const steps = (arr) => `<ol class="steps">${arr.map((s) => `<li>${s}</li>`).join('')}</ol>`;
export const cards = (arr) => `<div class="mini-cards">${arr.map(([t, d, ic = '']) => `<div class="mini-card"><div class="mc-t">${ic} ${t}</div><div class="mc-d">${d}</div></div>`).join('')}</div>`;
export const table = (head, rows) => `<div class="tbl-wrap"><table class="tbl"><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`;
