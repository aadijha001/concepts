import { $, $$, el, Player, tabs, codeBlock, callout, cards, table, layoutNary, graphSVG, stackHTML, loop, clamp, esc, onCleanup } from '../core.js';

// ------------------------------------------------------------ Big-O
const bigO = {
  id: 'big-o', section: 'basics', group: 'Thinking about cost', title: 'Big-O & Complexity', icon: '📈', level: 'Beginner',
  tags: ['time', 'space', 'asymptotic', 'analysis'],
  summary: 'How runtime and memory grow as input grows — and why n² hurts.',
  tldr: 'Big-O describes how the work an algorithm does <b>grows</b> as the input size <i>n</i> grows, ignoring constants. It lets you compare approaches before writing a single line of code.',
  html: `
  <h3>Watch the curves race</h3>
  <p>Drag the slider to grow <code>n</code>. Notice how quickly <span class="cx r">O(2ⁿ)</span> and <span class="cx r">O(n!)</span> explode while <span class="cx g">O(log n)</span> barely moves. Click legend items to hide curves.</p>
  <div class="panel">
    <div class="row"><label>n = <b id="bo-n" class="mono">10</b></label><input id="bo-slider" type="range" min="1" max="40" value="10" style="flex:1"><label><input type="checkbox" id="bo-log"> log scale</label></div>
    <canvas class="plot" id="bo-canvas"></canvas>
    <div class="legend" id="bo-legend"></div>
    <div id="bo-table"></div>
  </div>
  <h3>The common classes</h3>
  ${table(['Class', 'Name', 'Typical example', 'n = 1,000,000'], [
    ['<span class="cx g">O(1)</span>', 'Constant', 'Array index, hash map lookup', '1 op'],
    ['<span class="cx g">O(log n)</span>', 'Logarithmic', 'Binary search, balanced BST', '~20 ops'],
    ['<span class="cx g">O(n)</span>', 'Linear', 'Single loop, linear scan', '1M ops'],
    ['<span class="cx y">O(n log n)</span>', 'Linearithmic', 'Merge sort, heap sort', '~20M ops'],
    ['<span class="cx r">O(n²)</span>', 'Quadratic', 'Nested loops, bubble sort', '10¹² ops 😬'],
    ['<span class="cx r">O(2ⁿ)</span>', 'Exponential', 'All subsets, naive Fibonacci', 'heat death of universe'],
    ['<span class="cx r">O(n!)</span>', 'Factorial', 'All permutations (brute-force TSP)', 'don\'t'],
  ])}
  <h3>Rules of thumb</h3>
  ${cards([
    ['Drop constants', 'O(2n) → O(n). We care about growth, not exact counts.', '✂️'],
    ['Drop smaller terms', 'O(n² + n) → O(n²). The biggest term dominates for large n.', '🏔️'],
    ['Loops multiply', 'A loop inside a loop over n → O(n·n) = O(n²).', '🔁'],
    ['Sequential steps add', 'Loop then another loop → O(n + n) = O(n).', '➕'],
    ['Halving → log', 'Cut the problem in half each step → O(log n).', '✂️'],
    ['Recursion: branches^depth', 'Two recursive calls, depth n → O(2ⁿ). Memoize to fix!', '🌳'],
  ])}
  ${callout('<b>Interview yardstick:</b> a modern machine does roughly 10⁸ simple operations per second. With n = 10⁵ an O(n²) solution (10¹⁰) is too slow, but O(n log n) (~1.7·10⁶) is instant.', 'tip')}
  <h3>Best, average, worst & amortized</h3>
  <p><b>Worst case</b> (Big-O) is the guarantee. <b>Average</b> is what you usually see (quick sort is O(n log n) on average, O(n²) worst). <b>Amortized</b> spreads rare expensive operations over many cheap ones — a dynamic array's push is O(1) amortized even though resizing costs O(n) occasionally.</p>
  <p><b>Space complexity</b> uses the same notation for memory: extra arrays, hash maps and the recursion call stack all count.</p>`,
  mount(root) {
    const fns = [
      ['O(1)', '#34d399', () => 1], ['O(log n)', '#22d3ee', (n) => Math.log2(Math.max(n, 1))], ['O(n)', '#60a5fa', (n) => n],
      ['O(n log n)', '#a78bfa', (n) => n * Math.log2(Math.max(n, 1))], ['O(n²)', '#fbbf24', (n) => n * n],
      ['O(2ⁿ)', '#fb7185', (n) => 2 ** n], ['O(n!)', '#f472b6', (n) => { let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; }],
    ];
    const hidden = new Set();
    const cv = $('#bo-canvas', root), sl = $('#bo-slider', root), lg = $('#bo-log', root);
    $('#bo-legend', root).innerHTML = fns.map(([n, c], i) => `<span data-i="${i}"><i style="background:${c}"></i>${n}</span>`).join('');
    $('#bo-legend', root).addEventListener('click', (e) => { const s = e.target.closest('span'); if (!s) return; const i = +s.dataset.i; hidden.has(i) ? hidden.delete(i) : hidden.add(i); s.classList.toggle('off'); draw(); });
    const fmt = (x) => x >= 1e15 ? x.toExponential(1) : x >= 1e6 ? (x / 1e6).toFixed(1) + 'M' : x >= 1e3 ? (x / 1e3).toFixed(1) + 'k' : x.toFixed(x < 10 ? 1 : 0);
    function draw() {
      const N = +sl.value, log = lg.checked; $('#bo-n', root).textContent = N;
      const dpr = devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr);
      const P = { l: 46, r: 14, t: 14, b: 28 };
      const ymax = log ? Math.log10(Math.max(10, fns[6][2](N))) : Math.max(N * N, 10);
      const css = getComputedStyle(document.documentElement);
      g.strokeStyle = css.getPropertyValue('--border'); g.fillStyle = css.getPropertyValue('--muted'); g.font = '11px Inter'; g.lineWidth = 1;
      for (let i = 0; i <= 4; i++) {
        const y = P.t + (H - P.t - P.b) * (1 - i / 4); g.beginPath(); g.moveTo(P.l, y); g.lineTo(W - P.r, y); g.stroke();
        g.fillText(log ? '1e' + (ymax * i / 4).toFixed(0) : fmt(ymax * i / 4), 4, y + 4);
      }
      g.fillText('n →', W - 34, H - 8);
      fns.forEach(([name, c, f], i) => {
        if (hidden.has(i)) return;
        g.strokeStyle = c; g.lineWidth = 2.5; g.beginPath();
        for (let k = 0; k <= 200; k++) {
          const n = 1 + (N - 1) * k / 200; let v = f(n); v = log ? Math.log10(Math.max(v, 1)) : v;
          const x = P.l + (W - P.l - P.r) * k / 200, y = P.t + (H - P.t - P.b) * (1 - Math.min(v / ymax, 1.05));
          k ? g.lineTo(x, y) : g.moveTo(x, y);
          if (v / ymax > 1.05) break;
        }
        g.stroke();
      });
      $('#bo-table', root).innerHTML = `<div class="stat-row" style="margin-top:12px">${fns.map(([n, c, f]) => `<div class="stat"><b style="color:${c}">${fmt(f(N))}</b><span>${n}</span></div>`).join('')}</div>`;
    }
    sl.addEventListener('input', draw); lg.addEventListener('change', draw);
    requestAnimationFrame(draw);
    const ro = new ResizeObserver(() => cv.isConnected ? draw() : ro.disconnect()); ro.observe(cv); onCleanup(() => ro.disconnect());
  },
  quiz: [
    { q: 'What is the time complexity of this code?', code: 'for i in range(n):\n    for j in range(i, n):\n        print(i, j)', o: ['O(n)', 'O(n log n)', 'O(n²)', 'O(2ⁿ)'], a: 2, e: 'The inner loop runs n + (n-1) + … + 1 = n(n+1)/2 times → O(n²).' },
    { q: 'And this one?', code: 'i = n\nwhile i > 1:\n    i = i // 2', o: ['O(1)', 'O(log n)', 'O(n)', 'O(√n)'], a: 1, e: 'i halves every iteration, so it takes log₂(n) steps.' },
    { q: 'n = 10⁵. Which complexity will comfortably run in ~1 second?', o: ['O(n²)', 'O(2ⁿ)', 'O(n log n)', 'O(n³)'], a: 2, e: 'n log n ≈ 1.7 million operations. n² = 10¹⁰ is far too slow.' },
    { q: 'Simplify O(3n² + 100n + 7)', o: ['O(3n²)', 'O(n²)', 'O(n² + n)', 'O(100n)'], a: 1, e: 'Drop constants and lower-order terms.' },
  ],
};

