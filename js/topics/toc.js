import { $, $$, Player, tabs, callout, cards, table, steps, layoutNary, graphSVG, gridHTML, stackHTML, rand, shuffle, esc, toast } from '../core.js';
import { fsmSVG, autoLayout, tapeHTML } from '../kit.js';

const S = 'toc';

// ============================================================ helpers
function dfaRun(d, input) {
  let q = d.start; const path = [q];
  for (const c of input) { q = d.delta[q]?.[c]; if (q == null) return { path, dead: true }; path.push(q); }
  return { path, ok: d.accept.has(q) };
}
const fsmOf = (d, layout, extra = {}) => fsmSVG({
  states: layout.map((p) => ({ ...p, accept: d.accept.has(p.id) })),
  trans: Object.entries(d.delta).flatMap(([q, m]) => Object.entries(m).flatMap(([a, t]) => [].concat(t).map((to) => ({ from: q, to, label: a })))),
  start: d.start, ...extra,
});

// ============================================================ 1. Alphabets, strings, languages
const intro = {
  id: 'toc-intro', section: S, group: 'Finite Automata', title: 'Alphabets, Strings & Languages', icon: '🔤', level: 'Beginner',
  tags: ['Σ', 'Kleene star', 'language', 'ε'],
  summary: 'The vocabulary of computation theory: symbols, strings, Σ*, and what a "language" is.',
  tldr: 'An <b>alphabet</b> Σ is a finite set of symbols. A <b>string</b> is a finite sequence of them (ε is the empty string). A <b>language</b> is any set of strings over Σ. Every computational question can be phrased as "is this string in the language?"',
  html: `<h3>The building blocks</h3>
  ${cards([['Alphabet Σ', 'A finite, non-empty set of symbols. Σ = {0, 1} or {a, b}.', '🔣'], ['String w', 'A finite sequence of symbols. |w| is its length.', '🧵'], ['Empty string ε', 'The string of length 0. Not the same as the empty set ∅.', '⭕'], ['Σᵏ', 'All strings of length exactly k. |Σᵏ| = |Σ|ᵏ.', '📏'], ['Σ* (Kleene star)', 'All strings of any length, including ε. Infinite.', '✳️'], ['Σ⁺', 'Σ* without ε: strings of length ≥ 1.', '➕'], ['Language L', 'Any subset of Σ*. Can be finite or infinite.', '📚'], ['Concatenation', 'xy joins two strings; LM = {xy | x ∈ L, y ∈ M}.', '🔗']])}
  <h3>Explore Σ* and a language inside it</h3>
  <p>Pick an alphabet and a rule. Every string up to length n is listed; strings in the language light up.</p>
  <div class="panel"><div class="row"><label>Σ = <input id="ti-sig" value="a,b" style="width:90px"></label>
    <label>max length <input type="number" id="ti-n" value="3" min="0" max="5"></label>
    <select id="ti-lang"><option value="all">L = Σ* (everything)</option><option value="even">even length</option><option value="endb">ends with the last symbol of Σ</option><option value="pal">palindromes</option><option value="eq">equal count of first two symbols</option><option value="none">L = ∅ (empty language)</option><option value="eps">L = {ε}</option></select></div>
    <div id="ti-out"></div><div class="stat-row" id="ti-stats" style="margin-top:10px"></div></div>
  ${callout('<b>∅ vs {ε}:</b> ∅ has no strings at all; {ε} has exactly one string, the empty one. |∅| = 0, |{ε}| = 1.', 'warn')}
  <h3>Operations on languages</h3>
  ${table(['Operation', 'Definition', 'Example (L={a, ab}, M={b})'], [['Union L ∪ M', 'in L or in M', '{a, ab, b}'], ['Concatenation LM', 'x from L followed by y from M', '{ab, abb}'], ['Kleene star L*', 'zero or more strings of L glued together', '{ε, a, ab, aa, aab, aba, …}'], ['Complement L̄', 'Σ* minus L', 'everything except a and ab'], ['Reversal Lᴿ', 'every string reversed', '{a, ba}']])}`,
  mount(root) {
    const draw = () => {
      const sig = [...new Set($('#ti-sig', root).value.split(/[,\s]+/).filter(Boolean))].slice(0, 4);
      const n = Math.max(0, Math.min(5, +$('#ti-n', root).value || 0)), lang = $('#ti-lang', root).value;
      if (!sig.length) return;
      const inL = (w) => {
        const t = [...w];
        switch (lang) {
          case 'even': return t.length % 2 === 0;
          case 'endb': return t.at(-1) === sig.at(-1);
          case 'pal': return w === t.reverse().join('');
          case 'eq': return t.filter((c) => c === sig[0]).length === t.filter((c) => c === sig[1]).length;
          case 'none': return false;
          case 'eps': return w === '';
          default: return true;
        }
      };
      let html = '', total = 0, inside = 0, layer = [''];
      for (let k = 0; k <= n; k++) {
        if (k) layer = layer.flatMap((w) => sig.map((c) => w + c));
        total += layer.length; const m = layer.filter(inL).length; inside += m;
        html += `<div class="lang-row"><b class="mono">Σ<sup>${k}</sup></b><span class="muted small">${layer.length} strings</span><div class="chips">${layer.slice(0, 81).map((w) => `<span class="chip ${inL(w) ? 'in' : 'out'}">${w || 'ε'}</span>`).join('')}${layer.length > 81 ? '<span class="chip">…</span>' : ''}</div></div>`;
      }
      $('#ti-out', root).innerHTML = html;
      $('#ti-stats', root).innerHTML = `<div class="stat"><b>${sig.length}</b><span>|Σ|</span></div><div class="stat"><b>${total}</b><span>strings of length ≤ ${n}</span></div><div class="stat"><b>${inside}</b><span>in L</span></div>`;
    };
    root.addEventListener('input', (e) => { if (e.target.closest('#ti-sig, #ti-n, #ti-lang')) draw(); });
    draw();
  },
  quiz: [
    { q: 'If Σ = {0, 1}, how many strings are in Σ³?', o: ['3', '6', '8', '9'], a: 2, e: '|Σ|ᵏ = 2³ = 8.' },
    { q: 'Which statement is true?', o: ['ε ∈ ∅', '∅ = {ε}', '|{ε}| = 1', 'Σ⁺ contains ε'], a: 2, e: '{ε} is a language with exactly one string, the empty string.' },
    { q: 'Σ* for a non-empty alphabet is…', o: ['Finite', 'Countably infinite', 'Uncountable', 'Empty'], a: 1, e: 'You can list Σ* by length (shortlex order), so it is countably infinite. The set of all languages, 2^Σ*, is uncountable.' },
  ],
  terms: [
    ['Alphabet (Σ)', 'A finite, non-empty set of symbols that strings are built from.', 'Defining any automaton or grammar.'],
    ['Kleene star (Σ*)', 'All strings that can be formed from Σ, including the empty string ε.', 'Describing "any number of" repetitions.'],
    ['Formal language', 'Any set of strings over an alphabet; a computational problem rephrased as membership.', 'Framing decision problems.'],
    ['Empty string (ε)', 'The unique string of length zero; the identity for concatenation.', 'Base cases of grammars and automata.'],
  ],
};

