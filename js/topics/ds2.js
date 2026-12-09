import { $, $$, Player, animate, tabs, codeBlock, callout, cards, table, arrHTML, graphSVG, layoutBinary, layoutNary, gridHTML, parseNums, randArr, rand, clamp, esc, toast, clone } from '../core.js';

// ============================================================ Heap
function heapTree(arr) {
  const mk = (i) => (i < arr.length ? { id: i, val: arr[i], left: mk(2 * i + 1), right: mk(2 * i + 2) } : null);
  return mk(0);
}
function renderHeap(s, f) {
  const t = heapTree(f.arr);
  const lay = t ? layoutBinary(t, { w: 620, h: 230 }) : { nodes: [], edges: [] };
  const nodeCls = {}; for (const [k, v] of Object.entries(f.cls || {})) nodeCls[k] = v === 'cmp' ? 'frontier' : v === 'done' ? 'visited' : v === 'swap' ? 'bad' : v;
  s.innerHTML = (t ? graphSVG({ nodes: lay.nodes, edges: lay.edges, nodeCls, w: 620, h: 250, r: 19 }) : '<span class="muted">empty heap</span>') + arrHTML(f.arr, { cls: f.cls, small: true, label: 'backing array: children of i are 2i+1, 2i+2' });
}
const heap = {
  id: 'heap', section: 'ds', group: 'Trees', title: 'Heap & Priority Queue', icon: '⛰️', level: 'Intermediate',
  tags: ['min heap', 'max heap', 'priority queue', 'sift up', 'sift down', 'top k'],
  summary: 'A complete binary tree in an array — always gives you the min (or max) in O(1).',
  tldr: 'A <b>binary heap</b> is a complete binary tree where every parent is ≤ its children (min-heap) or ≥ (max-heap). It lives in a plain array. Peek is O(1); push and pop are O(log n) by <b>sifting</b> elements up or down.',
  html: `<h3>Heap lab</h3>
  <div class="panel"><div class="row"><input id="hp-v" type="number" value="7"><button class="btn primary" id="hp-push">push</button><button class="btn" id="hp-pop">pop top</button><button class="btn ghost" id="hp-heapify">heapify random array</button><span class="spacer"></span><select id="hp-mode"><option value="min">Min-heap</option><option value="max">Max-heap</option></select></div>
  <div class="viz-box"><div id="hp-viz" style="width:100%;display:flex;flex-direction:column;align-items:center;gap:10px"></div><div class="viz-msg" id="hp-msg"></div></div></div>
  ${table(['Operation', 'Cost'], [['peek min/max', '<span class="cx g">O(1)</span>'], ['push (sift up)', '<span class="cx g">O(log n)</span>'], ['pop (swap last to root, sift down)', '<span class="cx g">O(log n)</span>'], ['heapify n items (bottom-up)', '<span class="cx g">O(n)</span> — surprisingly!'], ['search arbitrary item', '<span class="cx r">O(n)</span>']])}
  <h3>Classic uses</h3>
  ${cards([['Top-K elements', 'Keep a min-heap of size k: O(n log k).', '🏆'], ['Merge K sorted lists', 'Heap holds the current head of each list.', '🔀'], ['Dijkstra / Prim', 'Always expand the cheapest frontier node.', '🗺️'], ['Median of a stream', 'Max-heap for lower half + min-heap for upper half.', '⚖️'], ['Schedulers', 'OS / job queues by priority or deadline.', '⏰'], ['Heap sort', 'O(n log n) in place.', '🧹']])}`,
  mount(root) {
    let arr = [2, 5, 3, 9, 6, 8, 4], mode = 'min', busy = false;
    const better = (a, b) => (mode === 'min' ? a < b : a > b);
    const viz = $('#hp-viz', root), msg = $('#hp-msg', root);
    const show = (cls = {}) => renderHeap(viz, { arr, cls });
    const run = async (F) => { busy = true; await animate(viz, F, renderHeap, 520, msg); busy = false; };
    function siftDownFrames(a, i, F, n = a.length) {
      while (true) {
        const l = 2 * i + 1, r = l + 1; let b = i;
        if (l < n && better(a[l], a[b])) b = l; if (r < n && better(a[r], a[b])) b = r;
        F.push({ arr: [...a], cls: { [i]: 'active', ...(l < n ? { [l]: 'cmp' } : {}), ...(r < n ? { [r]: 'cmp' } : {}) }, msg: `Compare ${a[i]} with its children${l < n ? ` (${a[l]}${r < n ? ', ' + a[r] : ''})` : ' — none'}` });
        if (b === i) { F.push({ arr: [...a], cls: { [i]: 'done' }, msg: `${a[i]} is in place ✓` }); return; }
        [a[i], a[b]] = [a[b], a[i]]; F.push({ arr: [...a], cls: { [i]: 'swap', [b]: 'swap' }, msg: `Swap with the ${mode === 'min' ? 'smaller' : 'larger'} child → sift down` }); i = b;
      }
    }
    $('#hp-push', root).addEventListener('click', () => {
      if (busy) return; if (arr.length >= 15) return toast('Demo heap is full (15)', 'bad');
      const v = +$('#hp-v', root).value || rand(1, 50); const a = [...arr, v]; const F = [{ arr: [...a], cls: { [a.length - 1]: 'active' }, msg: `Add ${v} at the end (next free leaf)` }];
      let i = a.length - 1;
      while (i > 0) { const p = (i - 1) >> 1; F.push({ arr: [...a], cls: { [i]: 'active', [p]: 'cmp' }, msg: `Compare with parent ${a[p]}` }); if (!better(a[i], a[p])) break; [a[i], a[p]] = [a[p], a[i]]; F.push({ arr: [...a], cls: { [i]: 'swap', [p]: 'swap' }, msg: `${a[p]} ${mode === 'min' ? '<' : '>'} ${a[i]} → swap (sift up)` }); i = p; }
      F.push({ arr: [...a], cls: { [i]: 'done' }, msg: `Heap property restored in ${F.length - 1} steps ≈ log₂(${a.length})` });
      arr = a; run(F); $('#hp-v', root).value = rand(1, 50);
    });
    $('#hp-pop', root).addEventListener('click', () => {
      if (busy || !arr.length) return;
      const a = [...arr], top = a[0]; const F = [{ arr: [...a], cls: { 0: 'found' }, msg: `Top = <b>${top}</b>. Move the last element to the root…` }];
      a[0] = a[a.length - 1]; a.pop(); if (a.length) { F.push({ arr: [...a], cls: { 0: 'active' }, msg: 'Last leaf is now the root' }); siftDownFrames(a, 0, F); }
      F.push({ arr: [...a], cls: {}, msg: `Popped <b>${top}</b>` }); arr = a; run(F);
    });
    $('#hp-heapify', root).addEventListener('click', () => {
      if (busy) return; const a = randArr(10, 1, 60); const F = [{ arr: [...a], cls: {}, msg: 'Random array. Heapify sifts down every non-leaf, from the last one back to the root.' }];
      for (let i = (a.length >> 1) - 1; i >= 0; i--) siftDownFrames(a, i, F);
      F.push({ arr: [...a], cls: {}, msg: '✅ Valid heap in O(n)' }); arr = a; run(F);
    });
    $('#hp-mode', root).addEventListener('change', (e) => { mode = e.target.value; const a = [...arr]; const F = []; for (let i = (a.length >> 1) - 1; i >= 0; i--) siftDownFrames(a, i, F); arr = a; show(); msg.innerHTML = `Switched to ${mode}-heap (re-heapified)`; });
    show(); msg.innerHTML = 'Root is always the ' + (mode === 'min' ? 'minimum' : 'maximum');
  },
  code: `import heapq
h = []
heapq.heappush(h, 5)       # O(log n)
smallest = heapq.heappop(h) # O(log n)

def top_k(nums, k):         # k largest in O(n log k)
    h = []
    for x in nums:
        heapq.heappush(h, x)
        if len(h) > k:
            heapq.heappop(h)   # drop the smallest
    return h`,
  quiz: [
    { q: 'In an array-based heap, the parent of index i is…', o: ['i / 2', '(i − 1) // 2', '2i + 1', 'i − 1'], a: 1 },
    { q: 'To keep the k LARGEST elements of a stream, use a…', o: ['Max-heap of size k', 'Min-heap of size k', 'Sorted array', 'Stack'], a: 1, e: 'The min-heap\'s root is the weakest of the top k — evict it when something bigger arrives.' },
    { q: 'Building a heap from n elements bottom-up costs…', o: ['O(n log n)', 'O(n)', 'O(log n)', 'O(n²)'], a: 1 },
  ],
};

