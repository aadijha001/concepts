import { $, $$, Player, tabs, callout, cards, table, steps, esc, toast, parseNums } from '../core.js';
import { fsmSVG, truthTable, timingSVG } from '../kit.js';

const S = 'dld';
const bitsOf = (n, w) => [...Array(w)].map((_, i) => (n >> (w - 1 - i)) & 1);

// ---------- gate drawing
const GATES = {
  AND: { f: (a, b) => a & b, body: 'M22 5 H45 A20 20 0 0 1 45 45 H22 Z', end: 65 },
  OR: { f: (a, b) => a | b, body: 'M18 5 Q40 5 52 12 Q62 18 68 25 Q62 32 52 38 Q40 45 18 45 Q28 25 18 5 Z', end: 68 },
  XOR: { f: (a, b) => a ^ b, body: 'M18 5 Q40 5 52 12 Q62 18 68 25 Q62 32 52 38 Q40 45 18 45 Q28 25 18 5 Z', extra: 'M11 5 Q21 25 11 45', end: 68 },
  NAND: { f: (a, b) => 1 - (a & b), body: 'M22 5 H45 A20 20 0 0 1 45 45 H22 Z', end: 65, bub: true },
  NOR: { f: (a, b) => 1 - (a | b), body: 'M18 5 Q40 5 52 12 Q62 18 68 25 Q62 32 52 38 Q40 45 18 45 Q28 25 18 5 Z', end: 68, bub: true },
  XNOR: { f: (a, b) => 1 - (a ^ b), body: 'M18 5 Q40 5 52 12 Q62 18 68 25 Q62 32 52 38 Q40 45 18 45 Q28 25 18 5 Z', extra: 'M11 5 Q21 25 11 45', end: 68, bub: true },
  NOT: { f: (a) => 1 - a, body: 'M22 8 L58 25 L22 42 Z', end: 58, bub: true, one: true },
};
function gateSVG(name, a, b) {
  const g = GATES[name], out = g.one ? g.f(a) : g.f(a, b), e = g.end + (g.bub ? 8 : 0);
  return `<svg class="gate" viewBox="0 0 100 50">${g.one ? `<line class="w ${a ? 'on' : ''}" x1="0" y1="25" x2="22" y2="25"/>` : `<line class="w ${a ? 'on' : ''}" x1="0" y1="15" x2="24" y2="15"/><line class="w ${b ? 'on' : ''}" x1="0" y1="35" x2="24" y2="35"/>`}
    ${g.extra ? `<path class="g-x" d="${g.extra}"/>` : ''}<path class="g-b" d="${g.body}"/>${g.bub ? `<circle class="g-b" cx="${g.end + 4}" cy="25" r="4"/>` : ''}
    <line class="w ${out ? 'on' : ''}" x1="${e}" y1="25" x2="92" y2="25"/><circle class="lamp ${out ? 'on' : ''}" cx="94" cy="25" r="5"/></svg>`;
}