// ============================================================ 2. DFA
const DFAS = {
  ends01: { name: 'Binary strings ending in 01', sigma: ['0', '1'], states: ['q0', 'q1', 'q2'], start: 'q0', accept: new Set(['q2']), delta: { q0: { 0: 'q1', 1: 'q0' }, q1: { 0: 'q1', 1: 'q2' }, q2: { 0: 'q1', 1: 'q0' } }, input: '110101' },
  even0: { name: 'Even number of 0s', sigma: ['0', '1'], states: ['E', 'O'], start: 'E', accept: new Set(['E']), delta: { E: { 0: 'O', 1: 'E' }, O: { 0: 'E', 1: 'O' } }, input: '100100' },
  div3: { name: 'Binary number divisible by 3', sigma: ['0', '1'], states: ['r0', 'r1', 'r2'], start: 'r0', accept: new Set(['r0']), delta: { r0: { 0: 'r0', 1: 'r1' }, r1: { 0: 'r2', 1: 'r0' }, r2: { 0: 'r1', 1: 'r2' } }, input: '1111' },
  aba: { name: 'Contains substring "aba"', sigma: ['a', 'b'], states: ['q0', 'q1', 'q2', 'q3'], start: 'q0', accept: new Set(['q3']), delta: { q0: { a: 'q1', b: 'q0' }, q1: { a: 'q1', b: 'q2' }, q2: { a: 'q3', b: 'q0' }, q3: { a: 'q3', b: 'q3' } }, input: 'bbabab' },
};
const dfa = {
  id: 'dfa', section: S, group: 'Finite Automata', title: 'Deterministic Finite Automata (DFA)', icon: '🤖', level: 'Beginner',
  tags: ['DFA', 'regular', 'state machine', 'δ'],
  summary: 'A machine with finite memory that reads a string one symbol at a time and says accept or reject.',
  tldr: 'A <b>DFA</b> is a 5-tuple (Q, Σ, δ, q₀, F). From each state, each input symbol leads to <b>exactly one</b> next state. After the last symbol, accept if you are in a final state. DFAs recognise exactly the <b>regular languages</b>.',
  html: `<h3>Run a DFA</h3>
  <p>Pick a machine, type a string and step through. Then edit the transition table to build your own.</p>
  <div class="panel"><div class="row"><select id="dfa-pre">${Object.entries(DFAS).map(([k, d]) => `<option value="${k}">${d.name}</option>`).join('')}</select>
    <input id="dfa-in" style="width:140px" placeholder="input string"><button class="btn primary" id="dfa-run">Run</button></div>
    <div id="dfa-p"></div>
    <h4>Transition table δ <span class="muted small">(edit me)</span></h4><div id="dfa-tbl"></div>
    <h4>Batch test</h4><div id="dfa-batch" class="chips"></div></div>
  <h3>The formal definition</h3>
  ${table(['Part', 'Meaning', 'In "ends in 01"'], [['Q', 'finite set of states', '{q0, q1, q2}'], ['Σ', 'input alphabet', '{0, 1}'], ['δ : Q × Σ → Q', 'transition function, total and single-valued', 'δ(q1, 1) = q2'], ['q₀ ∈ Q', 'start state', 'q0'], ['F ⊆ Q', 'accepting (final) states', '{q2}']])}
  ${callout('<b>Design tip:</b> ask "what must I remember about the prefix read so far?" Each distinct answer is a state. For "divisible by 3" you only need the remainder: 3 states, no matter how long the number.', 'tip')}
  ${cards([['Dead (trap) state', 'A non-accepting state that loops to itself on every symbol. Once in, you can never accept.', '🕳️'], ['Extended δ̂', 'δ̂(q, wa) = δ(δ̂(q, w), a): run a whole string.', '🔁'], ['Complement', 'Swap accepting and non-accepting states → DFA for L̄.', '🔄'], ['Product construction', 'Run two DFAs in parallel (pairs of states) → union or intersection.', '✖️'], ['Mealy / Moore machines', 'Finite automata that produce output: on transitions (Mealy) or in states (Moore).', '📤']])}`,
  mount(root) {
    let d;
    const p = new Player($('#dfa-p', root), { render: (s, f) => { s.innerHTML = `${tapeHTML([...f.inp], f.pos, { cls: Object.fromEntries([...f.inp].map((_, i) => [i, i < f.pos ? 'used' : ''])) })}${fsmOf(d, f.lay, { active: f.q, activeEdges: f.edge ? [f.edge] : [], bad: f.dead ? [f.q] : [], w: 640, h: 250 })}`; }, height: 330 });
    const run = () => {
      const inp = $('#dfa-in', root).value.trim(); const lay = autoLayout(d.states, { w: 640, h: 250, zig: d.states.length > 3 });
      for (const c of inp) if (!d.sigma.includes(c)) return toast(`'${c}' is not in Σ = {${d.sigma}}`, 'bad');
      const F = [{ inp, pos: 0, q: d.start, lay, msg: `Start in <b>${d.start}</b>.` }];
      let q = d.start;
      [...inp].forEach((c, i) => { const t = d.delta[q][c]; F.push({ inp, pos: i + 1, q: t, edge: `${q}>${t}`, lay, msg: `Read <b>${c}</b>: δ(${q}, ${c}) = <b>${t}</b>` }); q = t; });
      const ok = d.accept.has(q);
      F.push({ inp, pos: inp.length, q, lay, dead: !ok, msg: ok ? `Input finished in <b>${q}</b> ∈ F → <b>ACCEPT</b> ✅` : `Input finished in <b>${q}</b> ∉ F → <b>REJECT</b> ❌` });
      p.load(F);
    };
    const batch = () => {
      const ws = ['', ...d.sigma, ...d.sigma.flatMap((a) => d.sigma.map((b) => a + b)), d.input, d.input.slice(1), d.input + d.sigma[0], d.input + d.sigma[1]];
      $('#dfa-batch', root).innerHTML = [...new Set(ws)].map((w) => `<span class="chip ${dfaRun(d, w).ok ? 'in' : 'out'}">${w || 'ε'} ${dfaRun(d, w).ok ? '✓' : '✗'}</span>`).join('');
    };
    const table_ = () => {
      $('#dfa-tbl', root).innerHTML = `<div class="tbl-wrap"><table class="tbl"><tr><th>state</th>${d.sigma.map((a) => `<th>on ${a}</th>`).join('')}<th>accept?</th></tr>${d.states.map((q) => `<tr><td><b>${q === d.start ? '→ ' : ''}${q}</b></td>${d.sigma.map((a) => `<td><select data-q="${q}" data-a="${a}">${d.states.map((t) => `<option ${d.delta[q][a] === t ? 'selected' : ''}>${t}</option>`).join('')}</select></td>`).join('')}<td><input type="checkbox" data-acc="${q}" ${d.accept.has(q) ? 'checked' : ''}></td></tr>`).join('')}</table></div>`;
    };
    const load = () => { const k = $('#dfa-pre', root).value; const src = DFAS[k]; d = { ...src, accept: new Set(src.accept), delta: JSON.parse(JSON.stringify(src.delta)) }; $('#dfa-in', root).value = d.input; table_(); batch(); run(); };
    $('#dfa-pre', root).addEventListener('change', load);
    $('#dfa-run', root).addEventListener('click', run);
    $('#dfa-in', root).addEventListener('keydown', (e) => { if (e.key === 'Enter') run(); });
    $('#dfa-tbl', root).addEventListener('change', (e) => {
      const s = e.target.closest('select'); if (s) d.delta[s.dataset.q][s.dataset.a] = s.value;
      const c = e.target.closest('[data-acc]'); if (c) c.checked ? d.accept.add(c.dataset.acc) : d.accept.delete(c.dataset.acc);
      batch(); run();
    });
    load();
  },
  quiz: [
    { q: 'In a DFA, from a given state on a given symbol you can go to…', o: ['Zero or more states', 'Exactly one state', 'At most one state', 'Any state you like'], a: 1, e: 'δ is a total function Q × Σ → Q.' },
    { q: 'Minimum states for a DFA accepting binary numbers divisible by 5?', o: ['2', '4', '5', '10'], a: 2, e: 'One state per remainder 0–4.' },
    { q: 'To get a DFA for the complement of L, you…', o: ['Reverse all arrows', 'Swap accepting and non-accepting states', 'Add ε-moves', 'It is impossible'], a: 1, e: 'Works because a (complete) DFA ends in exactly one state for every input.' },
  ],
  terms: [
    ['DFA', 'A finite automaton where every state has exactly one transition per input symbol.', 'Lexers, pattern matching, protocol checks.'],
    ['Transition function (δ)', 'The rule δ(state, symbol) → next state that drives an automaton.', 'Writing or reading any state machine.'],
    ['Accepting (final) state', 'A state in F; if the input ends there, the string is accepted.', 'Deciding membership.'],
    ['Dead / trap state', 'A non-accepting state with no way out.', 'Making a partial DFA complete.'],
    ['Regular language', 'A language some DFA (equivalently NFA or regex) recognises.', 'Knowing when finite memory is enough.'],
  ],
};

// ============================================================ 3. NFA + subset construction
const NFAS = {
  endab: { name: 'Ends with "ab"', sigma: ['a', 'b'], states: ['q0', 'q1', 'q2'], start: 'q0', accept: new Set(['q2']), delta: { q0: { a: ['q0', 'q1'], b: ['q0'] }, q1: { b: ['q2'] }, q2: {} }, input: 'abab' },
  third: { name: '3rd symbol from the end is 1', sigma: ['0', '1'], states: ['q0', 'q1', 'q2', 'q3'], start: 'q0', accept: new Set(['q3']), delta: { q0: { 0: ['q0'], 1: ['q0', 'q1'] }, q1: { 0: ['q2'], 1: ['q2'] }, q2: { 0: ['q3'], 1: ['q3'] }, q3: {} }, input: '0110' },
  astarbstar: { name: 'a*b* (uses ε-moves)', sigma: ['a', 'b'], states: ['q0', 'q1'], start: 'q0', accept: new Set(['q1']), delta: { q0: { a: ['q0'], ε: ['q1'] }, q1: { b: ['q1'] } }, input: 'aabb' },
  aabb: { name: 'Contains "aa" or "bb"', sigma: ['a', 'b'], states: ['q0', 'q1', 'q2', 'q3', 'q4'], start: 'q0', accept: new Set(['q2', 'q4']), delta: { q0: { a: ['q0', 'q1'], b: ['q0', 'q3'] }, q1: { a: ['q2'] }, q2: { a: ['q2'], b: ['q2'] }, q3: { b: ['q4'] }, q4: { a: ['q4'], b: ['q4'] } }, input: 'abba' },
};
function eclose(n, set) {
  const out = new Set(set), st = [...set];
  while (st.length) { const q = st.pop(); for (const t of n.delta[q]?.ε || []) if (!out.has(t)) { out.add(t); st.push(t); } }
  return out;
}
const setName = (s) => `{${[...s].sort().join(',')}}`;
function subset(n) {
  const start = eclose(n, [n.start]); const key = (s) => [...s].sort().join(',');
  const D = [{ set: start, k: key(start) }], seen = new Map([[key(start), 0]]), trans = [], frames = [];
  for (let i = 0; i < D.length; i++) {
    for (const a of n.sigma) {
      const mv = new Set(); for (const q of D[i].set) for (const t of n.delta[q]?.[a] || []) mv.add(t);
      const nx = eclose(n, mv), k = key(nx); let isNew = false;
      if (!seen.has(k)) { seen.set(k, D.length); D.push({ set: nx, k }); isNew = true; }
      trans.push({ from: i, a, to: seen.get(k) });
      frames.push({ rows: D.length, trans: trans.length, hi: [i, a], msg: `From D${i} = ${setName(D[i].set)} on <b>${a}</b>: move then ε-close → ${setName(nx) === '{}' ? '∅ (dead state)' : setName(nx)} ${isNew ? `<b>— new DFA state D${seen.get(k)}</b>` : `(already D${seen.get(k)})`}` });
    }
  }
  return { D, trans, frames };
}
const nfa = {
  id: 'nfa', section: S, group: 'Finite Automata', title: 'NFA, ε-NFA & Subset Construction', icon: '🌳', level: 'Intermediate',
  tags: ['NFA', 'ε-closure', 'powerset', 'nondeterminism'],
  summary: 'Machines that can be in many states at once, and the subset construction that turns them back into DFAs.',
  tldr: 'An <b>NFA</b> may have zero, one or many moves on a symbol, plus <b>ε-moves</b> that use no input. It accepts if <b>any</b> path ends in a final state. Every NFA can be converted to an equivalent DFA by the <b>subset (powerset) construction</b>, so NFAs are not more powerful, just more compact.',
  html: `<h3>Watch an NFA explore every path at once</h3>
  <div class="panel"><div class="row"><select id="nfa-pre">${Object.entries(NFAS).map(([k, d]) => `<option value="${k}">${d.name}</option>`).join('')}</select>
    <input id="nfa-in" style="width:130px"><button class="btn primary" id="nfa-run">Run</button></div><div id="nfa-p"></div></div>
  <h3>Subset construction: NFA → DFA</h3>
  <p>Each DFA state is a <b>set</b> of NFA states. Start from the ε-closure of the start state, and for every symbol compute where the whole set can go.</p>
  <div class="panel"><div id="nfa-sc"></div></div>
  ${callout('<b>Blow-up:</b> an n-state NFA can need up to 2ⁿ DFA states. "3rd symbol from the end is 1" has a 4-state NFA but its minimal DFA has 8 states — it must remember the last 3 symbols.', 'warn')}
  ${table(['', 'DFA', 'NFA', 'ε-NFA'], [['moves per (state, symbol)', 'exactly 1', '0 or more', '0 or more, plus ε'], ['accepts if', 'the one path ends in F', 'some path ends in F', 'some path ends in F'], ['power', 'regular languages', 'same', 'same'], ['easy to build from regex?', 'no', 'fairly', 'yes (Thompson)']])}`,
  mount(root) {
    let n;
    const lay = () => autoLayout(n.states, { w: 640, h: 240, zig: n.states.length > 3 });
    const p = new Player($('#nfa-p', root), { render: (s, f) => { s.innerHTML = `${tapeHTML([...f.inp], f.pos, { cls: Object.fromEntries([...f.inp].map((_, i) => [i, i < f.pos ? 'used' : ''])) })}<div class="mono small center">active set = ${setName(f.set)}</div>${fsmOf(n, lay(), { active: [...f.set], activeEdges: f.edges, w: 640, h: 240 })}`; }, height: 330 });
    const run = () => {
      const inp = $('#nfa-in', root).value.trim(); let cur = eclose(n, [n.start]);
      const F = [{ inp, pos: 0, set: cur, edges: [], msg: `Start: ε-closure(${n.start}) = ${setName(cur)}` }];
      [...inp].forEach((c, i) => {
        const nx = new Set(), edges = [];
        for (const q of cur) for (const t of n.delta[q]?.[c] || []) { nx.add(t); edges.push(`${q}>${t}`); }
        const cl = eclose(n, nx); cur = cl;
        F.push({ inp, pos: i + 1, set: cl, edges, msg: `Read <b>${c}</b> → ${cl.size ? setName(cl) : '∅ — every path died'}${cl.size > nx.size ? ' (after ε-closure)' : ''}` });
      });
      const ok = [...cur].some((q) => n.accept.has(q));
      F.push({ inp, pos: inp.length, set: cur, edges: [], msg: ok ? `Some active state is accepting → <b>ACCEPT</b> ✅` : `No active state is accepting → <b>REJECT</b> ❌` });
      p.load(F);
    };
    const sc = () => {
      const { D, trans, frames } = subset(n);
      const host = $('#nfa-sc', root); host.innerHTML = '<div id="nfa-sp"></div>';
      const P = new Player($('#nfa-sp', host), {
        render: (s, f) => {
          const rows = D.slice(0, f.rows);
          const tt = `<div class="tbl-wrap"><table class="tbl"><tr><th>DFA state</th><th>NFA set</th>${n.sigma.map((a) => `<th>${a}</th>`).join('')}</tr>${rows.map((r, i) => `<tr class="${f.hi?.[0] === i ? 'hi' : ''}"><td><b>${i === 0 ? '→ ' : ''}D${i}${[...r.set].some((q) => n.accept.has(q)) ? ' ★' : ''}</b></td><td class="mono">${r.set.size ? setName(r.set) : '∅'}</td>${n.sigma.map((a) => { const t = trans.slice(0, f.trans).find((x) => x.from === i && x.a === a); return `<td class="${f.hi?.[0] === i && f.hi?.[1] === a ? 'cur' : ''}">${t ? `D${t.to}` : ''}</td>`; }).join('')}</tr>`).join('')}</table></div>`;
          const done = f.final ? fsmSVG({ states: autoLayout(D.map((_, i) => `D${i}`), { w: 640, h: 220, zig: D.length > 3 }).map((x, i) => ({ ...x, accept: [...D[i].set].some((q) => n.accept.has(q)) })), trans: trans.map((t) => ({ from: `D${t.from}`, to: `D${t.to}`, label: t.a })), start: 'D0', w: 640, h: 220 }) : '';
          s.innerHTML = tt + done;
        }, height: 200,
      });
      P.load([{ rows: 1, trans: 0, msg: `D0 = ε-closure(${n.start}) = ${setName(D[0].set)}` }, ...frames, { rows: D.length, trans: trans.length, final: true, msg: `Done: <b>${D.length}</b> DFA states (★ = contains an NFA accepting state).` }]);
    };
    const load = () => { n = NFAS[$('#nfa-pre', root).value]; $('#nfa-in', root).value = n.input; run(); sc(); };
    $('#nfa-pre', root).addEventListener('change', load);
    $('#nfa-run', root).addEventListener('click', run);
    load();
  },
  quiz: [
    { q: 'An NFA accepts a string if…', o: ['All paths end in an accepting state', 'At least one path ends in an accepting state', 'It has no ε-moves', 'The path is unique'], a: 1 },
    { q: 'The maximum number of states the subset construction can produce from an n-state NFA is…', o: ['n', 'n²', '2ⁿ', 'n!'], a: 2, e: 'One DFA state per subset of NFA states.' },
    { q: 'ε-closure(q) is…', o: ['States reachable from q using only ε-moves (including q)', 'States reachable on any symbol', 'The accepting states', 'The start state'], a: 0 },
  ],
  terms: [
    ['NFA', 'A finite automaton that may have several (or no) moves on a symbol and accepts if any path accepts.', 'Building automata quickly from regular expressions.'],
    ['ε-transition', 'A move that changes state without reading input.', 'Gluing smaller automata together (Thompson\'s construction).'],
    ['ε-closure', 'All states reachable from a state using only ε-moves.', 'Simulating ε-NFAs and the subset construction.'],
    ['Subset (powerset) construction', 'Converts an NFA into a DFA whose states are sets of NFA states.', 'Proving NFA = DFA in power; building lexers.'],
  ],
};

