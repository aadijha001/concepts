// ============================================================
//  kit.js — shared drawing helpers for the engineering subjects:
//  state diagrams (automata / FSMs), tapes, truth tables,
//  timing diagrams and small table editors.
// ============================================================
import { esc } from './core.js';

/**
 * State diagram. states: [{id, x, y, accept?, label?}], trans: [{from, to, label}]
 * active: id or array of ids, activeEdges: ["from>to", ...], start: id
 */
export function fsmSVG({ states, trans, start, active = [], activeEdges = [], dim = [], bad = [], w = 640, h = 280, r = 22, cls = '' }) {
  const S = Object.fromEntries(states.map((s) => [s.id, s]));
  const act = new Set([].concat(active)), aE = new Set(activeEdges), dm = new Set(dim), bd = new Set(bad);
  // merge parallel transitions
  const merged = new Map();
  for (const t of trans) { const k = `${t.from}>${t.to}`; merged.set(k, merged.has(k) ? `${merged.get(k)}, ${t.label}` : String(t.label)); }
  let s = `<svg class="graph fsm ${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet">
    <defs><marker id="fsm-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke"/></marker></defs>`;
  for (const [k, label] of merged) {
    const [f, t] = k.split('>'); const a = S[f], b = S[t]; if (!a || !b) continue;
    const on = aE.has(k) ? 'active' : '';
    let d, lx, ly;
    if (f === t) {
      d = `M ${a.x - 10} ${a.y - r + 3} C ${a.x - 34} ${a.y - r - 46}, ${a.x + 34} ${a.y - r - 46}, ${a.x + 10} ${a.y - r + 3}`;
      lx = a.x; ly = a.y - r - 40;
    } else {
      const both = merged.has(`${t}>${f}`);
      const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      const blocked = states.some((o) => { if (o.id === f || o.id === t) return false; const u = ((o.x - a.x) * dx + (o.y - a.y) * dy) / (L * L); if (u <= 0 || u >= 1) return false; return Math.hypot(a.x + u * dx - o.x, a.y + u * dy - o.y) < r + 8; });
      const bend = (both ? 26 : 0) + (blocked ? 70 : 0);
      const cx = (a.x + b.x) / 2 + nx * bend, cy = (a.y + b.y) / 2 + ny * bend;
      const ux1 = cx - a.x, uy1 = cy - a.y, l1 = Math.hypot(ux1, uy1) || 1;
      const ux2 = cx - b.x, uy2 = cy - b.y, l2 = Math.hypot(ux2, uy2) || 1;
      const x1 = a.x + (ux1 / l1) * r, y1 = a.y + (uy1 / l1) * r, x2 = b.x + (ux2 / l2) * (r + 2), y2 = b.y + (uy2 / l2) * (r + 2);
      d = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;
      lx = (x1 + 2 * cx + x2) / 4 + nx * 10; ly = (y1 + 2 * cy + y2) / 4 + ny * 10;
    }
    s += `<path class="edge fsm-e ${on}" d="${d}" fill="none" marker-end="url(#fsm-arrow)"/>`;
    s += `<text class="fsm-l ${on}" x="${lx}" y="${ly}" dy="0.35em">${esc(label)}</text>`;
  }
  if (start && S[start]) { const a = S[start]; s += `<path class="edge fsm-start" d="M ${a.x - r - 34} ${a.y} L ${a.x - r - 2} ${a.y}" marker-end="url(#fsm-arrow)"/>`; }
  for (const st of states) {
    const c = act.has(st.id) ? 'active' : bd.has(st.id) ? 'bad' : dm.has(st.id) ? 'dim' : '';
    s += `<g class="node ${c}" transform="translate(${st.x},${st.y})"><circle r="${r}"/>${st.accept ? `<circle r="${r - 5}" class="acc"/>` : ''}<text dy="0.35em">${esc(st.label ?? st.id)}</text></g>`;
  }
  return s + '</svg>';
}

