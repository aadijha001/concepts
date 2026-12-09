import { $, $$, el, Player, tabs, codeBlock, callout, cards, table, arrHTML, graphSVG, gridHTML, stackHTML, parseNums, randArr, rand, clamp, esc, toast, every, onCleanup } from '../core.js';

// ------------------------------------------------------------ shared graph
const GN = { A: [70, 60], B: [210, 40], C: [350, 60], D: [500, 45], E: [120, 180], F: [270, 170], G: [420, 185], H: [560, 165], I: [190, 290], J: [380, 295] };
const GE = [['A', 'B', 4], ['A', 'E', 2], ['B', 'C', 5], ['B', 'F', 10], ['C', 'D', 3], ['C', 'G', 4], ['E', 'F', 3], ['E', 'I', 7], ['F', 'G', 2], ['F', 'J', 6], ['G', 'H', 6], ['D', 'H', 2], ['I', 'J', 1], ['G', 'J', 3]];
const nodesOf = () => Object.entries(GN).map(([id, [x, y]]) => ({ id, x, y }));
const adj = (weighted = false) => { const g = {}; Object.keys(GN).forEach((k) => (g[k] = [])); GE.forEach(([u, v, w]) => { g[u].push([v, w]); g[v].push([u, w]); }); Object.values(g).forEach((l) => l.sort()); return g; };

// ============================================================ BFS & DFS
function bfsFrames(s) {
  const g = adj(), F = [], seen = new Set([s]), q = [s], order = [], dist = { [s]: 0 }, ec = {}, par = {};
  const snap = (cur, msg, line) => F.push({ cur, q: [...q], order: [...order], seen: new Set(seen), dist: { ...dist }, ec: { ...ec }, msg, line });
  snap(null, `Put <b>${s}</b> in the queue and mark it seen.`, [1, 2]);
  while (q.length) {
    const u = q.shift(); order.push(u); snap(u, `Dequeue <b>${u}</b> (distance ${dist[u]})`, [3, 4]);
    for (const [v] of g[u]) {
      if (!seen.has(v)) { seen.add(v); q.push(v); dist[v] = dist[u] + 1; par[v] = u; ec[`${u}-${v}`] = 'done'; snap(u, `Neighbour <b>${v}</b> unseen → enqueue (distance ${dist[v]})`, [5, 6, 7]); }
    }
  }
  snap(null, `BFS done. Visit order: ${order.join(' → ')}. Green edges form the <b>shortest-path tree</b> (fewest edges).`);
  return F;
}
function dfsFrames(s) {
  const g = adj(), F = [], seen = new Set(), order = [], st = [], ec = {};
  const snap = (cur, msg, line) => F.push({ cur, st: [...st], order: [...order], seen: new Set(seen), ec: { ...ec }, msg, line });
  (function dfs(u, p) {
    seen.add(u); order.push(u); st.push(u); if (p) ec[`${p}-${u}`] = 'done';
    snap(u, `Visit <b>${u}</b> — go as deep as possible`, [1, 2]);
    for (const [v] of g[u]) if (!seen.has(v)) { snap(u, `${u} → unvisited neighbour <b>${v}</b>, recurse`, [3, 4, 5]); dfs(v, u); snap(u, `Back at <b>${u}</b> (backtracked)`, 5); }
    st.pop(); snap(st[st.length - 1] || null, `${u} has no unvisited neighbours → return`, 3);
  })(s, null);
  snap(null, `DFS done. Visit order: ${order.join(' → ')}`);
  return F;
}
const bfsDfs = {
  id: 'bfs-dfs', section: 'algo', group: 'Graph Algorithms', title: 'BFS & DFS', icon: '🌊', level: 'Beginner',
  tags: ['breadth-first', 'depth-first', 'graph traversal', 'queue', 'stack', 'shortest path'],
  summary: 'The two fundamental ways to explore a graph — side by side.',
  tldr: '<b>BFS</b> explores in rings — all neighbours first, using a <b>queue</b>. It finds shortest paths in unweighted graphs. <b>DFS</b> dives as deep as possible before backtracking, using a <b>stack</b> (or recursion). Both visit every vertex and edge once: <b>O(V + E)</b>.',
  html: `<div class="row"><label>start <select id="bd-s">${Object.keys(GN).map((k) => `<option>${k}</option>`).join('')}</select></label></div>
  <div id="bd-tabs"></div>
  ${table(['', 'BFS', 'DFS'], [['Data structure', 'Queue', 'Stack / recursion'], ['Explores', 'level by level', 'one branch to the end'], ['Shortest path (unweighted)', '✅ yes', '❌ no'], ['Memory', 'O(width)', 'O(depth)'], ['Great for', 'shortest path, nearest X, level order', 'cycle detection, topological sort, connected components, backtracking, mazes']])}
  ${cards([['Number of islands', 'Flood fill a grid with BFS/DFS.', '🏝️'], ['Rotting oranges', 'Multi-source BFS — all rotten oranges start in the queue.', '🍊'], ['Word ladder', 'BFS over words differing by one letter.', '🪜'], ['Detect cycle', 'DFS with colors: white/gray/black.', '♻️'], ['Bipartite check', 'BFS 2-coloring.', '🎨'], ['Clone graph', 'DFS + hash map of copies.', '🧬']])}`,
  mount(root) {
    const R = (s, f, kind) => {
      const nodeCls = {}; Object.keys(GN).forEach((k) => (nodeCls[k] = f.seen.has(k) ? (f.order.includes(k) ? 'visited' : 'frontier') : ''));
      if (f.cur) nodeCls[f.cur] = 'active';
      const badges = kind === 'bfs' ? f.dist : Object.fromEntries(f.order.map((k, i) => [k, '#' + (i + 1)]));
      s.innerHTML = graphSVG({ nodes: nodesOf(), edges: GE.map(([u, v]) => ({ u, v })), nodeCls, edgeCls: f.ec, badges, w: 620, h: 330, r: 19 }) +
        `<div class="flex-center">${kind === 'bfs' ? arrHTML(f.q, { label: 'queue (front → back)', idx: false, small: true }) : stackHTML(f.st, { label: 'recursion stack' })}${arrHTML(f.order, { label: 'visit order', idx: false, small: true, cls: Object.fromEntries(f.order.map((_, i) => [i, 'done'])) })}</div>`;
    };
    let cur;
    tabs($('#bd-tabs', root), [
      { label: '🌊 BFS', mount: (h) => { const p = new Player(h, { code: `q = deque([s]); seen = {s}\n\nwhile q:\n    u = q.popleft()\n    for v in graph[u]:\n        if v not in seen:\n            seen.add(v); q.append(v)`, render: (s, f) => R(s, f, 'bfs'), height: 420 }); cur = () => p.load(bfsFrames($('#bd-s', root).value)); cur(); } },
      { label: '🌲 DFS', mount: (h) => { const p = new Player(h, { code: `def dfs(u):\n    seen.add(u)\n    for v in graph[u]:\n        if v not in seen:\n            dfs(v)`, render: (s, f) => R(s, f, 'dfs'), height: 420 }); cur = () => p.load(dfsFrames($('#bd-s', root).value)); cur(); } },
    ]);
    $('#bd-s', root).addEventListener('change', () => cur());
  },
  quiz: [{ q: 'Shortest path in an UNWEIGHTED graph — use…', o: ['DFS', 'BFS', 'Kruskal', 'Topological sort'], a: 1 }, { q: 'Time complexity of BFS with an adjacency list?', o: ['O(V)', 'O(E)', 'O(V + E)', 'O(V²)'], a: 2 }],
};

