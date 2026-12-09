import { $, $$, Player, tabs, codeBlock, callout, cards, table, arrHTML, barsHTML, graphSVG, parseNums, randArr, rand, clamp, esc, toast, every } from '../core.js';

// ============================================================ Sorting generators
function rec(F, a, cls, msg, st) { F.push({ arr: [...a], cls: { ...cls }, msg, c: st.c, s: st.s }); }
const SORTS = {
  bubble: { name: 'Bubble sort', best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: '✅', gen(a) {
    const F = [], st = { c: 0, s: 0 }, n = a.length, done = {};
    for (let i = 0; i < n; i++) { let sw = false;
      for (let j = 0; j < n - i - 1; j++) { st.c++; rec(F, a, { ...done, [j]: 'cmp', [j + 1]: 'cmp' }, `Compare ${a[j]} and ${a[j + 1]}`, st);
        if (a[j] > a[j + 1]) { [a[j], a[j + 1]] = [a[j + 1], a[j]]; st.s++; sw = true; rec(F, a, { ...done, [j]: 'swap', [j + 1]: 'swap' }, 'Swap — the bigger one bubbles right', st); } }
      done[n - i - 1] = 'done'; if (!sw) { for (let k = 0; k < n; k++) done[k] = 'done'; rec(F, a, done, 'No swaps in a full pass → already sorted, stop early', st); break; } }
    return F; } },
  selection: { name: 'Selection sort', best: 'O(n²)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: '❌', gen(a) {
    const F = [], st = { c: 0, s: 0 }, n = a.length, done = {};
    for (let i = 0; i < n; i++) { let m = i;
      for (let j = i + 1; j < n; j++) { st.c++; rec(F, a, { ...done, [m]: 'active', [j]: 'cmp' }, `Smallest so far: ${a[m]}. Check ${a[j]}`, st); if (a[j] < a[m]) m = j; }
      [a[i], a[m]] = [a[m], a[i]]; st.s++; done[i] = 'done'; rec(F, a, { ...done, [i]: 'swap' }, `Put minimum ${a[i]} at position ${i}`, st); }
    return F; } },
  insertion: { name: 'Insertion sort', best: 'O(n)', avg: 'O(n²)', worst: 'O(n²)', space: 'O(1)', stable: '✅', gen(a) {
    const F = [], st = { c: 0, s: 0 }, n = a.length;
    for (let i = 1; i < n; i++) { let j = i; rec(F, a, { [i]: 'active' }, `Insert ${a[i]} into the sorted prefix`, st);
      while (j > 0) { st.c++; rec(F, a, { [j]: 'active', [j - 1]: 'cmp' }, `${a[j - 1]} > ${a[j]}?`, st); if (a[j - 1] <= a[j]) break; [a[j], a[j - 1]] = [a[j - 1], a[j]]; st.s++; j--; rec(F, a, { [j]: 'swap', [j + 1]: 'swap' }, 'Shift left', st); } }
    rec(F, a, Object.fromEntries(a.map((_, i) => [i, 'done'])), 'Sorted!', st); return F; } },
  merge: { name: 'Merge sort', best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)', stable: '✅', gen(a) {
    const F = [], st = { c: 0, s: 0 };
    const ms = (l, r) => { if (r - l < 1) return; const m = (l + r) >> 1; ms(l, m); ms(m + 1, r);
      const L = a.slice(l, m + 1), R = a.slice(m + 1, r + 1); let i = 0, j = 0, k = l;
      const span = {}; for (let x = l; x <= r; x++) span[x] = 'dim'; rec(F, a, Object.fromEntries(Object.keys(span).map((x) => [x, 'cmp'])), `Merge [${l}..${m}] and [${m + 1}..${r}]`, st);
      while (i < L.length || j < R.length) { if (j >= R.length || (i < L.length && L[i] <= R[j])) a[k++] = L[i++]; else a[k++] = R[j++]; st.c++; st.s++; rec(F, a, { [k - 1]: 'active' }, `Write ${a[k - 1]} to position ${k - 1}`, st); } };
    ms(0, a.length - 1); rec(F, a, Object.fromEntries(a.map((_, i) => [i, 'done'])), 'Sorted! Divide → conquer → merge.', st); return F; } },
  quick: { name: 'Quick sort', best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n²)', space: 'O(log n)', stable: '❌', gen(a) {
    const F = [], st = { c: 0, s: 0 }, done = {};
    const qs = (lo, hi) => { if (lo > hi) return; if (lo === hi) { done[lo] = 'done'; return; }
      const p = a[hi]; let i = lo; rec(F, a, { ...done, [hi]: 'pivot' }, `Pivot = ${p} (last element). Partition [${lo}..${hi}]`, st);
      for (let j = lo; j < hi; j++) { st.c++; rec(F, a, { ...done, [hi]: 'pivot', [j]: 'cmp', [i]: 'active' }, `${a[j]} < ${p}?`, st); if (a[j] < p) { [a[i], a[j]] = [a[j], a[i]]; st.s++; rec(F, a, { ...done, [hi]: 'pivot', [i]: 'swap', [j]: 'swap' }, 'Yes → move it to the left side', st); i++; } }
      [a[i], a[hi]] = [a[hi], a[i]]; st.s++; done[i] = 'done'; rec(F, a, { ...done }, `Pivot ${p} lands at its final index ${i}`, st); qs(lo, i - 1); qs(i + 1, hi); };
    qs(0, a.length - 1); rec(F, a, Object.fromEntries(a.map((_, i) => [i, 'done'])), 'Sorted!', st); return F; } },
  heap: { name: 'Heap sort', best: 'O(n log n)', avg: 'O(n log n)', worst: 'O(n log n)', space: 'O(1)', stable: '❌', gen(a) {
    const F = [], st = { c: 0, s: 0 }, n = a.length, done = {};
    const sift = (i, m) => { while (true) { const l = 2 * i + 1, r = l + 1; let b = i; if (l < m) { st.c++; if (a[l] > a[b]) b = l; } if (r < m) { st.c++; if (a[r] > a[b]) b = r; } if (b === i) return; [a[i], a[b]] = [a[b], a[i]]; st.s++; rec(F, a, { ...done, [i]: 'swap', [b]: 'swap' }, 'Sift down', st); i = b; } };
    for (let i = (n >> 1) - 1; i >= 0; i--) sift(i, n); rec(F, a, {}, 'Built a max-heap', st);
    for (let e = n - 1; e > 0; e--) { [a[0], a[e]] = [a[e], a[0]]; st.s++; done[e] = 'done'; rec(F, a, { ...done, 0: 'active' }, `Move max ${a[e]} to the end`, st); sift(0, e); }
    rec(F, a, Object.fromEntries(a.map((_, i) => [i, 'done'])), 'Sorted!', st); return F; } },
};
const sorting = {
  id: 'sorting', section: 'algo', group: 'Sorting & Searching', title: 'Sorting Algorithms', icon: '📊', level: 'Beginner',
  tags: ['bubble', 'insertion', 'selection', 'merge sort', 'quick sort', 'heap sort', 'stable'],
  summary: 'Six classic sorts animated — plus a race to see who wins.',
  tldr: 'Simple sorts (bubble, selection, insertion) are O(n²) and easy to reason about. Divide-and-conquer sorts (merge, quick) and heap sort reach <b>O(n log n)</b> — the best possible for comparison-based sorting.',
  html: `<div id="so-tabs"></div>
  ${table(['Algorithm', 'Best', 'Average', 'Worst', 'Space', 'Stable'], Object.values(SORTS).map((s) => [s.name, s.best, s.avg, s.worst, s.space, s.stable]))}
  ${cards([['Stable?', 'Equal keys keep their original order. Matters when sorting by multiple fields.', '⚖️'], ['Insertion sort shines', 'on tiny or nearly-sorted arrays — real libraries use it for small chunks.', '✨'], ['Quick sort', 'is usually fastest in practice (cache-friendly) but needs a good pivot (random / median-of-3).', '⚡'], ['Merge sort', 'guarantees O(n log n), is stable, and sorts linked lists & external files.', '🧷'], ['Timsort', 'Python & Java\'s object sort: merge + insertion, exploits existing runs.', '🐍'], ['Non-comparison sorts', 'Counting / radix / bucket sort beat n log n when keys are small integers.', '🔢']])}`,
  mount(root) {
    tabs($('#so-tabs', root), [
      { label: '▶ Visualise', mount: (h) => {
        h.innerHTML = `<div class="row"><select id="so-alg">${Object.entries(SORTS).map(([k, s]) => `<option value="${k}">${s.name}</option>`).join('')}</select><label>size <input type="range" id="so-n" min="5" max="40" value="16"></label><button class="btn" id="so-new">🎲 new array</button><button class="btn ghost small" id="so-nearly">nearly sorted</button><button class="btn ghost small" id="so-rev">reversed</button><span class="spacer"></span><span class="badge-pill" id="so-stats"></span></div><div id="so-p"></div>`;
        let base = randArr(16, 5, 99);
        const p = new Player($('#so-p', h), { render: (s, f) => { s.innerHTML = barsHTML(f.arr, f.cls); $('#so-stats', h).textContent = `comparisons ${f.c} · writes/swaps ${f.s}`; }, speed: 7, height: 260 });
        const go = () => p.load(SORTS[$('#so-alg', h).value].gen([...base]));
        $('#so-alg', h).addEventListener('change', go);
        $('#so-new', h).addEventListener('click', () => { base = randArr(+$('#so-n', h).value, 5, 99); go(); });
        $('#so-n', h).addEventListener('input', () => { base = randArr(+$('#so-n', h).value, 5, 99); go(); });
        $('#so-nearly', h).addEventListener('click', () => { base = randArr(+$('#so-n', h).value, 5, 99).sort((x, y) => x - y); for (let i = 0; i < 2; i++) { const a = rand(0, base.length - 1), b = rand(0, base.length - 1); [base[a], base[b]] = [base[b], base[a]]; } go(); });
        $('#so-rev', h).addEventListener('click', () => { base = randArr(+$('#so-n', h).value, 5, 99).sort((x, y) => y - x); go(); });
        go();
      } },
      { label: '🏁 Race!', mount: (h) => {
        h.innerHTML = `<div class="row"><button class="btn primary" id="rc-go">Start race</button><label>size <input type="range" id="rc-n" min="10" max="60" value="30"></label><span class="muted small">Each tick, every algorithm performs one step (a comparison or a write).</span></div><div class="split3" id="rc-grid"></div>`;
        let stop = null;
        const go = () => {
          stop?.(); const base = randArr(+$('#rc-n', h).value, 5, 99);
          const runs = Object.entries(SORTS).map(([k, s]) => ({ k, s, F: s.gen([...base]), i: 0 }));
          $('#rc-grid', h).innerHTML = runs.map((r) => `<div class="panel" style="margin:0;padding:12px"><div class="panel-title">${r.s.name}<span class="spacer"></span><span class="badge-pill" id="rc-${r.k}-s"></span></div><div id="rc-${r.k}" style="height:140px"></div></div>`).join('');
          let place = 0;
          stop = every(40, () => {
            runs.forEach((r) => {
              if (r.i >= r.F.length) return; const f = r.F[r.i++];
              $(`#rc-${r.k}`, h).innerHTML = barsHTML(f.arr, f.cls, { showVal: false }).replace('height: 230px', '').replace('class="bars"', 'class="bars" style="height:140px"');
              const s = $(`#rc-${r.k}-s`, h); s.textContent = `${r.i} steps`;
              if (r.i === r.F.length) { place++; s.textContent = `${['🥇', '🥈', '🥉'][place - 1] || '#' + place} ${r.i} steps`; s.className = 'badge-pill ' + (place === 1 ? 'good' : place > 3 ? 'bad' : 'warn'); }
            });
          }, h);
        };
        $('#rc-go', h).addEventListener('click', go);
      } },
    ]);
  },
  code: `def merge_sort(a):
    if len(a) <= 1: return a
    mid = len(a) // 2
    L, R = merge_sort(a[:mid]), merge_sort(a[mid:])
    out, i, j = [], 0, 0
    while i < len(L) and j < len(R):
        if L[i] <= R[j]: out.append(L[i]); i += 1
        else:            out.append(R[j]); j += 1
    return out + L[i:] + R[j:]

def quick_sort(a, lo=0, hi=None):
    if hi is None: hi = len(a) - 1
    if lo >= hi: return
    p, i = a[hi], lo
    for j in range(lo, hi):
        if a[j] < p:
            a[i], a[j] = a[j], a[i]; i += 1
    a[i], a[hi] = a[hi], a[i]
    quick_sort(a, lo, i - 1); quick_sort(a, i + 1, hi)`,
  quiz: [
    { q: 'Which sort is O(n) on an already-sorted array?', o: ['Selection sort', 'Insertion sort', 'Heap sort', 'Quick sort (last pivot)'], a: 1 },
    { q: 'Quick sort\'s worst case O(n²) happens when…', o: ['The array is random', 'The pivot is always the min or max', 'n is odd', 'There are no duplicates'], a: 1 },
    { q: 'You need a guaranteed O(n log n), stable sort. Choose…', o: ['Quick sort', 'Heap sort', 'Merge sort', 'Selection sort'], a: 2 },
  ],
};