// ============================================================ BST
let bstId = 0;
const bstInsert = (t, v) => { if (!t) return { id: bstId++, val: v, left: null, right: null }; if (v < t.val) t.left = bstInsert(t.left, v); else if (v > t.val) t.right = bstInsert(t.right, v); return t; };
const height = (t) => (t ? 1 + Math.max(height(t.left), height(t.right)) : 0);
const bst = {
  id: 'bst', section: 'ds', group: 'Trees', title: 'Binary Search Tree', icon: '🌳', level: 'Intermediate',
  tags: ['BST', 'traversal', 'inorder', 'AVL', 'red-black', 'balanced'],
  summary: 'Left < node < right. Search, insert, delete, traversals — and why balance matters.',
  tldr: 'In a <b>binary search tree</b> every node\'s left subtree holds smaller keys and the right subtree larger ones. Search follows one path from the root, so it costs O(height): <b>O(log n)</b> when balanced, <b>O(n)</b> when it degenerates into a line.',
  html: `<h3>BST lab</h3>
  <div class="panel"><div class="row"><input id="bt-v" type="number" value="42"><button class="btn primary" data-b="ins">insert</button><button class="btn" data-b="find">search</button><button class="btn bad" data-b="del">delete</button>
  <span class="spacer"></span><button class="btn ghost" data-b="rand">random tree</button><button class="btn ghost" data-b="sorted">insert 1..7 in order 😬</button></div>
  <div class="row"><span class="muted small">Traversals:</span><button class="btn small" data-t="in">In-order</button><button class="btn small" data-t="pre">Pre-order</button><button class="btn small" data-t="post">Post-order</button><button class="btn small" data-t="level">Level-order (BFS)</button></div>
  <div class="viz-box"><div id="bt-viz" style="width:100%;display:flex;justify-content:center"></div><div class="viz-msg" id="bt-msg"></div><div id="bt-out"></div></div></div>
  ${table(['Traversal', 'Order', 'Use it for'], [['In-order', 'left → node → right', 'gives sorted order in a BST; validate a BST'], ['Pre-order', 'node → left → right', 'copy/serialise a tree'], ['Post-order', 'left → right → node', 'delete a tree, evaluate expression trees, compute heights'], ['Level-order', 'level by level (queue)', 'shortest depth, right-side view, zig-zag']])}
  <h3>Deleting a node: three cases</h3>
  ${cards([['Leaf', 'Just remove it.', '🍃'], ['One child', 'Replace the node with its child.', '👶'], ['Two children', 'Copy the in-order successor (smallest in right subtree) into the node, then delete the successor.', '👨‍👧‍👦']])}
  ${callout('<b>Balance matters.</b> Insert sorted data and the BST becomes a linked list — every operation O(n). Self-balancing trees (<b>AVL</b>, <b>Red-Black</b>) rotate nodes to keep height O(log n). Java\'s TreeMap and C++\'s std::map are red-black trees; databases use the wider <b>B-tree / B+ tree</b> for disk-friendly indexes.', 'warn')}`,
  mount(root) {
    let tree = null; const viz = $('#bt-viz', root), msg = $('#bt-msg', root), out = $('#bt-out', root); let busy = false;
    const R = (s, f) => {
      if (!f.tree) { s.innerHTML = '<span class="muted">empty tree</span>'; return; }
      const lay = layoutBinary(f.tree, { w: 640, h: 260 });
      s.innerHTML = graphSVG({ nodes: lay.nodes, edges: lay.edges, nodeCls: f.cls || {}, w: 640, h: Math.max(260, lay.h + 10), r: 18 });
      if (f.out) out.innerHTML = arrHTML(f.out, { small: true, idx: false, label: 'visit order', cls: Object.fromEntries(f.out.map((_, i) => [i, i === f.out.length - 1 ? 'active' : 'done'])) });
    };
    const show = (cls = {}) => { R(viz, { tree, cls }); msg.innerHTML = `height = ${height(tree)}`; };
    const run = async (F) => { busy = true; out.innerHTML = ''; await animate(viz, F, R, 480, msg); busy = false; };
    const pathFrames = (v) => { const F = []; let t = tree; const T = clone(tree); while (t) { F.push({ tree: T, cls: { [t.id]: 'active' }, msg: v === t.val ? `Found ${v}!` : `${v} ${v < t.val ? '<' : '>'} ${t.val} → go ${v < t.val ? 'left' : 'right'}` }); if (v === t.val) return [F, t]; t = v < t.val ? t.left : t.right; } return [F, null]; };
    root.querySelector('.panel').addEventListener('click', async (e) => {
      const b = e.target.dataset.b, tr = e.target.dataset.t; if ((!b && !tr) || busy) return;
      const v = +$('#bt-v', root).value;
      if (b === 'ins') { const [F, f] = pathFrames(v); if (f) { F.push({ tree, cls: { [f.id]: 'frontier' }, msg: 'Duplicate — ignored' }); return run(F); } tree = bstInsert(tree, v); const n = (function fd(t) { return !t ? null : t.val === v ? t : fd(v < t.val ? t.left : t.right); })(tree); F.push({ tree: clone(tree), cls: { [n.id]: 'path' }, msg: `Inserted ${v} as a leaf. Height = ${height(tree)}` }); $('#bt-v', root).value = rand(1, 99); return run(F); }
      if (b === 'find') { const [F, f] = pathFrames(v); F.push({ tree, cls: f ? { [f.id]: 'path' } : {}, msg: f ? `Found ${v} in ${F.length} comparisons` : `Hit a null child → ${v} is not in the tree` }); return run(F); }
      if (b === 'del') {
        const [F, f] = pathFrames(v); if (!f) { F.push({ tree, msg: 'Not found' }); return run(F); }
        if (f.left && f.right) { let s = f.right; while (s.left) s = s.left; F.push({ tree: clone(tree), cls: { [f.id]: 'bad', [s.id]: 'frontier' }, msg: `Two children → in-order successor is <b>${s.val}</b>` }); }
        const del = (t, x) => { if (!t) return null; if (x < t.val) t.left = del(t.left, x); else if (x > t.val) t.right = del(t.right, x); else { if (!t.left) return t.right; if (!t.right) return t.left; let s = t.right; while (s.left) s = s.left; t.val = s.val; t.right = del(t.right, s.val); } return t; };
        tree = del(tree, v); F.push({ tree: clone(tree), cls: {}, msg: `Deleted ${v}` }); return run(F);
      }
      if (b === 'rand') { tree = null; const s = new Set(); while (s.size < 9) s.add(rand(1, 99)); [...s].forEach((x) => (tree = bstInsert(tree, x))); out.innerHTML = ''; return show(); }
      if (b === 'sorted') { tree = null; for (let i = 1; i <= 7; i++) tree = bstInsert(tree, i); out.innerHTML = ''; show(); msg.innerHTML = `Height ${height(tree)} for 7 nodes — it's a linked list! A balanced tree would have height 3.`; return; }
      if (tr) {
        const order = [];
        if (tr === 'level') { const q = tree ? [tree] : []; while (q.length) { const n = q.shift(); order.push(n); n.left && q.push(n.left); n.right && q.push(n.right); } }
        else (function w(t) { if (!t) return; if (tr === 'pre') order.push(t); w(t.left); if (tr === 'in') order.push(t); w(t.right); if (tr === 'post') order.push(t); })(tree);
        const F = order.map((n, i) => ({ tree, cls: Object.fromEntries(order.slice(0, i + 1).map((x, j) => [x.id, j === i ? 'active' : 'visited'])), out: order.slice(0, i + 1).map((x) => x.val), msg: `visit ${n.val}` }));
        F.push({ ...F[F.length - 1], msg: tr === 'in' ? '✨ In-order traversal of a BST is <b>sorted</b>!' : `${tr}-order complete` });
        return run(F);
      }
    });
    [50, 30, 70, 20, 40, 60, 80, 35].forEach((x) => (tree = bstInsert(tree, x))); show();
  },
  code: `def search(node, key):
    while node and node.val != key:
        node = node.left if key < node.val else node.right
    return node

def is_valid_bst(node, lo=float('-inf'), hi=float('inf')):
    if not node: return True
    if not lo < node.val < hi: return False
    return (is_valid_bst(node.left, lo, node.val) and
            is_valid_bst(node.right, node.val, hi))`,
  quiz: [
    { q: 'Which traversal of a BST yields its keys in sorted order?', o: ['Pre-order', 'In-order', 'Post-order', 'Level-order'], a: 1 },
    { q: 'Inserting 1,2,3,4,5 in order into a plain BST gives height…', o: ['3', '5', 'log 5', '1'], a: 1 },
    { q: 'Worst-case search in a red-black tree with n nodes?', o: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], a: 1 },
  ],
};