// ============================================================ Pathfinding playground
const pathfinding = {
  id: 'pathfinding', section: 'algo', group: 'Graph Algorithms', title: 'Pathfinding Playground', icon: '🚀', level: 'Intermediate',
  tags: ['A*', 'Dijkstra', 'BFS', 'DFS', 'greedy best-first', 'heuristic', 'grid', 'maze'],
  summary: 'Draw walls, drop mountains, and race BFS, DFS, Dijkstra, A* and Greedy.',
  tldr: 'A grid is a graph: each cell connects to its 4 neighbours. <b>BFS</b> floods evenly, <b>DFS</b> wanders, <b>Dijkstra</b> respects costs, <b>Greedy best-first</b> rushes toward the goal, and <b>A*</b> combines both: <code>f = g (cost so far) + h (estimated cost to goal)</code>.',
  html: `<div class="panel">
    <div class="row"><select id="pf-alg"><option value="astar">A* (Manhattan)</option><option value="dijkstra">Dijkstra</option><option value="bfs">BFS</option><option value="dfs">DFS</option><option value="greedy">Greedy best-first</option></select>
    <button class="btn primary" id="pf-run">▶ Visualise</button><button class="btn" id="pf-maze">🧱 maze</button><button class="btn" id="pf-rand">🎲 random walls</button><button class="btn ghost" id="pf-clear">clear path</button><button class="btn ghost" id="pf-wipe">clear board</button>
    <span class="spacer"></span><label>draw <select id="pf-tool"><option value="wall">walls</option><option value="weight">⛰ mountains (cost 5)</option></select></label></div>
    <div id="pf-grid"></div>
    <div class="row"><span class="muted small">Drag on the grid to draw. Drag 🚀 or 🎯 to move them.</span><span class="spacer"></span><span class="badge-pill" id="pf-stats">—</span></div>
  </div>
  ${table(['Algorithm', 'Weighted?', 'Shortest path?', 'Explores'], [['BFS', '❌', '✅ (unweighted)', 'in all directions equally'], ['DFS', '❌', '❌', 'one deep branch at a time'], ['Dijkstra', '✅', '✅', 'cheapest-first, like a ripple'], ['Greedy best-first', '❌', '❌', 'whatever looks closest to the goal'], ['A*', '✅', '✅ (admissible h)', 'cheapest g + h — focused and optimal']])}
  ${callout('<b>A* heuristic must be admissible</b> (never overestimate) to guarantee the shortest path. On a 4-direction grid, Manhattan distance |dx| + |dy| is perfect. Games, robot navigation and Google Maps–style routing all build on A*.', 'tip')}`,
  mount(root) {
    const C = 33, Rw = 15; let start = [7, 4], end = [7, 28];
    const wall = new Set(), weight = new Set(); const key = (r, c) => r * C + c;
    const gridEl = $('#pf-grid', root);
    gridEl.className = 'pg-grid'; gridEl.style.gridTemplateColumns = `repeat(${C}, 1fr)`;
    gridEl.innerHTML = Array.from({ length: Rw * C }, (_, i) => `<div class="pg-cell" data-i="${i}"></div>`).join('');
    const cells = $$('.pg-cell', gridEl);
    const paint = () => cells.forEach((cel, i) => { const r = Math.floor(i / C), c = i % C; cel.className = 'pg-cell' + (wall.has(i) ? ' wall' : '') + (weight.has(i) ? ' weight' : '') + (r === start[0] && c === start[1] ? ' start' : '') + (r === end[0] && c === end[1] ? ' end' : ''); });
    let timers = [];
    const clearAnim = () => { timers.forEach(clearTimeout); timers = []; cells.forEach((c) => c.classList.remove('visited', 'path', 'frontier')); };
    onCleanup(() => timers.forEach(clearTimeout));
    // drawing
    let mode = null;
    const cellAt = (e) => { const t = document.elementFromPoint(e.clientX, e.clientY); return t?.closest?.('.pg-cell') && gridEl.contains(t) ? +t.closest('.pg-cell').dataset.i : null; };
    gridEl.addEventListener('pointerdown', (e) => {
      const i = cellAt(e); if (i == null) return; e.preventDefault(); clearAnim();
      const r = Math.floor(i / C), c = i % C;
      if (r === start[0] && c === start[1]) mode = 'start'; else if (r === end[0] && c === end[1]) mode = 'end';
      else { const tool = $('#pf-tool', root).value, set = tool === 'wall' ? wall : weight; mode = set.has(i) ? 'erase-' + tool : tool; apply(i); }
    });
    const apply = (i) => {
      const r = Math.floor(i / C), c = i % C; if ((r === start[0] && c === start[1]) || (r === end[0] && c === end[1])) return;
      if (mode === 'start') { if (!wall.has(i)) start = [r, c]; }
      else if (mode === 'end') { if (!wall.has(i)) end = [r, c]; }
      else if (mode === 'wall') { wall.add(i); weight.delete(i); } else if (mode === 'weight') { weight.add(i); wall.delete(i); }
      else if (mode === 'erase-wall') wall.delete(i); else if (mode === 'erase-weight') weight.delete(i);
      paint();
    };
    gridEl.addEventListener('pointermove', (e) => { if (!mode) return; const i = cellAt(e); if (i != null) apply(i); });
    window.addEventListener('pointerup', () => (mode = null));
    // algorithms
    function solve(alg) {
      const S = key(...start), T = key(...end), N = Rw * C;
      const h = (i) => Math.abs(Math.floor(i / C) - end[0]) + Math.abs((i % C) - end[1]);
      const nb = (i) => { const r = Math.floor(i / C), c = i % C, o = []; [[-1, 0], [0, 1], [1, 0], [0, -1]].forEach(([dr, dc]) => { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < Rw && cc >= 0 && cc < C && !wall.has(key(rr, cc))) o.push(key(rr, cc)); }); return o; };
      const cost = (i) => (weight.has(i) ? 5 : 1);
      const order = [], par = new Map(), done = new Set();
      if (alg === 'bfs' || alg === 'dfs') {
        const fr = [S]; const seen = new Set([S]);
        while (fr.length) { const u = alg === 'bfs' ? fr.shift() : fr.pop(); if (alg === 'dfs') { if (done.has(u)) continue; } done.add(u); order.push(u); if (u === T) break; for (const v of (alg === 'dfs' ? nb(u).reverse() : nb(u))) { if (alg === 'bfs') { if (!seen.has(v)) { seen.add(v); par.set(v, u); fr.push(v); } } else if (!done.has(v)) { par.set(v, u); fr.push(v); } } }
      } else {
        const g = new Map([[S, 0]]); const open = new Set([S]);
        const f = (i) => (alg === 'dijkstra' ? g.get(i) : alg === 'greedy' ? h(i) : g.get(i) + h(i));
        while (open.size) {
          let u = null; for (const x of open) if (u === null || f(x) < f(u) || (f(x) === f(u) && h(x) < h(u))) u = x;
          open.delete(u); if (done.has(u)) continue; done.add(u); order.push(u); if (u === T) break;
          for (const v of nb(u)) { if (done.has(v)) continue; const ng = g.get(u) + cost(v); if (!g.has(v) || ng < g.get(v)) { g.set(v, ng); par.set(v, u); open.add(v); } }
        }
      }
      const path = []; if (done.has(T)) { let x = T; while (x !== undefined && x !== S) { path.push(x); x = par.get(x); } path.push(S); path.reverse(); }
      return { order, path, cost: path.slice(1).reduce((a, i) => a + cost(i), 0) };
    }
    $('#pf-run', root).addEventListener('click', () => {
      clearAnim(); const alg = $('#pf-alg', root).value; const { order, path, cost } = solve(alg);
      const step = 12;
      order.forEach((i, k) => timers.push(setTimeout(() => cells[i].classList.add('visited'), k * step)));
      const t0 = order.length * step;
      path.forEach((i, k) => timers.push(setTimeout(() => cells[i].classList.add('path'), t0 + k * 30)));
      timers.push(setTimeout(() => { $('#pf-stats', root).innerHTML = path.length ? `visited ${order.length} cells · path length ${path.length - 1} · cost ${cost}` : `visited ${order.length} cells · <b style="color:var(--bad)">no path!</b>`; }, t0 + path.length * 30));
    });
    $('#pf-clear', root).addEventListener('click', clearAnim);
    $('#pf-wipe', root).addEventListener('click', () => { clearAnim(); wall.clear(); weight.clear(); paint(); });
    $('#pf-rand', root).addEventListener('click', () => { clearAnim(); wall.clear(); weight.clear(); for (let i = 0; i < Rw * C; i++) { const x = Math.random(); if (x < 0.27) wall.add(i); else if (x < 0.33) weight.add(i); } wall.delete(key(...start)); wall.delete(key(...end)); paint(); });
    $('#pf-maze', root).addEventListener('click', () => {
      clearAnim(); wall.clear(); weight.clear();
      for (let i = 0; i < Rw * C; i++) wall.add(i);
      const carve = (r, c) => { wall.delete(key(r, c)); for (const [dr, dc] of [[0, 2], [2, 0], [0, -2], [-2, 0]].sort(() => Math.random() - 0.5)) { const rr = r + dr, cc = c + dc; if (rr >= 0 && rr < Rw && cc >= 0 && cc < C && wall.has(key(rr, cc))) { wall.delete(key(r + dr / 2, c + dc / 2)); carve(rr, cc); } } };
      carve(1, 1); start = [1, 1]; end = [Rw - 2, C - 2]; wall.delete(key(...end));
      for (let i = 0; i < 25; i++) wall.delete(key(rand(1, Rw - 2), rand(1, C - 2)));
      paint();
    });
    for (let r = 2; r < 13; r++) wall.add(key(r, 16));
    paint();
  },
  quiz: [{ q: 'Which algorithm is guaranteed optimal AND usually explores the fewest cells?', o: ['DFS', 'BFS', 'A* with an admissible heuristic', 'Greedy best-first'], a: 2 }, { q: 'A* with h = 0 behaves exactly like…', o: ['DFS', 'Dijkstra', 'Greedy best-first', 'Bellman-Ford'], a: 1 }],
};

