// Declarative figures for the deep dives. Every part carries data-k so a walkthrough can spotlight it.
import { esc } from './core.js';

const KINDS = ['acc', 'info', 'good', 'bad', 'warn', 'pink', 'ghost'];
const kindOf = (s = '') => s.split(' ').filter((k) => KINDS.includes(k)).map((k) => `k-${k}`).join(' ') || 'k-none';
let uid = 0;
const marker = (id) => `<defs><marker id="${id}" viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke"/></marker></defs>`;
const svg = (w, h, body, cls = '') => `<svg class="fig-svg ${cls}" style="max-width:${Math.min(760, Math.round(w * 1.12))}px" viewBox="0 0 ${Math.round(w)} ${Math.round(h)}" preserveAspectRatio="xMidYMid meet" role="img">${body}</svg>`;

/** Boxes and arrows on a grid.
 *  n: { id: 'col,row|label|sub|kind shape' }  shapes: o (circle), db (cylinder), d (diamond), t (plain text)
 *  e: ['a>b|label|kind flow dash both line'] */
export function box({ n, e = [], rh = 92, w = 720 }) {
  const N = {}; let mx = 0, my = 0;
  for (const [id, def] of Object.entries(n)) {
    const [pos, label = '', sub = '', opt = ''] = def.split('|'), [c, r] = pos.split(',').map(Number), o = opt.split(' ');
    const shape = ['o', 'db', 'd', 't'].find((s) => o.includes(s)) || 'r';
    let bw = Math.max(label.length * 7.9, sub.length * 6.1) + 24, bh = sub ? 50 : 38;
    if (shape === 'o') bw = bh = Math.max(42, label.length * 8 + 18, sub.length * 6 + 14);
    if (shape === 'd') { bw = Math.max(110, label.length * 9 + 50); bh = 66; }
    if (shape === 'db') bh += 12;
    N[id] = { c, r, label, sub, opt, shape, bw: Math.max(bw, shape === 'o' ? 42 : 54), bh };
    mx = Math.max(mx, c); my = Math.max(my, r);
  }
  const m0 = Math.min(0, ...Object.values(N).map((b) => b.r)); // rows may start above 0
  const left = Math.max(12 + Math.max(0, ...Object.values(N).filter((b) => b.c === 0).map((b) => b.bw / 2)), 40);
  const right = 12 + Math.max(28, ...Object.values(N).filter((b) => b.c === mx).map((b) => b.bw / 2));
  const cw = mx ? (w - left - right) / mx : 0;
  for (const b of Object.values(N)) { b.x = mx ? left + b.c * cw : w / 2; b.y = 42 + (b.r - m0) * rh; }
  const h = 84 + (my - m0) * rh, id = `fm${++uid}`;
  const clip = (b, dx, dy) => {
    if (b.shape === 'o') { const l = Math.hypot(dx, dy) || 1; return [b.x + (dx / l) * (b.bw / 2 + 2), b.y + (dy / l) * (b.bw / 2 + 2)]; }
    if (b.shape === 'd') { const t = 1 / (Math.abs(dx) / (b.bw / 2 + 2) + Math.abs(dy) / (b.bh / 2 + 2) || 1); return [b.x + dx * t, b.y + dy * t]; }
    const t = Math.min(dx ? (b.bw / 2 + 3) / Math.abs(dx) : 1e9, dy ? (b.bh / 2 + 3) / Math.abs(dy) : 1e9); return [b.x + dx * t, b.y + dy * t];
  };
  const set = new Set(e.map((s) => s.split('|')[0]));
  let es = '', ls = '';
  for (const s of e) {
    const [k, label = '', opt = ''] = s.split('|'), [f, t] = k.split('>'), a = N[f], b = N[t], o = opt.split(' ');
    if (!a || !b) throw new Error(`fig: unknown edge ${k}`);
    if (a === b) {
      const y = a.y - a.bh / 2;
      es += `<g class="fe ${kindOf(opt)}" data-k="${k}"><path d="M${a.x - 9},${y - 1} C${a.x - 26},${y - 32} ${a.x + 26},${y - 32} ${a.x + 9},${y - 2}" marker-end="url(#${id})"/></g>`;
      if (label) ls += `<text class="fl" data-k="${k}" x="${a.x + 20}" y="${y - 18}" style="text-anchor:start">${esc(label)}</text>`; continue;
    }
    const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
    const hit = Object.values(N).some((q) => { if (q === a || q === b || q.shape === 't') return false; const u = ((q.x - a.x) * dx + (q.y - a.y) * dy) / (len * len); return u > 0.05 && u < 0.95 && Math.abs(a.x + u * dx - q.x) < q.bw / 2 && Math.abs(a.y + u * dy - q.y) < q.bh / 2; });
    const bend = hit ? (Math.abs(dy) < 5 ? 62 : 74) : set.has(`${t}>${f}`) ? 17 : 0, nx = -dy / len, ny = dx / len;
    const cx = (a.x + b.x) / 2 + nx * bend * -1, cy = (a.y + b.y) / 2 + ny * bend * -1;
    const [x1, y1] = clip(a, cx - a.x, cy - a.y), [x2, y2] = clip(b, cx - b.x, cy - b.y);
    const d = bend ? `M${x1.toFixed(1)},${y1.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}` : `M${x1.toFixed(1)},${y1.toFixed(1)} L${x2.toFixed(1)},${y2.toFixed(1)}`;
    es += `<g class="fe ${kindOf(opt)} ${o.includes('dash') ? 'dash' : ''}" data-k="${k}"><path d="${d}" ${o.includes('line') ? '' : `marker-end="url(#${id})"`} ${o.includes('both') ? `marker-start="url(#${id})"` : ''}/>${o.includes('flow') ? `<circle class="dot" r="4"><animateMotion dur="1.8s" repeatCount="indefinite" path="${d}"/></circle>` : ''}</g>`;
    if (label) { const lx = bend ? (x1 + 2 * cx + x2) / 4 : (x1 + x2) / 2, ly = bend ? (y1 + 2 * cy + y2) / 4 : (y1 + y2) / 2, flat = Math.abs(dy) < 20; ls += `<text class="fl" data-k="${k}" x="${lx.toFixed(1)}" y="${(ly + (flat ? (bend && ny * bend < 0 ? 15 : -7) : 4)).toFixed(1)}">${esc(label)}</text>`; }
  }
  let ns = '';
  for (const [i, b] of Object.entries(N)) {
    const X = b.x - b.bw / 2, Y = b.y - b.bh / 2; let sh = '';
    if (b.shape === 'o') sh = `<circle class="fs" cx="${b.x}" cy="${b.y}" r="${b.bw / 2}"/>`;
    else if (b.shape === 'd') sh = `<path class="fs" d="M${b.x},${Y} L${X + b.bw},${b.y} L${b.x},${Y + b.bh} L${X},${b.y} Z"/>`;
    else if (b.shape === 'db') sh = `<path class="fs" d="M${X},${Y + 7} v${b.bh - 14} a${b.bw / 2},7 0 0 0 ${b.bw},0 v${-(b.bh - 14)}"/><ellipse class="fs" cx="${b.x}" cy="${Y + 7}" rx="${b.bw / 2}" ry="7"/>`;
    else if (b.shape === 'r') sh = `<rect class="fs" x="${X}" y="${Y}" width="${b.bw}" height="${b.bh}" rx="10"/>`;
    const oy = b.shape === 'db' ? 6 : 0;
    ns += `<g class="fn ${kindOf(b.opt)}" data-k="${i}">${sh}<text class="ft" x="${b.x}" y="${b.y + oy + (b.sub ? -3 : 5)}">${esc(b.label)}</text>${b.sub ? `<text class="fsub" x="${b.x}" y="${b.y + oy + 13}">${esc(b.sub)}</text>` : ''}</g>`;
  }
  return svg(w, h, marker(id) + es + ns + ls);
}