// ============================================================ Binary search
function bsFrames(a, t) {
  const F = []; let lo = 0, hi = a.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1; const cls = {}; a.forEach((_, i) => { if (i < lo || i > hi) cls[i] = 'dim'; }); cls[mid] = 'cmp';
    F.push({ a, cls, ptrs: { lo, hi, mid }, msg: `mid = (${lo} + ${hi}) // 2 = ${mid} → a[mid] = <b>${a[mid]}</b>`, line: [3, 4] });
    if (a[mid] === t) { F.push({ a, cls: { ...cls, [mid]: 'found' }, ptrs: { mid }, msg: `🎯 Found ${t} at index ${mid} after ${F.length} steps`, line: 5 }); return F; }
    if (a[mid] < t) { F.push({ a, cls, ptrs: { lo, hi, mid }, msg: `${a[mid]} < ${t} → discard the left half: lo = ${mid + 1}`, line: [6, 7] }); lo = mid + 1; }
    else { F.push({ a, cls, ptrs: { lo, hi, mid }, msg: `${a[mid]} > ${t} → discard the right half: hi = ${mid - 1}`, line: [8, 9] }); hi = mid - 1; }
  }
  F.push({ a, cls: Object.fromEntries(a.map((_, i) => [i, 'dim'])), ptrs: { hi, lo }, msg: `lo > hi → ${t} is not present. (lo = ${lo} is where it would be inserted.)`, line: 10 });
  return F;
}
const binarySearch = {
  id: 'binary-search', section: 'algo', group: 'Sorting & Searching', title: 'Binary Search', icon: '🎯', level: 'Beginner',
  tags: ['divide and conquer', 'log n', 'lower bound', 'search on answer'],
  summary: 'Halve the search space each step — 1 billion items in 30 comparisons.',
  tldr: 'On <b>sorted</b> data, compare with the middle element and throw away the half that can\'t contain the target. Each step halves the space → <b>O(log n)</b>. The idea generalises: binary search works on any <b>monotonic</b> yes/no question.',
  html: `<h3>Step through it</h3>
  <div class="row"><label>target <input type="number" id="bs-t" value="37"></label><button class="btn" id="bs-go">Search</button><button class="btn ghost" id="bs-new">🎲 new array</button></div>
  <div id="bs-p"></div>
  <h3>🎮 Game: beat binary search</h3>
  <p>I'm thinking of a number between 1 and 100. Each guess tells you higher or lower. Binary search guarantees at most <b>7</b> guesses (⌈log₂100⌉). Can you match it?</p>
  <div class="panel" id="bs-game"></div>
  <h3>Binary search on the answer</h3>
  <p>Many “minimise the maximum” problems hide a binary search: <i>“Can we ship all packages within D days with capacity C?”</i> is <b>monotonic</b> in C — if C works, every bigger C works. So binary search over C and test feasibility in O(n). Total O(n log range).</p>
  ${cards([['Lower / upper bound', 'First index ≥ x / > x. Python: bisect_left / bisect_right.', '📍'], ['Rotated sorted array', 'One half is always sorted — decide which side to keep.', '🔄'], ['Peak element', 'Move toward the bigger neighbour.', '⛰️'], ['Koko eating bananas / ship packages', 'Binary search on the answer.', '🍌'], ['sqrt(x)', 'Largest m with m·m ≤ x.', '√'], ['Git bisect', 'Find the commit that introduced a bug.', '🐛']])}
  ${callout('<b>Off-by-one survival kit:</b> pick one template and stick to it. With <code>while lo &lt;= hi</code> use <code>hi = mid - 1</code>; with <code>while lo &lt; hi</code> use <code>hi = mid</code>. In languages with fixed-width ints compute <code>mid = lo + (hi - lo) / 2</code> to avoid overflow.', 'warn')}`,
  mount(root) {
    let a = randArr(15, 1, 99).sort((x, y) => x - y); a = [...new Set(a)];
    const p = new Player($('#bs-p', root), { code: `def search(a, t):\n    lo, hi = 0, len(a) - 1\n    while lo <= hi:\n        mid = (lo + hi) // 2\n        if a[mid] == t: return mid\n        if a[mid] < t:\n            lo = mid + 1\n        else:\n            hi = mid - 1\n    return -1`, render: (s, f) => { s.innerHTML = arrHTML(f.a, { cls: f.cls, ptrs: f.ptrs }); }, height: 130 });
    const go = () => p.load(bsFrames(a, +$('#bs-t', root).value));
    $('#bs-go', root).addEventListener('click', go);
    $('#bs-new', root).addEventListener('click', () => { a = [...new Set(randArr(15, 1, 99))].sort((x, y) => x - y); $('#bs-t', root).value = a[rand(0, a.length - 1)]; go(); });
    $('#bs-t', root).value = a[rand(0, a.length - 1)]; go();
    const g = $('#bs-game', root); let secret, tries, lo, hi, hist;
    const ng = () => { secret = rand(1, 100); tries = 0; lo = 1; hi = 100; hist = []; dg(); };
    const dg = (m = '') => {
      const pct = (x) => ((x - 1) / 99) * 100;
      g.innerHTML = `<div style="position:relative;height:34px;background:var(--panel3);border-radius:10px;overflow:hidden;margin-bottom:10px"><div style="position:absolute;left:${pct(lo)}%;width:${pct(hi) - pct(lo)}%;top:0;bottom:0;background:var(--accent-soft);border:2px solid var(--accent);border-radius:10px;transition:.3s"></div>${hist.map((x) => `<div style="position:absolute;left:${pct(x)}%;top:4px;font-size:.7rem;transform:translateX(-50%)" class="mono">${x}</div>`).join('')}</div>
      <div class="row center"><span class="muted">range ${lo}–${hi}</span><input type="number" id="gg" min="1" max="100" placeholder="guess"><button class="btn primary" id="gb">Guess</button><button class="btn ghost" id="gh">hint: middle is ${(lo + hi) >> 1}</button><button class="btn ghost" id="gn">new game</button></div><div class="viz-msg">${m || `Guesses: ${tries}`}</div>`;
      $('#gg', g)?.focus();
    };
    g.addEventListener('click', (e) => {
      if (e.target.id === 'gn') return ng();
      if (e.target.id === 'gh') { $('#gg', g).value = (lo + hi) >> 1; return; }
      if (e.target.id !== 'gb') return;
      const x = +$('#gg', g).value; if (!x) return; tries++; hist.push(x);
      if (x === secret) return dg(`🎉 Got it in <b>${tries}</b> guesses! ${tries <= 7 ? 'As good as binary search 💪' : 'Binary search would need at most 7 — always guess the middle!'}`);
      if (x < secret) lo = Math.max(lo, x + 1); else hi = Math.min(hi, x - 1);
      dg(`${x} is too ${x < secret ? 'low ⬆️' : 'high ⬇️'} (guess ${tries})`);
    });
    g.addEventListener('keydown', (e) => { if (e.key === 'Enter') $('#gb', g)?.click(); });
    ng();
  },
  quiz: [
    { q: 'Max comparisons to binary search 1,000,000 sorted items?', o: ['~10', '~20', '~1000', '~500,000'], a: 1, e: '2²⁰ ≈ 1,048,576.' },
    { q: 'Binary search requires the data to be…', o: ['Unique', 'Sorted (or monotonic)', 'Numeric', 'In a linked list'], a: 1 },
  ],
};