// ------------------------------------------------------------ OOP
const oop = {
  id: 'oop', section: 'basics', group: 'Programming paradigms', title: 'OOP: The Four Pillars', icon: '🧩', level: 'Beginner',
  tags: ['encapsulation', 'abstraction', 'inheritance', 'polymorphism', 'classes'],
  summary: 'Classes, objects, and the four pillars — each with a hands-on demo.',
  tldr: 'Object-Oriented Programming bundles <b>data</b> and the <b>behaviour</b> that works on it into objects. The four pillars — encapsulation, abstraction, inheritance and polymorphism — are tools for managing complexity.',
  html: `
  <h3>Class vs object</h3>
  <p>A <b>class</b> is a blueprint (the cookie cutter). An <b>object</b> is an instance built from it (the cookie). <code>Dog</code> is a class; <code>rex = Dog("Rex")</code> is an object with its own state.</p>
  <h3>Play with each pillar</h3>
  <div id="oop-tabs"></div>
  <h3>Composition vs inheritance</h3>
  <p>Inheritance says “<b>is-a</b>” (a Dog <i>is an</i> Animal). Composition says “<b>has-a</b>” (a Car <i>has an</i> Engine). Deep inheritance trees become rigid — change a parent and every child may break. Modern advice: <b>favour composition over inheritance</b>; inherit only when the is-a relationship is genuinely stable.</p>
  ${codeBlock(`# Inheritance: tightly coupled
class ElectricCar(Car): ...

# Composition: swap parts at runtime
class Car:
    def __init__(self, engine):
        self.engine = engine          # has-a
    def start(self):
        return self.engine.start()

tesla = Car(ElectricEngine())
mustang = Car(PetrolEngine())`, 'python')}
  ${cards([
    ['Overloading', 'Same method name, different parameters — resolved at compile time (static polymorphism).', '🔀'],
    ['Overriding', 'Subclass redefines a parent method — resolved at runtime (dynamic dispatch).', '🎭'],
    ['Interface', 'A pure contract: “anything that can fly() ”. No state, just method signatures.', '📜'],
    ['Abstract class', 'Partial blueprint: some methods implemented, some left abstract for children.', '🧱'],
  ])}`,
  mount(root) {
    tabs($('#oop-tabs', root), [
      { label: '🔒 Encapsulation', mount: (h) => {
        let bal = 100; const log = [];
        h.innerHTML = `<p>Hide internal state; expose only safe operations. The balance is <b>private</b> — the only way to change it is through methods that enforce rules.</p>
        <div class="split"><div class="viz-box"><div style="font-size:2.4rem">🏦</div><div class="stat"><b id="en-bal">$100</b><span>private balance 🔒</span></div>
          <div class="row center"><button class="btn good" data-x="dep">deposit(50)</button><button class="btn" data-x="wd">withdraw(80)</button><button class="btn bad" data-x="hack">account.balance = -9999</button></div></div>
          <div><div class="log" id="en-log" style="height:200px"></div></div></div>
        ${codeBlock(`class BankAccount:
    def __init__(self):
        self.__balance = 100        # private (name-mangled)

    def deposit(self, amt):
        if amt <= 0: raise ValueError("positive only")
        self.__balance += amt

    def withdraw(self, amt):
        if amt > self.__balance: raise ValueError("insufficient funds")
        self.__balance -= amt`, 'python')}`;
        const out = (m, c) => { log.unshift(`<div class="${c}">${m}</div>`); $('#en-log', h).innerHTML = log.join(''); $('#en-bal', h).textContent = '$' + bal; };
        h.addEventListener('click', (e) => {
          const x = e.target.dataset.x;
          if (x === 'dep') { bal += 50; out('✔ deposit(50) → balance validated & updated', 'ok'); }
          if (x === 'wd') { if (bal >= 80) { bal -= 80; out('✔ withdraw(80) → ok', 'ok'); } else out('✘ withdraw(80) → ValueError: insufficient funds (rule enforced!)', 'err'); }
          if (x === 'hack') out('✘ AttributeError: balance is private. Encapsulation protected the invariant “balance ≥ 0”.', 'err');
        });
        out('Account created with $100', 'info');
      } },
      { label: '🎛️ Abstraction', mount: (h) => {
        h.innerHTML = `<p>Expose <b>what</b> something does, hide <b>how</b>. You press <code>car.start()</code>; you don't orchestrate fuel injection.</p>
        <div class="viz-box"><div class="row center"><button class="btn primary" id="ab-start">🔑 car.start()</button><label><input type="checkbox" id="ab-show"> peek under the hood</label></div>
        <div id="ab-steps" class="log" style="max-width:520px"></div></div>`;
        const steps = ['checkBattery()', 'engageStarterMotor()', 'primeFuelPump()', 'injectFuel(cylinders=4)', 'fireSparkPlugs()', 'monitorRPM()', '🚗 Engine running!'];
        $('#ab-start', h).addEventListener('click', async () => {
          const box = $('#ab-steps', h); box.innerHTML = '';
          const show = $('#ab-show', h).checked;
          for (const [i, s] of steps.entries()) {
            if (!show && i < steps.length - 1) continue;
            box.insertAdjacentHTML('beforeend', `<div class="${i === steps.length - 1 ? 'ok' : 'info'}">${i === steps.length - 1 ? s : '  → private ' + s}</div>`);
            await new Promise((r) => setTimeout(r, 260));
          }
          if (!show) box.insertAdjacentHTML('beforeend', '<div class="muted">(6 private steps happened — tick “peek” to see them)</div>');
        });
      } },
      { label: '🧬 Inheritance', mount: (h) => {
        const cls = {
          Animal: { p: null, own: ['name', 'eat()', 'sleep()', 'speak()'] },
          Dog: { p: 'Animal', own: ['speak() → "Woof"', 'fetch()'] },
          Cat: { p: 'Animal', own: ['speak() → "Meow"', 'purr()'] },
          Bird: { p: 'Animal', own: ['fly()', 'speak() → "Tweet"'] },
          Parrot: { p: 'Bird', own: ['mimic()', 'speak() → "Polly!"'] },
        };
        const pos = { Animal: [300, 40], Dog: [110, 140], Cat: [300, 140], Bird: [490, 140], Parrot: [490, 240] };
        const nodes = Object.keys(cls).map((k) => ({ id: k, label: k, x: pos[k][0], y: pos[k][1] }));
        const edges = Object.entries(cls).filter(([, v]) => v.p).map(([k, v]) => ({ u: k, v: v.p }));
        h.innerHTML = `<p>Click a class. Child classes <b>reuse</b> everything from their parents and can <b>override</b> it. Overridden methods are shown in amber.</p>
        <div class="split"><div class="viz-box" id="in-g"></div><div class="panel" id="in-info" style="margin:0"><div class="muted">Pick a class →</div></div></div>`;
        const draw = (sel) => {
          const chain = []; let c = sel; while (c) { chain.push(c); c = cls[c].p; }
          const nodeCls = {}; nodes.forEach((n) => (nodeCls[n.id] = 'click ' + (n.id === sel ? 'active' : chain.includes(n.id) ? 'visited' : '')));
          const edgeCls = {}; for (let i = 0; i < chain.length - 1; i++) edgeCls[`${chain[i]}-${chain[i + 1]}`] = 'done';
          $('#in-g', h).innerHTML = graphSVG({ nodes: nodes.map((n) => ({ ...n, label: n.id })), edges, directed: true, nodeCls, edgeCls, w: 600, h: 290, r: 34 });
          if (!sel) return;
          const seen = new Set(); let rows = '';
          for (const k of chain) for (const m of cls[k].own) {
            const key = m.split(' ')[0];
            const over = seen.has(key); seen.add(key);
            rows += `<div style="${over ? 'opacity:.35;text-decoration:line-through' : ''}"><code>${m}</code> <span class="muted small">from ${k}</span></div>`;
          }
          $('#in-info', h).innerHTML = `<h4>class ${sel}${cls[sel].p ? `(${cls[sel].p})` : ''}</h4><div class="muted small">Method resolution order: ${chain.join(' → ')}</div><div style="margin-top:8px;display:grid;gap:4px">${rows}</div>`;
        };
        $('#in-g', h).addEventListener('click', (e) => { const g = e.target.closest('.node'); if (g) draw(g.dataset.id); });
        draw('Parrot');
      } },
      { label: '🎭 Polymorphism', mount: (h) => {
        const shapes = [];
        const defs = { Circle: { ic: '⚪', area: (s) => `π·r² = ${(Math.PI * s * s).toFixed(1)}` }, Square: { ic: '🟦', area: (s) => `s² = ${s * s}` }, Triangle: { ic: '🔺', area: (s) => `½·b·h = ${(0.5 * s * s).toFixed(1)}` } };
        h.innerHTML = `<p>One interface, many forms. The loop below calls <code>shape.area()</code> without knowing the concrete type — each object answers in its own way (<b>dynamic dispatch</b>).</p>
        <div class="row">${Object.keys(defs).map((k) => `<button class="btn" data-add="${k}">+ ${defs[k].ic} ${k}</button>`).join('')}<span class="spacer"></span><button class="btn primary" id="po-run">for s in shapes: s.area()</button></div>
        <div class="viz-box"><div id="po-shapes" class="row center" style="font-size:2rem;min-height:50px"></div><div class="log" id="po-log"></div></div>
        ${codeBlock(`class Shape:
    def area(self): raise NotImplementedError

class Circle(Shape):
    def area(self): return 3.14159 * self.r ** 2

class Square(Shape):
    def area(self): return self.s ** 2

for s in shapes:          # caller never checks the type!
    print(s.area())`, 'python')}`;
        const draw = () => { $('#po-shapes', h).innerHTML = shapes.map((s, i) => `<span data-i="${i}" title="${s.t}">${defs[s.t].ic}</span>`).join('') || '<span class="muted small">add some shapes</span>'; };
        h.addEventListener('click', async (e) => {
          const a = e.target.dataset.add; if (a) { shapes.push({ t: a, s: 2 + Math.floor(Math.random() * 5) }); draw(); }
          if (e.target.id === 'po-run') {
            const log = $('#po-log', h); log.innerHTML = '';
            for (const [i, s] of shapes.entries()) {
              $$('#po-shapes span', h).forEach((x) => (x.style.transform = +x.dataset.i === i ? 'scale(1.4)' : ''));
              log.insertAdjacentHTML('beforeend', `<div><span class="info">${s.t}.area()</span> → ${defs[s.t].area(s.s)}</div>`);
              await new Promise((r) => setTimeout(r, 450));
            }
            $$('#po-shapes span', h).forEach((x) => (x.style.transform = ''));
          }
        });
        shapes.push({ t: 'Circle', s: 3 }, { t: 'Square', s: 4 }, { t: 'Triangle', s: 5 }); draw();
      } },
    ]);
  },
  quiz: [
    { q: 'Making fields private and exposing validated setters is…', o: ['Abstraction', 'Encapsulation', 'Inheritance', 'Polymorphism'], a: 1, e: 'Encapsulation protects an object\'s invariants by controlling access to its state.' },
    { q: 'A `list` of `Shape` objects where each responds differently to `draw()` demonstrates…', o: ['Polymorphism', 'Encapsulation', 'Composition', 'Overloading'], a: 0 },
    { q: 'Car has an Engine. That relationship is best modelled with…', o: ['Inheritance', 'Composition', 'Multiple inheritance', 'An interface'], a: 1, e: '“has-a” → composition.' },
    { q: 'Method overriding is resolved…', o: ['At compile time', 'At runtime', 'By the linker', 'Never'], a: 1, e: 'Overriding uses dynamic dispatch at runtime. Overloading is resolved at compile time.' },
  ],
};