// ============================================================ Trie
const trie = {
  id: 'trie', section: 'ds', group: 'Trees', title: 'Trie (Prefix Tree)', icon: '🔤', level: 'Intermediate',
  tags: ['prefix', 'autocomplete', 'strings', 'dictionary'],
  summary: 'A tree of characters — autocomplete and prefix search in O(length).',
  tldr: 'A <b>trie</b> stores strings character by character along root-to-node paths. Words sharing a prefix share nodes. Insert and search cost <b>O(L)</b> where L is the word length — independent of how many words are stored.',
  html: `<h3>Trie lab</h3>
  <div class="panel"><div class="row"><input id="tr-w" value="cart" style="width:140px"><button class="btn primary" data-t="ins">insert</button><button class="btn" data-t="find">search word</button><button class="btn" data-t="pre">autocomplete prefix</button></div>
  <div class="viz-box"><div id="tr-viz" style="width:100%"></div><div class="viz-msg" id="tr-msg">Green nodes mark the end of a word.</div></div></div>
  ${cards([['Autocomplete', 'Walk to the prefix node, then DFS to list completions.', '⌨️'], ['Spell checkers', 'Fast dictionary membership + suggestions.', '📝'], ['IP routing', 'Longest-prefix match on binary tries.', '🌐'], ['Word Search II', 'Trie + backtracking on a grid prunes dead prefixes.', '🔍'], ['XOR maximisation', 'Binary trie over bits finds max XOR pair.', '💡']])}`,
  mount(root) {
    let id = 0; const mk = (ch) => ({ id: id++, ch, kids: {}, end: false });
    const T = mk('•');
    const insert = (w) => { let n = T; for (const c of w) n = n.kids[c] ||= mk(c); n.end = true; };
    ['car', 'cat', 'cart', 'care', 'dog', 'do', 'dot'].forEach(insert);
    const viz = $('#tr-viz', root), msg = $('#tr-msg', root);
    const R = (s, f) => {
      const lay = layoutNary(T, (n) => Object.keys(n.kids).sort().map((k) => n.kids[k]), { w: 680, h: 260, label: (n) => n.ch });
      const cls = {}; lay.nodes.forEach((n) => { if (n.ref.end) cls[n.id] = 'visited'; }); Object.assign(cls, f.cls || {});
      const edgeCls = {}; (f.path || []).forEach((p, i, a) => { if (i) edgeCls[`${a[i - 1]}-${p}`] = 'active'; });
      s.innerHTML = graphSVG({ nodes: lay.nodes, edges: lay.edges, nodeCls: cls, edgeCls, w: 680, h: 280, r: 15 });
    };
    R(viz, {});
    const walk = (w) => { const F = []; let n = T; const path = [T.id]; for (const c of w) { if (!n.kids[c]) return [F, null, path, c]; n = n.kids[c]; path.push(n.id); F.push({ cls: { [n.id]: 'active' }, path: [...path], msg: `follow '${c}'` }); } return [F, n, path]; };
    root.querySelector('.panel').addEventListener('click', async (e) => {
      const a = e.target.dataset.t; if (!a) return;
      const w = $('#tr-w', root).value.trim().toLowerCase().replace(/[^a-z]/g, '').slice(0, 10); if (!w) return;
      if (a === 'ins') { const [F] = walk(w); insert(w); const [, n, path] = walk(w); F.push({ cls: { [n.id]: 'path' }, path, msg: `Inserted "<b>${w}</b>" — shared prefix nodes reused, ${w.length} steps.` }); await animate(viz, F, R, 380, msg); }
      if (a === 'find') { const [F, n, path, miss] = walk(w); F.push(n ? { cls: { [n.id]: n.end ? 'path' : 'frontier' }, path, msg: n.end ? `✅ "<b>${w}</b>" is a word` : `"${w}" is only a prefix (node isn't marked as word end)` } : { path, msg: `❌ No child '${miss}' → not in trie` }); await animate(viz, F, R, 380, msg); }
      if (a === 'pre') {
        const [F, n, path] = walk(w); if (!n) { F.push({ path, msg: 'No words with that prefix' }); return animate(viz, F, R, 380, msg); }
        const words = [], cls = {}; (function dfs(x, s) { cls[x.id] = 'frontier'; if (x.end) { words.push(s); cls[x.id] = 'path'; } Object.keys(x.kids).sort().forEach((k) => dfs(x.kids[k], s + k)); })(n, w);
        F.push({ cls, path, msg: `Completions for "${w}": <b>${words.join(', ')}</b>` }); await animate(viz, F, R, 380, msg);
      }
    });
  },
  code: `class Trie:
    def __init__(self):
        self.kids, self.end = {}, False
    def insert(self, word):
        node = self
        for ch in word:
            node = node.kids.setdefault(ch, Trie())
        node.end = True
    def starts_with(self, prefix):
        node = self
        for ch in prefix:
            if ch not in node.kids: return False
            node = node.kids[ch]
        return True`,
  quiz: [{ q: 'Searching a word of length L in a trie with N words costs…', o: ['O(N)', 'O(L)', 'O(N·L)', 'O(log N)'], a: 1 }],
};