// ---------- boolean expression parser (A-Z, ' ! ~ for NOT, . * or adjacency for AND, + for OR, ^ for XOR)
function parseBool(src) {
  const s = src.replace(/\s+/g, ''); let i = 0; const vars = new Set();
  const or = () => { let n = xor(); while (s[i] === '+' || s[i] === '|') { i++; const l = n, r = xor(); n = (e) => l(e) | r(e); } return n; };
  const xor = () => { let n = and(); while (s[i] === '^' || s[i] === '⊕') { i++; const l = n, r = and(); n = (e) => l(e) ^ r(e); } return n; };
  const and = () => { let n = un(); while (i < s.length && (s[i] === '.' || s[i] === '*' || s[i] === '·' || /[A-Z01(!~¬]/i.test(s[i]))) { if ('.*·'.includes(s[i])) i++; const l = n, r = un(); n = (e) => l(e) & r(e); } return n; };
  const un = () => { if ('!~¬'.includes(s[i])) { i++; const n = un(); return (e) => 1 - n(e); } let n = prim(); while (s[i] === "'" || s[i] === '’') { i++; const m = n; n = (e) => 1 - m(e); } return n; };
  const prim = () => {
    const c = s[i];
    if (c === '(') { i++; const n = or(); if (s[i] !== ')') throw new Error('missing )'); i++; return n; }
    if (c === '0' || c === '1') { i++; return () => +c; }
    if (/[A-Z]/i.test(c || '')) { i++; const v = c.toUpperCase(); vars.add(v); return (e) => e[v]; }
    throw new Error(`unexpected "${c ?? 'end'}" at ${i + 1}`);
  };
  const f = or(); if (i < s.length) throw new Error(`unexpected "${s[i]}" at ${i + 1}`);
  return { f, vars: [...vars].sort() };
}

// ---------- Quine–McCluskey with exact cover (n ≤ 4–5)
function qm(n, ones, dcs = []) {
  if (!ones.length) return { terms: [], pis: [] };
  const all = [...new Set([...ones, ...dcs])];
  let cur = all.map((m) => ({ v: m, m: 0 })), pis = [];
  while (cur.length) {
    const next = [], used = new Set(), key = (t) => `${t.v}/${t.m}`;
    for (let a = 0; a < cur.length; a++) for (let b = a + 1; b < cur.length; b++) {
      const x = cur[a], y = cur[b]; if (x.m !== y.m) continue; const d = x.v ^ y.v;
      if (d && !(d & (d - 1))) { used.add(key(x)); used.add(key(y)); const t = { v: x.v & ~d, m: x.m | d }; if (!next.some((z) => key(z) === key(t))) next.push(t); }
    }
    cur.filter((t) => !used.has(key(t))).forEach((t) => { if (!pis.some((z) => z.v === t.v && z.m === t.m)) pis.push(t); });
    cur = next;
  }
  const covers = (t, m) => (m & ~t.m) === t.v;
  const lits = (t) => n - bitsOf(t.m, n).reduce((a, b) => a + b, 0);
  let best = null;
  const cand = pis.filter((t) => ones.some((m) => covers(t, m)));
  const sets = cand.reduce((acc, t) => acc.concat(acc.map((s) => [...s, t])), [[]]);
  for (const s of sets.sort((a, b) => a.length - b.length || a.reduce((x, t) => x + lits(t), 0) - b.reduce((x, t) => x + lits(t), 0))) {
    if (ones.every((m) => s.some((t) => covers(t, m)))) { best = s; break; }
    if (sets.length > 70000) break;
  }
  return { terms: best || cand, pis };
}
const VARS = 'ABCDE';
const termStr = (t, n, pos = false) => { const b = bitsOf(t.v, n), mk = bitsOf(t.m, n), parts = []; for (let i = 0; i < n; i++) if (!mk[i]) parts.push(pos ? `${VARS[i]}${b[i] ? "'" : ''}` : `${VARS[i]}${b[i] ? '' : "'"}`); return pos ? `(${parts.join(' + ') || '0'})` : parts.join('') || '1'; };

// ============================================================ 1. Number systems
const numSys = {
  id: 'number-systems', section: S, group: 'Foundations', title: 'Number Systems, Complements & Codes', icon: '🔢', level: 'Beginner',
  tags: ['binary', "2's complement", 'BCD', 'Gray code', 'IEEE 754'],
  summary: 'Binary, octal and hex conversions, signed numbers with 1\'s and 2\'s complement, BCD, Gray, Excess-3 and floating point.',
  tldr: 'Digital circuits work in <b>binary</b>. Octal and hex are shorthand (3 and 4 bits per digit). Negative numbers use <b>2\'s complement</b> (invert and add 1), which lets one adder do subtraction. <b>Codes</b> like BCD, Gray and Excess-3 represent values in ways that suit displays, encoders or arithmetic.',
  html: `<div id="ns-tabs"></div>
  ${table(['n-bit representation', 'Range', 'Zero', 'Note'], [['Unsigned', '0 … 2ⁿ − 1', 'one', ''], ['Sign-magnitude', '−(2ⁿ⁻¹ − 1) … 2ⁿ⁻¹ − 1', '+0 and −0', 'MSB is the sign'], ["1's complement", '−(2ⁿ⁻¹ − 1) … 2ⁿ⁻¹ − 1', '+0 and −0', 'invert all bits; end-around carry'], ["2's complement", '−2ⁿ⁻¹ … 2ⁿ⁻¹ − 1', 'one', 'invert and add 1; used by every CPU']])}
  ${cards([['Overflow', 'Adding two numbers of the same sign gives the other sign. Detect with C_in(MSB) ⊕ C_out(MSB).', '💥'], ['Weighted codes', 'BCD 8421, 2421: each bit position has a weight.', '⚖️'], ['Gray code', 'Consecutive values differ in one bit — no glitches in rotary encoders and K-map ordering. g = b ⊕ (b >> 1).', '🔄'], ['Excess-3', 'BCD + 3. Self-complementing: 9\'s complement = invert bits.', '3️⃣'], ['ASCII / Unicode', '7-bit ASCII (A = 65); Unicode with UTF-8 for every script.', '🔤'], ['Parity & Hamming', 'Error-detecting codes — see the networks subject.', '🛡️']])}`,
  mount(root) {
    tabs($('#ns-tabs', root), [
      { label: 'Base converter', mount: (el) => {
        el.innerHTML = `<div class="row"><input id="nc-v" class="mono" value="156" style="width:140px"><select id="nc-b"><option value="10">decimal</option><option value="2">binary</option><option value="8">octal</option><option value="16">hex</option></select></div><div id="nc-out"></div>`;
        const go = () => {
          const b = +$('#nc-b', el).value, raw = $('#nc-v', el).value.trim(), v = parseInt(raw, b);
          if (!raw || Number.isNaN(v) || !raw.split('').every((c) => parseInt(c, b) < b)) return ($('#nc-out', el).innerHTML = '<p class="bad">Not a valid number in that base.</p>');
          const divs = []; let x = v; while (x > 0 && divs.length < 20) { divs.push([x, Math.floor(x / 2), x % 2]); x = Math.floor(x / 2); }
          const bin = v.toString(2);
          $('#nc-out', el).innerHTML = `<div class="stat-row">${[['decimal', v], ['binary', bin], ['octal', v.toString(8)], ['hex', v.toString(16).toUpperCase()]].map(([n, s]) => `<div class="stat"><b class="mono">${s}</b><span>${n}</span></div>`).join('')}</div>
            <div class="sched-wrap"><div><h4>Decimal → binary: divide by 2</h4>${table(['n', 'n ÷ 2', 'remainder'], divs.map((d) => d.map(String)))}<p class="small muted">Read remainders bottom-up: <b class="mono">${bin}</b></p></div>
            <div><h4>Binary → hex: group 4 bits</h4><p class="mono">${bin.padStart(Math.ceil(bin.length / 4) * 4, '0').match(/.{4}/g).map((g) => `<span class="grp">${g}<sub>${parseInt(g, 2).toString(16).toUpperCase()}</sub></span>`).join(' ')}</p>
            <h4>Binary → octal: group 3 bits</h4><p class="mono">${bin.padStart(Math.ceil(bin.length / 3) * 3, '0').match(/.{3}/g).map((g) => `<span class="grp">${g}<sub>${parseInt(g, 2)}</sub></span>`).join(' ')}</p>
            <h4>Binary → decimal: positional weights</h4><p class="mono small">${[...bin].map((c, i) => (c === '1' ? `2<sup>${bin.length - 1 - i}</sup>` : '')).filter(Boolean).join(' + ')} = ${v}</p></div></div>`;
        };
        el.addEventListener('input', go); go();
      } },
      { label: 'Signed numbers', mount: (el) => {
        el.innerHTML = `<div class="row"><label>value <input type="number" id="sg-v" value="-13"></label><label>bits <select id="sg-n"><option>4</option><option selected>8</option><option>16</option></select></label></div><div id="sg-out"></div>`;
        const go = () => {
          const v = +$('#sg-v', el).value, n = +$('#sg-n', el).value, m = (1 << n) - 1, a = Math.abs(v), b = (x) => (x & m).toString(2).padStart(n, '0');
          const rows = [['Magnitude |v|', b(a)], ['Sign-magnitude', a >= 2 ** (n - 1) ? 'out of range' : (v < 0 ? '1' : '0') + b(a).slice(1)], ["1's complement", a >= 2 ** (n - 1) ? 'out of range' : v < 0 ? b(~a) : b(a)], ["2's complement", v < -(2 ** (n - 1)) || v >= 2 ** (n - 1) ? 'out of range' : b(v)]];
          $('#sg-out', el).innerHTML = `${table(['Representation', `${n}-bit pattern`], rows.map(([k, x]) => [k, `<span class="mono">${x}</span>`]))}${v < 0 ? `<p class="small">2's complement of ${a}: invert <span class="mono">${b(a)}</span> → <span class="mono">${b(~a)}</span>, add 1 → <span class="mono">${b(v)}</span></p>` : ''}`;
        };
        el.addEventListener('input', go); go();
      } },
      { label: 'Codes', mount: (el) => {
        const gray = (x) => x ^ (x >> 1);
        el.innerHTML = table(['Decimal', 'Binary', 'BCD 8421', 'Excess-3', 'Gray'], [...Array(16)].map((_, d) => [d, d.toString(2).padStart(4, '0'), d < 10 ? d.toString(2).padStart(4, '0') : `0001 ${(d - 10).toString(2).padStart(4, '0')}`, d < 10 ? (d + 3).toString(2).padStart(4, '0') : '—', `<b>${gray(d).toString(2).padStart(4, '0')}</b>`])) + '<p class="small muted">Notice: each Gray code row differs from the previous one in exactly one bit.</p>';
      } },
      { label: 'IEEE 754 float', mount: (el) => {
        el.innerHTML = `<div class="row"><label>decimal <input id="fp-v" class="mono" value="-6.75"></label></div><div id="fp-out"></div>`;
        const go = () => {
          const v = parseFloat($('#fp-v', el).value); if (Number.isNaN(v)) return;
          const dv = new DataView(new ArrayBuffer(4)); dv.setFloat32(0, v); const u = dv.getUint32(0), b = u.toString(2).padStart(32, '0');
          const e = parseInt(b.slice(1, 9), 2);
          $('#fp-out', el).innerHTML = `<div class="fp mono"><span class="s">${b[0]}</span><span class="e">${b.slice(1, 9)}</span><span class="m">${b.slice(9)}</span></div>
            <p class="small">sign = ${b[0]} (${b[0] === '1' ? 'negative' : 'positive'}) · exponent = ${e} − 127 = <b>${e - 127}</b> · mantissa = 1.${b.slice(9).replace(/0+$/, '') || '0'}₂<br>value = (−1)<sup>${b[0]}</sup> × 1.${b.slice(9).replace(/0+$/, '') || '0'}₂ × 2<sup>${e - 127}</sup> = <b>${dv.getFloat32(0)}</b>${dv.getFloat32(0) !== v ? ' (nearest float — some decimals cannot be stored exactly)' : ''}</p>`;
        };
        el.addEventListener('input', go); go();
      } },
    ]);
  },
  quiz: [
    { q: "The 8-bit 2's complement of −1 is…", o: ['10000001', '11111110', '11111111', '00000001'], a: 2 },
    { q: 'Hex 2F in decimal is…', o: ['47', '32', '215', '63'], a: 0, e: '2·16 + 15 = 47.' },
    { q: 'Why is Gray code used in rotary encoders?', o: ['Fewer bits', 'Only one bit changes between neighbours', 'It is weighted', 'It detects errors'], a: 1 },
  ],
  terms: [
    ["2's complement", 'Signed representation where −x = invert all bits of x and add 1.', 'Integer arithmetic in every CPU.'],
    ["1's complement", 'Signed representation where −x = invert all bits; has +0 and −0.', 'Internet checksum arithmetic.'],
    ['BCD', 'Binary-coded decimal: each decimal digit stored as its own 4-bit group.', 'Digital displays, calculators.'],
    ['Gray code', 'An ordering of binary numbers where neighbours differ in exactly one bit.', 'Rotary encoders, K-map labels.'],
    ['Excess-3', 'BCD plus 3; self-complementing code.', 'Older decimal arithmetic circuits.'],
    ['IEEE 754', 'Standard floating-point format: sign, biased exponent, fraction.', 'float and double in every language.'],
  ],
};

// ============================================================ 2. Boolean algebra & gates
const boolAlg = {
  id: 'boolean-algebra', section: S, group: 'Foundations', title: 'Boolean Algebra & Logic Gates', icon: '🔌', level: 'Beginner',
  tags: ['gates', "De Morgan", 'NAND', 'SOP/POS'],
  summary: 'Logic gates you can toggle, Boolean laws, De Morgan\'s theorem, universal gates, and canonical SOP/POS.',
  tldr: 'Boolean algebra works on 0 and 1 with AND (·), OR (+) and NOT (\'). Gates are its hardware. <b>De Morgan</b>: (AB)\' = A\' + B\' and (A + B)\' = A\'B\'. <b>NAND</b> and <b>NOR</b> are <b>universal</b>: any circuit can be built from just one of them.',
  html: `<h3>Gate playground</h3>
  <div class="panel"><div class="row center"><b>A</b><button class="bit" id="g-a">0</button><b>B</b><button class="bit" id="g-b">0</button></div><div class="gate-grid" id="g-grid"></div></div>
  <h3>Expression → truth table</h3>
  <div class="panel"><p class="small muted">Write with A–E, <code>'</code> or <code>!</code> for NOT, <code>.</code> or juxtaposition for AND, <code>+</code> for OR, <code>^</code> for XOR. Compare two expressions to test an identity.</p>
    <div class="row"><input id="be-1" class="mono" value="(AB)'" style="flex:1"><span>≟</span><input id="be-2" class="mono" value="A' + B'" style="flex:1"></div><div id="be-out"></div></div>
  ${table(['Law', 'AND form', 'OR form'], [['Identity', 'A·1 = A', 'A + 0 = A'], ['Null', 'A·0 = 0', 'A + 1 = 1'], ['Idempotent', 'A·A = A', 'A + A = A'], ['Complement', "A·A' = 0", "A + A' = 1"], ['Involution', "(A')' = A", ''], ['Commutative', 'AB = BA', 'A + B = B + A'], ['Distributive', 'A(B + C) = AB + AC', 'A + BC = (A + B)(A + C)'], ['Absorption', 'A(A + B) = A', 'A + AB = A'], ['De Morgan', "(AB)' = A' + B'", "(A + B)' = A'B'"], ['Consensus', "AB + A'C + BC = AB + A'C", '']])}
  ${cards([['Minterm / SOP', "A product term containing every variable once (e.g. A'BC). Sum of minterms = canonical SOP, written Σm(…).", '➕'], ['Maxterm / POS', "A sum term with every variable (A + B' + C). Product of maxterms = canonical POS, ΠM(…).", '✖️'], ['NAND as NOT/AND/OR', "NOT: tie inputs. AND: NAND then NOT. OR: NOT each input then NAND (De Morgan).", '🔧'], ['Duality', 'Swap AND↔OR and 0↔1 in any identity to get another valid identity.', '🪞']])}`,
  mount(root) {
    let A = 0, B = 0;
    const draw = () => {
      $('#g-a', root).textContent = A; $('#g-a', root).classList.toggle('on', !!A); $('#g-b', root).textContent = B; $('#g-b', root).classList.toggle('on', !!B);
      $('#g-grid', root).innerHTML = Object.keys(GATES).map((g) => `<div class="gate-card"><b>${g}</b>${gateSVG(g, A, B)}<span class="mono small">${g === 'NOT' ? `A' = ${GATES[g].f(A)}` : `= ${GATES[g].f(A, B)}`}</span></div>`).join('');
    };
    $('#g-a', root).addEventListener('click', () => { A ^= 1; draw(); }); $('#g-b', root).addEventListener('click', () => { B ^= 1; draw(); });
    draw();
    const be = () => {
      let p1, p2; try { p1 = parseBool($('#be-1', root).value); } catch (e) { return ($('#be-out', root).innerHTML = `<p class="bad">Left: ${esc(e.message)}</p>`); }
      const s2 = $('#be-2', root).value.trim(); if (s2) try { p2 = parseBool(s2); } catch (e) { return ($('#be-out', root).innerHTML = `<p class="bad">Right: ${esc(e.message)}</p>`); }
      const vars = [...new Set([...p1.vars, ...(p2?.vars || [])])].sort(); const n = vars.length;
      if (n > 5) return ($('#be-out', root).innerHTML = '<p class="bad">Up to 5 variables.</p>');
      const env = (bits) => Object.fromEntries(vars.map((v, i) => [v, bits[i]]));
      const outs = { F1: (b) => p1.f(env(b)) }; if (p2) outs.F2 = (b) => p2.f(env(b));
      const rows = [...Array(1 << n).keys()], same = p2 && rows.every((r) => p1.f(env(bitsOf(r, n))) === p2.f(env(bitsOf(r, n))));
      const mins = rows.filter((r) => p1.f(env(bitsOf(r, n))));
      $('#be-out', root).innerHTML = `${truthTable(vars.length ? vars : ['–'], outs)}<p>F1 = Σm(${mins.join(', ')}) · ΠM(${rows.filter((r) => !mins.includes(r)).join(', ')})</p>${p2 ? `<p class="center">${same ? '<span class="badge-pill good">equivalent ✓ — identity holds</span>' : '<span class="badge-pill bad">not equivalent</span>'}</p>` : ''}`;
    };
    root.addEventListener('input', (e) => { if (e.target.id?.startsWith('be-')) be(); }); be();
  },
  quiz: [
    { q: "(A + B)' equals…", o: ["A' + B'", "A'B'", 'AB', "(AB)'"], a: 1 },
    { q: 'Which gates are universal?', o: ['AND and OR', 'NAND and NOR', 'XOR and XNOR', 'NOT only'], a: 1 },
    { q: 'A + AB simplifies to…', o: ['B', 'A', 'AB', 'A + B'], a: 1, e: 'Absorption law.' },
  ],
  terms: [
    ['Logic gate', 'An electronic circuit computing a Boolean function: AND, OR, NOT, NAND, NOR, XOR, XNOR.', 'Building any digital circuit.'],
    ["De Morgan's theorem", "(AB)' = A' + B' and (A + B)' = A'B'.", 'Simplifying and converting to NAND/NOR form.'],
    ['Universal gate', 'A gate (NAND or NOR) from which every other gate can be built.', 'Manufacturing simplicity.'],
    ['Minterm / maxterm', 'A product (sum) term containing every variable exactly once.', 'Canonical SOP/POS forms.'],
    ['Sum of products (SOP)', 'An OR of AND terms; maps to AND-OR or NAND-NAND circuits.', 'Writing functions from truth tables.'],
  ],
};

// ============================================================ 3. K-maps
const GRAY2 = [0, 1, 3, 2];
const kmap = {
  id: 'kmap', section: S, group: 'Foundations', title: 'Karnaugh Maps & Minimisation', icon: '🗺️', level: 'Intermediate',
  tags: ['K-map', 'prime implicant', "don't care", 'Quine-McCluskey'],
  summary: 'Click cells to build a function; the tool groups 1s into the minimal sum of products (and product of sums).',
  tldr: 'A <b>Karnaugh map</b> arranges a truth table in Gray-code order so logically adjacent minterms sit next to each other (including wrap-around). Grouping adjacent 1s in blocks of 1, 2, 4, 8… eliminates variables. The fewest, largest groups give the <b>minimal SOP</b>. <b>Don\'t cares (X)</b> can be used as 1 or 0, whichever helps.',
  html: `<h3>Interactive K-map</h3>
  <div class="panel"><div class="row"><label>variables <select id="km-n"><option>2</option><option>3</option><option selected>4</option></select></label><input id="km-m" class="mono" style="flex:1;min-width:200px" placeholder="Σm(…) e.g. 0,2,5,7,8,10,13,15  d: 1"><button class="btn ghost" id="km-clr">clear</button><button class="btn ghost" id="km-rnd">random</button></div>
    <p class="small muted">Click a cell to cycle 0 → 1 → X (don't care).</p><div class="km-wrap"><div id="km-grid"></div><div id="km-res"></div></div></div>
  ${steps(['Draw the map with Gray-code row/column labels (00, 01, 11, 10).', 'Circle groups of 1s whose size is a power of two, as large as possible; edges wrap around.', 'Every 1 must be covered; overlapping is allowed. Use X cells only if they make a group bigger.', 'Pick all <b>essential prime implicants</b> (the only group covering some 1), then cover the rest with the fewest extra groups.', 'Each group becomes a product term: keep only variables that stay constant across the group.'])}
  ${cards([['Implicant', 'Any group of 1s (and Xs) of size 2ᵏ.', '⬜'], ['Prime implicant', 'An implicant that cannot be made larger.', '⭐'], ['Essential prime implicant', 'A prime implicant that alone covers some minterm — must be in the answer.', '❗'], ['POS from a K-map', 'Group the 0s instead to get F\', then apply De Morgan.', '🔁'], ['Quine–McCluskey', 'Tabular method that does the same thing systematically — this tool uses it.', '📋'], ['Static hazard', 'Two adjacent 1-groups that don\'t overlap can glitch; add the consensus term to cover the seam.', '⚠️']])}`,
  mount(root) {
    let n = 4, cells = Array(16).fill(0);
    const layout = () => (n === 2 ? { R: [0, 1], C: [0, 1], rv: 'A', cv: 'B', rb: 1, cb: 1 } : n === 3 ? { R: [0, 1], C: GRAY2, rv: 'A', cv: 'BC', rb: 1, cb: 2 } : { R: GRAY2, C: GRAY2, rv: 'AB', cv: 'CD', rb: 2, cb: 2 });
    const COL = ['#8b6cff', '#22d3ee', '#f472b6', '#fbbf24', '#34d399', '#fb923c', '#60a5fa', '#e879f9'];
    const draw = () => {
      const L = layout(), ones = cells.map((v, i) => (v === 1 ? i : -1)).filter((x) => x >= 0 && x < 1 << n), dcs = cells.map((v, i) => (v === 2 ? i : -1)).filter((x) => x >= 0 && x < 1 << n);
      const zeros = [...Array(1 << n).keys()].filter((m) => !ones.includes(m) && !dcs.includes(m));
      const sop = qm(n, ones, dcs), pos = qm(n, zeros, dcs);
      const covers = (t, m) => (m & ~t.m) === t.v;
      const lbl = (v, b) => v.toString(2).padStart(b, '0');
      let g = `<table class="kmap"><tr><th class="corner">${L.rv}\\${L.cv}</th>${L.C.map((c) => `<th>${lbl(c, L.cb)}</th>`).join('')}</tr>`;
      for (const r of L.R) {
        g += `<tr><th>${lbl(r, L.rb)}</th>`;
        for (const c of L.C) {
          const m = (r << L.cb) | c, v = cells[m];
          const dots = sop.terms.map((t, k) => (covers(t, m) ? `<i style="background:${COL[k % COL.length]}"></i>` : '')).join('');
          const shade = sop.terms.map((t, k) => (covers(t, m) ? COL[k % COL.length] : null)).filter(Boolean);
          g += `<td data-m="${m}" class="v${v}" style="${shade.length ? `box-shadow: inset 0 0 0 3px ${shade[0]}${shade[1] ? `, inset 0 0 0 6px ${shade[1]}` : ''}` : ''}"><b>${v === 2 ? 'X' : v}</b><small>m${m}</small><span class="dots">${dots}</span></td>`;
        }
        g += '</tr>';
      }
      $('#km-grid', root).innerHTML = g + '</table>';
      $('#km-m', root).placeholder = `Σm(${ones.join(',')})${dcs.length ? ` + d(${dcs.join(',')})` : ''}`;
      const sopStr = !ones.length ? '0' : sop.terms.map((t, k) => `<span style="color:${COL[k % COL.length]}">${termStr(t, n)}</span>`).join(' + ');
      const posStr = !zeros.length ? '1' : !ones.length ? '0' : pos.terms.map((t) => termStr(t, n, true)).join('');
      $('#km-res', root).innerHTML = `<p><b>F</b> = Σm(${ones.join(', ') || '—'})${dcs.length ? ` + d(${dcs.join(', ')})` : ''}</p><p class="km-f">Minimal SOP:<br><b class="mono">F = ${sopStr}</b></p><p class="km-f">Minimal POS:<br><b class="mono">F = ${posStr}</b></p>
        <p class="small muted">Prime implicants found: ${sop.pis.filter((t) => ones.some((m) => covers(t, m))).map((t) => termStr(t, n)).join(', ') || '—'}</p><p class="small muted">Literals: SOP ${sop.terms.reduce((a, t) => a + termStr(t, n).replace(/'/g, '').length, 0)} vs canonical ${ones.length * n}</p>`;
    };
    $('#km-grid', root).addEventListener('click', (e) => { const td = e.target.closest('td[data-m]'); if (td) { const m = +td.dataset.m; cells[m] = (cells[m] + 1) % 3; draw(); } });
    $('#km-n', root).addEventListener('change', (e) => { n = +e.target.value; cells = Array(16).fill(0); draw(); });
    $('#km-clr', root).addEventListener('click', () => { cells = Array(16).fill(0); draw(); });
    $('#km-rnd', root).addEventListener('click', () => { cells = cells.map((_, i) => (i < 1 << n ? (Math.random() < 0.45 ? 1 : Math.random() < 0.1 ? 2 : 0) : 0)); draw(); });
    $('#km-m', root).addEventListener('change', (e) => {
      const [a, d] = e.target.value.split(/d|\+\s*d/i); cells = Array(16).fill(0);
      parseNums(a.replace(/[^\d,\s]/g, ' ')).forEach((m) => { if (m < 1 << n) cells[m] = 1; });
      if (d) parseNums(d.replace(/[^\d,\s]/g, ' ')).forEach((m) => { if (m < 1 << n) cells[m] = 2; });
      e.target.value = ''; draw();
    });
    [0, 2, 5, 7, 8, 10, 13, 15].forEach((m) => (cells[m] = 1));
    draw();
  },
  quiz: [
    { q: 'Why are K-map rows labelled 00, 01, 11, 10?', o: ['Alphabetical order', 'Gray code: neighbours differ in one variable', 'Random', 'To save space'], a: 1 },
    { q: 'A group of 4 cells in a 4-variable K-map gives a term with how many literals?', o: ['1', '2', '3', '4'], a: 1, e: '4 = 2² eliminates 2 variables; 4 − 2 = 2 literals.' },
    { q: 'Don\'t-care cells should be…', o: ['Always 1', 'Always 0', 'Used only if they help make bigger groups', 'Ignored entirely'], a: 2 },
  ],
  terms: [
    ['Karnaugh map', 'A grid of a truth table in Gray-code order where adjacent cells differ by one variable.', 'Hand-minimising functions of up to 4–5 variables.'],
    ['Prime implicant', 'A group of 1s that cannot be enlarged.', 'Candidates for the minimal expression.'],
    ['Essential prime implicant', 'The only prime implicant covering some minterm; must be included.', 'First step of choosing a cover.'],
    ["Don't-care condition", 'An input combination whose output does not matter (X).', 'BCD inputs 10–15, unused states.'],
    ['Quine–McCluskey', 'Tabular, computer-friendly minimisation method.', 'Functions with many variables; CAD tools.'],
    ['Static hazard', 'A momentary glitch when one input changes, caused by non-overlapping groups.', 'Designing glitch-free combinational logic.'],
  ],
};

// ============================================================ 4. Adders
const adders = {
  id: 'adders', section: S, group: 'Combinational Circuits', title: 'Adders, Subtractors & Carry Look-Ahead', icon: '➕', level: 'Intermediate',
  tags: ['half adder', 'full adder', 'ripple carry', 'CLA'],
  summary: 'Half and full adders, a 4-bit ripple-carry adder/subtractor you can drive, and how carry look-ahead speeds it up.',
  tldr: 'A <b>half adder</b> adds two bits: S = A ⊕ B, C = AB. A <b>full adder</b> also takes a carry in: S = A ⊕ B ⊕ Cᵢₙ, Cₒᵤₜ = AB + Cᵢₙ(A ⊕ B). Chain n of them for a <b>ripple-carry adder</b> (slow: carry crawls through every stage). <b>Carry look-ahead</b> computes all carries in parallel from generate/propagate signals.',
  html: `<h3>4-bit adder / subtractor</h3>
  <div class="panel"><div class="row"><b>A</b><span id="ad-a" class="bits"></span><b>B</b><span id="ad-b" class="bits"></span><label><input type="checkbox" id="ad-sub"> subtract (M = 1)</label></div><div id="ad-p"></div></div>
  <div class="sched-wrap"><div><h4>Half adder</h4>${truthTable(['A', 'B'], { S: (b) => b[0] ^ b[1], C: (b) => b[0] & b[1] })}</div><div><h4>Full adder</h4>${truthTable(['A', 'B', 'Cin'], { S: (b) => b[0] ^ b[1] ^ b[2], Cout: (b) => (b[0] & b[1]) | (b[2] & (b[0] ^ b[1])) })}</div></div>
  ${table(['Adder', 'Idea', 'Delay for n bits'], [['Ripple carry', 'chain of full adders', 'O(n) — ~2n gate delays'], ['Carry look-ahead', 'Gᵢ = AᵢBᵢ, Pᵢ = Aᵢ ⊕ Bᵢ, Cᵢ₊₁ = Gᵢ + PᵢCᵢ expanded', 'O(log n) with tree; ~4 gate delays per 4-bit block'], ['Carry select', 'compute both carry-in cases, pick with a MUX', 'O(√n)'], ['Carry save', 'add three numbers without propagating carries', 'used in multipliers']])}
  ${cards([['Subtraction', 'A − B = A + B\' + 1: XOR each B bit with M and feed M as the first carry.', '➖'], ['Overflow flag', 'V = C₃ ⊕ C₄ (carry into MSB ≠ carry out).', '🚩'], ['BCD adder', 'Add in binary, then add 6 (0110) when the sum > 9 or there is a carry.', '🔟'], ['Array multiplier', 'AND gates make partial products; adders sum them.', '✖️'], ['Half subtractor', "D = A ⊕ B, Borrow = A'B.", '🔻']])}`,
  mount(root) {
    let A = [0, 1, 1, 0], B = [0, 1, 1, 1];
    const p = new Player($('#ad-p', root), {
      render: (s, f) => {
        s.innerHTML = `<div class="rca">${[3, 2, 1, 0].map((i) => `<div class="fa ${f.k === i ? 'on' : f.k < i ? 'done' : ''}"><div class="mono small">A${i}=${f.a[i]} B${i}'=${f.b[i]}</div><b>FA${i}</b><div class="mono">S${i} = ${f.k <= i ? f.s[i] : '?'}</div><div class="carry ${f.k <= i && f.c[i + 1] ? 'on' : ''}">C${i + 1}=${f.k <= i ? f.c[i + 1] : '?'}</div></div>`).join('<span class="arrow">←</span>')}<div class="fa cin"><b>C0</b><div class="mono">${f.c[0]}</div></div></div>${f.result || ''}`;
      }, height: 170,
    });
    const run = () => {
      const M = $('#ad-sub', root).checked ? 1 : 0;
      $('#ad-a', root).innerHTML = A.map((x, i) => `<button class="bit ${x ? 'on' : ''}" data-a="${i}">${x}</button>`).join('');
      $('#ad-b', root).innerHTML = B.map((x, i) => `<button class="bit ${x ? 'on' : ''}" data-b="${i}">${x}</button>`).join('');
      const a = [...A].reverse(), b = [...B].reverse().map((x) => x ^ M), c = [M], s = [];
      for (let i = 0; i < 4; i++) { s[i] = a[i] ^ b[i] ^ c[i]; c[i + 1] = (a[i] & b[i]) | (c[i] & (a[i] ^ b[i])); }
      const av = parseInt(A.join(''), 2), bv = parseInt(B.join(''), 2), sv = parseInt([...s].reverse().join(''), 2), sgn = (x) => (x > 7 ? x - 16 : x), ov = c[3] ^ c[4];
      const F = [{ k: 9, a, b, c, s, msg: M ? `Subtract: B is XOR-ed with M = 1 (inverted) and C0 = 1 → adds the 2's complement of B.` : 'Each full adder waits for the carry from the one to its right.' }];
      for (let i = 0; i < 4; i++) F.push({ k: i, a, b, c, s, msg: `FA${i}: ${a[i]} + ${b[i]} + C${i}=${c[i]} → S${i} = ${s[i]}, C${i + 1} = ${c[i + 1]}${i ? ` (after ${2 * (i + 1)} gate delays)` : ''}` });
      F.push({ k: -1, a, b, c, s, result: `<p class="center">${A.join('')} ${M ? '−' : '+'} ${B.join('')} = <b class="mono">${c[4] && !M ? '1' : ''}${[...s].reverse().join('')}</b> · unsigned: ${av} ${M ? '−' : '+'} ${bv} → ${M ? sv : sv + 16 * c[4]} · signed: ${sgn(av)} ${M ? '−' : '+'} ${sgn(bv)} → ${sgn(sv)} ${ov ? '<span class="badge-pill bad">overflow V=1</span>' : ''}</p>`, msg: `Done. Carry out C4 = ${c[4]}${M ? ' (for subtraction, C4 = 1 means no borrow)' : ''}. Overflow V = C3 ⊕ C4 = ${ov}.` });
      p.load(F); p.show(F.length - 1, true);
    };
    root.addEventListener('click', (e) => { const x = e.target.closest('[data-a],[data-b]'); if (!x) return; if (x.dataset.a != null) A[x.dataset.a] ^= 1; else B[x.dataset.b] ^= 1; run(); });
    $('#ad-sub', root).addEventListener('change', run); run();
  },
  quiz: [
    { q: 'Sum output of a full adder is…', o: ['A·B·Cin', 'A ⊕ B ⊕ Cin', 'A + B + Cin', "(A ⊕ B)'"], a: 1 },
    { q: 'Why is a ripple-carry adder slow?', o: ['Too many inputs', 'Each stage waits for the previous carry', 'It uses XOR gates', 'It cannot subtract'], a: 1 },
    { q: 'In carry look-ahead, Pᵢ and Gᵢ are…', o: ['A ⊕ B and AB', 'AB and A + B', 'A\' and B\'', 'Sum and carry'], a: 0 },
  ],
  terms: [
    ['Half adder', 'Adds two bits: sum = A ⊕ B, carry = AB.', 'The least significant bit of an adder.'],
    ['Full adder', 'Adds two bits plus a carry-in.', 'Building multi-bit adders.'],
    ['Ripple-carry adder', 'Full adders chained so each carry feeds the next stage.', 'Simple, small adders.'],
    ['Carry look-ahead adder', 'Computes carries in parallel from generate (AB) and propagate (A ⊕ B) signals.', 'Fast ALUs.'],
    ['Overflow', 'A signed result too big for the bits; detected when carry into and out of the MSB differ.', 'Signed arithmetic flags.'],
  ],
};

// ============================================================ 5. MUX / decoders / encoders
const muxdec = {
  id: 'mux-decoder', section: S, group: 'Combinational Circuits', title: 'Multiplexers, Decoders & Encoders', icon: '🔀', level: 'Intermediate',
  tags: ['MUX', 'decoder', 'priority encoder', 'DEMUX'],
  summary: 'Data selectors and address decoders you can drive, priority encoders, and building any function from a MUX.',
  tldr: 'A <b>multiplexer</b> (MUX) uses n select lines to pick one of 2ⁿ inputs. A <b>decoder</b> turns an n-bit code into one of 2ⁿ outputs (one-hot). An <b>encoder</b> does the reverse; a <b>priority encoder</b> reports the highest active input. A 2ⁿ:1 MUX can implement <b>any</b> function of n+1 variables.',
  html: `<div id="md-tabs"></div>
  ${cards([['DEMUX', 'One input routed to one of 2ⁿ outputs by the select lines — a decoder with a data input.', '🔱'], ['Magnitude comparator', 'Outputs A > B, A = B, A < B. Equality: all (Aᵢ ⊙ Bᵢ) = 1.', '⚖️'], ['Decoder + OR', 'A decoder makes every minterm; OR the ones you need → any function.', '🧩'], ['Seven-segment decoder', 'BCD → the 7 segment signals a–g.', '8️⃣'], ['Tri-state buffer', 'Output can be 0, 1 or high-impedance (disconnected) — lets devices share a bus.', '🚦'], ['Parity generator', 'XOR tree producing an even/odd parity bit.', '🌲']])}`,
  mount(root) {
    tabs($('#md-tabs', root), [
      { label: '4:1 Multiplexer', mount: (el) => {
        let I = [0, 1, 1, 0], s1 = 0, s0 = 0;
        const draw = () => {
          const k = s1 * 2 + s0, y = I[k];
          el.innerHTML = `<div class="row center">${I.map((v, i) => `I${i}<button class="bit ${v ? 'on' : ''}" data-i="${i}">${v}</button>`).join(' ')} &nbsp; S1<button class="bit ${s1 ? 'on' : ''}" data-s="1">${s1}</button>S0<button class="bit ${s0 ? 'on' : ''}" data-s="0">${s0}</button></div>
            <svg class="mux" viewBox="0 0 420 220"><path class="g-b" d="M170 20 L250 50 L250 170 L170 200 Z"/><text class="mx" x="210" y="115">MUX</text>
            ${I.map((v, i) => `<line class="w ${v ? 'on' : ''} ${i === k ? 'sel' : 'dim'}" x1="40" y1="${45 + i * 43}" x2="170" y2="${45 + i * 43}"/><text class="mx l" x="30" y="${49 + i * 43}">I${i}</text>`).join('')}
            <path class="w sel ${y ? 'on' : ''}" d="M170 ${45 + k * 43} L210 110 L250 110"/><line class="w ${y ? 'on' : ''}" x1="250" y1="110" x2="360" y2="110"/><circle class="lamp ${y ? 'on' : ''}" cx="370" cy="110" r="9"/><text class="mx" x="385" y="135">Y=${y}</text>
            <line class="w ${s1 ? 'on' : ''}" x1="195" y1="190" x2="195" y2="215"/><line class="w ${s0 ? 'on' : ''}" x1="225" y1="180" x2="225" y2="215"/><text class="mx" x="180" y="216">S1</text><text class="mx" x="240" y="216">S0</text></svg>
            <p class="center mono">Y = S1'S0'·I0 + S1'S0·I1 + S1S0'·I2 + S1S0·I3 → selects I${k} = ${y}</p>`;
        };
        el.addEventListener('click', (e) => { const i = e.target.closest('[data-i]'), s = e.target.closest('[data-s]'); if (i) I[i.dataset.i] ^= 1; if (s) s.dataset.s === '1' ? (s1 ^= 1) : (s0 ^= 1); if (i || s) draw(); });
        draw();
      } },
      { label: '3:8 Decoder', mount: (el) => {
        let x = [0, 1, 1], en = 1;
        const draw = () => {
          const k = x[0] * 4 + x[1] * 2 + x[2];
          el.innerHTML = `<div class="row center">${['A', 'B', 'C'].map((n, i) => `${n}<button class="bit ${x[i] ? 'on' : ''}" data-x="${i}">${x[i]}</button>`).join('')} Enable<button class="bit ${en ? 'on' : ''}" data-en="1">${en}</button></div>
            <div class="dec-out">${[...Array(8)].map((_, i) => `<div class="dec ${en && i === k ? 'on' : ''}"><span class="lampbox"></span>D${i}<small class="mono">${bitsOf(i, 3).map((b, j) => 'ABC'[j] + (b ? '' : "'")).join('')}</small></div>`).join('')}</div>
            <p class="center small muted">Each output is one minterm. With enable = 0, all outputs are 0 — that's how decoders are cascaded (two 3:8 → one 4:16).</p>`;
        };
        el.addEventListener('click', (e) => { const b = e.target.closest('[data-x]'); if (b) x[b.dataset.x] ^= 1; if (e.target.closest('[data-en]')) en ^= 1; draw(); });
        draw();
      } },
      { label: 'Priority encoder', mount: (el) => {
        let D = [0, 1, 0, 1];
        const draw = () => {
          const hi = D.lastIndexOf(1), v = hi >= 0;
          el.innerHTML = `<div class="row center">${D.map((d, i) => `D${i}<button class="bit ${d ? 'on' : ''}" data-d="${i}">${d}</button>`).join('')}</div>
            <p class="center">Highest active input: <b>${v ? `D${hi}` : 'none'}</b> → Y1 Y0 = <b class="mono">${v ? bitsOf(hi, 2).join('') : '00'}</b>, valid V = <b>${v ? 1 : 0}</b></p>
            ${truthTable(['D3', 'D2', 'D1', 'D0'], { Y1: (b) => (b[0] | b[1]), Y0: (b) => (b[0] | (b[2] & 1 - b[1])), V: (b) => b[0] | b[1] | b[2] | b[3] }, { hi: D[3] * 8 + D[2] * 4 + D[1] * 2 + D[0] })}
            <p class="small muted">Y1 = D3 + D2 · Y0 = D3 + D1·D2' · V = D0 + D1 + D2 + D3. A plain encoder breaks if two inputs are 1; priority fixes that.</p>`;
        };
        el.addEventListener('click', (e) => { const b = e.target.closest('[data-d]'); if (b) { D[b.dataset.d] ^= 1; draw(); } });
        draw();
      } },
      { label: 'MUX as function generator', mount: (el) => {
        el.innerHTML = `<div class="row"><label>F(A,B,C) = Σm(<input id="mf-m" class="mono" value="1,3,4,7" style="width:120px">)</label></div><div id="mf-out"></div>`;
        const go = () => {
          const ms = new Set(parseNums($('#mf-m', el).value).filter((m) => m < 8));
          const rows = [0, 1, 2, 3].map((k) => { const f0 = ms.has(k * 2), f1 = ms.has(k * 2 + 1); return [`${bitsOf(k, 2).join('')}`, +f0, +f1, f0 && f1 ? '1' : !f0 && !f1 ? '0' : f1 ? 'C' : "C'"]; });
          $('#mf-out', el).innerHTML = `${table(['AB (select)', 'F when C=0', 'F when C=1', 'connect input Iₖ to'], rows.map((r, i) => [`${r[0]} → I${i}`, r[1], r[2], `<b class="mono">${r[3]}</b>`]))}<p class="small muted">Use A and B as select lines; each data input becomes 0, 1, C or C'. Any 3-variable function with one 4:1 MUX and an inverter.</p>`;
        };
        el.addEventListener('input', go); go();
      } },
    ]);
  },
  quiz: [
    { q: 'How many select lines does a 16:1 MUX need?', o: ['2', '4', '8', '16'], a: 1 },
    { q: 'A 3:8 decoder\'s outputs correspond to…', o: ['Maxterms', 'Minterms of the 3 inputs', 'Prime implicants', 'Gray codes'], a: 1 },
    { q: 'A priority encoder with D1 and D3 both high outputs…', o: ['01', '11', '00', 'Error'], a: 1, e: 'D3 has the highest priority → 11.' },
  ],
  terms: [
    ['Multiplexer (MUX)', 'Selects one of 2ⁿ data inputs onto one output using n select lines.', 'Data routing, function generators, buses.'],
    ['Demultiplexer (DEMUX)', 'Routes one input to one of 2ⁿ outputs.', 'Distributing a signal.'],
    ['Decoder', 'Activates exactly one of 2ⁿ outputs for each n-bit input code.', 'Memory address decoding.'],
    ['Priority encoder', 'Outputs the code of the highest-priority active input plus a valid flag.', 'Interrupt controllers.'],
    ['Magnitude comparator', 'Compares two binary numbers and signals >, = or <.', 'ALUs and control logic.'],
  ],
};

// ============================================================ 6. Latches & flip-flops
const FF = {
  SR: { ins: ['S', 'R'], next: (q, [s, r]) => (s && r ? null : s ? 1 : r ? 0 : q), ch: 'Q⁺ = S + R\'Q (SR = 0)', ex: [['0→0', '0', 'X'], ['0→1', '1', '0'], ['1→0', '0', '1'], ['1→1', 'X', '0']], exh: ['Q→Q⁺', 'S', 'R'] },
  D: { ins: ['D'], next: (q, [d]) => d, ch: 'Q⁺ = D', ex: [['0→0', '0'], ['0→1', '1'], ['1→0', '0'], ['1→1', '1']], exh: ['Q→Q⁺', 'D'] },
  JK: { ins: ['J', 'K'], next: (q, [j, k]) => (j && k ? 1 - q : j ? 1 : k ? 0 : q), ch: "Q⁺ = JQ' + K'Q", ex: [['0→0', '0', 'X'], ['0→1', '1', 'X'], ['1→0', 'X', '1'], ['1→1', 'X', '0']], exh: ['Q→Q⁺', 'J', 'K'] },
  T: { ins: ['T'], next: (q, [t]) => (t ? 1 - q : q), ch: 'Q⁺ = T ⊕ Q', ex: [['0→0', '0'], ['0→1', '1'], ['1→0', '1'], ['1→1', '0']], exh: ['Q→Q⁺', 'T'] },
};
const flipflops = {
  id: 'flip-flops', section: S, group: 'Sequential Circuits', title: 'Latches & Flip-Flops (SR, D, JK, T)', icon: '⏯️', level: 'Intermediate',
  tags: ['latch', 'edge-triggered', 'characteristic table', 'excitation table'],
  summary: 'One-bit memory: SR latches, D/JK/T flip-flops on a clock you tick, with live timing diagrams and excitation tables.',
  tldr: 'A <b>latch</b> is level-sensitive memory built from cross-coupled gates. A <b>flip-flop</b> changes only on a <b>clock edge</b>. <b>D</b> copies its input, <b>JK</b> sets/resets/toggles, <b>T</b> toggles. Characteristic tables say what happens next; <b>excitation tables</b> say which inputs cause a desired change — the key to designing counters and FSMs.',
  html: `<h3>Clock a flip-flop</h3>
  <div class="panel"><div class="row"><select id="ff-t">${Object.keys(FF).map((k) => `<option ${k === 'JK' ? 'selected' : ''}>${k}</option>`).join('')}</select><span id="ff-in"></span><button class="btn primary" id="ff-clk">⏱ Clock ↑</button><button class="btn ghost" id="ff-rst">reset</button><span id="ff-q"></span></div><div id="ff-out"></div></div>
  ${cards([['SR latch (NOR)', 'S=1 sets Q, R=1 resets, both 0 holds, both 1 is forbidden (Q = Q\' = 0).', '🔒'], ['Gated D latch', 'Q follows D while enable is high — transparent. Avoids the SR forbidden state.', '🚪'], ['Edge triggering', 'Samples inputs only at the rising (or falling) clock edge, so outputs change once per cycle.', '📈'], ['Race-around', 'In a level-triggered JK with J=K=1, Q toggles repeatedly while the clock is high. Fixed by master–slave or edge triggering.', '🏃'], ['Master–slave', 'Two latches in series on opposite clock phases.', '👥'], ['Setup / hold time', 'Input must be stable a little before (setup) and after (hold) the edge, or the flip-flop can go metastable.', '⏲️'], ['Preset / clear', 'Asynchronous inputs that force Q = 1 or 0 regardless of the clock.', '⚡'], ['Conversions', 'Build one FF from another with its excitation table, e.g. T from JK by tying J = K = T.', '🔁']])}`,
  mount(root) {
    let type = 'JK', inp = { S: 0, R: 0, D: 0, J: 1, K: 1, T: 1 }, q = 0, hist = [];
    const draw = () => {
      const f = FF[type];
      $('#ff-in', root).innerHTML = f.ins.map((n) => `${n}<button class="bit ${inp[n] ? 'on' : ''}" data-n="${n}">${inp[n]}</button>`).join('');
      $('#ff-q', root).innerHTML = `<span class="badge-pill ${q ? 'good' : ''}">Q = ${q}</span> <span class="badge-pill">Q' = ${1 - q}</span>`;
      const sigs = [{ name: 'CLK', vals: hist.flatMap(() => [1, 0]) }, ...f.ins.map((n) => ({ name: n, vals: hist.flatMap((h) => [h.in[n], h.in[n]]) })), { name: 'Q', vals: hist.flatMap((h) => [h.q, h.q]), cls: 'q' }];
      const char = truthTable([...f.ins, 'Q'], { 'Q⁺': (b) => { const v = f.next(b.at(-1), b.slice(0, -1)); return v == null ? '✗' : v; } });
      $('#ff-out', root).innerHTML = `${hist.length ? `<div class="center">${timingSVG(sigs, { slot: 22 })}</div>` : '<p class="muted center">Press Clock ↑ to see the timing diagram grow.</p>'}
        <div class="sched-wrap"><div><h4>Characteristic table</h4>${char}<p class="mono small">${f.ch}</p></div><div><h4>Excitation table</h4>${table(f.exh, f.ex)}</div></div>`;
    };
    $('#ff-in', root).addEventListener('click', (e) => { const b = e.target.closest('[data-n]'); if (b) { inp[b.dataset.n] ^= 1; draw(); } });
    $('#ff-clk', root).addEventListener('click', () => {
      const f = FF[type], nx = f.next(q, f.ins.map((n) => inp[n]));
      if (nx == null) { toast('S = R = 1 is forbidden for an SR flip-flop', 'bad'); return; }
      q = nx; hist.push({ in: { ...inp }, q }); if (hist.length > 18) hist.shift(); draw();
    });
    $('#ff-rst', root).addEventListener('click', () => { q = 0; hist = []; draw(); });
    $('#ff-t', root).addEventListener('change', (e) => { type = e.target.value; hist = []; q = 0; draw(); });
    draw();
  },
  quiz: [
    { q: 'A JK flip-flop with J = K = 1 on a clock edge…', o: ['Sets Q', 'Resets Q', 'Toggles Q', 'Holds Q'], a: 2 },
    { q: 'Which flip-flop is used to build simple registers?', o: ['SR', 'D', 'JK', 'T'], a: 1 },
    { q: 'For a JK flip-flop, the excitation for Q: 0 → 1 is…', o: ['J=0, K=X', 'J=1, K=X', 'J=X, K=1', 'J=X, K=0'], a: 1 },
  ],
  terms: [
    ['Latch', 'Level-sensitive 1-bit memory (e.g. SR latch from cross-coupled NOR gates).', 'Simple storage, building flip-flops.'],
    ['Flip-flop', 'Edge-triggered 1-bit memory that changes only at a clock edge.', 'Registers, counters, state machines.'],
    ['D flip-flop', 'Q takes the value of D at each clock edge.', 'Registers and pipelines.'],
    ['JK flip-flop', 'Set (J), reset (K), toggle (both) or hold (neither) on a clock edge.', 'Counters and general sequential design.'],
    ['T flip-flop', 'Toggles Q when T = 1 at a clock edge.', 'Binary counters, frequency division.'],
    ['Excitation table', 'Required inputs to move a flip-flop from Q to a desired Q⁺.', 'Designing counters and FSM circuits.'],
    ['Setup and hold time', 'Windows before and after the clock edge where inputs must stay stable.', 'Timing analysis; avoiding metastability.'],
  ],
};

// ============================================================ 7. Counters & registers
const CNT = {
  up: { name: '4-bit synchronous up counter', n: 4, next: (s) => (s + 1) % 16 },
  down: { name: '4-bit down counter', n: 4, next: (s) => (s + 15) % 16 },
  mod10: { name: 'Decade (mod-10 / BCD) counter', n: 4, next: (s) => (s + 1) % 10 },
  mod6: { name: 'Mod-6 counter', n: 3, next: (s) => (s + 1) % 6 },
  ring: { name: '4-bit ring counter', n: 4, start: 8, next: (s) => ((s >> 1) | ((s & 1) << 3)) },
  johnson: { name: '4-bit Johnson (twisted ring)', n: 4, next: (s) => ((s >> 1) | ((1 - (s & 1)) << 3)) },
  gray: { name: 'Gray code counter', n: 3, seq: [0, 1, 3, 2, 6, 7, 5, 4] },
};
const counters = {
  id: 'counters-registers', section: S, group: 'Sequential Circuits', title: 'Registers & Counters', icon: '🧮', level: 'Intermediate',
  tags: ['shift register', 'ripple counter', 'ring counter', 'mod-N'],
  summary: 'Shift registers (SISO/SIPO/PISO/PIPO) and synchronous, ripple, mod-N, ring and Johnson counters, with timing.',
  tldr: 'A <b>register</b> is a group of flip-flops sharing a clock. A <b>shift register</b> moves bits one place per clock. A <b>counter</b> steps through a sequence of states: <b>ripple</b> counters clock each FF from the previous one (simple, slow), <b>synchronous</b> counters clock all FFs together. n flip-flops give up to 2ⁿ states; ring gives n, Johnson 2n.',
  html: `<h3>Counter lab</h3>
  <div class="panel"><div class="row"><select id="ct-t">${Object.entries(CNT).map(([k, c]) => `<option value="${k}">${c.name}</option>`).join('')}</select><button class="btn primary" id="ct-clk">⏱ Clock</button><button class="btn" id="ct-run">▶ Auto</button><button class="btn ghost" id="ct-rst">reset</button></div><div id="ct-out"></div></div>
  <h3>Shift register</h3>
  <div class="panel"><div class="row">serial in<button class="bit on" id="sr-in">1</button><button class="btn primary" id="sr-clk">Shift →</button><button class="btn ghost" id="sr-rst">clear</button></div><div id="sr-out"></div></div>
  ${table(['Shift register', 'Load', 'Read', 'Use'], [['SISO', 'serial', 'serial', 'delay line'], ['SIPO', 'serial', 'parallel', 'serial-to-parallel (UART receive)'], ['PISO', 'parallel', 'serial', 'parallel-to-serial (UART send)'], ['PIPO', 'parallel', 'parallel', 'plain storage register'], ['Universal', 'any', 'any', 'shift left/right, load, hold via a MUX per bit']])}
  ${cards([['Ripple (asynchronous)', 'Each FF\'s output clocks the next. Delays add up: n·t<sub>pd</sub>; glitches between states.', '🌊'], ['Synchronous', 'All FFs share the clock; logic decides which toggle (Tᵢ = Q₀Q₁…Qᵢ₋₁ for an up counter).', '🎯'], ['Mod-N', 'Detect state N and reset (asynchronously or via the next-state logic).', '🔟'], ['Ring counter', 'A single 1 circulating: n states, decoded for free.', '💍'], ['Johnson counter', 'Feed back the inverted last bit: 2n states.', '🔄'], ['Designing a counter', 'State table → excitation table → K-map for each FF input → circuit.', '📐']])}`,
  mount(root) {
    let k = 'up', s = 0, hist = [], timer = null;
    const C = () => CNT[k];
    const nextOf = (x) => (C().seq ? C().seq[(C().seq.indexOf(x) + 1) % C().seq.length] : C().next(x));
    const seqList = () => { const out = [], st = C().start ?? (C().seq ? C().seq[0] : 0); let x = st; for (let i = 0; i < 20; i++) { out.push(x); x = nextOf(x); if (x === st) break; } return out; };
    const draw = () => {
      const n = C().n, b = bitsOf(s, n), L = seqList();
      $('#ct-out', root).innerHTML = `<div class="row center">${b.map((x, i) => `<div class="ffbox ${x ? 'on' : ''}"><small>Q${n - 1 - i}</small><b>${x}</b></div>`).join('')}<span class="big mono">= ${s}</span></div>
        <div class="chips center">${L.map((x) => `<span class="chip ${x === s ? 'in' : ''}">${bitsOf(x, n).join('')}</span>`).join('<span class="muted">→</span>')}<span class="muted">↺</span></div><p class="center small muted">${L.length} states (mod-${L.length})</p>
        ${hist.length ? `<div class="center">${timingSVG([{ name: 'CLK', vals: hist.flatMap(() => [1, 0]) }, ...[...Array(n)].map((_, i) => ({ name: `Q${i}`, vals: hist.flatMap((h) => [(h >> i) & 1, (h >> i) & 1]), cls: 'q' }))], { slot: 18 })}</div><p class="center small muted">Q0 toggles every clock, Q1 every 2, Q2 every 4… a counter is also a frequency divider.</p>` : ''}`;
    };
    const tick = () => { s = nextOf(s); hist.push(s); if (hist.length > 20) hist.shift(); draw(); };
    const reset = () => { s = C().start ?? (C().seq ? C().seq[0] : 0); hist = []; draw(); };
    const stop = () => { clearInterval(timer); timer = null; $('#ct-run', root).textContent = '▶ Auto'; };
    $('#ct-clk', root).addEventListener('click', tick);
    $('#ct-run', root).addEventListener('click', () => { if (timer) return stop(); $('#ct-run', root).textContent = '❚❚ Stop'; timer = setInterval(() => { if (!root.isConnected) return stop(); tick(); }, 550); });
    $('#ct-rst', root).addEventListener('click', reset);
    $('#ct-t', root).addEventListener('change', (e) => { k = e.target.value; stop(); reset(); });
    reset();
    let reg = [0, 0, 0, 0], sin = 1, shifts = 0;
    const sr = () => { $('#sr-in', root).textContent = sin; $('#sr-in', root).classList.toggle('on', !!sin); $('#sr-out', root).innerHTML = `<div class="row center"><span class="mono">${sin} →</span>${reg.map((x, i) => `<div class="ffbox ${x ? 'on' : ''}"><small>FF${i}</small><b>${x}</b></div>`).join('<span class="muted">→</span>')}<span class="mono">→ out ${reg[3]}</span></div><p class="center small muted">SIPO parallel output: <b class="mono">${reg.join('')}</b> · after ${shifts} shifts. Shifting right by one = dividing by 2.</p>`; };
    $('#sr-in', root).addEventListener('click', () => { sin ^= 1; sr(); });
    $('#sr-clk', root).addEventListener('click', () => { reg = [sin, ...reg.slice(0, 3)]; shifts++; sr(); });
    $('#sr-rst', root).addEventListener('click', () => { reg = [0, 0, 0, 0]; shifts = 0; sr(); });
    sr();
  },
  quiz: [
    { q: 'How many states does a 4-bit Johnson counter have?', o: ['4', '8', '16', '2'], a: 1, e: '2n = 8.' },
    { q: 'Minimum flip-flops for a mod-10 counter?', o: ['3', '4', '5', '10'], a: 1, e: '2³ = 8 < 10 ≤ 16 = 2⁴.' },
    { q: 'Why are ripple counters slower than synchronous ones?', o: ['More flip-flops', 'Propagation delays add up through the chain', 'They use more power', 'They cannot count down'], a: 1 },
  ],
  terms: [
    ['Register', 'A group of flip-flops storing a multi-bit word, clocked together.', 'CPU registers, pipeline stages.'],
    ['Shift register', 'Register that moves its contents one position per clock.', 'Serial/parallel conversion, delays.'],
    ['Ripple counter', 'Asynchronous counter where each flip-flop is clocked by the previous one.', 'Simple frequency dividers.'],
    ['Synchronous counter', 'All flip-flops share one clock; next-state logic decides changes.', 'Fast, glitch-free counting.'],
    ['Mod-N counter', 'A counter that cycles through N states.', 'Clocks, timers, BCD digits.'],
    ['Ring / Johnson counter', 'Shift registers with feedback giving n or 2n states.', 'Sequencers, simple decoding.'],
  ],
};

// ============================================================ 8. FSM design
function detector(pat, overlap, kind) {
  const L = pat.length, red = (x) => { while (x.length && !pat.startsWith(x)) x = x.slice(1); return x.length; };
  const next = (k, b) => red((k === L ? (overlap ? pat : '') : pat.slice(0, k)) + b);
  if (kind === 'moore') {
    const st = [...Array(L + 1).keys()], T = [];
    for (const q of st) for (const b of '01') T.push({ from: `S${q}`, to: `S${next(q, b)}`, label: b });
    return { states: st.map((q) => ({ id: `S${q}`, label: `S${q}/${q === L ? 1 : 0}`, accept: q === L })), T, step: (q, b) => { const n = next(q, b); return [n, n === L ? 1 : 0]; } };
  }
  const st = [...Array(L).keys()], T = [];
  const mstep = (q, b) => { const n = next(q, b); return n === L ? [overlap ? red(pat.slice(1)) : 0, 1] : [n, 0]; };
  for (const q of st) for (const b of '01') { const [n, o] = mstep(q, b); T.push({ from: `S${q}`, to: `S${n}`, label: `${b}/${o}` }); }
  return { states: st.map((q) => ({ id: `S${q}` })), T, step: mstep };
}
const fsm = {
  id: 'fsm', section: S, group: 'Sequential Circuits', title: 'Finite State Machines: Mealy vs Moore', icon: '🚥', level: 'Advanced',
  tags: ['Mealy', 'Moore', 'sequence detector', 'state assignment'],
  summary: 'Design a sequence detector as a Mealy or Moore machine, run it on input bits, and follow the design steps to a circuit.',
  tldr: 'A synchronous <b>FSM</b> = state register + next-state logic + output logic. In a <b>Moore</b> machine outputs depend only on the state (written inside the state); in a <b>Mealy</b> machine they depend on state <i>and</i> input (written on the arrows), which usually needs fewer states and reacts a clock earlier.',
  html: `<h3>Sequence detector</h3>
  <div class="panel"><div class="row"><label>detect <input id="sd-p" class="mono" value="1011" style="width:80px"></label><select id="sd-k"><option value="mealy">Mealy</option><option value="moore">Moore</option></select><label><input type="checkbox" id="sd-o" checked> overlapping</label><label>input <input id="sd-in" class="mono" value="10110111011" style="width:150px"></label></div><div id="sd-p-out"></div></div>
  ${table(['', 'Moore', 'Mealy'], [['output depends on', 'state only', 'state and current input'], ['drawn as', 'S/out inside the circle', 'in/out on each arrow'], ['states for "1011"', '5', '4'], ['output timing', 'one clock after the input', 'immediately (combinational path from input)'], ['glitches', 'outputs are clean (registered)', 'input glitches can reach the output']])}
  <h3>From word problem to circuit</h3>
  ${steps(['Draw the <b>state diagram</b> from the specification.', 'Write the <b>state table</b>: present state, input → next state, output.', '<b>State reduction</b>: merge equivalent states (same outputs, same next states) — just like DFA minimisation.', '<b>State assignment</b>: give each state a binary code (binary, Gray or one-hot).', 'Use flip-flop <b>excitation tables</b> to find required FF inputs.', 'Minimise each FF input and output with <b>K-maps</b>, then draw the circuit.'])}
  ${callout('<b>Same idea, two subjects:</b> a Moore machine with no output except "accept" in the last state is exactly a DFA from Theory of Computation.', 'tip')}`,
  mount(root) {
    const p = new Player($('#sd-p-out', root), { render: (s, f) => { s.innerHTML = `<div class="tape">${[...f.inp].map((c, i) => `<div class="tc ${i === f.pos - 1 ? 'head' : ''} ${f.outs[i] ? 'hitc' : ''}">${c}<small>${i < f.pos ? f.outs[i] : ''}</small></div>`).join('')}</div>${fsmSVG({ states: f.m.states.map((x, i) => ({ ...x, x: 70 + i * (520 / Math.max(1, f.m.states.length - 1)), y: i % 2 ? 190 : 110 })), trans: f.m.T, start: 'S0', active: `S${f.q}`, activeEdges: f.edge ? [f.edge] : [], w: 660, h: 260, r: 24 })}`; }, height: 340 });
    const run = () => {
      const pat = $('#sd-p', root).value.replace(/[^01]/g, '').slice(0, 6) || '1', kind = $('#sd-k', root).value, ov = $('#sd-o', root).checked, inp = $('#sd-in', root).value.replace(/[^01]/g, '').slice(0, 24);
      const m = detector(pat, ov, kind); let q = 0; const outs = [], F = [{ m, inp, pos: 0, q, outs: [], msg: `${kind === 'moore' ? 'Moore' : 'Mealy'} machine for "${pat}": ${m.states.length} states. S<i>k</i> = "matched the first k bits".` }];
      [...inp].forEach((b, i) => { const [n, o] = m.step(q, b); outs[i] = o; F.push({ m, inp, pos: i + 1, q: n, outs: [...outs], edge: `S${q}>S${n}`, msg: `Read ${b}: S${q} → S${n}${o ? ` — <b>output 1, "${pat}" detected!</b>` : ', output 0'}` }); q = n; });
      F.push({ m, inp, pos: inp.length, q, outs, msg: `Detected ${outs.filter(Boolean).length} time(s) (${ov ? 'overlapping' : 'non-overlapping'}).` });
      p.load(F);
    };
    root.addEventListener('input', (e) => { if (e.target.closest('#sd-p, #sd-k, #sd-o, #sd-in')) run(); });
    root.addEventListener('change', (e) => { if (e.target.closest('#sd-k, #sd-o')) run(); });
    run();
  },
  quiz: [
    { q: 'In a Moore machine, the output depends on…', o: ['Present state and input', 'Present state only', 'Input only', 'The clock'], a: 1 },
    { q: 'An overlapping "101" detector on input 10101 outputs 1 how many times?', o: ['1', '2', '3', '0'], a: 1 },
    { q: 'One-hot state assignment uses…', o: ['log₂ n flip-flops', 'One flip-flop per state', 'Gray code', 'No flip-flops'], a: 1 },
  ],
  terms: [
    ['Finite state machine (FSM)', 'A circuit with a finite set of states, a next-state function and an output function.', 'Controllers, protocol handlers, detectors.'],
    ['Moore machine', 'FSM whose outputs depend only on the current state.', 'Clean registered outputs.'],
    ['Mealy machine', 'FSM whose outputs depend on the current state and input.', 'Fewer states, faster reaction.'],
    ['Sequence detector', 'An FSM that outputs 1 when a given bit pattern appears in the input stream.', 'Classic FSM design exercise; framing.'],
    ['State assignment', 'Choosing binary codes for states (binary, Gray, one-hot).', 'Trading flip-flops for logic.'],
    ['State reduction', 'Merging equivalent states to minimise the machine.', 'Smaller, cheaper circuits.'],
  ],
};

// ============================================================ 9. Memory & PLDs
const memory = {
  id: 'memory-pld', section: S, group: 'Memory & Implementation', title: 'Memory, ROM/RAM & Programmable Logic', icon: '💾', level: 'Intermediate',
  tags: ['ROM', 'SRAM/DRAM', 'PLA/PAL', 'FPGA'],
  summary: 'How memory is organised and expanded, ROM as a lookup table, SRAM vs DRAM, and PLA, PAL and FPGA.',
  tldr: 'A <b>2ᵏ × w memory</b> has k address lines and w data lines. <b>ROM</b> is a decoder plus a programmable OR array — any truth table. <b>SRAM</b> (6 transistors, fast, caches) and <b>DRAM</b> (1 transistor + capacitor, dense, needs refresh) are the RAM types. <b>PLAs, PALs and FPGAs</b> let you program logic after manufacture.',
  html: `<div id="mem-tabs"></div>
  ${table(['', 'SRAM', 'DRAM'], [['cell', '6 transistors (flip-flop)', '1 transistor + 1 capacitor'], ['refresh', 'no', 'yes, every few ms'], ['speed', 'fast', 'slower'], ['density / cost', 'low / high', 'high / low'], ['used for', 'CPU caches, registers', 'main memory']])}
  ${table(['Device', 'AND array', 'OR array'], [['ROM / PROM', 'fixed (full decoder)', 'programmable'], ['PLA', 'programmable', 'programmable'], ['PAL', 'programmable', 'fixed'], ['CPLD', 'many PAL-like blocks + interconnect', ''], ['FPGA', 'lookup tables (LUTs) + flip-flops + routing', '']])}
  ${cards([['ROM types', 'Mask ROM, PROM (one-time fuse), EPROM (UV erase), EEPROM / Flash (electrical erase).', '📀'], ['Word-size expansion', 'Chips side by side share address lines; data lines concatenate.', '↔️'], ['Capacity expansion', 'Extra address bits drive a decoder that enables one chip at a time.', '↕️'], ['Memory hierarchy', 'Registers → cache → RAM → SSD → disk: faster ↔ bigger.', '🏔️'], ['LUT', 'An FPGA\'s k-input lookup table is a tiny 2ᵏ×1 RAM — it can be any k-input function.', '🧩'], ['Access / cycle time', 'Time to read one word / minimum time between accesses.', '⏱️']])}`,
  mount(root) {
    tabs($('#mem-tabs', root), [
      { label: 'ROM as lookup table', mount: (el) => {
        let a = [1, 0, 1];
        const draw = () => {
          const ad = a[0] * 4 + a[1] * 2 + a[2];
          el.innerHTML = `<p class="small muted">An 8 × 6 ROM storing x² for x = 0…7. Set the address and read the word.</p><div class="row center">address ${a.map((b, i) => `<button class="bit ${b ? 'on' : ''}" data-a="${i}">${b}</button>`).join('')} = ${ad}</div>
            <div class="rom">${[...Array(8)].map((_, i) => `<div class="rom-r ${i === ad ? 'on' : ''}"><span class="mono">${bitsOf(i, 3).join('')}</span><span class="dec-l">D${i}</span><span class="mono word">${(i * i).toString(2).padStart(6, '0')}</span><span>${i * i}</span></div>`).join('')}</div>
            <p class="center">Output = <b class="mono">${(ad * ad).toString(2).padStart(6, '0')}</b> = ${ad * ad}. The 3:8 decoder picks one row; programmed connections form the OR array.</p>`;
        };
        el.addEventListener('click', (e) => { const b = e.target.closest('[data-a]'); if (b) { a[b.dataset.a] ^= 1; draw(); } }); draw();
      } },
      { label: 'Memory expansion', mount: (el) => {
        el.innerHTML = `<div class="row"><label>chip <input type="number" id="me-cw" value="1024" style="width:90px"> words ×<input type="number" id="me-cb" value="4" style="width:60px"> bits</label><label>target <input type="number" id="me-tw" value="8192" style="width:90px"> words ×<input type="number" id="me-tb" value="8" style="width:60px"> bits</label></div><div id="me-out"></div>`;
        const go = () => {
          const cw = +$('#me-cw', el).value, cb = +$('#me-cb', el).value, tw = +$('#me-tw', el).value, tb = +$('#me-tb', el).value;
          const rows = Math.ceil(tw / cw), cols = Math.ceil(tb / cb), dec = Math.ceil(Math.log2(rows));
          $('#me-out', el).innerHTML = `<div class="stat-row"><div class="stat"><b>${rows * cols}</b><span>chips (${rows} rows × ${cols} per row)</span></div><div class="stat"><b>${Math.ceil(Math.log2(tw))}</b><span>total address lines</span></div><div class="stat"><b>${Math.ceil(Math.log2(cw))}</b><span>address lines per chip</span></div><div class="stat"><b>${rows > 1 ? `${dec}:${2 ** dec}` : 'none'}</b><span>decoder for chip select</span></div><div class="stat"><b>${tb}</b><span>data lines</span></div></div>
            <div class="memgrid" style="grid-template-columns:repeat(${Math.min(cols, 8)},1fr)">${[...Array(Math.min(rows * cols, 32))].map((_, i) => `<div>${cw}×${cb}<small>row ${Math.floor(i / cols)}</small></div>`).join('')}</div>`;
        };
        el.addEventListener('input', go); go();
      } },
    ]);
  },
  quiz: [
    { q: 'A 4K × 8 memory has how many address lines?', o: ['8', '12', '32', '4096'], a: 1, e: '4K = 2¹².' },
    { q: 'How many 1K × 4 chips make a 4K × 8 memory?', o: ['4', '8', '16', '2'], a: 1, e: '4 rows × 2 chips side by side.' },
    { q: 'In a PAL, which array is programmable?', o: ['OR only', 'AND only', 'Both', 'Neither'], a: 1 },
  ],
  terms: [
    ['ROM', 'Read-only memory: fixed contents addressed by a decoder; can implement any truth table.', 'Firmware, lookup tables.'],
    ['SRAM', 'Static RAM built from flip-flop cells; fast, no refresh.', 'CPU caches.'],
    ['DRAM', 'Dynamic RAM storing bits as capacitor charge; dense but needs refresh.', 'Main memory.'],
    ['PLA / PAL', 'Programmable AND–OR arrays (PLA: both programmable; PAL: AND only).', 'Small custom logic.'],
    ['FPGA', 'Field-programmable gate array of lookup tables, flip-flops and routing.', 'Prototyping and custom hardware.'],
  ],
};

// ============================================================ 10. Logic families, timing & converters
const families = {
  id: 'logic-families', section: S, group: 'Memory & Implementation', title: 'Logic Families, Timing & ADC/DAC', icon: '⚡', level: 'Advanced',
  tags: ['TTL', 'CMOS', 'noise margin', 'ADC'],
  summary: 'TTL vs CMOS vs ECL, noise margins, fan-out, propagation delay, and how analog-to-digital converters work.',
  tldr: 'A <b>logic family</b> is the transistor technology behind the gates. <b>CMOS</b> dominates (almost no static power); <b>TTL</b> is older and faster per gate than early CMOS; <b>ECL</b> is fastest but power-hungry. Key specs: <b>noise margin</b>, <b>fan-out</b>, <b>propagation delay</b>, power. <b>ADCs and DACs</b> bridge the analog world.',
  html: `<h3>Noise margin calculator</h3>
  <div class="panel"><div class="row"><label>V<sub>OH</sub> <input type="number" id="nm-oh" value="2.7" step="0.1"></label><label>V<sub>IH</sub> <input type="number" id="nm-ih" value="2.0" step="0.1"></label><label>V<sub>IL</sub> <input type="number" id="nm-il" value="0.8" step="0.1"></label><label>V<sub>OL</sub> <input type="number" id="nm-ol" value="0.4" step="0.1"></label><select id="nm-pre"><option value="">presets…</option><option value="2.7,2,0.8,0.4">74LS TTL</option><option value="4.9,3.5,1.5,0.1">5 V CMOS</option><option value="2.4,2,0.8,0.4">3.3 V LVTTL</option></select></div><div id="nm-out"></div></div>
  <h3>Successive-approximation ADC</h3>
  <div class="panel"><div class="row"><label>V<sub>in</sub> <input type="range" id="adc-v" min="0" max="500" value="337"> <b id="adc-vv" class="mono"></b></label><span class="muted small">V<sub>ref</sub> = 5 V, 4 bits</span></div><div id="adc-p"></div></div>
  ${table(['Family', 'Delay / gate', 'Static power', 'Notes'], [['TTL (74LS)', '~10 ns', 'mW', 'bipolar; totem-pole outputs'], ['CMOS (74HC)', '~8 ns', 'μW (dynamic ∝ C·V²·f)', 'wide supply range, high noise margin'], ['ECL', '<1 ns', 'high', 'non-saturating bipolar; negative supply'], ['Modern CMOS (nm)', 'ps', 'leakage matters', 'every CPU and phone']])}
  ${cards([['Fan-out', 'How many gate inputs one output can drive while staying in spec.', '🌿'], ['Propagation delay', 't<sub>pd</sub> = average of t<sub>PLH</sub> and t<sub>PHL</sub>; the critical path sets the max clock.', '⏳'], ['Power–delay product', 'Energy per switching event; figure of merit for a family.', '🔋'], ['Open collector / drain', 'Outputs can only pull low; wire several together (wired-AND) with a pull-up.', '🔌'], ['R-2R ladder DAC', 'Only two resistor values; each bit adds a binary-weighted current.', '🪜'], ['ADC types', 'Flash (fastest, 2ⁿ−1 comparators), SAR (n steps), dual-slope (accurate, slow), sigma-delta (high resolution).', '📶'], ['Resolution', 'One LSB = V<sub>ref</sub> / 2ⁿ. Quantisation error ≤ ½ LSB.', '📏'], ['Clock frequency limit', 'f<sub>max</sub> = 1 / (t<sub>clk→Q</sub> + logic delay + setup time).', '🏎️']])}`,
  mount(root) {
    const nm = () => {
      const oh = +$('#nm-oh', root).value, ih = +$('#nm-ih', root).value, il = +$('#nm-il', root).value, ol = +$('#nm-ol', root).value, H = oh - ih, L = il - ol, mx = Math.max(oh, ih) + 0.5, y = (v) => 180 - (v / mx) * 160;
      $('#nm-out', root).innerHTML = `<div class="sched-wrap"><svg class="nm" viewBox="0 0 360 200"><rect class="zone hi" x="40" y="${y(mx)}" width="120" height="${y(oh) - y(mx)}"/><rect class="zone lo" x="40" y="${y(ol)}" width="120" height="${y(0) - y(ol)}"/><rect class="zone hi" x="200" y="${y(mx)}" width="120" height="${y(ih) - y(mx)}"/><rect class="zone lo" x="200" y="${y(il)}" width="120" height="${y(0) - y(il)}"/><rect class="zone bad" x="200" y="${y(ih)}" width="120" height="${y(il) - y(ih)}"/>
        <text x="100" y="196" class="tk">driver output</text><text x="260" y="196" class="tk">receiver input</text>${[['VOH', oh, 40], ['VOL', ol, 40], ['VIH', ih, 200], ['VIL', il, 200]].map(([n, v, x]) => `<line class="gl" x1="${x}" x2="${x + 120}" y1="${y(v)}" y2="${y(v)}"/><text class="tk" x="${x === 40 ? 20 : 340}" y="${y(v) + 4}">${n}</text>`).join('')}<text class="tk" x="260" y="${(y(ih) + y(il)) / 2 + 4}">undefined</text></svg>
        <div class="stat-row" style="flex-direction:column"><div class="stat"><b>${H.toFixed(2)} V</b><span>NM<sub>H</sub> = V<sub>OH</sub> − V<sub>IH</sub></span></div><div class="stat"><b>${L.toFixed(2)} V</b><span>NM<sub>L</sub> = V<sub>IL</sub> − V<sub>OL</sub></span></div><p class="small muted">${H < 0 || L < 0 ? '⚠️ Negative margin — these parts are not compatible.' : 'Noise smaller than the margin cannot flip a logic level.'}</p></div></div>`;
    };
    root.addEventListener('input', (e) => { if (e.target.id?.startsWith('nm-o') || e.target.id?.startsWith('nm-i')) nm(); });
    $('#nm-pre', root).addEventListener('change', (e) => { if (!e.target.value) return; const [a, b, c, d] = e.target.value.split(','); $('#nm-oh', root).value = a; $('#nm-ih', root).value = b; $('#nm-il', root).value = c; $('#nm-ol', root).value = d; e.target.value = ''; nm(); });
    nm();
    const p = new Player($('#adc-p', root), { render: (s, f) => { s.innerHTML = `<div class="adc"><div class="adc-bar"><i style="height:${(f.vin / 5) * 100}%"></i><b style="bottom:${(f.vt / 5) * 100}%"></b></div><div><div class="row">${f.bits.map((b, i) => `<div class="ffbox ${b ? 'on' : ''} ${i === f.k ? 'cur' : ''}"><small>b${3 - i}</small><b>${b}</b></div>`).join('')}</div><p class="mono">trial ${f.bits.join('')} → DAC = ${f.vt.toFixed(3)} V</p></div></div>`; }, height: 180 });
    const adc = () => {
      const vin = +$('#adc-v', root).value / 100; $('#adc-vv', root).textContent = `${vin.toFixed(2)} V`;
      const lsb = 5 / 16, bits = [0, 0, 0, 0], F = [{ bits: [...bits], k: -1, vin, vt: 0, msg: 'Start with all bits 0. Each step tries one bit, MSB first — a binary search on voltage.' }];
      for (let i = 0; i < 4; i++) {
        bits[i] = 1; const vt = parseInt(bits.join(''), 2) * lsb; const keep = vin >= vt;
        F.push({ bits: [...bits], k: i, vin, vt, msg: `Try b${3 - i} = 1 → DAC ${vt.toFixed(3)} V. V<sub>in</sub> ${keep ? '≥' : '<'} DAC → ${keep ? '<b>keep</b> the 1' : '<b>clear</b> it'}.` });
        if (!keep) bits[i] = 0;
      }
      const code = parseInt(bits.join(''), 2);
      F.push({ bits: [...bits], k: -1, vin, vt: code * lsb, msg: `Result: <b>${bits.join('')}</b> = ${code}, i.e. ${(code * lsb).toFixed(3)} V. LSB = ${lsb.toFixed(4)} V, error ${(vin - code * lsb).toFixed(3)} V.` });
      p.load(F); p.show(F.length - 1, true);
    };
    $('#adc-v', root).addEventListener('input', adc); adc();
  },
  quiz: [
    { q: 'Why does CMOS use so little static power?', o: ['Higher voltage', 'Only one of the pull-up/pull-down networks conducts in a steady state', 'It has no transistors', 'It runs slower'], a: 1 },
    { q: 'NM_H with VOH = 2.7 V and VIH = 2.0 V is…', o: ['0.7 V', '2.0 V', '4.7 V', '0.4 V'], a: 0 },
    { q: 'An n-bit SAR ADC needs how many comparison steps?', o: ['1', 'n', '2ⁿ', '2ⁿ − 1'], a: 1 },
  ],
  terms: [
    ['Logic family', 'The circuit technology used to build gates (TTL, CMOS, ECL).', 'Choosing compatible components.'],
    ['CMOS', 'Complementary MOS logic with paired p- and n-type transistors; tiny static power.', 'Virtually all modern chips.'],
    ['Noise margin', 'How much noise a logic level can tolerate: VOH − VIH (high), VIL − VOL (low).', 'Interfacing chips reliably.'],
    ['Fan-out', 'Maximum number of inputs one gate output can drive.', 'Sizing buffers.'],
    ['Propagation delay', 'Time from an input change to the resulting output change.', 'Maximum clock frequency.'],
    ['ADC / DAC', 'Converters between analog voltages and digital codes.', 'Sensors, audio, control systems.'],
    ['Successive approximation', 'ADC that finds each bit MSB-first by comparing with a DAC output.', 'General-purpose microcontroller ADCs.'],
  ],
};

export default [numSys, boolAlg, kmap, adders, muxdec, flipflops, counters, fsm, memory, families];