// ============================================================ Dijkstra on weighted graph
function dijkstraFrames(s) {
  const g = adj(), dist = {}, done = new Set(), par = {}, F = [];
  Object.keys(GN).forEach((k) => (dist[k] = Infinity)); dist[s] = 0;
  const pq = [[0, s]];
  const snap = (cur, msg, ec = {}, line) => F.push({ cur, dist: { ...dist }, done: new Set(done), pq: [...pq].sort((a, b) => a[0] - b[0]), par: { ...par }, ec, msg, line });
  snap(null, `dist[${s}] = 0, everything else ∞. Push (0, ${s}) into the min-heap.`, {}, [1, 2]);
  while (pq.length) {
    pq.sort((a, b) => a[0] - b[0]); const [d, u] = pq.shift();
    if (done.has(u)) { snap(u, `Pop (${d}, ${u}) — already finalised, skip (stale entry)`, {}, 5); continue; }
    done.add(u); snap(u, `Pop the cheapest: <b>${u}</b> with distance ${d}. It\'s now <b>final</b>.`, {}, [4, 5]);
    for (const [v, w] of g[u]) {
      if (done.has(v)) continue;
      const nd = d + w;
      if (nd < dist[v]) { dist[v] = nd; par[v] = u; pq.push([nd, v]); snap(u, `Relax ${u}→${v}: ${d} + ${w} = ${nd} < old → <b>update dist[${v}] = ${nd}</b>`, { [`${u}-${v}`]: 'active' }, [6, 7, 8, 9]); }
      else snap(u, `Relax ${u}→${v}: ${d} + ${w} = ${nd} ≥ ${dist[v]} → no improvement`, { [`${u}-${v}`]: 'cmp' }, [6, 7]);
    }
  }
  snap(null, 'All nodes finalised. Green edges = shortest-path tree from the source.', {});
  return F;
}
const dijkstra = {
  id: 'dijkstra', section: 'algo', group: 'Graph Algorithms', title: "Dijkstra's Shortest Path", icon: '🗺️', level: 'Intermediate',
  tags: ['shortest path', 'weighted graph', 'priority queue', 'relaxation', 'Bellman-Ford', 'Floyd-Warshall'],
  summary: 'Greedy shortest paths with a priority queue — watch the edges relax.',
  tldr: 'Dijkstra repeatedly picks the unvisited vertex with the <b>smallest known distance</b>, finalises it, and <b>relaxes</b> its edges (“can I reach a neighbour more cheaply through here?”). With a binary heap: <b>O((V + E) log V)</b>. Requires <b>non-negative</b> weights.',
  html: `<div class="row"><label>source <select id="dj-s">${Object.keys(GN).map((k) => `<option>${k}</option>`).join('')}</select></label></div><div id="dj-p"></div>
  <h3>The shortest-path family</h3>
  ${table(['Algorithm', 'Handles', 'Complexity', 'Use when'], [['BFS', 'unweighted', 'O(V + E)', 'all edges cost the same'], ['0-1 BFS', 'weights 0 or 1', 'O(V + E)', 'deque trick'], ['Dijkstra', 'non-negative weights', 'O((V+E) log V)', 'maps, networks (OSPF routing)'], ['Bellman-Ford', 'negative weights, detects negative cycles', 'O(V·E)', 'currency arbitrage, distance-vector routing'], ['Floyd-Warshall', 'all pairs', 'O(V³)', 'small dense graphs'], ['A*', 'non-negative + heuristic', 'often far less than Dijkstra', 'single target with a good estimate']])}
  ${callout('<b>Why no negative edges?</b> Dijkstra assumes once a node is popped its distance can\'t improve. A negative edge discovered later could make it cheaper — breaking that promise.', 'warn')}`,
  mount(root) {
    const p = new Player($('#dj-p', root), {
      code: `dist = {v: inf}; dist[s] = 0\npq = [(0, s)]\nwhile pq:\n    d, u = heappop(pq)\n    if u in done: continue\n    for v, w in graph[u]:\n        if d + w < dist[v]:\n            dist[v] = d + w\n            heappush(pq, (dist[v], v))`,
      render: (s, f) => {
        const nodeCls = {}; Object.keys(GN).forEach((k) => (nodeCls[k] = f.done.has(k) ? 'visited' : f.dist[k] < Infinity ? 'frontier' : ''));
        if (f.cur) nodeCls[f.cur] = 'active';
        const ec = {}; Object.entries(f.par).forEach(([v, u]) => (ec[`${u}-${v}`] = 'done')); Object.assign(ec, f.ec);
        const badges = Object.fromEntries(Object.entries(f.dist).map(([k, d]) => [k, d === Infinity ? '∞' : d]));
        s.innerHTML = graphSVG({ nodes: nodesOf(), edges: GE.map(([u, v, w]) => ({ u, v, w })), nodeCls, edgeCls: ec, badges, w: 620, h: 330, r: 19 }) + arrHTML(f.pq.map(([d, v]) => `${v}:${d}`), { label: 'priority queue (min first)', idx: false, small: true });
      }, height: 400,
    });
    const go = () => p.load(dijkstraFrames($('#dj-s', root).value));
    $('#dj-s', root).addEventListener('change', go); go();
  },
  quiz: [{ q: 'Dijkstra fails with…', o: ['Cycles', 'Negative edge weights', 'Disconnected graphs', 'Undirected graphs'], a: 1 }, { q: 'To detect a negative cycle, use…', o: ['Dijkstra', 'Prim', 'Bellman-Ford', 'Kahn'], a: 2 }],
};