// ------------------------------------------------------------ Recursion
function factFrames(n) {
  const F = []; const st = [];
  for (let k = n; k >= 1; k--) {
    st.push({ t: `fact(${k})`, c: 'active' });
    F.push({ st: st.map((x, i) => ({ ...x, c: i === st.length - 1 ? 'active' : '' })), line: [1, 2], msg: `Call <b>fact(${k})</b> — push a new frame on the call stack.` });
    if (k > 1) F.push({ st: st.map((x, i) => ({ ...x, c: i === st.length - 1 ? 'active' : '' })), line: 4, msg: `${k} > 1, so we need <b>fact(${k - 1})</b> first. This frame waits…` });
  }
  F.push({ st: st.map((x, i) => ({ ...x, c: i === st.length - 1 ? 'done' : '' })), line: 3, msg: 'Base case reached: <b>fact(1) = 1</b>. Now the stack unwinds.' });
  let val = 1; st.pop();
  for (let k = 2; k <= n; k++) {
    val *= k; st[st.length - 1].t = `fact(${k}) = ${k}×${val / k}`;
    F.push({ st: st.map((x, i) => ({ ...x, c: i === st.length - 1 ? 'done' : '' })), line: 4, msg: `fact(${k}) receives ${val / k} and returns <b>${k} × ${val / k} = ${val}</b>. Pop!` });
    st.pop();
  }
  F.push({ st: [], line: [], msg: `🎉 Result: <b>${n}! = ${val}</b>. Max stack depth was ${n} → O(n) space.` });
  return F;
}
function fibFrames(n, memo) {
  let id = 0; const memoT = {};
  const build = (k) => {
    const node = { id: id++, k, kids: [] };
    if (memo && memoT[k] != null) { node.hit = true; node.v = memoT[k]; return node; }
    if (k >= 2) { node.kids.push(build(k - 1)); node.kids.push(build(k - 2)); node.v = node.kids[0].v + node.kids[1].v; }
    else node.v = k;
    if (memo) memoT[k] = node.v;
    return node;
  };
  const root = build(n);
  const lay = layoutNary(root, (x) => x.kids, { w: 680, h: 300, label: (x) => `f${x.k}` });
  const all = lay.nodes.map((x) => x.ref);
  const F = []; const state = {}; const badge = {};
  const snap = (msg) => F.push({ lay, st: { ...state }, badge: { ...badge }, msg, calls: Object.keys(state).length });
  (function run(x) {
    state[x.id] = 'active'; snap(x.hit ? `f(${x.k}) is already in the memo → return <b>${x.v}</b> instantly ⚡` : `Call <b>f(${x.k})</b>`);
    if (x.hit) { state[x.id] = 'path'; badge[x.id] = x.v; return; }
    for (const c of x.kids) { state[x.id] = 'frontier'; run(c); }
    state[x.id] = 'visited'; badge[x.id] = x.v;
    snap(x.kids.length ? `f(${x.k}) = f(${x.k - 1}) + f(${x.k - 2}) = <b>${x.v}</b>` : `Base case f(${x.k}) = <b>${x.v}</b>`);
  })(root);
  F.push({ lay, st: { ...state }, badge: { ...badge }, msg: `Done: f(${n}) = <b>${root.v}</b> using <b>${all.length}</b> calls${memo ? ' (memoized — O(n))' : ' (no memo — O(2ⁿ))'}.`, calls: all.length });
  return F;
}
const recursion = {
  id: 'recursion', section: 'basics', group: 'Thinking about cost', title: 'Recursion & the Call Stack', icon: '🪆', level: 'Beginner',
  tags: ['call stack', 'base case', 'memoization', 'recursion tree'],
  summary: 'Functions that call themselves — visualised frame by frame.',
  tldr: 'A recursive function solves a problem by calling itself on a <b>smaller</b> version of the same problem, until it hits a <b>base case</b> it can answer directly. Every pending call waits on the <b>call stack</b>.',
  html: `
  <h3>The recipe</h3>
  ${cards([['1. Base case', 'The smallest input you can answer immediately. Without it → infinite recursion → stack overflow.', '🛑'], ['2. Recursive case', 'Reduce the problem and trust the recursive call (the “leap of faith”).', '🪂'], ['3. Combine', 'Use the sub-result to build the answer for the current input.', '🧩']])}
  <div id="rec-tabs"></div>
  ${callout('<b>Recursion → Dynamic programming:</b> when the recursion tree has <i>overlapping subproblems</i> (the same call made many times), caching results — memoization — turns exponential time into polynomial. That is exactly what DP is. Toggle memo above and count the calls!', 'tip')}
  <h3>Recursion patterns you\'ll meet everywhere</h3>
  ${cards([['Linear', 'factorial, sum of list, linked-list traversal', '➡️'], ['Tree / divide & conquer', 'merge sort, quick sort, tree traversals', '🌳'], ['Backtracking', 'subsets, permutations, N-Queens, sudoku', '↩️'], ['Mutual', 'isEven calls isOdd calls isEven…', '🔄'], ['Tail recursion', 'the recursive call is the very last action; some languages optimise it into a loop', '🐍']])}`,
  mount(root) {
    tabs($('#rec-tabs', root), [
      { label: '📚 Call stack — factorial', mount: (h) => {
        h.innerHTML = `<div class="row"><label>n = <input type="number" id="fn" value="5" min="1" max="8"></label><button class="btn" id="fgo">Run</button></div><div id="fp"></div>`;
        const p = new Player($('#fp', h), { code: `def fact(n):\n    if n <= 1:\n        return 1\n    return n * fact(n - 1)`, render: (s, f) => { s.innerHTML = stackHTML(f.st.map((x) => x.t), { cls: Object.fromEntries(f.st.map((x, i) => [i, x.c])), label: 'call stack', empty: 'empty' }); }, height: 300 });
        const go = () => p.load(factFrames(clamp(+$('#fn', h).value || 5, 1, 8)));
        $('#fgo', h).addEventListener('click', go); go();
      } },
      { label: '🌳 Recursion tree — fibonacci', mount: (h) => {
        h.innerHTML = `<div class="row"><label>n = <input type="number" id="bn" value="5" min="1" max="7"></label><label><input type="checkbox" id="bm"> memoize</label><button class="btn" id="bgo">Run</button><span class="spacer"></span><span class="badge-pill" id="bcalls"></span></div><div id="bp"></div>`;
        const p = new Player($('#bp', h), {
          code: `def fib(n, memo={}):\n    if n < 2: return n\n    if n in memo: return memo[n]\n    memo[n] = fib(n-1) + fib(n-2)\n    return memo[n]`,
          render: (s, f) => {
            const nodeCls = {}; const edgeCls = {};
            f.lay.nodes.forEach((n) => (nodeCls[n.id] = f.st[n.id] || 'hidden'));
            f.lay.edges.forEach((e) => { if (!f.st[e.v]) edgeCls[`${e.u}-${e.v}`] = 'hidden'; });
            s.innerHTML = graphSVG({ nodes: f.lay.nodes, edges: f.lay.edges, nodeCls, edgeCls, badges: f.badge, w: 680, h: 320, r: 15 });
            $('#bcalls', h).textContent = `calls so far: ${f.calls}`;
          }, height: 340,
        });
        const go = () => p.load(fibFrames(clamp(+$('#bn', h).value || 5, 1, 7), $('#bm', h).checked));
        $('#bgo', h).addEventListener('click', go); $('#bm', h).addEventListener('change', go); go();
      } },
    ]);
  },
  code: `def fact(n):
    if n <= 1:          # base case
        return 1
    return n * fact(n - 1)   # recursive case

from functools import lru_cache
@lru_cache(None)              # memoization in one line
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)`,
  quiz: [
    { q: 'What happens if a recursive function has no reachable base case?', o: ['It returns None', 'Stack overflow / RecursionError', 'It becomes iterative', 'Compile error'], a: 1 },
    { q: 'Naive recursive fib(n) runs in…', o: ['O(n)', 'O(n log n)', 'O(2ⁿ)', 'O(n²)'], a: 2, e: 'Each call branches twice → roughly 2ⁿ calls. With memoization it becomes O(n).' },
    { q: 'Space complexity of recursive factorial(n)?', o: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], a: 2, e: 'n frames are on the call stack at the deepest point.' },
  ],
};