// ============================================================ 4. Regular expressions
const regex = {
  id: 'regex', section: S, group: 'Finite Automata', title: 'Regular Expressions & Regular Languages', icon: '🧩', level: 'Intermediate',
  tags: ['regex', 'Kleene', 'Arden', 'closure'],
  summary: 'Union, concatenation and star: the algebra that describes exactly the regular languages.',
  tldr: 'A <b>regular expression</b> is built from symbols, ε and ∅ using <b>union (+)</b>, <b>concatenation</b> and <b>Kleene star (*)</b>. <b>Kleene\'s theorem</b>: regex, DFA and NFA all describe exactly the same class, the regular languages.',
  html: `<h3>Regex playground</h3>
  <p>Use textbook notation: <code>+</code> for union, <code>*</code> for star, <code>ε</code> for the empty string. The grid shows every string over {a, b} (or {0, 1}) up to length 4 — matches light up.</p>
  <div class="panel"><div class="row"><input id="re-in" style="flex:1;min-width:220px" value="(a+b)*abb"><select id="re-pre"><option value="">presets…</option>${['(a+b)*abb', 'a*b*', '(ab)*', '(a+b)*aa(a+b)*', 'b*(ab*ab*)*', '(0+1)*00(0+1)*', '1(0+1)*0', '(0+ε)(1+10)*', '(a+b)(a+b)', 'a(a+b)*a+b(a+b)*b+a+b'].map((x) => `<option>${x}</option>`).join('')}</select></div>
    <div class="row"><input id="re-test" style="flex:1" placeholder="test a string…"><span id="re-res"></span></div>
    <div id="re-grid"></div><div class="muted small" id="re-desc"></div></div>
  <h3>Identities worth memorising</h3>
  ${table(['Identity', 'Why'], [['∅ + R = R', '∅ adds nothing to a union'], ['∅R = R∅ = ∅', 'no string to concatenate with'], ['εR = Rε = R', 'ε is the identity of concatenation'], ['ε* = ε, ∅* = ε', 'zero repetitions gives ε'], ['(R*)* = R*', 'starring twice adds nothing'], ['R*R* = R*', ''], ['(R + S)* = (R*S*)*', 'any mix of R and S pieces'], ['R(SR)* = (RS)*R', 'shifting brackets']])}
  ${callout('<b>Arden\'s theorem:</b> if P does not contain ε, then R = Q + RP has the unique solution <b>R = QP*</b>. Used to turn a DFA into a regex by solving one equation per state.', 'info')}
  <h3>Closure properties of regular languages</h3>
  ${cards([['Union, concatenation, star', 'By definition of regex.', '✅'], ['Intersection', 'Product construction on two DFAs.', '✅'], ['Complement', 'Swap final states of a complete DFA.', '✅'], ['Difference, reversal', 'L − M = L ∩ M̄; reverse all arrows for Lᴿ.', '✅'], ['Homomorphism, inverse homomorphism', 'Replacing symbols by strings keeps it regular.', '✅'], ['Infinite union', 'NOT closed: every language is a union of single strings.', '❌']])}
  <h3>Regex → NFA (Thompson's construction)</h3>
  ${steps(['A single symbol <b>a</b> becomes two states joined by an <b>a</b> edge.', '<b>R + S</b>: a new start with ε-edges into both machines, and ε-edges from both ends to a new accept.', '<b>RS</b>: ε-edge from R\'s accept to S\'s start.', '<b>R*</b>: new start/accept, with ε-edges to skip R entirely or loop back for another round.'])}`,
  mount(root) {
    const compile = (r) => {
      const js = r.replace(/\s+/g, '').replace(/ε|∈|ϵ/g, '(?:)').replace(/∅/g, '(?!)').replace(/\+/g, '|');
      if (/[^ab01()|*?:!]/.test(js.replace(/\(\?:\)|\(\?!\)/g, ''))) throw new Error('Use symbols a, b, 0, 1 and + * ( ) ε');
      return new RegExp(`^(?:${js})$`);
    };
    const draw = () => {
      const r = $('#re-in', root).value; let re;
      try { re = compile(r); } catch (e) { $('#re-grid', root).innerHTML = `<p class="bad">${esc(e.message || 'Invalid expression')}</p>`; return; }
      const sig = /[01]/.test(r) ? ['0', '1'] : ['a', 'b'];
      let layer = [''], html = '', c = 0, total = 0;
      for (let k = 0; k <= 4; k++) {
        if (k) layer = layer.flatMap((w) => sig.map((x) => w + x));
        const m = layer.filter((w) => re.test(w)); c += m.length; total += layer.length;
        html += `<div class="lang-row"><b class="mono">len ${k}</b><span class="muted small">${m.length}/${layer.length}</span><div class="chips">${layer.map((w) => `<span class="chip ${re.test(w) ? 'in' : 'out'}">${w || 'ε'}</span>`).join('')}</div></div>`;
      }
      $('#re-grid', root).innerHTML = html;
      $('#re-desc', root).textContent = `${c} of ${total} strings of length ≤ 4 match.`;
      test();
    };
    const test = () => {
      const w = $('#re-test', root).value.trim(); if (!w && w !== '') return;
      try { const ok = compile($('#re-in', root).value).test(w); $('#re-res', root).innerHTML = w ? `<span class="badge-pill ${ok ? 'good' : 'bad'}">${ok ? 'match ✓' : 'no match ✗'}</span>` : ''; } catch { /* shown above */ }
    };
    $('#re-in', root).addEventListener('input', draw);
    $('#re-test', root).addEventListener('input', test);
    $('#re-pre', root).addEventListener('change', (e) => { if (e.target.value) { $('#re-in', root).value = e.target.value; e.target.value = ''; draw(); } });
    draw();
  },
  quiz: [
    { q: 'Which regex describes all strings over {a,b} with at least one a?', o: ['a*', '(a+b)*a(a+b)*', 'a+b', '(ab)*'], a: 1 },
    { q: 'By Arden\'s theorem, R = Q + RP (ε ∉ P) solves to…', o: ['R = PQ*', 'R = QP*', 'R = Q*P', 'R = (QP)*'], a: 1 },
    { q: 'Regular languages are NOT closed under…', o: ['Intersection', 'Complement', 'Infinite union', 'Reversal'], a: 2, e: 'Any language is an infinite union of one-string (regular) languages.' },
  ],
  terms: [
    ['Regular expression', 'A pattern built from symbols with union (+), concatenation and Kleene star (*).', 'Describing tokens, search patterns, input validation.'],
    ['Kleene\'s theorem', 'Regular expressions, NFAs and DFAs describe exactly the same languages.', 'Switching freely between the three.'],
    ['Arden\'s theorem', 'R = Q + RP has solution R = QP* when ε ∉ P.', 'Converting a DFA into a regular expression.'],
    ['Thompson\'s construction', 'Builds an ε-NFA from a regex piece by piece.', 'Regex engines and lexer generators.'],
    ['Closure property', 'An operation that, applied to languages of a class, always gives a language in the same class.', 'Proving languages regular (or not).'],
  ],
};