// ============================================================ Two pointers
function tpFrames(a, t) {
  const F = []; let l = 0, r = a.length - 1;
  while (l < r) {
    const s = a[l] + a[r];
    F.push({ a, ptrs: { L: l, R: r }, cls: { [l]: 'active', [r]: 'active' }, msg: `a[L] + a[R] = ${a[l]} + ${a[r]} = <b>${s}</b>`, line: 3 });
    if (s === t) { F.push({ a, ptrs: { L: l, R: r }, cls: { [l]: 'found', [r]: 'found' }, msg: `🎯 ${s} = ${t}. Found the pair in ${F.length} steps — O(n)!`, line: 4 }); return F; }
    if (s < t) { F.push({ a, ptrs: { L: l, R: r }, cls: { [l]: 'cmp' }, msg: `${s} < ${t} → need bigger → move L right`, line: [5, 6] }); l++; }
    else { F.push({ a, ptrs: { L: l, R: r }, cls: { [r]: 'cmp' }, msg: `${s} > ${t} → need smaller → move R left`, line: [7, 8] }); r--; }
  }
  F.push({ a, ptrs: {}, cls: {}, msg: 'Pointers crossed — no pair sums to the target.', line: 9 });
  return F;
}
function cycleFrames(tail, cyc) {
  const n = tail + cyc, next = (i) => (i + 1 < n ? i + 1 : tail);
  const F = []; let s = 0, f = 0;
  const snap = (msg, cls = {}) => F.push({ s, f, msg, cls, n, tail });
  snap('Both start at head. 🐢 moves 1 step, 🐇 moves 2 steps.');
  do { s = next(s); f = next(next(f)); snap(`🐢 at ${s}, 🐇 at ${f}`); } while (s !== f);
  snap(`They meet at node ${s} → <b>there is a cycle</b>!`, { [s]: 'bad' });
  s = 0; snap('Phase 2: reset 🐢 to head. Now both move 1 step at a time.', {});
  while (s !== f) { s = next(s); f = next(f); snap(`🐢 at ${s}, 🐇 at ${f}`); }
  snap(`They meet at node ${s} — the <b>start of the cycle</b>. (Math: distance head→start = distance meet→start.)`, { [s]: 'path' });
  return F;
}
const twoPointers = {
  id: 'two-pointers', section: 'algo', group: 'Array Techniques', title: 'Two Pointers & Fast/Slow', icon: '👉', level: 'Beginner',
  tags: ['pair sum', 'Floyd cycle', 'tortoise and hare', 'partition'],
  summary: 'Two indices walking toward each other (or at different speeds) replace nested loops.',
  tldr: 'Instead of checking every pair (O(n²)), keep <b>two pointers</b> and move one of them based on what you see — O(n). Variants: <b>opposite ends</b> (sorted pair sum, palindromes), <b>same direction</b> (remove duplicates, partition), and <b>fast/slow</b> (cycle detection, middle of list).',
  html: `<div id="tp-tabs"></div>
  ${cards([['Two Sum II (sorted)', 'Opposite ends, move based on the sum.', '➕'], ['Container With Most Water', 'Move the shorter wall inward.', '🪣'], ['3Sum', 'Fix one, two-pointer the rest: O(n²).', '🔺'], ['Remove duplicates in place', 'Slow = write index, fast = read index.', '🧹'], ['Valid palindrome', 'Compare from both ends.', '🪞'], ['Linked-list cycle / middle', 'Floyd\'s tortoise & hare.', '🐢🐇']])}`,
  mount(root) {
    tabs($('#tp-tabs', root), [
      { label: '↔ Pair sum (sorted)', mount: (h) => {
        h.innerHTML = `<div class="row"><input id="tp-a" value="1 3 4 6 8 11 14 17" style="width:240px;font-family:var(--mono)"><label>target <input type="number" id="tp-t" value="18"></label><button class="btn" id="tp-go">Run</button></div><div id="tp-p"></div>`;
        const p = new Player($('#tp-p', h), { code: `def pair_sum(a, t):\n    l, r = 0, len(a) - 1\n    while l < r:\n        if a[l] + a[r] == t: return l, r\n        if a[l] + a[r] < t:\n            l += 1\n        else:\n            r -= 1\n    return None`, render: (s, f) => { s.innerHTML = arrHTML(f.a, { cls: f.cls, ptrs: f.ptrs }); }, height: 130 });
        const go = () => p.load(tpFrames(parseNums($('#tp-a', h).value).sort((x, y) => x - y).slice(0, 14), +$('#tp-t', h).value));
        $('#tp-go', h).addEventListener('click', go); go();
      } },
      { label: '🐢🐇 Cycle detection (Floyd)', mount: (h) => {
        h.innerHTML = `<div class="row"><label>tail length <input type="number" id="cy-t" value="3" min="1" max="6"></label><label>cycle length <input type="number" id="cy-c" value="6" min="2" max="9"></label><button class="btn" id="cy-go">Run</button></div><div id="cy-p"></div>`;
        const p = new Player($('#cy-p', h), { render: (s, f) => {
          const nodes = [], edges = []; const R = 80, cx = 70 + f.tail * 70 + R;
          for (let i = 0; i < f.n; i++) {
            if (i < f.tail) nodes.push({ id: i, x: 50 + i * 70, y: 130 });
            else { const k = i - f.tail, c = f.n - f.tail, ang = Math.PI + (k / c) * Math.PI * 2; nodes.push({ id: i, x: cx + R * Math.cos(ang), y: 130 + R * Math.sin(ang) }); }
            edges.push({ u: i, v: i + 1 < f.n ? i + 1 : f.tail });
          }
          const nodeCls = { ...f.cls }; const badges = {};
          badges[f.s] = f.s === f.f ? '🐢🐇' : '🐢'; if (f.s !== f.f) badges[f.f] = '🐇';
          if (!nodeCls[f.s]) nodeCls[f.s] = 'active'; if (!nodeCls[f.f]) nodeCls[f.f] = 'frontier';
          s.innerHTML = graphSVG({ nodes, edges, directed: true, nodeCls, badges, w: cx + R + 50, h: 260, r: 17 });
        }, height: 280 });
        const go = () => p.load(cycleFrames(clamp(+$('#cy-t', h).value, 1, 6), clamp(+$('#cy-c', h).value, 2, 9)));
        $('#cy-go', h).addEventListener('click', go); go();
      } },
    ]);
  },
  quiz: [{ q: 'Pair-sum with two pointers requires the array to be…', o: ['Sorted', 'Unique', 'Small', 'Positive'], a: 0 }, { q: 'Floyd\'s algorithm uses how much extra space?', o: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], a: 0, e: 'Just two pointers — unlike a visited set which is O(n).' }],
};