// ------------------------------------------------------------ Stack vs heap memory
const memProg = [
  { line: 1, msg: 'Program starts. <b>main()</b> gets a frame on the stack.', stack: [], heap: [] },
  { line: 2, msg: '<code>a = 5</code> — primitives live directly in the stack frame.', stack: [['a', '5']], heap: [] },
  { line: 3, msg: '<code>b = a</code> copies the <b>value</b>. a and b are independent.', stack: [['a', '5'], ['b', '5']], heap: [] },
  { line: 4, msg: '<code>p = Point(1, 2)</code> — the object goes on the <b>heap</b>; p holds a <b>reference</b> (address).', stack: [['a', '5'], ['b', '5'], ['p', '→ #A']], heap: [['#A', 'Point{x:1, y:2}']] },
  { line: 5, msg: '<code>q = p</code> copies the <b>reference</b>, not the object. Both point to #A!', stack: [['a', '5'], ['b', '5'], ['p', '→ #A'], ['q', '→ #A']], heap: [['#A', 'Point{x:1, y:2}']], hot: '#A' },
  { line: 6, msg: '<code>q.x = 9</code> mutates the shared object — p sees the change too.', stack: [['a', '5'], ['b', '5'], ['p', '→ #A'], ['q', '→ #A']], heap: [['#A', 'Point{x:<b>9</b>, y:2}']], hot: '#A' },
  { line: 7, msg: '<code>b = 7</code> only changes b. a is still 5.', stack: [['a', '5'], ['b', '<b>7</b>'], ['p', '→ #A'], ['q', '→ #A']], heap: [['#A', 'Point{x:9, y:2}']] },
  { line: 8, msg: 'Prints <b>5 9</b>. When main returns its frame is popped; #A has no references left → the <b>garbage collector</b> frees it.', stack: [['a', '5'], ['b', '7'], ['p', '→ #A'], ['q', '→ #A']], heap: [['#A', 'Point{x:9, y:2}']] },
  { line: [], msg: 'Frame popped. Heap object unreachable → collected. ♻️', stack: [], heap: [] },
];
const memory = {
  id: 'memory', section: 'basics', group: 'How computers work', title: 'Memory: Stack vs Heap', icon: '🧠', level: 'Beginner',
  tags: ['references', 'value', 'garbage collection', 'pointers'],
  summary: 'Where your variables actually live — and why mutating a "copy" changes the original.',
  tldr: 'The <b>stack</b> holds function frames and small local values; it\'s fast and auto-cleaned when a function returns. The <b>heap</b> holds objects that outlive a single call; variables hold <b>references</b> to them.',
  html: `<h3>Step through a program</h3><div id="mem-p"></div>
  ${table(['', 'Stack', 'Heap'], [['Stores', 'call frames, locals, primitives, references', 'objects, arrays, anything dynamically allocated'], ['Allocation', 'push/pop — extremely fast', 'allocator / GC — slower'], ['Lifetime', 'until the function returns', 'until no references remain (GC) or free()'], ['Size', 'small (~1–8 MB) → stack overflow', 'large — limited by RAM'], ['Thread', 'one per thread', 'shared by all threads']])}
  ${callout('<b>Classic bug:</b> in Python, <code>grid = [[0]*3]*3</code> creates three references to the <i>same</i> inner list. Set <code>grid[0][0] = 1</code> and all three rows change! Use <code>[[0]*3 for _ in range(3)]</code>.', 'warn')}`,
  mount(root) {
    const p = new Player($('#mem-p', root), {
      code: `def main():\n    a = 5\n    b = a\n    p = Point(1, 2)\n    q = p\n    q.x = 9\n    b = 7\n    print(a, p.x)   # 5 9`,
      render: (s, f) => {
        s.innerHTML = `<div class="split" style="width:100%;align-items:start">
          <div><div class="arr-label">Stack — frame main()</div><div class="log" style="min-height:170px">${f.stack.map(([k, v]) => `<div style="display:flex;justify-content:space-between;padding:6px 4px;border-bottom:1px dashed var(--border)"><b>${k}</b><span class="${v.startsWith('→') ? 'info' : ''}">${v}</span></div>`).join('') || '<span class="muted">empty</span>'}</div></div>
          <div><div class="arr-label">Heap</div><div class="log" style="min-height:170px">${f.heap.map(([k, v]) => `<div class="${f.hot === k ? 'warn' : ''}" style="padding:10px;border:1.5px solid var(--border2);border-radius:10px;margin:4px"><span class="muted">${k}</span> ${v}</div>`).join('') || '<span class="muted">empty</span>'}</div></div></div>`;
      }, height: 230,
    });
    p.load(memProg);
  },
  quiz: [
    { q: 'a = [1,2]; b = a; b.append(3). What is a?', o: ['[1, 2]', '[1, 2, 3]', 'Error', '[3]'], a: 1, e: 'b references the same list object as a.' },
    { q: 'Deep recursion most commonly overflows the…', o: ['Heap', 'Stack', 'Disk', 'CPU cache'], a: 1 },
  ],
};