// ============================================================ 5. DFA minimisation
const MIN = { states: ['A', 'B', 'C', 'D', 'E', 'F'], sigma: ['0', '1'], start: 'A', accept: new Set(['C', 'D', 'E']), delta: { A: { 0: 'B', 1: 'C' }, B: { 0: 'A', 1: 'D' }, C: { 0: 'E', 1: 'F' }, D: { 0: 'E', 1: 'F' }, E: { 0: 'E', 1: 'F' }, F: { 0: 'F', 1: 'F' } } };
const dfaMin = {
  id: 'dfa-min', section: S, group: 'Finite Automata', title: 'DFA Minimisation & Myhill–Nerode', icon: '✂️', level: 'Advanced',
  tags: ['table filling', 'equivalent states', 'Myhill-Nerode', 'Hopcroft'],
  summary: 'Merge states that behave identically to get the unique smallest DFA, using the table-filling algorithm.',
  tldr: 'Two states are <b>equivalent</b> if no input string can tell them apart (one accepts, the other rejects). The <b>table-filling algorithm</b> marks distinguishable pairs until nothing changes; unmarked pairs merge. The result is the <b>unique minimal DFA</b> (Myhill–Nerode theorem).',
  html: `<h3>Table-filling, step by step</h3>
  <div class="panel"><div id="min-dfa"></div><div id="min-p"></div></div>
  ${steps(['Remove states unreachable from the start.', 'Mark every pair (p, q) where exactly one is accepting — the empty string distinguishes them.', 'Repeat: mark (p, q) if for some symbol a, the pair (δ(p,a), δ(q,a)) is already marked.', 'Stop when a full pass marks nothing new. Unmarked pairs are equivalent: merge them.'])}
  ${callout('<b>Myhill–Nerode theorem:</b> L is regular ⇔ the relation "x ≡ y iff for all z, xz ∈ L ⇔ yz ∈ L" has finitely many classes. The number of classes equals the number of states in the minimal DFA. It is also a way to prove languages are <i>not</i> regular: show infinitely many distinguishable prefixes.', 'info')}
  ${cards([['Equivalence-partition method', 'Start with {F, Q−F} and keep splitting groups whose members go to different groups. Same result.', '🧱'], ['Hopcroft\'s algorithm', 'A smarter partition refinement that runs in O(n log n).', '⚡'], ['Uniqueness', 'The minimal DFA is unique up to renaming states.', '🎯']])}`,
  mount(root) {
    const d = MIN, Q = d.states, pairs = [];
    for (let i = 1; i < Q.length; i++) for (let j = 0; j < i; j++) pairs.push([Q[i], Q[j]]);
    const key = (a, b) => [a, b].sort().join('');
    const mark = new Map(); const F = [];
    const snap = (cur, msg) => F.push({ mark: new Map(mark), cur, msg });
    snap(null, 'Each cell is a pair of states. Empty = not yet distinguished.');
    for (const [p, q] of pairs) if (d.accept.has(p) !== d.accept.has(q)) { mark.set(key(p, q), 'ε'); snap(key(p, q), `(${p}, ${q}): one is accepting, one is not → mark (distinguished by ε).`); }
    let changed = true, pass = 1;
    while (changed) {
      changed = false;
      for (const [p, q] of pairs) {
        if (mark.has(key(p, q))) continue;
        for (const a of d.sigma) {
          const pa = d.delta[p][a], qa = d.delta[q][a];
          if (pa !== qa && mark.has(key(pa, qa))) { mark.set(key(p, q), a); changed = true; snap(key(p, q), `Pass ${pass}: (${p}, ${q}) on <b>${a}</b> → (${pa}, ${qa}) is marked → mark (${p}, ${q}).`); break; }
        }
      }
      pass++;
    }
    // merge
    const parent = Object.fromEntries(Q.map((q) => [q, q])); const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
    for (const [p, q] of pairs) if (!mark.has(key(p, q))) parent[find(p)] = find(q);
    const groups = {}; for (const q of Q) (groups[find(q)] ||= []).push(q);
    const G = Object.values(groups).map((g) => g.sort().join('')), gOf = (q) => G.find((g) => g.includes(q));
    snap(null, `No more changes. Unmarked pairs merge → groups: <b>${G.map((g) => `{${[...g].join(',')}}`).join(' ')}</b>. ${Q.length} states → <b>${G.length}</b>.`);
    F[F.length - 1].final = true;
    $('#min-dfa', root).innerHTML = `<div class="muted small center">Original DFA (★ C, D, E accept)</div>${fsmSVG({ states: [{ id: 'A', x: 70, y: 70 }, { id: 'B', x: 70, y: 200 }, { id: 'C', x: 270, y: 70 }, { id: 'D', x: 270, y: 200 }, { id: 'E', x: 450, y: 135 }, { id: 'F', x: 600, y: 135 }].map((s) => ({ ...s, accept: d.accept.has(s.id) })), trans: Q.flatMap((q) => d.sigma.map((a) => ({ from: q, to: d.delta[q][a], label: a }))), start: 'A', w: 660, h: 260 })}`;
    new Player($('#min-p', root), {
      render: (s, f) => {
        let html = gridHTML(Q.length - 1, Q.length - 1, (r, c) => {
          if (c > r) return { cls: 'dim', txt: '' };
          const k = key(Q[r + 1], Q[c]); const m = f.mark.get(k);
          return { cls: k === f.cur ? 'active' : m ? 'dep' : f.final ? 'done' : '', txt: m ? `✗<sub>${m}</sub>` : f.final ? '≡' : '' };
        }, { rowHead: Q.slice(1), colHead: Q.slice(0, -1) });
        if (f.final) {
          html += fsmSVG({ states: autoLayout(G, { w: 560, h: 170 }).map((x) => ({ ...x, accept: [...x.id].some((q) => d.accept.has(q)) })), trans: G.flatMap((g) => d.sigma.map((a) => ({ from: g, to: gOf(d.delta[g[0]][a]), label: a }))), start: gOf('A'), w: 560, h: 170, r: 26 });
        }
        s.innerHTML = `<div class="center">${html}</div>`;
      }, height: 240,
    }).load(F);
  },
  quiz: [
    { q: 'In the table-filling algorithm, which pairs are marked first?', o: ['Pairs with the same transitions', 'Pairs where exactly one state is accepting', 'Pairs of unreachable states', 'All pairs'], a: 1 },
    { q: 'Unmarked pairs at the end are…', o: ['Distinguishable', 'Equivalent and can be merged', 'Unreachable', 'Errors'], a: 1 },
    { q: 'The Myhill–Nerode theorem says L is regular iff…', o: ['L is finite', 'L has finitely many equivalence classes of prefixes', 'L has a CFG', 'L is decidable'], a: 1 },
  ],
  terms: [
    ['Equivalent states', 'Two states from which every input string leads to the same accept/reject outcome.', 'Merging states to shrink a DFA.'],
    ['Table-filling algorithm', 'Marks pairs of distinguishable states until no more can be marked; unmarked pairs merge.', 'Minimising a DFA by hand.'],
    ['Myhill–Nerode theorem', 'L is regular iff its prefix-equivalence relation has finitely many classes.', 'Proving minimality, or proving a language non-regular.'],
  ],
};

// ============================================================ 6. Pumping lemma game
const PL = {
  anbn: { name: '{ aⁿbⁿ | n ≥ 0 }', in: (w) => /^a*b*$/.test(w) && w.split('a').length - 1 === w.split('b').length - 1, hint: (p) => 'a'.repeat(p) + 'b'.repeat(p), regular: false },
  pal: { name: 'Palindromes over {a, b}', in: (w) => /^[ab]*$/.test(w) && w === [...w].reverse().join(''), hint: (p) => 'a'.repeat(p) + 'b' + 'a'.repeat(p), regular: false },
  sq: { name: '{ aᵏ | k is a perfect square }', in: (w) => /^a*$/.test(w) && Number.isInteger(Math.sqrt(w.length)), hint: (p) => 'a'.repeat(p * p), regular: false },
  ww: { name: '{ ww | w ∈ {a,b}* }', in: (w) => /^[ab]*$/.test(w) && w.length % 2 === 0 && w.slice(0, w.length / 2) === w.slice(w.length / 2), hint: (p) => 'a'.repeat(p) + 'b' + 'a'.repeat(p) + 'b', regular: false },
  evena: { name: 'Even number of a\'s (regular!)', in: (w) => /^[ab]*$/.test(w) && (w.split('a').length - 1) % 2 === 0, hint: (p) => 'a'.repeat(p + (p % 2)), regular: true },
};
const pumping = {
  id: 'pumping', section: S, group: 'Finite Automata', title: 'Pumping Lemma (play against the adversary)', icon: '🎈', level: 'Advanced',
  tags: ['non-regular', 'proof', 'game', 'xyz'],
  summary: 'Prove a language is not regular by beating an adversary in the pumping game.',
  tldr: 'If L is regular, there is a <b>pumping length p</b> such that every s ∈ L with |s| ≥ p splits as <b>s = xyz</b> with |xy| ≤ p, |y| ≥ 1, and <b>xyⁱz ∈ L for all i ≥ 0</b>. To prove L is <i>not</i> regular, show some s where <b>every</b> split fails for some i.',
  html: `<h3>The pumping game</h3>
  <p>The adversary claims the language is regular. It picks p, you pick s, it picks the split, you pick i. If xyⁱz falls outside L you win — that is the proof!</p>
  <div class="panel"><div class="row"><select id="pl-lang">${Object.entries(PL).map(([k, l]) => `<option value="${k}">${l.name}</option>`).join('')}</select><button class="btn ghost" id="pl-new">New game</button></div>
    <div id="pl-stage" class="viz-box" style="align-items:stretch"></div></div>
  ${steps(['Assume L is regular; let p be its pumping length.', 'Choose a clever s ∈ L with |s| ≥ p (you choose!).', 'Consider <b>every</b> split s = xyz with |xy| ≤ p and |y| ≥ 1 (the adversary chooses).', 'Find an i (often 0 or 2) with xyⁱz ∉ L. Contradiction → L is not regular.'])}
  ${callout('<b>One-way street:</b> the pumping lemma is a necessary condition. Passing it does NOT prove a language is regular. To prove regularity, build a DFA/NFA/regex.', 'warn')}
  ${callout('<b>Why it works:</b> a DFA with p states reading p symbols must revisit some state (pigeonhole). The loop between the two visits is y — you can go round it any number of times.', 'tip')}`,
  mount(root) {
    let L, p, s, split;
    const st = $('#pl-stage', root);
    const seg = (x, y, z) => `<div class="pl-str"><span class="px">${x || ''}</span><span class="py">${y}</span><span class="pz">${z || ''}</span></div><div class="muted small center">x = "${x || 'ε'}" · y = "${y}" · z = "${z || 'ε'}"</div>`;
    const newGame = () => {
      L = PL[$('#pl-lang', root).value]; p = rand(3, 5); s = null; split = null;
      st.innerHTML = `<div class="center"><b>Adversary:</b> "This language is regular. My pumping length is <b class="mono">p = ${p}</b>."</div>
        <div class="row center"><span>Your move — pick s ∈ L with |s| ≥ ${p}:</span><input id="pl-s" style="width:220px" class="mono"><button class="btn primary" id="pl-go">Submit s</button><button class="btn small ghost" id="pl-hint">Suggest one</button></div>`;
      $('#pl-hint', st).onclick = () => { $('#pl-s', st).value = L.hint(p); };
      $('#pl-go', st).onclick = chooseS;
    };
    const chooseS = () => {
      const w = $('#pl-s', st).value.trim();
      if (!L.in(w)) return toast('That string is not in L', 'bad');
      if (w.length < p) return toast(`Needs length ≥ ${p}`, 'bad');
      s = w;
      // adversary: try to find a split that survives i = 0..4
      const splits = [];
      for (let a = 0; a < p; a++) for (let b = a + 1; b <= p; b++) splits.push([s.slice(0, a), s.slice(a, b), s.slice(b)]);
      const survives = (sp) => [0, 1, 2, 3, 4].every((i) => L.in(sp[0] + sp[1].repeat(i) + sp[2]));
      const good = splits.filter(survives);
      split = good.length ? good[0] : shuffle(splits)[0];
      st.innerHTML = `<div class="center"><b>Adversary</b> splits s (|xy| ≤ ${p}, |y| ≥ 1):</div>${seg(...split)}
        <div class="row center">Your move — pump with i = ${[0, 1, 2, 3].map((i) => `<button class="btn" data-i="${i}">${i}</button>`).join('')}</div><div id="pl-res"></div>`;
      st.querySelectorAll('[data-i]').forEach((b) => (b.onclick = () => pump(+b.dataset.i)));
    };
    const pump = (i) => {
      const [x, y, z] = split, w = x + y.repeat(i) + z, ok = L.in(w);
      $('#pl-res', st).innerHTML = `${seg(x, y.repeat(i) || '', z).replace('<div class="muted small center">', '<div class="muted small center" hidden>')}
        <p class="center">xy<sup>${i}</sup>z = <b class="mono">${w || 'ε'}</b> (length ${w.length}) → ${ok ? '<span class="badge-pill warn">still in L</span>' : '<span class="badge-pill good">NOT in L — you win! 🎉</span>'}</p>
        <p class="center muted small">${ok ? (L.regular ? 'This language really is regular — the adversary can always find a split that pumps. Try another language.' : 'Try another i — or a different s that gives the adversary less room.') : 'The adversary cannot win with any split for this s (try "New game" to see it pick differently). So L is not regular.'}</p>`;
    };
    $('#pl-new', root).addEventListener('click', newGame);
    $('#pl-lang', root).addEventListener('change', newGame);
    newGame();
  },
  quiz: [
    { q: 'In the pumping lemma, who chooses the split s = xyz?', o: ['You (the prover)', 'The adversary — you must handle every split', 'Nobody, it is fixed', 'The DFA'], a: 1 },
    { q: 'For L = {aⁿbⁿ} with s = aᵖbᵖ, why must y contain only a\'s?', o: ['Because |xy| ≤ p', 'Because |y| ≥ 1', 'Because i = 0', 'Because L is infinite'], a: 0 },
    { q: 'If a language satisfies the pumping lemma, it is…', o: ['Definitely regular', 'Definitely not regular', 'Not necessarily regular', 'Context-free'], a: 2 },
  ],
  terms: [
    ['Pumping lemma (regular)', 'Long strings of a regular language contain a short middle part y that can be repeated any number of times.', 'Proving a language is not regular.'],
    ['Pumping length (p)', 'The threshold length above which every string in a regular language can be pumped; at most the number of DFA states.', 'Choosing a witness string in a proof.'],
    ['Pigeonhole principle', 'Putting more than n items into n boxes forces two into the same box.', 'Why a DFA must loop on long inputs.'],
  ],
};