// ============================================================ Sliding window
function fixedFrames(a, k) {
  const F = []; let sum = 0, best = -Infinity, bi = 0;
  for (let i = 0; i < a.length; i++) {
    sum += a[i];
    if (i >= k) { sum -= a[i - k]; F.push({ a, win: [i - k + 1, i], cls: { [i]: 'active', [i - k]: 'swap' }, msg: `Slide: + ${a[i]} (enters) − ${a[i - k]} (leaves) → sum = <b>${sum}</b>`, best, line: [3, 4, 5] }); }
    else F.push({ a, win: [0, i], cls: { [i]: 'active' }, msg: `Build first window: sum = ${sum}`, best, line: 3 });
    if (i >= k - 1 && sum > best) { best = sum; bi = i - k + 1; F.push({ a, win: [i - k + 1, i], cls: {}, msg: `New best = <b>${best}</b>`, best, line: [6, 7] }); }
  }
  F.push({ a, win: [bi, bi + k - 1], cls: Object.fromEntries([...Array(k)].map((_, j) => [bi + j, 'found'])), msg: `Max sum of ${k} consecutive = <b>${best}</b>. O(n) instead of O(n·k).`, best });
  return F;
}
function longestFrames(s) {
  const a = s.split(''), F = [], last = {}; let l = 0, best = 0, bl = 0;
  for (let r = 0; r < a.length; r++) {
    const c = a[r];
    if (last[c] != null && last[c] >= l) { F.push({ a, win: [l, r], cls: { [r]: 'swap', [last[c]]: 'swap' }, msg: `'${c}' repeats inside the window → shrink: L jumps to ${last[c] + 1}`, best, ptrs: { L: l, R: r }, line: [4, 5] }); l = last[c] + 1; }
    last[c] = r;
    if (r - l + 1 > best) { best = r - l + 1; bl = l; }
    F.push({ a, win: [l, r], cls: { [r]: 'active' }, msg: `Window "${a.slice(l, r + 1).join('')}" length ${r - l + 1} · best = <b>${best}</b>`, best, ptrs: { L: l, R: r }, line: [6, 7] });
  }
  F.push({ a, win: [bl, bl + best - 1], cls: Object.fromEntries([...Array(best)].map((_, j) => [bl + j, 'found'])), msg: `Longest substring without repeats: "<b>${a.slice(bl, bl + best).join('')}</b>" (${best})`, ptrs: {} });
  return F;
}
const slidingWindow = {
  id: 'sliding-window', section: 'algo', group: 'Array Techniques', title: 'Sliding Window', icon: '🪟', level: 'Intermediate',
  tags: ['fixed window', 'variable window', 'substring', 'subarray'],
  summary: 'Reuse work between overlapping subarrays — expand right, shrink left.',
  tldr: 'For problems about <b>contiguous</b> subarrays or substrings, keep a window [L, R]. Expand R to include new elements; shrink L when the window breaks a rule. Each element enters and leaves once → <b>O(n)</b>.',
  html: `<div id="sw-tabs"></div>
  <h3>The variable-window template</h3>
  ${codeBlock(`def window(s):
    L = 0
    state = {}                       # counts, sum, set…
    best = 0
    for R, x in enumerate(s):
        add x to state
        while window [L..R] is invalid:
            remove s[L] from state
            L += 1
        best = max(best, R - L + 1)
    return best`, 'python')}
  ${cards([['Max sum subarray of size k', 'Fixed window.', '📏'], ['Longest substring without repeats', 'Variable window + last-seen map.', '🔤'], ['Minimum window substring', 'Shrink while all required chars are covered.', '🔍'], ['Longest repeating char replacement', 'Window valid if len − maxFreq ≤ k.', '🔁'], ['Fruits into baskets', 'At most 2 distinct values.', '🍎'], ['Subarrays with product < k', 'Count R − L + 1 at each R.', '✖️']])}
  ${callout('Sliding windows need the “shrinking keeps it valid” property. With <b>negative numbers</b> in sum problems that breaks — use <b>prefix sums + hash map</b> instead.', 'warn')}`,
  mount(root) {
    tabs($('#sw-tabs', root), [
      { label: '📏 Fixed size: max sum of k', mount: (h) => {
        h.innerHTML = `<div class="row"><input id="fw-a" value="2 1 5 1 3 2 9 1 4" style="width:240px;font-family:var(--mono)"><label>k <input type="number" id="fw-k" value="3" min="1"></label><button class="btn" id="fw-go">Run</button></div><div id="fw-p"></div>`;
        const p = new Player($('#fw-p', h), { code: `s = best = 0\nfor i, x in enumerate(a):\n    s += x\n    if i >= k:\n        s -= a[i - k]\n    if i >= k - 1:\n        best = max(best, s)`, render: (s, f) => { s.innerHTML = arrHTML(f.a, { cls: f.cls, win: f.win }); }, height: 120 });
        const go = () => { const a = parseNums($('#fw-a', h).value).slice(0, 14); p.load(fixedFrames(a, clamp(+$('#fw-k', h).value, 1, a.length))); };
        $('#fw-go', h).addEventListener('click', go); go();
      } },
      { label: '↔ Variable: longest unique substring', mount: (h) => {
        h.innerHTML = `<div class="row"><input id="lw-s" value="abcabcbbxyz" style="width:220px;font-family:var(--mono)"><button class="btn" id="lw-go">Run</button></div><div id="lw-p"></div>`;
        const p = new Player($('#lw-p', h), { code: `last, L, best = {}, 0, 0\nfor R, c in enumerate(s):\n    if c in last and last[c] >= L:\n        # duplicate inside window\n        L = last[c] + 1\n    last[c] = R\n    best = max(best, R - L + 1)`, render: (s, f) => { s.innerHTML = arrHTML(f.a, { cls: f.cls, win: f.win, ptrs: f.ptrs }); }, height: 130 });
        const go = () => p.load(longestFrames($('#lw-s', h).value.slice(0, 16) || 'abc'));
        $('#lw-go', h).addEventListener('click', go); go();
      } },
    ]);
  },
  quiz: [{ q: 'Sliding window is most appropriate for…', o: ['Any subsequence', 'Contiguous subarrays/substrings', 'Tree paths', 'Sorting'], a: 1 }, { q: 'Longest substring without repeating characters of "pwwkew"?', o: ['2', '3', '4', '6'], a: 1, e: '"wke".' }],
};