/** Tree from nested arrays: ['8', ['3','1','6'], '10']; null keeps an empty slot. kinds: {label: 'good'} ; 'id:label' for duplicates */
export function tree(t, { k = {}, w = 640, rh = 62, el = {} } = {}) {
  const list = [], edges = []; let leaf = 0, D = 0, c = 0;
  const walk = (x, d, p) => {
    if (x == null) { leaf++; return null; }
    const [lab, ...kids] = Array.isArray(x) ? x : [x], s = String(lab), i = s.indexOf(':'), id = i > 0 ? s.slice(0, i) : s, label = i > 0 ? s.slice(i + 1) : s;
    D = Math.max(D, d); const ch = kids.map((q) => { const l0 = leaf; const r = walk(q, d + 1, id); return r ? r.x : l0; });
    const nd = { id, label, d, x: ch.length ? (ch[0] + ch[ch.length - 1]) / 2 : leaf++, c: c++ }; list.push(nd); if (p != null) edges.push([p, id]); return nd;
  };
  walk(t, 0, null);
  const by = Object.fromEntries(list.map((q) => [q.id, q])), bw = (q) => Math.max(34, q.label.length * 8 + 16);
  const pad = Math.max(...list.map(bw)) / 2 + 10, sx = leaf > 1 ? (w - 2 * pad) / (leaf - 1) : 0;
  for (const q of list) { q.X = leaf > 1 ? pad + q.x * sx : w / 2; q.Y = 26 + q.d * rh; }
  return svg(w, 52 + D * rh, edges.map(([a, b]) => `<g class="fe ${kindOf(k[`${a}>${b}`])}" data-k="${a}>${b}"><path d="M${by[a].X},${by[a].Y + 17} L${by[b].X},${by[b].Y - 17}"/></g>${el[`${a}>${b}`] ? `<text class="fl" x="${(by[a].X + by[b].X) / 2}" y="${(by[a].Y + by[b].Y) / 2 + 4}">${esc(el[`${a}>${b}`])}</text>` : ''}`).join('')
    + list.map((q) => `<g class="fn ${kindOf(k[q.id])}" data-k="${q.id}"><rect class="fs" x="${q.X - bw(q) / 2}" y="${q.Y - 17}" width="${bw(q)}" height="34" rx="17"/><text class="ft" x="${q.X}" y="${q.Y + 5}">${esc(q.label)}</text></g>`).join(''));
}