// ============================================================ 7. Context-free grammars
const GRAMS = {
  paren: { name: 'Balanced parentheses', start: 'S', rules: { S: [['(', 'S', ')', 'S'], []] }, input: '(())()' },
  anbn: { name: 'aⁿbⁿ', start: 'S', rules: { S: [['a', 'S', 'b'], []] }, input: 'aaabbb' },
  expr: { name: 'Expressions (ambiguous!)', start: 'E', rules: { E: [['E', '+', 'E'], ['E', '*', 'E'], ['(', 'E', ')'], ['x']] }, input: 'x+x*x' },
  exprU: { name: 'Expressions (unambiguous)', start: 'E', rules: { E: [['E', '+', 'T'], ['T']], T: [['T', '*', 'F'], ['F']], F: [['(', 'E', ')'], ['x']] }, input: 'x+x*x' },
  pal: { name: 'Palindromes over {a, b}', start: 'S', rules: { S: [['a', 'S', 'a'], ['b', 'S', 'b'], ['a'], ['b'], []] }, input: 'abbba' },
};
function derive(G, target, max = 2) {
  const isNT = (x) => x in G.rules, T = [...target];
  const nullable = new Set(); let ch = true;
  while (ch) { ch = false; for (const [A, rs] of Object.entries(G.rules)) if (!nullable.has(A) && rs.some((r) => r.every((x) => nullable.has(x)))) { nullable.add(A); ch = true; } }
  const res = [], q = [{ form: [G.start], steps: [] }]; let n = 0;
  while (q.length && res.length < max && n++ < 60000) {
    const { form, steps } = q.shift();
    const i = form.findIndex(isNT);
    if (i < 0) { if (form.join('') === target) res.push(steps); continue; }
    let okp = true; for (let k = 0; k < i; k++) if (form[k] !== T[k]) { okp = false; break; }
    if (!okp) continue;
    const need = form.filter((x) => !isNT(x) || !nullable.has(x)).length;
    if (need > T.length || steps.length > 3 * T.length + 6) continue;
    for (const rhs of G.rules[form[i]]) q.push({ form: [...form.slice(0, i), ...rhs, ...form.slice(i + 1)], steps: [...steps, { i, A: form[i], rhs }] });
  }
  return res;
}
function treeFrames(G, steps_) {
  let id = 0; const root = { id: id++, label: G.start, kids: [] }; let leaves = [root];
  const forms = [{ form: [G.start], tree: JSON.parse(JSON.stringify(root)), hi: 0, msg: `Start with <b>${G.start}</b>.` }];
  for (const s of steps_) {
    const node = leaves[s.i];
    node.kids = s.rhs.length ? s.rhs.map((x) => ({ id: id++, label: x, kids: [] })) : [{ id: id++, label: 'ε', kids: [], eps: true }];
    leaves = [...leaves.slice(0, s.i), ...node.kids.filter((k) => !k.eps), ...leaves.slice(s.i + 1)];
    const form = leaves.map((l) => l.label);
    forms.push({ form, tree: JSON.parse(JSON.stringify(root)), hi: form.findIndex((x) => x in G.rules), last: node.id, msg: `Apply <b>${s.A} → ${s.rhs.join(' ') || 'ε'}</b> to the leftmost ${s.A}.` });
  }
  return forms;
}
const cfg = {
  id: 'cfg', section: S, group: 'Grammars & Pushdown Automata', title: 'Context-Free Grammars & Parse Trees', icon: '🌲', level: 'Intermediate',
  tags: ['CFG', 'derivation', 'ambiguity', 'CNF'],
  summary: 'Grammars with rules like S → aSb that generate nested structure, derivations, parse trees and ambiguity.',
  tldr: 'A <b>CFG</b> G = (V, T, P, S) has rules <b>A → α</b>: a single variable on the left, any string on the right. Rewriting from S until only terminals remain is a <b>derivation</b>; the <b>parse tree</b> records it. A grammar is <b>ambiguous</b> if some string has two different parse trees.',
  html: `<h3>Derive a string</h3>
  <p>The tool searches for a leftmost derivation and grows the parse tree as it goes. If it finds <b>two</b> different derivations, the grammar is ambiguous for that string.</p>
  <div class="panel"><div class="row"><select id="cfg-pre">${Object.entries(GRAMS).map(([k, g]) => `<option value="${k}">${g.name}</option>`).join('')}</select><input id="cfg-in" class="mono" style="width:150px"><button class="btn primary" id="cfg-go">Derive</button><span id="cfg-amb"></span></div>
    <div id="cfg-rules" class="mono small"></div><div id="cfg-tabs"></div></div>
  ${callout('<b>Fixing ambiguity:</b> encode precedence with one variable per level (E for +, T for *, F for atoms). Compare "Expressions (ambiguous)" and "(unambiguous)" on x+x*x. Some languages are <b>inherently ambiguous</b>: every grammar for them is ambiguous.', 'tip')}
  <h3>Normal forms & simplification</h3>
  ${cards([['Remove useless symbols', 'Drop variables that derive no terminal string or are unreachable from S.', '🧹'], ['Remove ε-productions', 'For each nullable variable, add copies of rules with it left out.', '⭕'], ['Remove unit productions', 'Replace A → B by B\'s rules.', '🔗'], ['Chomsky Normal Form', 'Every rule is A → BC or A → a. Parse trees are binary; a string of length n takes exactly 2n−1 steps.', '🅲'], ['Greibach Normal Form', 'Every rule is A → aα (a terminal then variables). Useful for building PDAs.', '🅶'], ['CYK algorithm', 'Dynamic programming membership test for CNF grammars in O(n³·|G|).', '🧮']])}
  ${table(['Closure of CFLs', 'Closed?'], [['Union, concatenation, Kleene star', '✅'], ['Intersection with a regular language', '✅'], ['Intersection of two CFLs', '❌ (aⁿbⁿcᵐ ∩ aᵐbⁿcⁿ = aⁿbⁿcⁿ)'], ['Complement', '❌'], ['Reversal, homomorphism', '✅']])}
  ${callout('<b>Pumping lemma for CFLs:</b> long strings split as uvwxy with |vwx| ≤ p, |vx| ≥ 1, and uvⁱwxⁱy ∈ L for all i. Used to show {aⁿbⁿcⁿ} and {ww} are not context-free.', 'info')}`,
  mount(root) {
    let G;
    const showRules = () => { $('#cfg-rules', root).innerHTML = Object.entries(G.rules).map(([A, rs]) => `${A} → ${rs.map((r) => r.join('') || 'ε').join(' | ')}`).join('<br>'); };
    const mk = (host, frames) => new Player(host, {
      render: (s, f) => {
        const lay = layoutNary(f.tree, (n) => n.kids, { w: 620, h: 260, label: (n) => n.label });
        const nc = Object.fromEntries(lay.nodes.map((n) => [n.id, n.id === f.last ? 'active' : n.ref.label in G.rules ? (n.ref.kids.length ? '' : 'frontier') : 'done']));
        s.innerHTML = `<div class="sform">${f.form.map((x, i) => `<span class="${i === f.hi ? 'nt-hi' : x in G.rules ? 'nt' : 't'}">${esc(x)}</span>`).join('') || 'ε'}</div>${graphSVG({ nodes: lay.nodes, edges: lay.edges, nodeCls: nc, w: 620, h: 280, r: 15 })}`;
      }, height: 330,
    }).load(frames);
    const go = () => {
      const w = $('#cfg-in', root).value.replace(/\s+/g, '');
      const ds = derive(G, w, 2);
      $('#cfg-amb', root).innerHTML = !ds.length ? '<span class="badge-pill bad">not generated</span>' : ds.length > 1 ? '<span class="badge-pill warn">ambiguous: 2 parse trees!</span>' : '<span class="badge-pill good">derivable</span>';
      const host = $('#cfg-tabs', root);
      if (!ds.length) { host.innerHTML = `<p class="muted center">No derivation found for "${esc(w)}" — it is not in L(G) (or too long for this demo).</p>`; return; }
      tabs(host, ds.map((d, k) => ({ label: `Parse tree ${k + 1}`, mount: (el) => mk(el, treeFrames(G, d)) })));
    };
    const load = () => { G = GRAMS[$('#cfg-pre', root).value]; $('#cfg-in', root).value = G.input; showRules(); go(); };
    $('#cfg-pre', root).addEventListener('change', load);
    $('#cfg-go', root).addEventListener('click', go);
    load();
  },
  quiz: [
    { q: 'A grammar is ambiguous when…', o: ['It has ε-rules', 'Some string has two different parse trees', 'It has two start symbols', 'It generates an infinite language'], a: 1 },
    { q: 'In Chomsky Normal Form, every rule is…', o: ['A → aα', 'A → BC or A → a', 'A → anything', 'A → ε only'], a: 1 },
    { q: 'Which is NOT context-free?', o: ['{aⁿbⁿ}', 'Balanced parentheses', '{aⁿbⁿcⁿ}', 'Palindromes'], a: 2, e: 'Proved with the CFL pumping lemma.' },
  ],
  terms: [
    ['Context-free grammar (CFG)', 'A set of rewrite rules A → α with a single variable on the left.', 'Defining programming-language syntax.'],
    ['Leftmost derivation', 'A derivation that always rewrites the leftmost variable first.', 'Matching what top-down parsers do.'],
    ['Parse tree', 'A tree showing how the start symbol derives a string; leaves read left to right give the string.', 'Compilers and interpreters.'],
    ['Ambiguous grammar', 'A grammar in which some string has more than one parse tree.', 'Spotting precedence bugs in expression grammars.'],
    ['Chomsky Normal Form (CNF)', 'Every rule is A → BC or A → a.', 'The CYK parsing algorithm and proofs.'],
    ['CYK algorithm', 'Dynamic-programming test of whether a CNF grammar generates a string, O(n³).', 'Membership for any context-free language.'],
  ],
};