// ============================================================ Graph representation
const G_POS = { A: [90, 70], B: [260, 40], C: [430, 80], D: [120, 230], E: [300, 200], F: [470, 250] };
const graphRep = {
  id: 'graph-rep', section: 'ds', group: 'Graphs', title: 'Graphs & Their Representations', icon: '🕸️', level: 'Beginner',
  tags: ['adjacency list', 'adjacency matrix', 'directed', 'weighted', 'vertices', 'edges'],
  summary: 'Vertices + edges. Adjacency list vs matrix — build one and watch both update.',
  tldr: 'A <b>graph</b> is a set of <b>vertices</b> connected by <b>edges</b>. Edges can be directed or undirected, weighted or not. Store it as an <b>adjacency list</b> (space O(V+E), great for sparse graphs) or an <b>adjacency matrix</b> (O(V²), O(1) edge checks).',
  html: `<h3>Build a graph</h3>
  <p>Click two nodes to add or remove an edge between them. Click a node once to highlight its row.</p>
  <div class="panel"><div class="row"><label><input type="checkbox" id="gr-dir"> directed</label><button class="btn ghost small" id="gr-clear">clear edges</button></div>
  <div class="split"><div class="viz-box" id="gr-viz"></div><div><div class="arr-label">Adjacency list</div><div class="log" id="gr-list" style="max-height:none"></div><div class="arr-label" style="margin-top:10px">Adjacency matrix</div><div id="gr-mat" style="overflow-x:auto"></div></div></div></div>
  ${table(['', 'Adjacency list', 'Adjacency matrix'], [['Space', 'O(V + E)', 'O(V²)'], ['Is there an edge u→v?', 'O(deg u)', 'O(1)'], ['Iterate neighbours', 'O(deg u)', 'O(V)'], ['Best for', 'sparse graphs (most real ones)', 'dense graphs, Floyd-Warshall']])}
  ${cards([['Social networks', 'People = vertices, friendships = edges.', '👥'], ['Maps', 'Intersections & roads with distances as weights.', '🗺️'], ['Dependencies', 'Build systems, course prerequisites — DAGs.', '📦'], ['The web', 'Pages & hyperlinks (directed). PageRank!', '🌐']])}`,
  mount(root) {
    const ids = Object.keys(G_POS); let edges = new Set(['A-B', 'A-D', 'B-C', 'B-E', 'D-E', 'E-F', 'C-F']); let sel = null, hl = null;
    const dirEl = $('#gr-dir', root);
    const has = (u, v) => edges.has(`${u}-${v}`) || (!dirEl.checked && edges.has(`${v}-${u}`));
    const draw = () => {
      const nodes = ids.map((id) => ({ id, x: G_POS[id][0], y: G_POS[id][1] }));
      const E = [...edges].map((k) => { const [u, v] = k.split('-'); return { u, v }; });
      const nodeCls = Object.fromEntries(ids.map((id) => [id, 'click ' + (id === sel ? 'active' : id === hl ? 'sel' : '')]));
      const edgeCls = {}; if (hl) E.forEach((e) => { if (e.u === hl || (!dirEl.checked && e.v === hl)) edgeCls[`${e.u}-${e.v}`] = 'active'; });
      $('#gr-viz', root).innerHTML = graphSVG({ nodes, edges: E, directed: dirEl.checked, nodeCls, edgeCls, w: 560, h: 290, r: 22 });
      $('#gr-list', root).innerHTML = ids.map((u) => `<div style="${u === hl ? 'color:var(--accent2);font-weight:700' : ''}">${u}: [${ids.filter((v) => v !== u && has(u, v)).join(', ')}]</div>`).join('');
      $('#gr-mat', root).innerHTML = gridHTML(ids.length, ids.length, (r, c) => ({ txt: has(ids[r], ids[c]) ? 1 : 0, cls: has(ids[r], ids[c]) ? (ids[r] === hl ? 'active' : 'done') : ids[r] === hl ? 'dep' : '' }), { rowHead: ids, colHead: ids });
    };
    $('#gr-viz', root).addEventListener('click', (e) => {
      const g = e.target.closest('.node'); if (!g) return; const id = g.dataset.id;
      if (!sel) { sel = id; hl = id; }
      else if (sel === id) { sel = null; }
      else { const k = `${sel}-${id}`, k2 = `${id}-${sel}`; if (edges.has(k)) edges.delete(k); else if (!dirEl.checked && edges.has(k2)) edges.delete(k2); else edges.add(k); sel = null; hl = id; }
      draw();
    });
    dirEl.addEventListener('change', draw);
    $('#gr-clear', root).addEventListener('click', () => { edges = new Set(); draw(); });
    draw();
  },
  quiz: [{ q: 'A graph with 10,000 vertices and 20,000 edges — best representation?', o: ['Adjacency matrix', 'Adjacency list', 'Edge list only', 'Doesn\'t matter'], a: 1, e: 'Matrix would need 10⁸ cells for a sparse graph.' }, { q: 'Sum of degrees in an undirected graph equals…', o: ['V', 'E', '2E', 'V + E'], a: 2, e: 'Each edge contributes to two endpoints (handshake lemma).' }],
};