/** Place n states on a row / zig-zag automatically */
export function autoLayout(ids, { w = 640, h = 240, zig = false } = {}) {
  const n = ids.length, gap = (w - 120) / Math.max(1, n - 1);
  return ids.map((id, i) => ({ id, x: n === 1 ? w / 2 : 70 + i * gap, y: zig ? (i % 2 ? h * 0.7 : h * 0.4) : h * 0.58 }));
}

/** Tape (Turing machine / input strip) */
export function tapeHTML(cells, head = -1, { cls = {}, blank = '␣', label = '' } = {}) {
  return `<div class="tape-wrap">${label ? `<div class="arr-label">${label}</div>` : ''}<div class="tape">${cells.map((c, i) => `<div class="tc ${i === head ? 'head' : ''} ${cls[i] || ''}">${c === '_' || c === '' || c == null ? `<span class="blank">${blank}</span>` : esc(c)}</div>`).join('')}</div></div>`;
}

/** Truth table. vars: ['A','B'], outs: {name: fn(bits) -> 0/1}, hi: row index */
export function truthTable(vars, outs, { hi = -1, rows = null } = {}) {
  const n = vars.length, names = Object.keys(outs);
  let s = `<div class="tbl-wrap"><table class="tbl tt"><tr>${vars.map((v) => `<th>${v}</th>`).join('')}${names.map((o) => `<th class="out">${o}</th>`).join('')}</tr>`;
  const R = rows ?? [...Array(1 << n).keys()];
  for (const r of R) {
    const bits = vars.map((_, i) => (r >> (n - 1 - i)) & 1);
    s += `<tr class="${r === hi ? 'hi' : ''}">${bits.map((b) => `<td>${b}</td>`).join('')}${names.map((o) => { const v = outs[o](bits, r); return `<td class="out v${v}">${v}</td>`; }).join('')}</tr>`;
  }
  return s + '</table></div>';
}

/** Timing diagram. sigs: [{name, vals:[0/1...]}] (one value per time slot) */
export function timingSVG(sigs, { slot = 34, rowH = 40, cursor = -1, labelW = 60 } = {}) {
  const n = Math.max(...sigs.map((s) => s.vals.length)), W = labelW + n * slot + 10, H = sigs.length * rowH + 8;
  let s = `<svg class="timing" viewBox="0 0 ${W} ${H}" style="max-width:${W}px">`;
  if (cursor >= 0) s += `<rect class="tcur" x="${labelW + cursor * slot}" y="0" width="${slot}" height="${H}"/>`;
  sigs.forEach((sg, k) => {
    const y0 = k * rowH + 8, hi = y0 + 6, lo = y0 + rowH - 12;
    s += `<text class="tname" x="${labelW - 8}" y="${(hi + lo) / 2}" dy="0.35em">${esc(sg.name)}</text>`;
    let d = '';
    sg.vals.forEach((v, i) => {
      const x = labelW + i * slot, y = v ? hi : lo;
      if (i === 0) d += `M ${x} ${y}`; else d += ` L ${x} ${y}`;
      d += ` L ${x + slot} ${y}`;
    });
    s += `<path class="tsig ${sg.cls || ''}" d="${d}"/>`;
  });
  return s + '</svg>';
}

/** Toggle switch row for 0/1 inputs. Returns HTML; read state from data-v */
export const bitBtn = (name, v, extra = '') => `<button class="bit ${v ? 'on' : ''}" data-k="${name}" ${extra}>${v}</button>`;

/** Simple relational table renderer with optional highlighted rows */
export function relHTML(cols, rows, { title = '', hi = new Set(), bad = new Set(), dim = new Set() } = {}) {
  return `<div class="rel">${title ? `<div class="rel-t">${title}</div>` : ''}<div class="tbl-wrap"><table class="tbl"><tr>${cols.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>${rows.length ? rows.map((r, i) => `<tr class="${hi.has(i) ? 'hi' : ''} ${bad.has(i) ? 'bad' : ''} ${dim.has(i) ? 'dim' : ''}">${r.map((c) => `<td>${c === null ? '<i class="muted">NULL</i>' : esc(c)}</td>`).join('')}</tr>`).join('') : `<tr><td colspan="${cols.length}" class="muted">(empty)</td></tr>`}</table></div></div>`;
}