// ============================================================ Topological sort
const DAG = { nodes: { 'Intro': [60, 80], 'Math': [60, 220], 'DS': [230, 80], 'Discrete': [230, 220], 'Algo': [400, 140], 'OS': [400, 40], 'ML': [570, 220], 'Systems': [570, 80] }, edges: [['Intro', 'DS'], ['Intro', 'OS'], ['Math', 'Discrete'], ['DS', 'Algo'], ['Discrete', 'Algo'], ['Math', 'ML'], ['Algo', 'ML'], ['OS', 'Systems'], ['Algo', 'Systems']] };
function topoFrames() {
  const indeg = {}, g = {}, F = [], order = [];
  Object.keys(DAG.nodes).forEach((k) => { indeg[k] = 0; g[k] = []; });
  DAG.edges.forEach(([u, v]) => { g[u].push(v); indeg[v]++; });
  const q = Object.keys(indeg).filter((k) => !indeg[k]);
  const snap = (cur, msg, ec = {}, line) => F.push({ cur, indeg: { ...indeg }, q: [...q], order: [...order], ec, msg, line });
  snap(null, `Compute in-degrees. Courses with <b>no prerequisites</b> (in-degree 0) go in the queue: ${q.join(', ')}`, {}, [1, 2]);
  while (q.length) {
    const u = q.shift(); order.push(u); snap(u, `Take <b>${u}</b> — add it to the order`, {}, [4, 5]);
    for (const v of g[u]) { indeg[v]--; snap(u, `Remove edge ${u}→${v}: in-degree of ${v} drops to ${indeg[v]}${indeg[v] === 0 ? ' → <b>ready!</b> enqueue' : ''}`, { [`${u}-${v}`]: 'bad' }, [6, 7, 8]); if (!indeg[v]) q.push(v); }
  }
  snap(null, order.length === Object.keys(indeg).length ? `✅ Valid study order: ${order.join(' → ')}` : '❌ Some nodes never reached in-degree 0 → there is a cycle!');
  return F;
}
const topo = {
  id: 'topo-sort', section: 'algo', group: 'Graph Algorithms', title: 'Topological Sort', icon: '📚', level: 'Intermediate',
  tags: ['DAG', 'Kahn', 'in-degree', 'dependencies', 'course schedule', 'build order'],
  summary: 'Order tasks so every dependency comes first (Kahn\'s algorithm).',
  tldr: 'A <b>topological order</b> of a directed acyclic graph (DAG) lists vertices so that every edge u→v has u before v. <b>Kahn\'s algorithm</b> repeatedly removes nodes with in-degree 0. If some nodes are never freed, the graph has a <b>cycle</b>.',
  html: `<div id="tp-p"></div>
  ${cards([['Course schedule', 'Can you finish all courses? (cycle check)', '🎓'], ['Build systems', 'Make, Bazel, webpack compile dependencies first.', '🛠️'], ['Package managers', 'npm / pip install order.', '📦'], ['Spreadsheets', 'Recalculate cells after their inputs.', '📊'], ['Task schedulers', 'Airflow DAGs, CI pipelines.', '⏱️']])}
  ${callout('DFS alternative: run DFS and push each node onto a list <b>after</b> visiting all its descendants (post-order); reverse that list.', 'tip')}`,
  mount(root) {
    const p = new Player($('#tp-p', root), {
      code: `indeg = count incoming edges\nq = [v for v in V if indeg[v] == 0]\norder = []\nwhile q:\n    u = q.pop(0); order.append(u)\n    for v in graph[u]:\n        indeg[v] -= 1\n        if indeg[v] == 0: q.append(v)`,
      render: (s, f) => {
        const nodes = Object.entries(DAG.nodes).map(([id, [x, y]]) => ({ id, x, y, label: id }));
        const nodeCls = {}; nodes.forEach((n) => (nodeCls[n.id] = f.order.includes(n.id) ? 'visited' : f.q.includes(n.id) ? 'frontier' : ''));
        if (f.cur) nodeCls[f.cur] = 'active';
        const ec = { ...f.ec }; DAG.edges.forEach(([u, v]) => { if (f.order.includes(u) && !ec[`${u}-${v}`]) ec[`${u}-${v}`] = 'dim'; });
        s.innerHTML = graphSVG({ nodes, edges: DAG.edges.map(([u, v]) => ({ u, v })), directed: true, nodeCls, edgeCls: ec, badges: f.indeg, w: 640, h: 270, r: 30 }) + `<div class="flex-center">${arrHTML(f.q, { label: 'queue', idx: false, small: true })}${arrHTML(f.order, { label: 'topological order', idx: false, small: true, cls: Object.fromEntries(f.order.map((_, i) => [i, 'done'])) })}</div>`;
      }, height: 360,
    });
    p.load(topoFrames());
  },
  quiz: [{ q: 'Topological sort exists if and only if the directed graph…', o: ['Is connected', 'Has no cycles', 'Is a tree', 'Is weighted'], a: 1 }],
};