// ============================================================ Union-Find
const unionFind = {
  id: 'union-find', section: 'ds', group: 'Graphs', title: 'Union-Find (Disjoint Set)', icon: '🤝', level: 'Advanced',
  tags: ['DSU', 'path compression', 'union by rank', 'connected components', 'Kruskal'],
  summary: 'Track which items are connected — near-O(1) union and find.',
  tldr: '<b>Union-Find</b> keeps a forest where each tree is a group. <code>find(x)</code> walks to the root (the group\'s representative); <code>union(a, b)</code> links two roots. With <b>path compression</b> and <b>union by rank</b>, both are effectively O(1) (inverse Ackermann).',
  html: `<h3>Union-Find lab</h3><p>Click a node, then another, to <b>union</b> their groups. Click the same node twice to run <b>find</b> with path compression.</p>
  <div class="panel"><div class="row"><label><input type="checkbox" id="uf-pc" checked> path compression</label><label><input type="checkbox" id="uf-rank" checked> union by rank</label><button class="btn ghost small" id="uf-reset">reset</button><span class="spacer"></span><span class="badge-pill" id="uf-comp"></span></div>
  <div class="viz-box"><div id="uf-viz" style="width:100%"></div><div class="viz-msg" id="uf-msg"></div><div id="uf-arr"></div></div></div>
  ${cards([['Number of connected components', 'Union every edge; count roots.', '🧮'], ['Kruskal\'s MST', 'Skip edges whose endpoints are already connected.', '🌲'], ['Cycle detection', 'Edge (u, v) with find(u) == find(v) closes a cycle.', '♻️'], ['Accounts merge / friend circles', 'Group items sharing any attribute.', '👥'], ['Percolation / image segmentation', 'Merge adjacent pixels/cells.', '🖼️']])}`,
  mount(root) {
    const N = 10; let parent, rank, sel = null;
    const reset = () => { parent = [...Array(N).keys()]; rank = Array(N).fill(0); sel = null; };
    const R = (s, f) => {
      const kids = {}; f.parent.forEach((p, i) => { if (p !== i) (kids[p] ||= []).push(i); });
      const V = { id: 'root', kids: f.parent.map((p, i) => (p === i ? i : null)).filter((x) => x !== null) };
      const node = (i) => ({ id: i, kids: (kids[i] || []).map(node) });
      V.kids = V.kids.map(node);
      const lay = layoutNary(V, (n) => n.kids, { w: 660, h: 230, label: (n) => n.id });
      const nodes = lay.nodes.filter((n) => n.id !== 'root').map((n) => ({ ...n, y: n.y - 50 }));
      const edges = lay.edges.filter((e) => e.u !== 'root').map((e) => ({ u: e.v, v: e.u }));
      const nodeCls = {}; nodes.forEach((n) => (nodeCls[n.id] = 'click ' + (f.cls?.[n.id] || (f.parent[n.id] === n.id ? 'visited' : ''))));
      s.innerHTML = graphSVG({ nodes, edges, directed: true, nodeCls, w: 660, h: 200, r: 17 });
      $('#uf-arr', root).innerHTML = arrHTML(f.parent, { small: true, label: 'parent[]', cls: Object.fromEntries(f.parent.map((p, i) => [i, p === i ? 'done' : ''])) });
      $('#uf-comp', root).textContent = `components: ${f.parent.filter((p, i) => p === i).length}`;
    };
    const viz = $('#uf-viz', root), msg = $('#uf-msg', root);
    const show = (cls = {}) => R(viz, { parent: [...parent], cls });
    const findF = (x, F) => {
      const path = [x]; while (parent[path[path.length - 1]] !== path[path.length - 1]) path.push(parent[path[path.length - 1]]);
      path.forEach((p, i) => F.push({ parent: [...parent], cls: Object.fromEntries(path.slice(0, i + 1).map((q, j) => [q, j === i ? 'active' : 'frontier'])), msg: `find(${x}): at ${p}${parent[p] === p ? ' — it\'s a root!' : ` → parent ${parent[p]}`}` }));
      const r = path[path.length - 1];
      if ($('#uf-pc', root).checked && path.length > 2) { path.forEach((p) => (parent[p] = r)); F.push({ parent: [...parent], cls: Object.fromEntries(path.map((q) => [q, 'path'])), msg: `Path compression: every node on the path now points straight to root ${r} ⚡` }); }
      return r;
    };
    viz.addEventListener('click', async (e) => {
      const g = e.target.closest('.node'); if (!g) return; const x = +g.dataset.id;
      if (sel === null) { sel = x; show({ [x]: 'sel' }); msg.innerHTML = `Selected ${x}. Click another node to union, or ${x} again to find.`; return; }
      const a = sel; sel = null; const F = [];
      if (a === x) { const r = findF(x, F); F.push({ parent: [...parent], cls: { [r]: 'path' }, msg: `find(${x}) = <b>${r}</b>` }); return animate(viz, F, R, 450, msg); }
      const ra = findF(a, F), rb = findF(x, F);
      if (ra === rb) F.push({ parent: [...parent], cls: { [ra]: 'bad' }, msg: `${a} and ${x} are already in the same set (root ${ra}) — this edge would form a cycle!` });
      else {
        let [p, c] = [ra, rb];
        if ($('#uf-rank', root).checked) { if (rank[ra] < rank[rb]) [p, c] = [rb, ra]; if (rank[ra] === rank[rb]) rank[p]++; }
        parent[c] = p; F.push({ parent: [...parent], cls: { [p]: 'path', [c]: 'active' }, msg: `union: attach root ${c} under root ${p}${$('#uf-rank', root).checked ? ' (shorter tree under taller)' : ''}` });
      }
      animate(viz, F, R, 450, msg);
    });
    $('#uf-reset', root).addEventListener('click', () => { reset(); show(); msg.innerHTML = 'Every node is its own set.'; });
    reset(); [[0, 1], [2, 3], [1, 3], [5, 6]].forEach(([a, b]) => { const f = (x) => (parent[x] === x ? x : f(parent[x])); parent[f(b)] = f(a); }); show(); msg.innerHTML = 'Each tree is one group. Roots are green.';
  },
  code: `class DSU:
    def __init__(self, n):
        self.parent = list(range(n)); self.rank = [0] * n
    def find(self, x):
        if self.parent[x] != x:
            self.parent[x] = self.find(self.parent[x])   # path compression
        return self.parent[x]
    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb: return False                       # already connected
        if self.rank[ra] < self.rank[rb]: ra, rb = rb, ra
        self.parent[rb] = ra                            # union by rank
        if self.rank[ra] == self.rank[rb]: self.rank[ra] += 1
        return True`,
  quiz: [{ q: 'Adding edge (u,v) where find(u) == find(v) means…', o: ['The graph is disconnected', 'The edge creates a cycle', 'u is a root', 'Nothing'], a: 1 }, { q: 'With both optimisations, amortized cost per operation is…', o: ['O(log n)', 'O(α(n)) ≈ constant', 'O(n)', 'O(√n)'], a: 1 }],
};