/** Rows of cells: [{l:'nums', c:[…], k:{0:'good','2-4':'acc'}, p:{1:'L'}}]. keys r0, r0c2 */
export function cells(rows) {
  return `<div class="fc">${rows.map((r, i) => {
    const kd = {}; for (const [q, v] of Object.entries(r.k || {})) { const [a, b = a] = q.split('-').map(Number); for (let j = a; j <= b; j++) kd[j] = v; }
    return `<div class="fc-row" data-k="r${i}"><span class="fc-l">${esc(r.l || '')}</span><div class="fc-cells">${r.c.map((v, j) => `<div class="fc-w"><div class="fc-c ${kindOf(kd[j])}" data-k="r${i}c${j}">${v === '' ? '&nbsp;' : esc(v)}</div>${r.p ? `<small>${esc(r.p[j] || '') || '&nbsp;'}</small>` : ''}</div>`).join('')}</div></div>`;
  }).join('')}</div>`;
}

/** Stacked layers [[label, sub, kind]] ; keys 0… */
export const layers = (ls, { pyramid = false } = {}) => `<div class="fly">${ls.map(([a, b = '', k = ''], i) => `<div class="fly-r ${kindOf(k)}" data-k="${i}" ${pyramid ? `style="width:${40 + (60 * (i + 1)) / ls.length}%"` : ''}><b>${esc(a)}</b><span>${esc(b)}</span></div>`).join('')}</div>`;