// ============================================================ 8. Pushdown automata
const PDAS = {
  anbn: { name: 'aⁿbⁿ', states: ['q0', 'q1', 'q2'], start: 'q0', accept: ['q2'], input: 'aaabbb', T: [['q0', 'a', 'Z', 'AZ', 'q0'], ['q0', 'a', 'A', 'AA', 'q0'], ['q0', 'b', 'A', '', 'q1'], ['q1', 'b', 'A', '', 'q1'], ['q1', '', 'Z', 'Z', 'q2'], ['q0', '', 'Z', 'Z', 'q2']] },
  paren: { name: 'Balanced parentheses', states: ['q0', 'q1'], start: 'q0', accept: ['q1'], input: '(()())', T: [['q0', '(', 'Z', 'XZ', 'q0'], ['q0', '(', 'X', 'XX', 'q0'], ['q0', ')', 'X', '', 'q0'], ['q0', '', 'Z', 'Z', 'q1']] },
  wcw: { name: 'wcwᴿ (mirror around c)', states: ['q0', 'q1', 'q2'], start: 'q0', accept: ['q2'], input: 'abbcbba', T: [['q0', 'a', 'Z', 'aZ', 'q0'], ['q0', 'a', 'a', 'aa', 'q0'], ['q0', 'a', 'b', 'ab', 'q0'], ['q0', 'b', 'Z', 'bZ', 'q0'], ['q0', 'b', 'a', 'ba', 'q0'], ['q0', 'b', 'b', 'bb', 'q0'], ['q0', 'c', 'Z', 'Z', 'q1'], ['q0', 'c', 'a', 'a', 'q1'], ['q0', 'c', 'b', 'b', 'q1'], ['q1', 'a', 'a', '', 'q1'], ['q1', 'b', 'b', '', 'q1'], ['q1', '', 'Z', 'Z', 'q2']] },
};
const pda = {
  id: 'pda', section: S, group: 'Grammars & Pushdown Automata', title: 'Pushdown Automata (PDA)', icon: '🥞', level: 'Intermediate',
  tags: ['PDA', 'stack', 'DPDA', 'CFL'],
  summary: 'A finite automaton plus a stack: exactly enough memory to recognise context-free languages.',
  tldr: 'A <b>PDA</b> is an NFA with a <b>stack</b>. Each move reads an input symbol (or ε), pops the top, and pushes a string. A transition is written <b>a, X / γ</b>: "read a, pop X, push γ". PDAs recognise exactly the <b>context-free languages</b>.',
  html: `<h3>Run a PDA</h3>
  <div class="panel"><div class="row"><select id="pda-pre">${Object.entries(PDAS).map(([k, d]) => `<option value="${k}">${d.name}</option>`).join('')}</select><input id="pda-in" class="mono" style="width:140px"><button class="btn primary" id="pda-go">Run</button></div><div id="pda-p"></div></div>
  ${table(['', 'Finite automaton', 'Pushdown automaton', 'Turing machine'], [['memory', 'none beyond the state', 'one stack (LIFO)', 'infinite read/write tape'], ['languages', 'regular', 'context-free', 'recursively enumerable'], ['example', '(ab)*', 'aⁿbⁿ', 'aⁿbⁿcⁿ']])}
  ${cards([['Acceptance by final state', 'Input consumed and the PDA is in an accepting state.', '🏁'], ['Acceptance by empty stack', 'Input consumed and the stack is empty. Equivalent in power for NPDAs.', '🫙'], ['DPDA vs NPDA', 'Deterministic PDAs are strictly weaker: wwᴿ (no centre marker) needs guessing the middle.', '🔀'], ['CFG ⇔ PDA', 'Any CFG converts to a PDA (simulate leftmost derivations on the stack) and back.', '🔁'], ['Instantaneous description', '(state, remaining input, stack) — a snapshot of the PDA.', '📸']])}
  ${callout('<b>Why it matters:</b> parsers in compilers are PDAs. LL and LR parsers are deterministic PDAs for the grammar of the language.', 'tip')}`,
  mount(root) {
    let d;
    const lay = () => autoLayout(d.states, { w: 600, h: 200 });
    const lbl = (t) => `${t[1] || 'ε'},${t[2]}/${t[3] || 'ε'}`;
    const p = new Player($('#pda-p', root), {
      render: (s, f) => {
        s.innerHTML = `<div class="pda-wrap"><div>${tapeHTML([...f.inp], f.pos, { cls: Object.fromEntries([...f.inp].map((_, i) => [i, i < f.pos ? 'used' : ''])) })}
          ${fsmSVG({ states: lay().map((x) => ({ ...x, accept: d.accept.includes(x.id) })), trans: d.T.map((t) => ({ from: t[0], to: t[4], label: lbl(t) })), start: d.start, active: f.q, activeEdges: f.edge ? [f.edge] : [], bad: f.bad ? [f.q] : [], w: 600, h: 230 })}</div>
          ${stackHTML([...f.stack].reverse(), { label: 'stack', cls: f.pushed ? { [f.stack.length - 1]: 'active' } : {} })}</div>`;
      }, height: 300,
    });
    const run = () => {
      const inp = $('#pda-in', root).value.trim(); let q = d.start, stack = 'Z', pos = 0;
      const F = [{ inp, pos, q, stack, msg: `Start in ${q} with Z (bottom marker) on the stack.` }];
      for (let k = 0; k < 200; k++) {
        const top = stack[0], c = inp[pos];
        const t = (c != null && d.T.find((x) => x[0] === q && x[1] === c && x[2] === top)) || d.T.find((x) => x[0] === q && x[1] === '' && x[2] === top);
        if (!t) break;
        stack = t[3] + stack.slice(1); if (t[1]) pos++;
        F.push({ inp, pos, q: t[4], stack, edge: `${q}>${t[4]}`, pushed: t[3].length > 1, msg: `${t[1] ? `Read <b>${t[1]}</b>` : 'ε-move'}, pop <b>${top}</b>, push <b>${t[3] || 'ε'}</b> → ${t[4]}` });
        q = t[4];
        if (d.accept.includes(q) && pos === inp.length) break;
      }
      const ok = d.accept.includes(q) && pos === inp.length;
      F.push({ inp, pos, q, stack, bad: !ok, msg: ok ? 'Input consumed and in an accepting state → <b>ACCEPT</b> ✅' : `Stuck${pos < inp.length ? ` at symbol ${pos + 1}` : ''} with no valid move → <b>REJECT</b> ❌` });
      p.load(F);
    };
    const load = () => { d = PDAS[$('#pda-pre', root).value]; $('#pda-in', root).value = d.input; run(); };
    $('#pda-pre', root).addEventListener('change', load);
    $('#pda-go', root).addEventListener('click', run);
    load();
  },
  quiz: [
    { q: 'What does the transition "a, A / AA" mean?', o: ['Read a, pop A, push AA', 'Read A, push a', 'Pop a twice', 'Read AA'], a: 0 },
    { q: 'Which language needs a non-deterministic PDA?', o: ['aⁿbⁿ', 'wcwᴿ', 'wwᴿ', 'balanced parentheses'], a: 2, e: 'Without the centre marker the machine must guess where the middle is.' },
    { q: 'PDAs recognise exactly the…', o: ['Regular languages', 'Context-free languages', 'Decidable languages', 'All languages'], a: 1 },
  ],
  terms: [
    ['Pushdown automaton (PDA)', 'A finite automaton with a stack it can push to and pop from.', 'Recognising nested structure; parsing.'],
    ['DPDA', 'A PDA with at most one possible move in every situation; strictly weaker than an NPDA.', 'Deterministic parsers (LR, LL).'],
    ['Acceptance by empty stack', 'A PDA accepts when the input is consumed and the stack is empty.', 'Simpler CFG → PDA conversions.'],
  ],
};