// ------------------------------------------------------------ Bits
const bits = {
  id: 'bits', section: 'basics', group: 'How computers work', title: 'Bit Manipulation', icon: '💡', level: 'Intermediate',
  tags: ['binary', 'xor', 'masks', 'shifts'],
  summary: 'Flip bits, combine them with AND/OR/XOR, and learn the classic tricks.',
  tldr: 'Every integer is a row of bits. Bitwise operators work on all bits at once in a single CPU instruction — perfect for flags, sets, parity and some surprisingly elegant interview tricks.',
  html: `<h3>Bit playground — click bits to flip them</h3>
  <div class="panel"><div id="bit-ui"></div></div>
  <h3>Tricks worth memorising</h3>
  ${table(['Trick', 'Expression', 'Why it works'], [
    ['Is power of two?', '<code>n > 0 and n & (n-1) == 0</code>', 'Powers of two have exactly one set bit; n-1 flips it and all lower bits.'],
    ['Drop lowest set bit', '<code>n & (n-1)</code>', 'Used to count set bits in O(#bits) (Kernighan).'],
    ['Isolate lowest set bit', '<code>n & -n</code>', 'Two\'s complement magic — core of Fenwick trees.'],
    ['Check bit i', '<code>(n >> i) & 1</code>', 'Shift bit i to position 0, mask.'],
    ['Set / clear / toggle bit i', '<code>n | (1<<i)</code>, <code>n & ~(1<<i)</code>, <code>n ^ (1<<i)</code>', 'Masks select exactly one bit.'],
    ['Find the single number', '<code>reduce(xor, nums)</code>', 'x ^ x = 0 and x ^ 0 = x, so pairs cancel out.'],
    ['Multiply / divide by 2ᵏ', '<code>n << k</code>, <code>n >> k</code>', 'Shifting moves every bit one place value.'],
    ['Subsets of n items', '<code>for mask in range(1 << n)</code>', 'Each bit says “include item i?” — 2ⁿ masks.'],
  ])}`,
  mount(root) {
    let A = 0b10110100, B = 0b01100110, op = '&';
    const ops = { '&': (a, b) => a & b, '|': (a, b) => a | b, '^': (a, b) => a ^ b, '~A': (a) => ~a & 255, 'A<<1': (a) => (a << 1) & 255, 'A>>1': (a) => a >> 1, 'A&(A-1)': (a) => a & (a - 1), 'A&-A': (a) => a & -a & 255 };
    const row = (v, name, ro = false, res = false) => `<div class="row center"><b class="mono" style="width:70px;text-align:right">${name}</b><div class="bits">${[...Array(8)].map((_, i) => { const b = 7 - i; return `<div class="bit ${(v >> b) & 1 ? 'on' : ''} ${ro ? 'ro' : ''} ${res ? 'res' : ''}" data-n="${name}" data-b="${b}">${(v >> b) & 1}</div>`; }).join('')}</div><span class="mono" style="width:120px">= ${v}${v > 0 && (v & (v - 1)) === 0 ? ' <span class="badge-pill good">2ⁿ</span>' : ''}</span></div>`;
    const h = $('#bit-ui', root);
    const draw = () => {
      const unary = op.startsWith('A') || op === '~A';
      const r = ops[op](A, B);
      h.innerHTML = `${row(A, 'A')}${unary ? '' : row(B, 'B')}
        <div class="row center">${Object.keys(ops).map((k) => `<button class="btn small ${k === op ? 'on' : ''}" data-op="${k}">${k.length === 1 ? 'A ' + k + ' B' : k}</button>`).join('')}</div>
        <div style="border-top:2px solid var(--border2);margin:8px auto;max-width:520px"></div>${row(r, 'result', true, true)}
        <div class="row center muted small">popcount(A) = ${A.toString(2).split('').filter((x) => x === '1').length} · hex A = 0x${A.toString(16).toUpperCase()}</div>`;
    };
    h.addEventListener('click', (e) => {
      const b = e.target.closest('.bit'); if (b && !b.classList.contains('ro')) { const k = +b.dataset.b; if (b.dataset.n === 'A') A ^= 1 << k; else B ^= 1 << k; draw(); }
      if (e.target.dataset.op) { op = e.target.dataset.op; draw(); }
    });
    draw();
  },
  quiz: [
    { q: 'What is 6 ^ 6 ^ 9?', o: ['0', '6', '9', '15'], a: 2, e: 'x ^ x = 0, then 0 ^ 9 = 9.' },
    { q: '12 & 11 equals…', o: ['8', '12', '11', '0'], a: 0, e: '1100 & 1011 = 1000 = 8 (it dropped the lowest set bit of 12).' },
    { q: 'How many subsets does a 5-element set have?', o: ['10', '25', '32', '120'], a: 2, e: '2⁵ = 32, one per bitmask from 0 to 31.' },
  ],
};

export default [bigO, recursion, oop, memory, bits];