// ============================================================ Prefix sums
const prefixSum = {
  id: 'prefix-sum', section: 'algo', group: 'Array Techniques', title: 'Prefix Sums', icon: '➕', level: 'Beginner',
  tags: ['range sum', 'cumulative', 'subarray sum equals k', '2D prefix', 'difference array'],
  summary: 'Precompute running totals once; answer any range-sum in O(1).',
  tldr: 'Build <code>P[i] = a[0] + … + a[i-1]</code> once in O(n). Then the sum of any range <code>a[l..r] = P[r+1] − P[l]</code> in <b>O(1)</b>. Pair it with a hash map to count subarrays with a given sum.',
  html: `<h3>Click two cells to query a range</h3>
  <div class="panel"><div class="row"><input id="ps-a" value="3 -2 5 1 4 -1 6 2" style="width:240px;font-family:var(--mono)"><button class="btn" id="ps-build">rebuild</button></div><div class="viz-box" id="ps-viz"></div></div>
  <h3>Subarray sum equals K (with negatives!)</h3>
  <p>If <code>P[j] − P[i] = k</code>, the subarray between them sums to k. So as we sweep, count how many earlier prefixes equal <code>P[j] − k</code> — a hash map lookup.</p>
  ${codeBlock(`def subarray_sum(nums, k):
    count, run = 0, 0
    seen = {0: 1}                 # prefix sum -> how many times
    for x in nums:
        run += x
        count += seen.get(run - k, 0)
        seen[run] = seen.get(run, 0) + 1
    return count`, 'python')}
  ${cards([['2D prefix sums', 'Sum of any sub-rectangle in O(1) with inclusion–exclusion.', '🔲'], ['Difference array', 'Add v to a range [l, r] in O(1): d[l] += v, d[r+1] −= v, then prefix-sum.', '📐'], ['Product except self', 'Prefix products × suffix products.', '✖️'], ['Fenwick / segment tree', 'Prefix sums that also support updates in O(log n).', '🌲']])}`,
  mount(root) {
    let a, P, sel = [];
    const viz = $('#ps-viz', root);
    const build = () => { a = parseNums($('#ps-a', root).value).slice(0, 12); P = [0]; a.forEach((x) => P.push(P[P.length - 1] + x)); sel = []; draw(); };
    const draw = () => {
      const [l, r] = sel.length === 2 ? [Math.min(...sel), Math.max(...sel)] : [sel[0], sel[0]];
      const cls = {}; if (sel.length) for (let i = l; i <= r; i++) cls[i] = 'active';
      const pc = {}; if (sel.length === 2) { pc[r + 1] = 'done'; pc[l] = 'swap'; }
      viz.innerHTML = `<div id="ps-click">${arrHTML(a, { cls, label: 'array a (click start & end)' })}</div>${arrHTML(P, { cls: pc, label: 'prefix P  (P[i] = sum of first i)' })}
        <div class="viz-msg">${sel.length === 2 ? `sum(a[${l}..${r}]) = P[${r + 1}] − P[${l}] = ${P[r + 1]} − ${P[l]} = <b style="font-size:1.2em">${P[r + 1] - P[l]}</b> — O(1)!` : sel.length ? 'Now click the end cell' : 'Click a start cell'}</div>`;
    };
    viz.addEventListener('click', (e) => { const c = e.target.closest('#ps-click .cw'); if (!c) return; const i = [...c.parentElement.children].indexOf(c); sel = sel.length >= 2 ? [i] : [...sel, i]; draw(); });
    $('#ps-build', root).addEventListener('click', build); build();
  },
  quiz: [{ q: 'With P = prefix array (P[0]=0), the sum of a[2..5] is…', o: ['P[5] − P[2]', 'P[6] − P[2]', 'P[6] − P[1]', 'P[5] − P[1]'], a: 1 }],
};