// ============================================================ MST (Kruskal)
function kruskalFrames() {
  const E = [...GE].sort((a, b) => a[2] - b[2]), par = {}, F = [], ec = {}; let total = 0, used = 0;
  Object.keys(GN).forEach((k) => (par[k] = k));
  const find = (x) => (par[x] === x ? x : (par[x] = find(par[x])));
  const snap = (i, msg) => F.push({ i, ec: { ...ec }, total, E, msg });
  snap(-1, 'Sort all edges by weight. Then take each edge unless it would create a cycle (checked with union-find).');
  E.forEach(([u, v, w], i) => {
    const k = `${u}-${v}`; ec[k] = 'active'; snap(i, `Consider ${u}–${v} (weight ${w})`);
    if (find(u) !== find(v)) { par[find(u)] = find(v); ec[k] = 'done'; total += w; used++; snap(i, `✅ ${u} and ${v} were in different components → <b>add it</b>. Total = ${total}`); }
    else { ec[k] = 'bad'; snap(i, `❌ ${u} and ${v} already connected → would form a cycle, <b>skip</b>`); }
  });
  snap(E.length, `Minimum spanning tree: ${used} edges (V − 1), total weight <b>${total}</b>.`);
  return F;
}
const mst = {
  id: 'mst', section: 'algo', group: 'Graph Algorithms', title: 'Minimum Spanning Tree', icon: '🌲', level: 'Intermediate',
  tags: ['Kruskal', 'Prim', 'greedy', 'union-find', 'network design'],
  summary: 'Connect every vertex as cheaply as possible — Kruskal\'s greedy edge picking.',
  tldr: 'A <b>minimum spanning tree</b> connects all vertices with V − 1 edges and the least total weight. <b>Kruskal</b> sorts edges and greedily adds the cheapest one that doesn\'t form a cycle (union-find). <b>Prim</b> grows one tree from a start vertex using a heap. Both are O(E log V).',
  html: `<div id="ms-p"></div>
  ${table(['', 'Kruskal', 'Prim'], [['Strategy', 'global cheapest edge', 'cheapest edge leaving the current tree'], ['Data structure', 'sorted edges + union-find', 'priority queue'], ['Better for', 'sparse graphs, edge lists', 'dense graphs, adjacency lists']])}
  ${cards([['Network cabling', 'Connect offices with minimum cable.', '🔌'], ['Clustering', 'Remove the k−1 heaviest MST edges → k clusters.', '🧩'], ['Approximation', 'MST gives a 2-approximation for metric TSP.', '🧭']])}`,
  mount(root) {
    const p = new Player($('#ms-p', root), { render: (s, f) => {
      const nodeCls = {};
      s.innerHTML = graphSVG({ nodes: nodesOf(), edges: GE.map(([u, v, w]) => ({ u, v, w })), nodeCls, edgeCls: f.ec, w: 620, h: 330, r: 19 }) + arrHTML(f.E.map(([u, v, w]) => `${u}${v}:${w}`), { small: true, idx: false, label: `sorted edges · MST weight ${f.total}`, cls: Object.fromEntries(f.E.map(([u, v], i) => [i, i === f.i ? 'active' : f.ec[`${u}-${v}`] === 'done' ? 'done' : f.ec[`${u}-${v}`] === 'bad' ? 'dim' : ''])) });
    }, height: 400 });
    p.load(kruskalFrames());
  },
  quiz: [{ q: 'An MST of a connected graph with V vertices has how many edges?', o: ['V', 'V − 1', 'E', '2V'], a: 1 }],
};

// ============================================================ Greedy
function intervalFrames(iv) {
  const s = [...iv].sort((a, b) => a[1] - b[1]), F = [], st = {}; let end = -Infinity, cnt = 0;
  F.push({ iv: s, st: { ...st }, msg: 'Sort meetings by <b>end time</b>. Always take the one that finishes earliest — it leaves the most room.', line: 1 });
  s.forEach(([a, b], i) => {
    st[i] = 'active'; F.push({ iv: s, st: { ...st }, end, msg: `Meeting [${a}, ${b}) — starts ${a >= end ? '≥' : '<'} last end ${end === -Infinity ? '−∞' : end}`, line: 3 });
    if (a >= end) { st[i] = 'done'; end = b; cnt++; F.push({ iv: s, st: { ...st }, end, msg: `✅ Take it. Count = ${cnt}`, line: [4, 5] }); }
    else { st[i] = 'bad'; F.push({ iv: s, st: { ...st }, end, msg: '❌ Overlaps → skip', line: 3 }); }
  });
  F.push({ iv: s, st, end, msg: `Maximum non-overlapping meetings: <b>${cnt}</b>` });
  return F;
}
const greedy = {
  id: 'greedy', section: 'algo', group: 'Paradigms', title: 'Greedy Algorithms', icon: '🤑', level: 'Intermediate',
  tags: ['interval scheduling', 'activity selection', 'coin change', 'exchange argument', 'Huffman'],
  summary: 'Make the locally best choice at every step — and know when that fails.',
  tldr: 'A <b>greedy</b> algorithm commits to the choice that looks best right now and never reconsiders. It\'s fast and simple — but only correct when the problem has the <b>greedy-choice property</b> (a local optimum leads to a global one). Prove it with an <b>exchange argument</b>, or find a counterexample.',
  html: `<h3>Interval scheduling (max meetings in one room)</h3><div class="row"><button class="btn ghost" id="gr-new">🎲 new meetings</button></div><div id="gr-p"></div>
  <h3>When greedy fails: coin change</h3>
  <p>Greedy “take the biggest coin” works for {1, 5, 10, 25}, but not for every coin system. Try coins <b>1, 3, 4</b> with amount <b>6</b>.</p>
  <div class="panel"><div class="row"><label>coins <input id="cc-c" value="1 3 4" style="width:120px"></label><label>amount <input id="cc-a" type="number" value="6"></label><button class="btn" id="cc-go">Compare</button></div><div class="split" id="cc-out"></div></div>
  ${cards([['Activity selection', 'Earliest finish time first.', '📅'], ['Fractional knapsack', 'Best value/weight ratio first (0/1 knapsack needs DP!).', '🎒'], ['Huffman coding', 'Merge the two least frequent symbols.', '🗜️'], ['Dijkstra & Prim', 'Greedy on the cheapest frontier.', '🗺️'], ['Jump game', 'Track the farthest reachable index.', '🦘'], ['Gas station', 'If total gas ≥ cost, start after the worst deficit.', '⛽']])}`,
  mount(root) {
    const p = new Player($('#gr-p', root), { code: `meetings.sort(key=lambda m: m.end)\nend, count = -inf, 0\nfor s, e in meetings:\n    if s >= end:\n        end = e; count += 1`, render: (s, f) => {
      const max = Math.max(...f.iv.map((x) => x[1]));
      s.innerHTML = `<div class="timeline" style="height:${f.iv.length * 32 + 20}px">${f.iv.map(([a, b], i) => `<div class="iv ${f.st[i] || ''}" style="left:${(a / max) * 100}%;width:${((b - a) / max) * 100}%;top:${i * 32}px">${a}–${b}</div>`).join('')}${f.end > -Infinity && f.end != null ? `<div style="position:absolute;left:${(f.end / max) * 100}%;top:0;bottom:0;border-left:2px dashed var(--accent2)"></div>` : ''}</div>`;
    }, height: 260 });
    const gen = () => Array.from({ length: 7 }, () => { const a = rand(0, 20); return [a, a + rand(2, 7)]; });
    const go = () => p.load(intervalFrames(gen()));
    $('#gr-new', root).addEventListener('click', go); go();
    $('#cc-go', root).addEventListener('click', () => {
      const coins = [...new Set(parseNums($('#cc-c', root).value).filter((x) => x > 0))].sort((a, b) => b - a), A = clamp(+$('#cc-a', root).value, 0, 500);
      let r = A, g = []; for (const c of coins) while (r >= c) { r -= c; g.push(c); }
      const dp = Array(A + 1).fill(Infinity), from = Array(A + 1); dp[0] = 0;
      for (let x = 1; x <= A; x++) for (const c of coins) if (c <= x && dp[x - c] + 1 < dp[x]) { dp[x] = dp[x - c] + 1; from[x] = c; }
      const d = []; if (dp[A] < Infinity) { let x = A; while (x) { d.push(from[x]); x -= from[x]; } }
      $('#cc-out', root).innerHTML = `<div class="viz-box"><b>🤑 Greedy</b><div>${r ? '<span class="badge-pill bad">stuck — no exact change!</span>' : g.map((c) => `<span class="badge-pill">${c}</span>`).join(' ')}</div><div class="muted">${r ? '' : g.length + ' coins'}</div></div>
        <div class="viz-box"><b>🧠 Dynamic programming</b><div>${d.length ? d.map((c) => `<span class="badge-pill good">${c}</span>`).join(' ') : '<span class="badge-pill bad">impossible</span>'}</div><div class="muted">${d.length ? d.length + ' coins (optimal)' : ''}</div></div>`;
    });
    $('#cc-go', root).click();
  },
  quiz: [{ q: 'For 0/1 knapsack (can\'t split items), greedy by value/weight is…', o: ['Always optimal', 'Not always optimal — use DP', 'Optimal if sorted', 'Faster and optimal'], a: 1 }],
};