// ============================================================ 9. Turing machines
const TMS = {
  inc: { name: 'Binary increment (+1)', input: '1011', start: 'right', d: { right: { 0: ['0', 'R', 'right'], 1: ['1', 'R', 'right'], _: ['_', 'L', 'carry'] }, carry: { 1: ['0', 'L', 'carry'], 0: ['1', 'S', 'ACCEPT'], _: ['1', 'S', 'ACCEPT'] } } },
  add: { name: 'Unary addition (111+11)', input: '111+11', start: 'q0', d: { q0: { 1: ['1', 'R', 'q0'], '+': ['1', 'R', 'q1'] }, q1: { 1: ['1', 'R', 'q1'], _: ['_', 'L', 'q2'] }, q2: { 1: ['_', 'S', 'ACCEPT'] } } },
  abc: { name: 'aⁿbⁿcⁿ checker', input: 'aabbcc', start: 'q0', d: { q0: { a: ['X', 'R', 'q1'], Y: ['Y', 'R', 'q3'], _: ['_', 'S', 'ACCEPT'] }, q1: { a: ['a', 'R', 'q1'], Y: ['Y', 'R', 'q1'], b: ['Y', 'R', 'q2'] }, q2: { b: ['b', 'R', 'q2'], Z: ['Z', 'R', 'q2'], c: ['Z', 'L', 'q4'] }, q4: { a: ['a', 'L', 'q4'], b: ['b', 'L', 'q4'], Y: ['Y', 'L', 'q4'], Z: ['Z', 'L', 'q4'], X: ['X', 'R', 'q0'] }, q3: { Y: ['Y', 'R', 'q3'], Z: ['Z', 'R', 'q3'], _: ['_', 'S', 'ACCEPT'] } } },
  pal: { name: 'Palindrome checker', input: 'abba', start: 'q0', d: { q0: { a: ['_', 'R', 'qa'], b: ['_', 'R', 'qb'], _: ['_', 'S', 'ACCEPT'] }, qa: { a: ['a', 'R', 'qa'], b: ['b', 'R', 'qa'], _: ['_', 'L', 'qa2'] }, qa2: { a: ['_', 'L', 'back'], _: ['_', 'S', 'ACCEPT'] }, qb: { a: ['a', 'R', 'qb'], b: ['b', 'R', 'qb'], _: ['_', 'L', 'qb2'] }, qb2: { b: ['_', 'L', 'back'], _: ['_', 'S', 'ACCEPT'] }, back: { a: ['a', 'L', 'back'], b: ['b', 'L', 'back'], _: ['_', 'R', 'q0'] } } },
  bb: { name: '2-state busy beaver', input: '', start: 'A', d: { A: { _: ['1', 'R', 'B'], 1: ['1', 'L', 'B'] }, B: { _: ['1', 'L', 'A'], 1: ['1', 'R', 'ACCEPT'] } } },
};
const turing = {
  id: 'turing', section: S, group: 'Turing Machines & Computability', title: 'Turing Machines', icon: '📼', level: 'Intermediate',
  tags: ['TM', 'tape', 'Church-Turing', 'universal'],
  summary: 'A finite control with an infinite tape: the simplest model that can compute anything computable.',
  tldr: 'A <b>Turing machine</b> reads and writes an infinite tape with a moving head. Each step: in state q reading symbol a, <b>write b, move L/R, go to state p</b>. The <b>Church–Turing thesis</b> says anything an algorithm can compute, a TM can compute.',
  html: `<h3>Run a Turing machine</h3>
  <div class="panel"><div class="row"><select id="tm-pre">${Object.entries(TMS).map(([k, t]) => `<option value="${k}">${t.name}</option>`).join('')}</select><input id="tm-in" class="mono" style="width:140px"><button class="btn primary" id="tm-go">Run</button></div>
    <div id="tm-p"></div><h4>Transition table</h4><div id="tm-tbl"></div></div>
  ${table(['Part', 'Meaning'], [['Q, q₀', 'finite set of states, start state'], ['Γ ⊇ Σ ∪ {␣}', 'tape alphabet including the blank'], ['δ(q, a) = (p, b, D)', 'in q reading a: go to p, write b, move D ∈ {L, R}'], ['q_accept, q_reject', 'halting states']])}
  ${cards([['Multi-tape TM', 'k tapes, k heads. Same power; at most quadratic slowdown.', '🎞️'], ['Non-deterministic TM', 'Same languages as deterministic TMs (possibly exponential slowdown).', '🌳'], ['Universal TM', 'A TM that reads ⟨M, w⟩ and simulates M on w — the idea behind stored-program computers.', '🧠'], ['Linear bounded automaton', 'A TM restricted to the input\'s length of tape; recognises context-sensitive languages.', '📏'], ['Decider vs recogniser', 'A decider halts on every input; a recogniser may loop on strings it rejects.', '⚖️'], ['Church–Turing thesis', 'Intuitive "algorithm" = Turing machine. Not a theorem, but universally accepted.', '📜']])}`,
  mount(root) {
    let M;
    const p = new Player($('#tm-p', root), {
      render: (s, f) => {
        const lo = Math.min(f.lo, f.head) - 1, hi = Math.max(f.hi, f.head) + 1, cells = [];
        for (let i = lo; i <= hi; i++) cells.push(f.tape[i] ?? '_');
        s.innerHTML = `<div class="center"><span class="badge-pill ${f.q === 'ACCEPT' ? 'good' : f.q === 'REJECT' ? 'bad' : ''}">state: ${f.q}</span> <span class="muted small">step ${f.n}</span></div>${tapeHTML(cells, f.head - lo, { cls: { [f.head - lo]: f.wrote ? 'wrote' : '' } })}`;
        $$('#tm-tbl tr[data-k]', root).forEach((r) => r.classList.toggle('hi', r.dataset.k === `${f.prevQ}|${f.read}`));
      }, height: 130,
    });
    const run = () => {
      const inp = $('#tm-in', root).value.trim(); const tape = {}; [...inp].forEach((c, i) => (tape[i] = c));
      let q = M.start, head = 0, lo = 0, hi = Math.max(0, inp.length - 1);
      const F = [{ tape: { ...tape }, head, q, lo, hi, n: 0, msg: `Start in <b>${q}</b>, head on the first cell.` }];
      for (let n = 1; n <= 400 && q !== 'ACCEPT'; n++) {
        const a = tape[head] ?? '_', t = M.d[q]?.[a];
        if (!t) { F.push({ tape: { ...tape }, head, q: 'REJECT', lo, hi, n, prevQ: q, read: a, msg: `No rule for (${q}, ${a === '_' ? '␣' : a}) → halt and <b>REJECT</b> ❌` }); q = 'REJECT'; break; }
        const [w, mv, nq] = t; tape[head] = w; const prevQ = q;
        const pos = head; head += mv === 'R' ? 1 : mv === 'L' ? -1 : 0; lo = Math.min(lo, head); hi = Math.max(hi, head);
        F.push({ tape: { ...tape }, head, q: nq, lo, hi, n, prevQ, read: a, wrote: true, msg: `δ(${prevQ}, ${a === '_' ? '␣' : a}) = write <b>${w === '_' ? '␣' : w}</b> at cell ${pos}, move <b>${mv}</b>, go to <b>${nq}</b>${nq === 'ACCEPT' ? ' → halt and <b>ACCEPT</b> ✅' : ''}` });
        q = nq;
      }
      if (q !== 'ACCEPT' && q !== 'REJECT') F.at(-1).msg += ' … (stopped after 400 steps)';
      p.load(F);
    };
    const load = () => {
      M = TMS[$('#tm-pre', root).value]; $('#tm-in', root).value = M.input;
      $('#tm-tbl', root).innerHTML = `<div class="tbl-wrap"><table class="tbl"><tr><th>state</th><th>read</th><th>write</th><th>move</th><th>next</th></tr>${Object.entries(M.d).flatMap(([q, m]) => Object.entries(m).map(([a, [w, mv, n]]) => `<tr data-k="${q}|${a}"><td>${q}</td><td>${a === '_' ? '␣' : a}</td><td>${w === '_' ? '␣' : w}</td><td>${mv}</td><td>${n}</td></tr>`)).join('')}</table></div>`;
      run();
    };
    $('#tm-pre', root).addEventListener('change', load);
    $('#tm-go', root).addEventListener('click', run);
    load();
  },
  quiz: [
    { q: 'What makes a Turing machine more powerful than a PDA?', o: ['More states', 'Read/write tape it can move both ways on', 'Non-determinism', 'A faster clock'], a: 1 },
    { q: 'A decider is a TM that…', o: ['Always accepts', 'Halts on every input', 'Has two tapes', 'Never halts'], a: 1 },
    { q: 'Adding more tapes to a TM…', o: ['Lets it solve the halting problem', 'Does not change what it can compute', 'Makes it a PDA', 'Makes it non-deterministic'], a: 1 },
  ],
  terms: [
    ['Turing machine', 'A finite-state control with an infinite tape it can read, write and move along in both directions.', 'The formal definition of "computable".'],
    ['Church–Turing thesis', 'Every effectively computable function is computable by a Turing machine.', 'Arguing what computers can and cannot do.'],
    ['Universal Turing machine', 'A TM that simulates any other TM given its description as input.', 'The theory behind stored-program computers.'],
    ['Linear bounded automaton (LBA)', 'A TM limited to the tape cells holding its input; recognises context-sensitive languages.', 'Chomsky Type-1 languages.'],
  ],
};

// ============================================================ 10. Decidability
const PCP = [
  { name: 'Warm-up', d: [['ab', 'a'], ['b', 'bb']] },
  { name: 'Classic', d: [['a', 'baa'], ['ab', 'aa'], ['bba', 'bb']] },
  { name: 'Impossible?', d: [['abc', 'ab'], ['ca', 'a'], ['acc', 'ba']] },
];
const decid = {
  id: 'decidability', section: S, group: 'Turing Machines & Computability', title: 'Chomsky Hierarchy & Undecidability', icon: '♾️', level: 'Advanced',
  tags: ['halting problem', 'Rice', 'reduction', 'PCP'],
  summary: 'Which problems computers can never solve: the halting problem, Rice\'s theorem, reductions and PCP.',
  tldr: 'A problem is <b>decidable</b> if some TM always halts with the right yes/no answer. The <b>halting problem</b> is undecidable (proof by diagonalisation). Most undecidability proofs then <b>reduce</b> the halting problem to the new problem: "if you could solve this, you could solve halting".',
  html: `<h3>The Chomsky hierarchy</h3>
  ${table(['Type', 'Grammar rules', 'Machine', 'Example'], [['3 — Regular', 'A → aB or A → a', 'Finite automaton', '(ab)*'], ['2 — Context-free', 'A → α', 'Pushdown automaton', 'aⁿbⁿ'], ['1 — Context-sensitive', 'αAβ → αγβ, |γ| ≥ 1', 'Linear bounded automaton', 'aⁿbⁿcⁿ'], ['0 — Recursively enumerable', 'α → β (anything)', 'Turing machine', 'halting problem (yes-instances)']])}
  <div class="hier"><div class="h0">Type 0 · RE<div class="h1">Type 1 · CSL<div class="h2">Type 2 · CFL<div class="h3">Type 3 · Regular</div></div></div></div></div>
  <h3>Why the halting problem is unsolvable</h3>
  <p>Suppose a magic program <b>H(P, x)</b> always correctly answers "does P halt on x?". Build <b>D(P)</b>: run H(P, P); if it says "halts", loop forever; if it says "loops", halt. Now ask: what does <b>D(D)</b> do?</p>
  <div class="panel"><div class="row center"><button class="btn" data-h="halt">Suppose H(D, D) = "halts"</button><button class="btn" data-h="loop">Suppose H(D, D) = "loops"</button></div><div id="hp-out" class="viz-box"></div></div>
  ${table(['Class', 'Meaning', 'Example'], [['Decidable (recursive)', 'a TM halts on every input with the right answer', 'Is w accepted by DFA M?'], ['Semi-decidable (RE)', 'a TM halts and accepts on yes-instances; may loop on no', 'Does M halt on w?'], ['Not RE', 'not even semi-decidable', 'Does M loop on w? (complement of halting)']])}
  ${cards([['Rice\'s theorem', 'Every non-trivial property of the language a TM recognises is undecidable. "Does M accept any string?" — undecidable.', '🍚'], ['Reduction A ≤ B', 'Convert instances of A into instances of B. If A is undecidable, B is too.', '↪️'], ['Diagonalisation', 'Cantor\'s trick: build an object that differs from the i-th item in position i.', '↘️'], ['RE + co-RE = decidable', 'If both L and its complement are semi-decidable, L is decidable.', '🤝']])}
  <h3>Post Correspondence Problem — try it</h3>
  <p>Pick dominoes (repeats allowed) so the top string equals the bottom string. In general, deciding whether a PCP instance has a solution is <b>undecidable</b>.</p>
  <div class="panel"><div class="row"><select id="pcp-lv">${PCP.map((x, i) => `<option value="${i}">${x.name}</option>`).join('')}</select><button class="btn ghost" id="pcp-undo">Undo</button><button class="btn ghost" id="pcp-clr">Clear</button></div><div id="pcp"></div></div>
  ${table(['Question', 'Regular', 'CFL', 'Decidable (REC)', 'RE'], [['Membership w ∈ L?', '✅', '✅ (CYK)', '✅', 'semi'], ['Emptiness L = ∅?', '✅', '✅', '❌', '❌'], ['Finiteness', '✅', '✅', '❌', '❌'], ['Equivalence L₁ = L₂?', '✅', '❌', '❌', '❌'], ['Ambiguity of a grammar', '—', '❌', '—', '—'], ['L = Σ*?', '✅', '❌', '❌', '❌']])}`,
  mount(root) {
    root.querySelectorAll('[data-h]').forEach((b) => b.addEventListener('click', () => {
      const h = b.dataset.h;
      $('#hp-out', root).innerHTML = h === 'halt'
        ? '<p>H says D(D) <b>halts</b> → by its definition D <b>loops forever</b> → so H was wrong. 💥</p><p class="muted">Either answer contradicts itself, so H cannot exist.</p>'
        : '<p>H says D(D) <b>loops</b> → by its definition D <b>halts</b> → so H was wrong. 💥</p><p class="muted">Either answer contradicts itself, so H cannot exist.</p>';
    }));
    let lv = 0, seq = [];
    const draw = () => {
      const dom = PCP[lv].d, top = seq.map((i) => dom[i][0]).join(''), bot = seq.map((i) => dom[i][1]).join('');
      const pre = top.startsWith(bot) || bot.startsWith(top), win = seq.length && top === bot;
      $('#pcp', root).innerHTML = `<div class="pcp-hand">${dom.map(([t, b], i) => `<button class="domino" data-d="${i}"><span>${t}</span><span>${b}</span><i>${i + 1}</i></button>`).join('')}</div>
        <div class="pcp-row"><span class="muted small">top</span><span class="mono">${[...top].map((c, i) => `<b class="${bot[i] == null ? '' : bot[i] === c ? 'ok' : 'no'}">${c}</b>`).join('')}</span></div>
        <div class="pcp-row"><span class="muted small">bottom</span><span class="mono">${[...bot].map((c, i) => `<b class="${top[i] == null ? '' : top[i] === c ? 'ok' : 'no'}">${c}</b>`).join('')}</span></div>
        <p class="center">${seq.length ? `sequence: ${seq.map((i) => i + 1).join(', ')} — ` : ''}${win ? '<span class="badge-pill good">Match! 🎉</span>' : !pre ? '<span class="badge-pill bad">mismatch — undo</span>' : seq.length ? '<span class="badge-pill">keep going…</span>' : ''}</p>
        ${lv === 2 ? '<p class="muted small center">Hint: in this instance every top is longer than its bottom. Can they ever be equal?</p>' : ''}`;
    };
    $('#pcp', root).addEventListener('click', (e) => { const d = e.target.closest('.domino'); if (d && seq.length < 14) { seq.push(+d.dataset.d); draw(); } });
    $('#pcp-undo', root).addEventListener('click', () => { seq.pop(); draw(); });
    $('#pcp-clr', root).addEventListener('click', () => { seq = []; draw(); });
    $('#pcp-lv', root).addEventListener('change', (e) => { lv = +e.target.value; seq = []; draw(); });
    draw();
  },
  quiz: [
    { q: 'The halting problem is…', o: ['Decidable', 'Semi-decidable but not decidable', 'Not even semi-decidable', 'Regular'], a: 1, e: 'Simulate M on w: if it halts you can say yes; if it loops you wait forever.' },
    { q: 'Rice\'s theorem says…', o: ['All TMs halt', 'Every non-trivial property of a TM\'s language is undecidable', 'CFGs are ambiguous', 'P ≠ NP'], a: 1 },
    { q: 'To show problem B is undecidable, reduce…', o: ['B to the halting problem', 'the halting problem to B', 'B to a DFA', 'B to SAT'], a: 1, e: 'Show that a solver for B would give a solver for halting.' },
  ],
  terms: [
    ['Chomsky hierarchy', 'Four nested language classes: regular ⊂ context-free ⊂ context-sensitive ⊂ recursively enumerable.', 'Matching a problem to the simplest machine that solves it.'],
    ['Decidable language', 'A language for which some Turing machine always halts with the correct answer.', 'Knowing a problem has an algorithm.'],
    ['Recursively enumerable (RE)', 'A language a TM accepts, possibly looping forever on strings not in it.', 'Semi-decidable problems such as halting.'],
    ['Halting problem', 'Deciding whether a program halts on an input; proven impossible in general.', 'The root of most undecidability proofs.'],
    ['Rice\'s theorem', 'Any non-trivial property of the language a program recognises is undecidable.', 'Explaining why perfect static analysis is impossible.'],
    ['Post Correspondence Problem', 'Can dominoes be lined up so top and bottom strings match? Undecidable.', 'Proving grammar ambiguity undecidable.'],
  ],
};