// ============================================================ Kadane
function kadaneFrames(a) {
  const F = []; let cur = 0, best = -Infinity, s = 0, bs = 0, be = 0;
  for (let i = 0; i < a.length; i++) {
    if (cur + a[i] < a[i]) { cur = a[i]; s = i; F.push({ a, win: [s, i], cls: { [i]: 'active' }, cur, best, msg: `Previous run hurts (sum < 0) → <b>start fresh</b> at ${a[i]}`, line: 3 }); }
    else { cur += a[i]; F.push({ a, win: [s, i], cls: { [i]: 'active' }, cur, best, msg: `Extend the run: cur = ${cur}`, line: 3 }); }
    if (cur > best) { best = cur; bs = s; be = i; F.push({ a, win: [s, i], cls: { [i]: 'done' }, cur, best, msg: `New best = <b>${best}</b>`, line: 4 }); }
  }
  F.push({ a, win: [bs, be], cls: Object.fromEntries([...Array(be - bs + 1)].map((_, j) => [bs + j, 'found'])), cur, best, msg: `Maximum subarray sum = <b>${best}</b> (indices ${bs}..${be})` });
  return F;
}
const kadane = {
  id: 'kadane', section: 'algo', group: 'Array Techniques', title: "Kadane's Algorithm", icon: '🏔️', level: 'Intermediate',
  tags: ['maximum subarray', 'dynamic programming', 'greedy'],
  summary: 'Maximum subarray sum in one pass: extend the run or start fresh.',
  tldr: 'At each element ask: “Is it better to <b>extend</b> the best subarray ending at the previous element, or <b>start fresh</b> here?” <code>cur = max(x, cur + x)</code>. A tiny DP that runs in O(n), O(1) space.',
  html: `<div class="row"><input id="kd-a" value="-2 1 -3 4 -1 2 1 -5 4" style="width:260px;font-family:var(--mono)"><button class="btn" id="kd-go">Run</button></div><div id="kd-p"></div>
  ${callout('Variants: maximum <b>product</b> subarray (track both max and min, since a negative flips them), maximum <b>circular</b> subarray (total − minimum subarray), and best time to buy/sell stock (Kadane on price differences).', 'tip')}`,
  mount(root) {
    const p = new Player($('#kd-p', root), { code: `cur, best = 0, -inf\nfor x in a:\n    cur = max(x, cur + x)\n    best = max(best, cur)\nreturn best`, render: (s, f) => { s.innerHTML = arrHTML(f.a, { cls: f.cls, win: f.win }) + `<div class="stat-row"><div class="stat"><b>${f.cur}</b><span>cur run</span></div><div class="stat"><b style="color:var(--good)">${f.best === -Infinity ? '−∞' : f.best}</b><span>best</span></div></div>`; }, height: 180 });
    const go = () => p.load(kadaneFrames(parseNums($('#kd-a', root).value).slice(0, 14)));
    $('#kd-go', root).addEventListener('click', go); go();
  },
  quiz: [{ q: 'Kadane\'s algorithm runs in…', o: ['O(n²)', 'O(n log n)', 'O(n)', 'O(2ⁿ)'], a: 2 }],
};

export default [sorting, binarySearch, twoPointers, slidingWindow, prefixSum, kadane];