// ============================================================ LRU cache
const lru = {
  id: 'lru', section: 'ds', group: 'Hashing', title: 'LRU Cache', icon: '♻️', level: 'Intermediate',
  tags: ['hash map', 'doubly linked list', 'eviction', 'caching', 'design'],
  summary: 'Hash map + doubly linked list = O(1) get and put with eviction.',
  tldr: 'An <b>LRU (Least Recently Used)</b> cache evicts the item that hasn\'t been touched for the longest time. Combine a <b>hash map</b> (key → node, O(1) lookup) with a <b>doubly linked list</b> ordered by recency (O(1) move-to-front and remove-from-tail).',
  html: `<h3>LRU lab (capacity 4)</h3>
  <div class="panel"><div class="row"><input id="lr-k" value="A" style="width:60px"><button class="btn primary" data-l="put">put(key)</button><button class="btn" data-l="get">get(key)</button>${['A', 'B', 'C', 'D', 'E', 'F'].map((k) => `<button class="btn small ghost" data-q="${k}">${k}</button>`).join('')}</div>
  <div class="viz-box"><div class="arr-label">Doubly linked list — most recent ➜ least recent</div><div id="lr-list"></div><div class="arr-label">Hash map keys</div><div id="lr-map"></div><div class="viz-msg" id="lr-msg">Quick buttons do get(); if missing, they put().</div></div><div class="stat-row" id="lr-stats" style="margin-top:10px"></div></div>
  ${callout('Real systems: CPU caches, browser caches, Redis <code>allkeys-lru</code>, database buffer pools, CDN edges. Variants: <b>LFU</b> (least frequently used), <b>TTL</b> expiry, <b>ARC</b>, <b>2Q</b>.', 'tip')}`,
  mount(root) {
    const CAP = 4; let order = ['C', 'B', 'A'], hits = 0, miss = 0;
    const draw = (cls = {}, m = '') => {
      $('#lr-list', root).innerHTML = `<div class="ll"><span class="ll-null">head</span><span class="ll-arrow">⇄</span>${order.map((k, i) => `<div class="ll-node ${cls[k] || ''}"><span class="v">${k}</span></div>${i < order.length - 1 ? '<span class="ll-arrow">⇄</span>' : ''}`).join('')}<span class="ll-arrow">⇄</span><span class="ll-null">tail</span></div>`;
      $('#lr-map', root).innerHTML = arrHTML([...order].sort().map((k) => `${k}→•`), { idx: false, small: true });
      if (m) $('#lr-msg', root).innerHTML = m;
      $('#lr-stats', root).innerHTML = `<div class="stat"><b style="color:var(--good)">${hits}</b><span>hits</span></div><div class="stat"><b style="color:var(--bad)">${miss}</b><span>misses</span></div><div class="stat"><b>${hits + miss ? Math.round((hits / (hits + miss)) * 100) : 0}%</b><span>hit ratio</span></div>`;
    };
    const get = (k) => { if (!order.includes(k)) { miss++; draw({}, `get(${k}) → <b style="color:var(--bad)">miss</b>`); return false; } hits++; order = [k, ...order.filter((x) => x !== k)]; draw({ [k]: 'done' }, `get(${k}) → <b style="color:var(--good)">hit</b>, moved to front (O(1) via map → node)`); return true; };
    const put = (k) => {
      if (order.includes(k)) { order = [k, ...order.filter((x) => x !== k)]; return draw({ [k]: 'active' }, `put(${k}) → updated & moved to front`); }
      let ev = ''; if (order.length >= CAP) { ev = order.pop(); }
      order = [k, ...order]; draw({ [k]: 'active' }, `put(${k}) → inserted at front${ev ? ` — capacity full, <b style="color:var(--bad)">evicted ${ev}</b> from the tail` : ''}`);
    };
    root.querySelector('.panel').addEventListener('click', (e) => {
      const k = ($('#lr-k', root).value.trim() || 'A').slice(0, 2).toUpperCase();
      if (e.target.dataset.l === 'put') put(k);
      if (e.target.dataset.l === 'get') get(k);
      if (e.target.dataset.q) { const q = e.target.dataset.q; if (!get(q)) setTimeout(() => $('#lr-list', root) && put(q), 500); }
    });
    draw();
  },
  code: `from collections import OrderedDict
class LRUCache:
    def __init__(self, cap):
        self.cap, self.d = cap, OrderedDict()
    def get(self, key):
        if key not in self.d: return -1
        self.d.move_to_end(key)            # mark most-recent
        return self.d[key]
    def put(self, key, val):
        self.d[key] = val
        self.d.move_to_end(key)
        if len(self.d) > self.cap:
            self.d.popitem(last=False)     # evict least-recent`,
  quiz: [{ q: 'Why not use a singly linked list in an LRU cache?', o: ['Too much memory', 'Removing an arbitrary node needs its predecessor → O(n)', 'It can\'t be ordered', 'Hash maps forbid it'], a: 1 }],
};

export default [heap, bst, trie, graphRep, unionFind, lru];