/** Bars on a time axis [[name, '0-3|label|kind', …]] ; keys r0b1 */
export function gantt(rows, { max, unit = '', w = 720, lw = 110, ticks = 6 } = {}) {
  const P = rows.map(([nm, ...bs]) => [nm, bs.map((b) => { const [r, l = '', k = ''] = b.split('|'), [s, e] = r.split('-').map(Number); return { s, e, l, k }; })]);
  const M = max || Math.max(...P.flatMap(([, b]) => b.map((x) => x.e))), X = (v) => lw + (v / M) * (w - lw - 16), rh = 40, H = rows.length * rh + 34;
  let s = ''; for (let i = 0; i <= ticks; i++) { const v = (M * i) / ticks; s += `<line class="fg" x1="${X(v)}" x2="${X(v)}" y1="6" y2="${H - 24}"/><text class="fx" x="${X(v)}" y="${H - 8}">${+v.toFixed(1)}${unit}</text>`; }
  P.forEach(([nm, bs], i) => { s += `<text class="fy" x="${lw - 10}" y="${i * rh + 31}">${esc(nm)}</text>`; bs.forEach((b, j) => { s += `<g class="fn ${kindOf(b.k)}" data-k="r${i}b${j}"><rect class="fs" x="${X(b.s) + 1}" y="${i * rh + 12}" width="${Math.max(3, X(b.e) - X(b.s) - 2)}" height="28" rx="6"/><text class="ft s" x="${(X(b.s) + X(b.e)) / 2}" y="${i * rh + 31}">${esc(b.l)}</text></g>`; }); });
  return svg(w, H, s);
}

/** Line plot. s: [{n:'name', f|pts, k, step, dash}] m: [[x,y,'label',kind]] ; keys s0, m0 */
export function plot({ x, y, xl = '', yl = '', s, m = [], w = 640, h = 270, xt = 5, yt = 4, xf = (v) => +v.toFixed(2), yf = (v) => +v.toFixed(2), area = false }) {
  const X = (v) => 56 + ((v - x[0]) / (x[1] - x[0])) * (w - 76), Y = (v) => h - 42 - ((v - y[0]) / (y[1] - y[0])) * (h - 76); let o = '';
  for (let i = 0; i <= yt; i++) { const v = y[0] + ((y[1] - y[0]) * i) / yt; o += `<line class="fg" x1="56" x2="${w - 20}" y1="${Y(v)}" y2="${Y(v)}"/><text class="fy" x="50" y="${Y(v) + 4}">${yf(v)}</text>`; }
  for (let i = 0; i <= xt; i++) { const v = x[0] + ((x[1] - x[0]) * i) / xt; o += `<text class="fx" x="${X(v)}" y="${h - 24}">${xf(v)}</text>`; }
  o += `<text class="fx" x="${(56 + w - 20) / 2}" y="${h - 6}">${esc(xl)}</text><text class="fy" style="text-anchor:start" x="8" y="14">${esc(yl)}</text>`;
  const cid = `fc${++uid}`; o += `<defs><clipPath id="${cid}"><rect x="56" y="32" width="${w - 76}" height="${h - 73}"/></clipPath></defs>`;
  let lx = w - 24;
  s.forEach((q, i) => {
    let p = q.pts || Array.from({ length: 121 }, (_, j) => { const v = x[0] + ((x[1] - x[0]) * j) / 120; return [v, q.f(v)]; }); p = p.filter(([, v]) => Number.isFinite(v));
    if (q.step) p = p.flatMap(([a, b], j) => (j && p[j - 1][1] !== b ? [[a, p[j - 1][1]], [a, b]] : [[a, b]]));
    const d = p.map(([a, b], j) => `${j ? 'L' : 'M'}${X(a).toFixed(1)},${Y(b).toFixed(1)}`).join('');
    o += `<g class="fp ${kindOf(q.k)} ${q.dash ? 'dash' : ''}" data-k="s${i}">${area ? `<path class="fa" clip-path="url(#${cid})" d="${d}L${X(p[p.length - 1][0])},${Y(y[0])}L${X(p[0][0])},${Y(y[0])}Z"/>` : ''}<path clip-path="url(#${cid})" d="${d}" pathLength="1"/></g>`;
  });
  [...s].reverse().forEach((q, r) => { if (!q.n) return; o += `<text class="flg ${kindOf(q.k)}" data-k="s${s.length - 1 - r}" x="${lx}" y="14">● ${esc(q.n)}</text>`; lx -= q.n.length * 7 + 30; });
  m.forEach(([a, b, l, k = 'warn'], i) => { const end = X(a) > w - 130; o += `<g class="fm ${kindOf(k)}" data-k="m${i}"><circle cx="${X(a)}" cy="${Y(b)}" r="5"/><text x="${X(a) + (end ? -9 : 9)}" y="${Y(b) - 8}" style="text-anchor:${end ? 'end' : 'start'}">${esc(l)}</text></g>`; });
  return svg(w, h, o);
}