// ============================================================ Backtracking: N-Queens
function queensFrames(n) {
  const F = [], cols = Array(n).fill(-1); let tries = 0, backs = 0, sols = 0;
  const ok = (r, c) => { for (let i = 0; i < r; i++) { const cc = cols[i]; if (cc === c || Math.abs(cc - c) === r - i) return false; } return true; };
  const snap = (msg, extra = {}) => F.push({ n, cols: [...cols], tries, backs, msg, ...extra });
  (function place(r) {
    if (F.length > 1400) return true;
    if (r === n) { sols++; snap(`🎉 All ${n} queens placed! Solution found after ${tries} tries and ${backs} backtracks.`, { solved: true }); return true; }
    for (let c = 0; c < n; c++) {
      tries++;
      if (ok(r, c)) { cols[r] = c; snap(`Row ${r}: place queen at column ${c} — safe so far`, { tr: [r, c], good: true }); if (place(r + 1)) return true; cols[r] = -1; backs++; snap(`Dead end below → <b>backtrack</b>: remove queen from row ${r}, col ${c}`, { tr: [r, c] }); }
      else snap(`Row ${r}, col ${c} is attacked ❌`, { tr: [r, c], bad: true });
    }
    return false;
  })(0);
  return F;
}
const backtracking = {
  id: 'backtracking', section: 'algo', group: 'Paradigms', title: 'Backtracking', icon: '♛', level: 'Intermediate',
  tags: ['N-Queens', 'subsets', 'permutations', 'pruning', 'sudoku', 'DFS'],
  summary: 'Try a choice, recurse, undo it. Watch N-Queens solve itself.',
  tldr: '<b>Backtracking</b> builds a solution one choice at a time. If a partial solution can\'t possibly work, it <b>prunes</b> that branch and <b>undoes</b> the last choice. It\'s DFS over the tree of all possible decisions.',
  html: `<div class="row"><label>N = <input type="number" id="nq-n" value="6" min="4" max="8"></label><button class="btn" id="nq-go">Solve</button><span class="spacer"></span><span class="badge-pill" id="nq-s"></span></div><div id="nq-p"></div>
  <h3>The universal template</h3>
  ${codeBlock(`def backtrack(path, choices):
    if is_solution(path):
        results.append(path.copy()); return
    for c in choices:
        if not valid(path, c): continue     # prune
        path.append(c)                       # choose
        backtrack(path, next_choices)        # explore
        path.pop()                           # un-choose`, 'python')}
  ${cards([['Subsets', '2ⁿ leaves: include or exclude each item.', '🧺'], ['Permutations', 'n! leaves: pick an unused element.', '🔀'], ['Combination sum', 'Reuse allowed; prune when sum exceeds target.', '➕'], ['Sudoku solver', 'Fill cells; prune on row/col/box conflicts.', '🔢'], ['Word search', 'DFS on grid, mark/unmark visited.', '🔍'], ['Palindrome partitioning', 'Cut only where the prefix is a palindrome.', '🪞']])}`,
  mount(root) {
    const p = new Player($('#nq-p', root), { render: (s, f) => {
      const att = new Set(); f.cols.forEach((c, r) => { if (c < 0) return; for (let i = 0; i < f.n; i++) { att.add(`${r},${i}`); att.add(`${i},${c}`); const d = i - r; [[r + d, c + d], [r + d, c - d]].forEach(([a, b]) => { if (a >= 0 && a < f.n && b >= 0 && b < f.n) att.add(`${a},${b}`); }); } });
      let b = `<div class="board" style="grid-template-columns:repeat(${f.n},auto)">`;
      for (let r = 0; r < f.n; r++) for (let c = 0; c < f.n; c++) { const q = f.cols[r] === c; const t = f.tr && f.tr[0] === r && f.tr[1] === c; b += `<div class="sq ${(r + c) % 2 ? 'd' : 'l'} ${!q && att.has(`${r},${c}`) ? 'att' : ''} ${t ? (f.bad ? 'try' : 'ok') : ''}">${q ? '♛' : t && f.bad ? '✖' : ''}</div>`; }
      s.innerHTML = b + '</div>'; $('#nq-s', root).textContent = `tries ${f.tries} · backtracks ${f.backs}`;
    }, speed: 7, height: 380 });
    const go = () => p.load(queensFrames(clamp(+$('#nq-n', root).value, 4, 8)));
    $('#nq-go', root).addEventListener('click', go); go();
  },
  quiz: [{ q: 'How many subsets does backtracking generate for n items?', o: ['n', 'n²', '2ⁿ', 'n!'], a: 2 }, { q: 'What makes backtracking faster than brute force?', o: ['Memoization', 'Pruning invalid partial solutions early', 'Sorting', 'Parallelism'], a: 1 }],
};

// ============================================================ Dynamic programming
const DP_PROBLEMS = {
  lcs: { name: 'Longest Common Subsequence', inputs: ['ABCBDA', 'BDCABA'], desc: 'dp[i][j] = LCS of first i chars of s and first j chars of t',
    run([s, t]) {
      s = s.slice(0, 8); t = t.slice(0, 8); const m = s.length, n = t.length, dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(null)), F = [];
      for (let i = 0; i <= m; i++) dp[i][0] = 0; for (let j = 0; j <= n; j++) dp[0][j] = 0;
      F.push({ dp: dp.map((r) => [...r]), msg: 'Base cases: an empty string has LCS 0 with anything.' });
      for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
        if (s[i - 1] === t[j - 1]) { dp[i][j] = dp[i - 1][j - 1] + 1; F.push({ dp: dp.map((r) => [...r]), a: [i, j], deps: [[i - 1, j - 1]], msg: `'${s[i - 1]}' = '${t[j - 1]}' → match! 1 + diagonal = <b>${dp[i][j]}</b>` }); }
        else { dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]); F.push({ dp: dp.map((r) => [...r]), a: [i, j], deps: [[i - 1, j], [i, j - 1]], msg: `'${s[i - 1]}' ≠ '${t[j - 1]}' → max(up ${dp[i - 1][j]}, left ${dp[i][j - 1]}) = <b>${dp[i][j]}</b>` }); }
      }
      const path = []; let i = m, j = n, out = '';
      while (i && j) { path.push([i, j]); if (s[i - 1] === t[j - 1]) { out = s[i - 1] + out; i--; j--; } else if (dp[i - 1][j] >= dp[i][j - 1]) i--; else j--; }
      F.push({ dp, path, msg: `Trace back from the bottom-right: LCS = "<b>${out}</b>" (length ${dp[m][n]})` });
      return { F, rowHead: ['∅', ...s], colHead: ['∅', ...t] };
    } },
  edit: { name: 'Edit Distance', inputs: ['kitten', 'sitting'], desc: 'dp[i][j] = min edits to turn s[:i] into t[:j]',
    run([s, t]) {
      s = s.slice(0, 8); t = t.slice(0, 8); const m = s.length, n = t.length, dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(null)), F = [];
      for (let i = 0; i <= m; i++) dp[i][0] = i; for (let j = 0; j <= n; j++) dp[0][j] = j;
      F.push({ dp: dp.map((r) => [...r]), msg: 'Base: turning a prefix into "" costs i deletes; "" into a prefix costs j inserts.' });
      for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
        if (s[i - 1] === t[j - 1]) { dp[i][j] = dp[i - 1][j - 1]; F.push({ dp: dp.map((r) => [...r]), a: [i, j], deps: [[i - 1, j - 1]], msg: `'${s[i - 1]}' = '${t[j - 1]}' → free, copy diagonal = <b>${dp[i][j]}</b>` }); }
        else { dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1]); F.push({ dp: dp.map((r) => [...r]), a: [i, j], deps: [[i - 1, j], [i, j - 1], [i - 1, j - 1]], msg: `1 + min(delete ${dp[i - 1][j]}, insert ${dp[i][j - 1]}, replace ${dp[i - 1][j - 1]}) = <b>${dp[i][j]}</b>` }); }
      }
      const path = []; let i = m, j = n; while (i || j) { path.push([i, j]); if (i && j && s[i - 1] === t[j - 1]) { i--; j--; } else if (i && j && dp[i][j] === dp[i - 1][j - 1] + 1) { i--; j--; } else if (i && dp[i][j] === dp[i - 1][j] + 1) i--; else j--; } path.push([0, 0]);
      F.push({ dp, path, msg: `Edit distance = <b>${dp[m][n]}</b>. The highlighted path shows which edits were made.` });
      return { F, rowHead: ['∅', ...s], colHead: ['∅', ...t] };
    } },
  knap: { name: '0/1 Knapsack', inputs: ['1:1 3:4 4:5 5:7', '7'], labels: ['items weight:value', 'capacity'], desc: 'dp[i][w] = best value using the first i items with capacity w',
    run([itemsS, capS]) {
      const items = itemsS.split(/\s+/).map((x) => x.split(':').map(Number)).filter((x) => x.length === 2 && x.every(Number.isFinite)).slice(0, 6), W = clamp(+capS || 7, 1, 12);
      const n = items.length, dp = Array.from({ length: n + 1 }, () => Array(W + 1).fill(null)), F = [];
      for (let w = 0; w <= W; w++) dp[0][w] = 0; for (let i = 0; i <= n; i++) dp[i][0] = 0;
      F.push({ dp: dp.map((r) => [...r]), msg: 'No items or no capacity → value 0.' });
      for (let i = 1; i <= n; i++) for (let w = 1; w <= W; w++) {
        const [wt, v] = items[i - 1]; const skip = dp[i - 1][w];
        if (wt > w) { dp[i][w] = skip; F.push({ dp: dp.map((r) => [...r]), a: [i, w], deps: [[i - 1, w]], msg: `Item ${i} (w${wt}) doesn't fit in ${w} → skip = <b>${skip}</b>` }); }
        else { const take = dp[i - 1][w - wt] + v; dp[i][w] = Math.max(skip, take); F.push({ dp: dp.map((r) => [...r]), a: [i, w], deps: [[i - 1, w], [i - 1, w - wt]], msg: `max(skip ${skip}, take ${dp[i - 1][w - wt]} + ${v} = ${take}) = <b>${dp[i][w]}</b>` }); }
      }
      const path = [], chosen = []; let w = W; for (let i = n; i > 0; i--) { path.push([i, w]); if (dp[i][w] !== dp[i - 1][w]) { chosen.push(i); w -= items[i - 1][0]; } }
      F.push({ dp, path, msg: `Best value <b>${dp[n][W]}</b> using items ${chosen.reverse().join(', ') || 'none'}` });
      return { F, rowHead: ['∅', ...items.map(([a, b], i) => `#${i + 1} w${a} v${b}`)], colHead: [...Array(W + 1).keys()] };
    } },
  coins: { name: 'Coin Change (min coins)', inputs: ['1 3 4', '10'], labels: ['coins', 'amount'], desc: 'dp[x] = fewest coins summing to x',
    run([cS, aS]) {
      const coins = [...new Set(parseNums(cS).filter((c) => c > 0))].slice(0, 5), A = clamp(+aS || 10, 1, 16), dp = Array(A + 1).fill(null), F = [];
      dp[0] = 0; F.push({ dp: [[...dp]], msg: '0 coins make amount 0.' });
      for (let x = 1; x <= A; x++) { let best = Infinity; const deps = []; for (const c of coins) if (c <= x && dp[x - c] !== '∞') { deps.push([0, x - c]); best = Math.min(best, dp[x - c] + 1); } dp[x] = best === Infinity ? '∞' : best; F.push({ dp: [[...dp]], a: [0, x], deps, msg: `dp[${x}] = 1 + min(${coins.filter((c) => c <= x).map((c) => `dp[${x - c}]`).join(', ') || '—'}) = <b>${dp[x]}</b>` }); }
      F.push({ dp: [[...dp]], path: [[0, A]], msg: `Minimum coins for ${A}: <b>${dp[A]}</b>` });
      return { F, rowHead: ['dp'], colHead: [...Array(A + 1).keys()] };
    } },
};
const dp = {
  id: 'dp', section: 'algo', group: 'Paradigms', title: 'Dynamic Programming', icon: '🧮', level: 'Advanced',
  tags: ['memoization', 'tabulation', 'LCS', 'edit distance', 'knapsack', 'coin change', 'subproblems'],
  summary: 'Solve each subproblem once, store it, reuse it. With a step-by-step DP table lab.',
  tldr: '<b>Dynamic programming</b> = recursion + remembering. It applies when a problem has <b>optimal substructure</b> (the best answer is built from best answers to subproblems) and <b>overlapping subproblems</b> (the same subproblems recur). Solve top-down with <b>memoization</b> or bottom-up with <b>tabulation</b>.',
  html: `<h3>How to handle a DP question — the 5-step recipe</h3>
  ${'<div class="panel">' + [['Define the state', 'What does dp[i] (or dp[i][j]) mean in words? e.g. “fewest coins to make amount i”. This is the hardest and most important step.'], ['Find the transition', 'How does dp[i] depend on smaller states? Think about the <b>last decision</b>: which coin did I use last? did I take item i?'], ['Set base cases', 'The smallest states you know directly: dp[0] = 0, empty strings, etc.'], ['Choose the order', 'Fill the table so dependencies are computed first (or let memoized recursion handle it).'], ['Extract the answer', 'Usually dp[n] or dp[m][n]; trace back through the table to recover the actual choices.']].map(([t, d], i) => `<div class="row" style="align-items:flex-start;margin:6px 0"><span class="q-num" style="font-size:.9rem">${i + 1}</span><div><b>${t}</b><div class="muted small">${d}</div></div></div>`).join('') + '</div>'}
  <h3>🧪 DP table lab</h3>
  <p>Pick a classic problem and watch the table fill. Amber cells are the subproblems the current cell depends on.</p>
  <div class="panel"><div class="row"><select id="dp-prob">${Object.entries(DP_PROBLEMS).map(([k, v]) => `<option value="${k}">${v.name}</option>`).join('')}</select><span id="dp-inputs" class="row" style="margin:0"></span><button class="btn" id="dp-go">Build table</button></div><div class="muted small" id="dp-desc"></div><div id="dp-p"></div></div>
  <h3>Top-down vs bottom-up</h3>
  ${table(['', 'Memoization (top-down)', 'Tabulation (bottom-up)'], [['Style', 'recursive + cache', 'iterative loops over a table'], ['Computes', 'only states actually needed', 'every state'], ['Risk', 'recursion depth limits', 'must figure out fill order'], ['Space optimisation', 'harder', 'easy — often keep only the last row']])}
  <h3>Recognise the pattern</h3>
  ${cards([['1D linear', 'Climbing stairs, house robber, decode ways — dp[i] from dp[i-1], dp[i-2].', '🪜'], ['Knapsack', '0/1 knapsack, partition equal subset sum, target sum.', '🎒'], ['Unbounded knapsack', 'Coin change, rod cutting.', '🪙'], ['Two strings (grid)', 'LCS, edit distance, distinct subsequences.', '🔤'], ['Intervals', 'Burst balloons, matrix-chain multiplication, palindromic substrings.', '📏'], ['LIS', 'Longest increasing subsequence — O(n²) DP or O(n log n) with patience sorting.', '📈'], ['Grid paths', 'Unique paths, min path sum.', '🧭'], ['Trees / bitmask / digits', 'DP on trees, TSP with bitmasks, digit DP.', '🌳']])}
  ${callout('<b>Signals that it\'s DP:</b> “count the number of ways”, “minimum/maximum cost”, “is it possible to…”, choices at each step that affect later choices, and a brute-force recursion that repeats work.', 'tip')}`,
  mount(root) {
    const p = new Player($('#dp-p', root), { render: () => {}, height: 220 });
    let meta;
    p.render = (s, f) => {
      const rows = f.dp.length, cols = f.dp[0].length; const deps = new Set((f.deps || []).map(([r, c]) => `${r},${c}`)); const path = new Set((f.path || []).map(([r, c]) => `${r},${c}`));
      s.innerHTML = `<div style="overflow-x:auto;max-width:100%">${gridHTML(rows, cols, (r, c) => ({ txt: f.dp[r][c] ?? '', cls: path.has(`${r},${c}`) ? 'path' : f.a && f.a[0] === r && f.a[1] === c ? 'active' : deps.has(`${r},${c}`) ? 'dep' : f.dp[r][c] != null ? 'done' : '' }), { rowHead: meta.rowHead, colHead: meta.colHead })}</div>`;
    };
    const setInputs = () => { const P = DP_PROBLEMS[$('#dp-prob', root).value]; $('#dp-inputs', root).innerHTML = P.inputs.map((v, i) => `<input class="dp-in" value="${v}" title="${P.labels?.[i] || ''}" placeholder="${P.labels?.[i] || ''}" style="width:${P.labels?.[i] === 'capacity' || P.labels?.[i] === 'amount' ? 70 : 150}px;font-family:var(--mono)">`).join(''); $('#dp-desc', root).innerHTML = P.desc; go(); };
    const go = () => { const P = DP_PROBLEMS[$('#dp-prob', root).value]; meta = P.run($$('.dp-in', root).map((x) => x.value)); p.load(meta.F); };
    $('#dp-prob', root).addEventListener('change', setInputs); $('#dp-go', root).addEventListener('click', go); setInputs();
  },
  code: `# Top-down: memoized recursion
from functools import cache
def coin_change(coins, amount):
    @cache
    def f(x):
        if x == 0: return 0
        if x < 0: return float('inf')
        return 1 + min(f(x - c) for c in coins)
    r = f(amount)
    return -1 if r == float('inf') else r

# Bottom-up: tabulation
def lcs(s, t):
    dp = [[0] * (len(t) + 1) for _ in range(len(s) + 1)]
    for i in range(1, len(s) + 1):
        for j in range(1, len(t) + 1):
            dp[i][j] = (dp[i-1][j-1] + 1 if s[i-1] == t[j-1]
                        else max(dp[i-1][j], dp[i][j-1]))
    return dp[-1][-1]`,
  quiz: [
    { q: 'Which two properties make a problem suitable for DP?', o: ['Sorted input & unique values', 'Optimal substructure & overlapping subproblems', 'Greedy choice & matroid', 'Small n & recursion'], a: 1 },
    { q: 'Edit distance between "cat" and "cut"?', o: ['0', '1', '2', '3'], a: 1 },
    { q: 'Space for LCS can be reduced from O(m·n) to…', o: ['O(1)', 'O(min(m, n))', 'O(log n)', 'It cannot'], a: 1, e: 'Each row only depends on the previous row.' },
  ],
};

export default [bfsDfs, pathfinding, dijkstra, topo, mst, greedy, backtracking, dp];