// ============================================================ 11. Complexity
const complexity = {
  id: 'complexity', section: S, group: 'Turing Machines & Computability', title: 'P, NP & NP-Completeness', icon: '🧗', level: 'Advanced',
  tags: ['P vs NP', 'SAT', 'reduction', 'NP-hard'],
  summary: 'Easy to check vs easy to solve: P, NP, NP-complete, NP-hard, and the million-dollar question.',
  tldr: '<b>P</b>: solvable in polynomial time. <b>NP</b>: a proposed answer can be <b>verified</b> in polynomial time. <b>NP-complete</b>: in NP and every NP problem reduces to it (SAT was first, by Cook–Levin). <b>NP-hard</b>: at least as hard as NP-complete, may not be in NP. Nobody knows if P = NP.',
  html: `<div class="cx-venn"><svg viewBox="0 0 420 220"><ellipse cx="210" cy="115" rx="200" ry="100" class="v-hard"/><ellipse cx="170" cy="125" rx="135" ry="80" class="v-np"/><ellipse cx="125" cy="130" rx="65" ry="45" class="v-p"/><ellipse cx="265" cy="110" rx="70" ry="40" class="v-npc"/>
    <text x="125" y="134">P</text><text x="215" y="185">NP</text><text x="285" y="114">NP-complete</text><text x="345" y="45">NP-hard</text></svg><div class="muted small center">(assuming P ≠ NP)</div></div>
  <h3>Verify fast, solve slow: 3-SAT</h3>
  <p>Toggle the variables. Checking an assignment is instant; finding one may mean trying all 2ⁿ.</p>
  <div class="panel"><div class="row"><button class="btn ghost" id="sat-new">New formula</button><button class="btn" id="sat-bf">Brute-force search</button><span id="sat-st"></span></div>
    <div id="sat-vars" class="row center"></div><div id="sat-f" class="sat-f"></div></div>
  <h3>How fast does 2ⁿ grow?</h3>
  <div class="panel"><div class="row"><label>n = <input type="range" id="gr-n" min="10" max="100" value="40"></label><b id="gr-v" class="mono"></b></div></div>
  <h3>The reduction chain</h3>
  ${steps(['<b>SAT</b> is NP-complete (Cook–Levin, 1971): any NP computation can be encoded as a Boolean formula.', '<b>SAT ≤ 3-SAT</b>: split long clauses into 3-literal clauses with new variables.', '<b>3-SAT ≤ CLIQUE / INDEPENDENT SET / VERTEX COVER</b>: one gadget per clause.', '<b>3-SAT ≤ HAMILTONIAN CYCLE ≤ TSP</b>, <b>3-SAT ≤ SUBSET-SUM ≤ KNAPSACK</b>, <b>3-SAT ≤ 3-COLOURING</b>.'])}
  ${table(['Problem', 'Class'], [['Sorting, shortest path, MST, 2-SAT, primality', 'P'], ['SAT, 3-SAT, CLIQUE, vertex cover, Hamiltonian cycle, 3-colouring, subset-sum', 'NP-complete'], ['TSP (optimisation), halting problem', 'NP-hard'], ['Graph isomorphism, integer factoring', 'NP, not known to be NP-complete']])}
  ${callout('<b>In practice:</b> NP-complete doesn\'t mean hopeless. Use approximation algorithms (2-approx vertex cover), heuristics, SAT solvers, DP for small or pseudo-polynomial cases (0/1 knapsack in O(nW)).', 'tip')}`,
  mount(root) {
    const n = 5, m = 8; let F, val;
    const lit = (l) => (l > 0 ? `x${l}` : `¬x${-l}`);
    const sat = (cl) => cl.some((l) => (l > 0 ? val[l] : !val[-l]));
    const draw = () => {
      $('#sat-vars', root).innerHTML = [...Array(n)].map((_, i) => `<button class="bit ${val[i + 1] ? 'on' : ''}" data-v="${i + 1}">x${i + 1}=${val[i + 1] ? 1 : 0}</button>`).join('');
      const s = F.map(sat), all = s.every(Boolean);
      $('#sat-f', root).innerHTML = F.map((cl, i) => `<span class="clause ${s[i] ? 'ok' : 'no'}">(${cl.map(lit).join(' ∨ ')})</span>`).join('<span class="and">∧</span>');
      $('#sat-st', root).innerHTML = all ? '<span class="badge-pill good">satisfied ✓</span>' : `<span class="badge-pill bad">${s.filter((x) => !x).length} clause(s) false</span>`;
    };
    const gen = () => {
      F = [...Array(m)].map(() => shuffle([1, 2, 3, 4, 5]).slice(0, 3).map((v) => (Math.random() < 0.5 ? v : -v)));
      val = Object.fromEntries([...Array(n)].map((_, i) => [i + 1, false])); draw();
    };
    $('#sat-vars', root).addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) { val[b.dataset.v] = !val[b.dataset.v]; draw(); } });
    $('#sat-new', root).addEventListener('click', gen);
    $('#sat-bf', root).addEventListener('click', async () => {
      for (let k = 0; k < 1 << n; k++) {
        if (!root.isConnected) return;
        for (let i = 0; i < n; i++) val[i + 1] = !!((k >> (n - 1 - i)) & 1);
        draw(); $('#sat-st', root).innerHTML += ` <span class="muted small">try ${k + 1}/${1 << n}</span>`;
        if (F.every(sat)) return;
        await new Promise((r) => setTimeout(r, 60));
      }
      $('#sat-st', root).innerHTML = '<span class="badge-pill bad">unsatisfiable — all 32 tried</span>';
    });
    const gr = () => {
      const k = +$('#gr-n', root).value, ops = 2 ** k, sec = ops / 1e9;
      const t = sec < 1 ? `${(sec * 1000).toFixed(2)} ms` : sec < 3600 ? `${sec.toFixed(0)} s` : sec < 3.15e7 ? `${(sec / 3600).toFixed(0)} hours` : `${(sec / 3.15e7).toExponential(1)} years`;
      $('#gr-v', root).textContent = `2^${k} ≈ ${ops.toExponential(2)} tries → ${t} at a billion per second (n² would be ${k * k} tries)`;
    };
    $('#gr-n', root).addEventListener('input', gr);
    gen(); gr();
  },
  quiz: [
    { q: 'A problem is in NP if…', o: ['It cannot be solved', 'A solution can be verified in polynomial time', 'It takes exponential time', 'It is not in P'], a: 1 },
    { q: 'The first problem proven NP-complete was…', o: ['TSP', 'SAT', 'Halting problem', 'Sorting'], a: 1, e: 'Cook–Levin theorem (1971).' },
    { q: 'If any NP-complete problem is solved in polynomial time, then…', o: ['Nothing changes', 'P = NP', 'The halting problem is solved', 'NP-hard problems vanish'], a: 1 },
  ],
  terms: [
    ['P', 'Decision problems solvable in polynomial time by a deterministic algorithm.', 'Calling a problem "efficiently solvable".'],
    ['NP', 'Decision problems whose yes-answers can be verified in polynomial time given a certificate.', 'Puzzles that are easy to check but maybe hard to solve.'],
    ['NP-complete', 'Problems in NP to which every NP problem reduces; the hardest problems in NP.', 'Knowing to reach for heuristics or approximations.'],
    ['NP-hard', 'At least as hard as every NP problem; not necessarily in NP.', 'Optimisation versions such as TSP.'],
    ['Polynomial-time reduction', 'A fast transformation of instances of A into instances of B preserving yes/no answers.', 'Proving NP-completeness.'],
    ['Cook–Levin theorem', 'SAT is NP-complete.', 'The starting point of every NP-completeness proof.'],
  ],
};

export default [intro, dfa, nfa, regex, dfaMin, pumping, cfg, pda, turing, decid, complexity];