/** Labelled matrix. k: {'r,c':'good'} ; keys 'r,c' */
export const grid = (rows, { ch, rh, k = {} } = {}) => `<div class="fgr"><table>${ch ? `<tr>${rh ? '<th></th>' : ''}${ch.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>` : ''}${rows.map((r, i) => `<tr>${rh ? `<th>${esc(rh[i])}</th>` : ''}${r.map((c, j) => `<td class="${kindOf(k[`${i},${j}`])}" data-k="${i},${j}">${c === '' ? '&nbsp;' : esc(c)}</td>`).join('')}</tr>`).join('')}</table></div>`;

/** Sequence diagram. msgs: '0>1|label|kind' or '1|note|kind' ; keys m0… */
export function seq(actors, msgs, { w = 700, rh = 40 } = {}) {
  const n = actors.length, X = (i) => 70 + (i * (w - 140)) / (n - 1), id = `fm${++uid}`, H = 62 + msgs.length * rh; let o = marker(id);
  actors.forEach((a, i) => { const bw = Math.max(70, a.length * 8 + 20); o += `<line class="fg" x1="${X(i)}" x2="${X(i)}" y1="38" y2="${H - 6}"/><g class="fn k-acc" data-k="a${i}"><rect class="fs" x="${X(i) - bw / 2}" y="6" width="${bw}" height="32" rx="9"/><text class="ft" x="${X(i)}" y="27">${esc(a)}</text></g>`; });
  msgs.forEach((q, j) => {
    const [r, l = '', k = ''] = q.split('|'), y = 66 + j * rh;
    if (r.includes('>')) { const [a, b] = r.split('>').map(Number), dir = b > a ? 1 : -1; o += `<g class="fe ${kindOf(k)} ${k.includes('dash') ? 'dash' : ''}" data-k="m${j}"><path d="M${X(a)},${y} L${X(b) - dir * 3},${y}" marker-end="url(#${id})"/></g><text class="fl" data-k="m${j}" x="${(X(a) + X(b)) / 2}" y="${y - 6}">${esc(l)}</text>`; }
    else { const bw = l.length * 6.4 + 20, cx = Math.min(w - bw / 2 - 4, Math.max(bw / 2 + 4, X(+r))); o += `<g class="fn ${kindOf(k || 'warn')}" data-k="m${j}"><rect class="fs" x="${cx - bw / 2}" y="${y - 17}" width="${bw}" height="25" rx="7"/><text class="ft s" x="${cx}" y="${y}">${esc(l)}</text></g>`; }
  });
  return svg(w, H, o);
}

/** Side-by-side columns [title, kind, [items]] ; keys 0… */
export const cmp = (...cols) => `<div class="fcm">${cols.map(([t, k, items], i) => `<div class="fcm-c ${kindOf(k)}" data-k="${i}"><b>${esc(t)}</b><ul>${items.map((x) => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div>`;

/** Stack several figures; keys of the i-th are untouched, so keep them distinct */
export const both = (...f) => `<div class="fboth">${f.join('')}</div>`;
export const cap = (t, f) => `<div class="fcap"><h5>${t}</h5>${f}</div>`;
