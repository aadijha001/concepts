import { $, $$, el, Player, animate, tabs, codeBlock, callout, cards, table, arrHTML, stackHTML, parseNums, randArr, rand, clamp, esc, toast } from '../core.js';

// ============================================================ Arrays / dynamic arrays
const arrays = {
  id: 'arrays', section: 'ds', group: 'Linear', title: 'Arrays & Dynamic Arrays', icon: '📦', level: 'Beginner',
  tags: ['contiguous', 'amortized', 'resize', 'vector', 'list'],
  summary: 'Contiguous memory, O(1) indexing, and how ArrayList grows by doubling.',
  tldr: 'An array stores elements in <b>contiguous</b> memory, so element <i>i</i> lives at <code>base + i × size</code> → O(1) access. A <b>dynamic array</b> (Python list, Java ArrayList, C++ vector) doubles its capacity when full, making <code>append</code> O(1) <i>amortized</i>.',
  html: `<h3>Watch a dynamic array grow</h3>
  <p>Keep pushing. When size hits capacity, a new array of <b>double</b> the capacity is allocated and everything is copied. Copies are rare, so the average cost per push stays constant.</p>
  <div class="panel"><div class="row"><button class="btn primary" id="da-push">push(x)</button><button class="btn" id="da-pop">pop()</button><button class="btn" id="da-ins">insert(0, x)</button><button class="btn ghost" id="da-reset">reset</button></div>
  <div class="viz-box" id="da-viz"></div><div class="stat-row" id="da-stats" style="margin-top:10px"></div></div>
  ${table(['Operation', 'Cost', 'Why'], [['a[i] read/write', '<span class="cx g">O(1)</span>', 'address arithmetic'], ['append / push', '<span class="cx g">O(1)*</span>', '*amortized; occasional O(n) resize'], ['insert / delete at front or middle', '<span class="cx r">O(n)</span>', 'every later element must shift'], ['search (unsorted)', '<span class="cx y">O(n)</span>', 'scan everything'], ['search (sorted)', '<span class="cx g">O(log n)</span>', 'binary search']])}
  ${callout('<b>Why arrays are fast in practice:</b> contiguous memory is cache-friendly. The CPU loads 64-byte cache lines, so scanning an array touches far fewer slow memory fetches than chasing linked-list pointers.', 'tip')}
  <h3>Common array patterns</h3>
  ${cards([['Two pointers', 'pair sums, reversing, partitioning', '👉👈'], ['Sliding window', 'best subarray of size k, longest unique substring', '🪟'], ['Prefix sums', 'O(1) range-sum queries', '➕'], ['In-place swaps', 'Dutch national flag, cyclic sort', '🔁'], ['Matrix (2D arrays)', 'row-major layout: a[r][c] = base + r·cols + c', '🔢']])}`,
  mount(root) {
    let cap = 2, data = [], copies = 0, pushes = 0, busy = false;
    const viz = $('#da-viz', root);
    const draw = (cls = {}, extra = '') => {
      const cells = [...data, ...Array(cap - data.length).fill(null)];
      viz.innerHTML = arrHTML(cells, { cls: Object.assign(Object.fromEntries(cells.map((v, i) => [i, v === null ? 'ghost' : ''])), cls), label: `capacity ${cap}` }) + extra;
      $('#da-stats', root).innerHTML = `<div class="stat"><b>${data.length}</b><span>size</span></div><div class="stat"><b>${cap}</b><span>capacity</span></div><div class="stat"><b>${pushes}</b><span>pushes</span></div><div class="stat"><b>${copies}</b><span>element copies</span></div><div class="stat"><b>${pushes ? (copies / pushes + 1).toFixed(2) : '–'}</b><span>avg cost / push</span></div>`;
    };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    $('#da-push', root).addEventListener('click', async () => {
      if (busy) return; busy = true; const x = rand(1, 99);
      if (data.length === cap) {
        draw(Object.fromEntries(data.map((_, i) => [i, 'swap'])), `<div class="viz-msg">Full! Allocate new array with capacity <b>${cap * 2}</b> and copy ${data.length} elements…</div>`); await wait(650);
        copies += data.length; cap *= 2;
        draw(Object.fromEntries(data.map((_, i) => [i, 'done'])), `<div class="viz-msg">Copied. Old array freed.</div>`); await wait(500);
      }
      data.push(x); pushes++;
      draw({ [data.length - 1]: 'active' }, `<div class="viz-msg">push(<b>${x}</b>) → O(1)</div>`); busy = false;
    });
    $('#da-pop', root).addEventListener('click', () => { if (!data.length) return; const x = data.pop(); draw({}, `<div class="viz-msg">pop() → <b>${x}</b></div>`); });
    $('#da-ins', root).addEventListener('click', async () => {
      if (busy) return; if (data.length === cap) return toast('Full — push once to trigger a resize first', 'bad');
      busy = true; const x = rand(1, 99);
      for (let i = data.length; i > 0; i--) { data[i] = data[i - 1]; draw({ [i]: 'cmp', [i - 1]: 'dim' }, `<div class="viz-msg">Shift element right… (${data.length - i + 1} moves)</div>`); await wait(220); }
      data[0] = x; draw({ 0: 'active' }, `<div class="viz-msg">insert(0, <b>${x}</b>) needed <b>${data.length - 1}</b> shifts → O(n)</div>`); busy = false;
    });
    $('#da-reset', root).addEventListener('click', () => { cap = 2; data = []; copies = pushes = 0; draw(); });
    draw();
  },
  quiz: [
    { q: 'Why is appending to a dynamic array O(1) amortized?', o: ['It never resizes', 'Doubling makes resizes rare enough that total copy work is O(n) over n pushes', 'It uses a linked list internally', 'Memory is free'], a: 1 },
    { q: 'Inserting at index 0 of an array with n elements costs…', o: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], a: 2 },
  ],
};

// ============================================================ Linked list
function llHTML(vals, { cls = {}, tags = {}, doubly = false, arrows = null, left = false, right = true } = {}) {
  let s = '<div class="ll">';
  if (arrows) s += `<span class="ll-null" style="opacity:${left ? 1 : 0.25}">null</span><span class="ll-arrow" style="opacity:${left ? 1 : 0}">←</span>`;
  vals.forEach((v, i) => {
    s += `<div class="ll-node ${cls[i] || ''}">${tags[i] ? `<span class="tag">${tags[i]}</span>` : ''}${doubly ? '<span class="p">◂</span>' : ''}<span class="v">${v}</span><span class="p">next</span></div>`;
    if (i < vals.length - 1) s += `<span class="ll-arrow">${arrows ? arrows[i] : doubly ? '⇄' : '→'}</span>`;
  });
  if (!arrows || right) s += `<span class="ll-arrow">→</span><span class="ll-null">null</span>`;
  return s + '</div>';
}
function revFrames(vals) {
  const n = vals.length, F = [], arr = Array(Math.max(0, n - 1)).fill('→');
  let left = false, right = true, prev = -1, curr = 0;
  const lbl = (x) => (x < 0 ? 'null' : vals[x]);
  const snap = (next, msg, line) => {
    const tags = {}; const add = (i, t) => { if (i >= 0 && i < n) tags[i] = tags[i] ? tags[i] + ',' + t : t; };
    add(prev, 'prev'); add(curr, 'curr'); if (next != null) add(next, 'next');
    const cls = {}; for (let i = 0; i < Math.min(curr < 0 ? n : curr, n); i++) cls[i] = 'done'; if (curr >= 0 && curr < n) cls[curr] = 'active';
    F.push({ vals, arrows: [...arr], left, right, tags, cls, msg: msg + ` <span class="muted small">(prev=${lbl(prev)}, curr=${curr >= n ? 'null' : lbl(curr)}${next != null ? `, next=${next >= n ? 'null' : lbl(next)}` : ''})</span>`, line });
  };
  snap(null, 'Start: <b>prev = null</b>, <b>curr = head</b>.', [2, 3]);
  while (curr < n) {
    const next = curr + 1;
    snap(next, 'Save <b>next = curr.next</b> so we don\'t lose the rest of the list.', 5);
    if (curr === 0) left = true; else arr[curr - 1] = '←';
    if (curr < n - 1) arr[curr] = '&nbsp;&nbsp;'; else right = false;
    snap(next, 'Flip the pointer: <b>curr.next = prev</b>.', 6);
    prev = curr; snap(next, 'Advance <b>prev = curr</b>.', 7);
    curr = next; snap(null, 'Advance <b>curr = next</b>.', 8);
  }
  snap(null, '🎉 curr is null — <b>prev</b> is the new head. O(n) time, O(1) space.', 9);
  return F;
}
const linkedList = {
  id: 'linked-list', section: 'ds', group: 'Linear', title: 'Linked List', icon: '🔗', level: 'Beginner',
  tags: ['singly', 'doubly', 'pointers', 'reverse', 'nodes'],
  summary: 'Nodes chained by pointers. Insert/delete anywhere in O(1) once you\'re there.',
  tldr: 'A linked list is a chain of <b>nodes</b>; each node holds a value and a pointer to the <b>next</b> node (and to the <b>previous</b> one in a doubly linked list). No contiguous memory, so no O(1) indexing — but splicing nodes in or out is O(1).',
  html: `<h3>Playground</h3>
  <div class="panel"><div class="row"><input id="ll-v" value="42" style="width:70px"><input id="ll-i" type="number" value="1" title="index"><button class="btn" data-op="head">insertHead</button><button class="btn" data-op="tail">insertTail</button><button class="btn" data-op="at">insertAt(i)</button><button class="btn" data-op="find">search</button><button class="btn bad" data-op="del">delete(v)</button><button class="btn" data-op="mid">find middle</button><label><input type="checkbox" id="ll-dbl"> doubly</label></div>
  <div class="viz-box"><div id="ll-viz"></div><div class="viz-msg" id="ll-msg">Try an operation. Notice how inserting at the tail requires walking the whole list (unless we keep a tail pointer!).</div></div></div>
  <h3>Reverse a linked list — step by step</h3>
  <p>The #1 linked-list interview question. Three pointers: <code>prev</code>, <code>curr</code>, <code>next</code>.</p>
  <div id="ll-rev"></div>
  ${table(['Operation', 'Singly', 'Doubly', 'Array'], [['Access i-th', '<span class="cx r">O(n)</span>', '<span class="cx r">O(n)</span>', '<span class="cx g">O(1)</span>'], ['Insert/delete at head', '<span class="cx g">O(1)</span>', '<span class="cx g">O(1)</span>', '<span class="cx r">O(n)</span>'], ['Insert at tail (with tail ptr)', '<span class="cx g">O(1)</span>', '<span class="cx g">O(1)</span>', '<span class="cx g">O(1)*</span>'], ['Delete given node', '<span class="cx y">O(n)</span> (need prev)', '<span class="cx g">O(1)</span>', '<span class="cx r">O(n)</span>'], ['Search', '<span class="cx y">O(n)</span>', '<span class="cx y">O(n)</span>', '<span class="cx y">O(n)</span>']])}
  <h3>Must-know linked-list techniques</h3>
  ${cards([['Dummy head', 'A sentinel node before head removes edge cases when the head changes.', '🎭'], ['Fast & slow pointers', 'Find the middle, detect a cycle (Floyd), find the k-th from end.', '🐢🐇'], ['Reverse in place', 'prev/curr/next dance — also used to check palindromes.', '🔄'], ['Merge two sorted lists', 'Building block of merge sort on lists.', '🔀'], ['Real uses', 'LRU caches (doubly + hashmap), undo history, OS free-lists, music playlists.', '🎵']])}`,
  mount(root) {
    let vals = [3, 8, 15, 4, 23], busy = false;
    const viz = $('#ll-viz', root), msg = $('#ll-msg', root), dbl = $('#ll-dbl', root);
    const R = (s, f) => { s.innerHTML = llHTML(f.vals, { cls: f.cls, tags: { 0: 'head', ...(f.tags || {}) }, doubly: dbl.checked }); };
    const draw = (f = {}) => R(viz, { vals, ...f });
    const walk = (upto, tagName = 'cur') => Array.from({ length: upto }, (_, i) => ({ vals, cls: { [i]: 'cmp' }, tags: { [i]: tagName }, msg: `Walking… node ${i} (${vals[i]})` }));
    const run = async (frames) => { busy = true; await animate(viz, frames, R, 380, msg); busy = false; };
    $('#ll-dbl', root).addEventListener('change', () => draw());
    root.querySelector('.panel').addEventListener('click', async (e) => {
      const op = e.target.dataset.op; if (!op || busy) return;
      const v = $('#ll-v', root).value.trim().slice(0, 4) || '?';
      const i = clamp(+$('#ll-i', root).value || 0, 0, vals.length);
      if (op === 'head') { vals = [v, ...vals]; await run([{ vals, cls: { 0: 'active' }, tags: { 0: 'new head' }, msg: `new.next = head; head = new → <b>O(1)</b>` }]); }
      if (op === 'tail') { const F = walk(vals.length); vals = [...vals, v]; F.push({ vals, cls: { [vals.length - 1]: 'active' }, tags: { [vals.length - 1]: 'new' }, msg: `Walked ${vals.length - 1} nodes, then linked new node → <b>O(n)</b> (O(1) with a tail pointer)` }); await run(F); }
      if (op === 'at') { const F = walk(i); vals = [...vals.slice(0, i), v, ...vals.slice(i)]; F.push({ vals, cls: { [i]: 'active' }, tags: { [i]: 'new' }, msg: `prev.next = new; new.next = old → inserted at index ${i}` }); await run(F); }
      if (op === 'find' || op === 'del') {
        const k = vals.findIndex((x) => String(x) === v); const F = walk(k < 0 ? vals.length : k);
        if (k < 0) F.push({ vals, cls: {}, msg: `<b>${esc(v)}</b> not found after scanning ${vals.length} nodes.` });
        else if (op === 'find') F.push({ vals, cls: { [k]: 'done' }, tags: { [k]: 'found!' }, msg: `Found <b>${esc(v)}</b> at position ${k}.` });
        else { F.push({ vals, cls: { [k]: 'bad' }, tags: { [k]: 'delete' }, msg: `prev.next = node.next — node is unlinked`, wait: 600 }); vals = vals.filter((_, j) => j !== k); F.push({ vals, cls: {}, msg: `Deleted <b>${esc(v)}</b>.` }); }
        await run(F);
      }
      if (op === 'mid') {
        const F = []; let s = 0, f = 0;
        while (f + 2 <= vals.length - 1 || f + 1 === vals.length - 1) { F.push({ vals, cls: { [s]: 'active', [f]: 'cmp' }, tags: s === f ? { [s]: '🐢🐇' } : { [s]: '🐢 slow', [f]: '🐇 fast' }, msg: 'slow moves 1, fast moves 2' }); s++; f = Math.min(f + 2, vals.length - 1); if (f === vals.length - 1) break; }
        F.push({ vals, cls: { [s]: 'done' }, tags: { [s]: 'middle', [f]: '🐇' }, msg: `fast reached the end → slow is at the <b>middle</b> (${vals[s]}). One pass!` });
        await run(F);
      }
    });
    draw();
    const p = new Player($('#ll-rev', root), {
      code: `def reverse(head):\n    prev = None\n    curr = head\n    while curr:\n        nxt = curr.next\n        curr.next = prev\n        prev = curr\n        curr = nxt\n    return prev`,
      render: (s, f) => { s.innerHTML = llHTML(f.vals, { cls: f.cls, tags: f.tags, arrows: f.arrows, left: f.left, right: f.right }); }, height: 120,
    });
    p.load(revFrames([1, 2, 3, 4, 5]));
  },
  code: `class Node:
    def __init__(self, val, nxt=None):
        self.val, self.next = val, nxt

def middle(head):                 # fast & slow pointers
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    return slow

def merge(a, b):                  # merge two sorted lists
    dummy = tail = Node(0)
    while a and b:
        if a.val < b.val: tail.next, a = a, a.next
        else:             tail.next, b = b, b.next
        tail = tail.next
    tail.next = a or b
    return dummy.next`,
  quiz: [
    { q: 'Accessing the 1000th element of a singly linked list is…', o: ['O(1)', 'O(log n)', 'O(n)', 'O(n²)'], a: 2 },
    { q: 'Which pointer technique finds the middle of a list in one pass?', o: ['Binary search', 'Fast & slow pointers', 'Sliding window', 'Hashing'], a: 1 },
    { q: 'Why do LRU caches use a doubly linked list?', o: ['Less memory', 'O(1) removal of an arbitrary node given a reference', 'Sorting', 'Cache locality'], a: 1 },
  ],
};

// ============================================================ Stack
function parenFrames(s) {
  const F = [], st = [], pairs = { ')': '(', ']': '[', '}': '{' };
  const chars = s.split('');
  for (let i = 0; i < chars.length; i++) {
    const c = chars[i];
    if ('([{'.includes(c)) { st.push(c); F.push({ chars, i, st: [...st], top: 'active', msg: `'${c}' is an opener → <b>push</b>`, line: [4, 5] }); }
    else if (')]}'.includes(c)) {
      if (st.length && st[st.length - 1] === pairs[c]) { F.push({ chars, i, st: [...st], top: 'done', msg: `'${c}' matches top '${pairs[c]}' → <b>pop</b>`, line: [6, 7] }); st.pop(); F.push({ chars, i, st: [...st], msg: 'popped', line: 7 }); }
      else { F.push({ chars, i, st: [...st], top: 'bad', bad: true, msg: `❌ '${c}' doesn't match ${st.length ? `top '${st[st.length - 1]}'` : 'an empty stack'} → <b>invalid</b>`, line: [6, 8] }); return F; }
    } else F.push({ chars, i, st: [...st], msg: `'${c}' ignored` });
  }
  F.push({ chars, i: chars.length, st: [...st], bad: st.length > 0, msg: st.length ? `❌ Leftover openers on the stack → <b>invalid</b>` : '✅ Stack empty at the end → <b>valid</b>!', line: 9 });
  return F;
}
const stack = {
  id: 'stack', section: 'ds', group: 'Stacks & Queues', title: 'Stack (LIFO)', icon: '🥞', level: 'Beginner',
  tags: ['LIFO', 'push', 'pop', 'parentheses', 'undo'],
  summary: 'Last in, first out — undo buttons, call stacks, bracket matching.',
  tldr: 'A stack only lets you touch the <b>top</b>: <code>push</code> adds, <code>pop</code> removes the most recently added item. Last-In-First-Out. Every operation is O(1).',
  html: `<h3>Push & pop</h3>
  <div class="panel"><div class="row"><input id="st-v" value="🍕" style="width:70px"><button class="btn primary" id="st-push">push</button><button class="btn" id="st-pop">pop</button><button class="btn" id="st-peek">peek</button></div>
  <div class="viz-box"><div id="st-viz"></div><div class="viz-msg" id="st-msg"></div></div></div>
  <h3>Exercise: valid parentheses</h3>
  <p>Type any bracket string and step through the classic algorithm.</p>
  <div class="row"><input id="pp-in" value="{[()()]}(" style="width:220px;font-family:var(--mono)"><button class="btn" id="pp-go">Check</button></div>
  <div id="pp-p"></div>
  <h3>Where stacks show up</h3>
  ${cards([['Function calls', 'The call stack stores return addresses and local variables.', '📞'], ['Undo / redo', 'Each edit is pushed; undo pops it (redo is a second stack).', '↩️'], ['Browser back button', 'Visited pages are pushed; back pops.', '🔙'], ['DFS', 'Iterative depth-first search uses an explicit stack.', '🌲'], ['Expression evaluation', 'Shunting-yard, postfix evaluation, compilers.', '🧮'], ['Monotonic stack', 'Next greater element in O(n) — see next topics!', '📉']])}`,
  mount(root) {
    const items = ['📘', '📗']; const viz = $('#st-viz', root), msg = $('#st-msg', root);
    const draw = (cls = {}) => { viz.innerHTML = stackHTML(items, { cls }); };
    $('#st-push', root).addEventListener('click', () => { if (items.length >= 8) return (msg.innerHTML = 'Stack overflow! (capacity 8 for this demo) 💥'); items.push($('#st-v', root).value || '?'); draw({ [items.length - 1]: 'active' }); msg.innerHTML = 'push → O(1)'; });
    $('#st-pop', root).addEventListener('click', () => { if (!items.length) return (msg.innerHTML = 'Stack underflow — nothing to pop!'); const x = items.pop(); draw(); msg.innerHTML = `pop → <b>${esc(x)}</b>`; });
    $('#st-peek', root).addEventListener('click', () => { if (!items.length) return; draw({ [items.length - 1]: 'done' }); msg.innerHTML = `peek → <b>${esc(items[items.length - 1])}</b> (not removed)`; });
    draw();
    const p = new Player($('#pp-p', root), {
      code: `def is_valid(s):\n    st = []\n    for c in s:\n        if c in '([{':\n            st.append(c)\n        elif st and st[-1] == pair[c]:\n            st.pop()\n        else: return False\n    return not st`,
      render: (s, f) => {
        s.innerHTML = `<div class="flex-center">${arrHTML(f.chars, { cls: Object.fromEntries(f.chars.map((_, j) => [j, j === f.i ? (f.bad ? 'bad' : 'active') : j < f.i ? 'dim' : ''])), idx: false, small: true })}${stackHTML(f.st, { cls: f.top ? { [f.st.length - 1]: f.top } : {} })}</div>`;
      }, height: 220,
    });
    const go = () => p.load(parenFrames($('#pp-in', root).value.slice(0, 18)));
    $('#pp-go', root).addEventListener('click', go); go();
  },
  quiz: [
    { q: 'You push 1, 2, 3 then pop twice. What is on top?', o: ['1', '2', '3', 'empty'], a: 0 },
    { q: 'Which algorithm naturally uses a stack?', o: ['BFS', 'DFS', 'Dijkstra', 'Binary search'], a: 1 },
  ],
};

// ============================================================ Queue / Deque
const queue = {
  id: 'queue', section: 'ds', group: 'Stacks & Queues', title: 'Queue, Deque & Circular Buffer', icon: '🚶', level: 'Beginner',
  tags: ['FIFO', 'deque', 'ring buffer', 'BFS'],
  summary: 'First in, first out — plus double-ended queues and ring buffers.',
  tldr: 'A <b>queue</b> is First-In-First-Out: enqueue at the back, dequeue from the front, like a line at a café. A <b>deque</b> allows both ends. A <b>circular buffer</b> implements a fixed-size queue in an array by wrapping indices around.',
  html: `<h3>Deque playground</h3>
  <div class="panel"><div class="row"><button class="btn" data-q="pf">pushFront</button><button class="btn primary" data-q="pb">pushBack (enqueue)</button><button class="btn primary" data-q="of">popFront (dequeue)</button><button class="btn" data-q="ob">popBack</button></div>
  <div class="viz-box"><div id="q-viz"></div><div class="viz-msg" id="q-msg">A plain queue only uses the two blue buttons.</div></div></div>
  <h3>Circular buffer — how queues live in arrays</h3>
  <p>Naively dequeuing from an array's front costs O(n) shifting. Instead keep <code>head</code> and <code>tail</code> indices that <b>wrap around</b> with <code>% capacity</code>.</p>
  <div class="panel"><div class="row"><button class="btn primary" data-c="enq">enqueue</button><button class="btn" data-c="deq">dequeue</button><span class="muted small">capacity 8</span></div><div class="viz-box" id="cb-viz"></div></div>
  ${cards([['BFS', 'Explore a graph level by level.', '🌊'], ['Task scheduling', 'Print queues, CPU run queues, job queues.', '🖨️'], ['Message queues', 'Kafka / RabbitMQ / SQS decouple services.', '📨'], ['Rate limiting & buffering', 'Ring buffers in audio, networking, logging.', '🎧'], ['Sliding window max', 'Monotonic deque — next topic but one.', '🪟']])}
  ${callout('In Python use <code>collections.deque</code> — <code>list.pop(0)</code> is O(n)! In Java use <code>ArrayDeque</code>.', 'warn')}`,
  mount(root) {
    let dq = [5, 9, 2], n = 10;
    const viz = $('#q-viz', root), msg = $('#q-msg', root);
    const draw = (cls = {}) => { viz.innerHTML = arrHTML(dq, { cls, ptrs: dq.length ? { front: 0, back: dq.length - 1 } : {}, idx: false }) || ''; if (!dq.length) viz.innerHTML = '<span class="muted">empty</span>'; };
    root.querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => {
      const q = b.dataset.q, v = n++;
      if (q === 'pf') { dq.unshift(v); draw({ 0: 'active' }); msg.innerHTML = `pushFront(${v})`; }
      if (q === 'pb') { dq.push(v); draw({ [dq.length - 1]: 'active' }); msg.innerHTML = `enqueue(${v}) at the back`; }
      if (q === 'of') { if (!dq.length) return; const x = dq.shift(); draw(); msg.innerHTML = `dequeue → <b>${x}</b> (first in, first out)`; }
      if (q === 'ob') { if (!dq.length) return; const x = dq.pop(); draw(); msg.innerHTML = `popBack → <b>${x}</b>`; }
    }));
    draw();
    const C = 8, buf = Array(C).fill(null); let head = 0, size = 0, k = 1;
    const cv = $('#cb-viz', root);
    const drawC = (hi) => {
      const R = 110, cx = 150, cy = 140;
      let s = `<svg viewBox="0 0 300 280" style="width:300px"><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="var(--border)" stroke-dasharray="4 6"/>`;
      for (let i = 0; i < C; i++) {
        const a = (i / C) * Math.PI * 2 - Math.PI / 2, x = cx + R * Math.cos(a), y = cy + R * Math.sin(a);
        const tail = (head + size) % C, filled = buf[i] !== null;
        s += `<g transform="translate(${x},${y})"><rect x="-22" y="-18" width="44" height="36" rx="9" fill="${i === hi ? 'var(--accent)' : filled ? 'var(--panel3)' : 'var(--bg2)'}" stroke="${filled ? 'var(--accent2)' : 'var(--border2)'}" stroke-width="1.5"/><text text-anchor="middle" dy="0.35em" fill="var(--text)" font-family="JetBrains Mono" font-weight="700" font-size="13">${filled ? buf[i] : ''}</text><text text-anchor="middle" y="30" fill="var(--faint)" font-size="10">${i}</text></g>`;
        if (i === head) s += `<text x="${cx + (R - 45) * Math.cos(a)}" y="${cy + (R - 45) * Math.sin(a)}" text-anchor="middle" fill="var(--good)" font-size="11" font-weight="800">head</text>`;
        if (i === tail) s += `<text x="${cx + (R - 45) * Math.cos(a)}" y="${cy + (R - 45) * Math.sin(a) + (i === head ? 13 : 0)}" text-anchor="middle" fill="var(--warn)" font-size="11" font-weight="800">tail</text>`;
      }
      s += `<text x="${cx}" y="${cy}" text-anchor="middle" dy="0.35em" fill="var(--muted)" font-size="12">size ${size}/${C}</text></svg>`;
      cv.innerHTML = s + `<div class="viz-msg">tail = (head + size) % ${C} = (${head} + ${size}) % ${C} = <b>${(head + size) % C}</b></div>`;
    };
    root.querySelectorAll('[data-c]').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.c === 'enq') { if (size === C) return toast('Buffer full!', 'bad'); const t = (head + size) % C; buf[t] = k++; size++; drawC(t); }
      else { if (!size) return toast('Buffer empty', 'bad'); buf[head] = null; head = (head + 1) % C; size--; drawC(); }
    }));
    for (let i = 0; i < 5; i++) { buf[i] = k++; size++; } buf[0] = buf[1] = null; head = 2; size = 3; drawC();
  },
  quiz: [
    { q: 'Which data structure does BFS use?', o: ['Stack', 'Queue', 'Heap', 'Trie'], a: 1 },
    { q: 'In a ring buffer of capacity 8 with head = 6 and size = 4, where does the next enqueue go?', o: ['10', '2', '4', '6'], a: 2, e: '(6 + 4) % 8 = 2.' },
  ],
};

// ============================================================ Monotonic stack
function ngeFrames(a) {
  const F = [], st = [], res = Array(a.length).fill('?');
  const snap = (i, msg, line, top) => F.push({ a, i, st: [...st], res: [...res], msg, line, top });
  snap(-1, 'Scan left → right. The stack keeps indices whose next-greater is still unknown; their values are <b>decreasing</b> from bottom to top.', 1);
  for (let i = 0; i < a.length; i++) {
    snap(i, `Look at a[${i}] = <b>${a[i]}</b>`, 3);
    while (st.length && a[st[st.length - 1]] < a[i]) {
      const j = st[st.length - 1];
      snap(i, `${a[i]} > ${a[j]} (top) → ${a[i]} is the next greater of a[${j}]. <b>Pop</b>.`, [4, 5, 6], 'bad');
      res[j] = a[i]; st.pop();
      snap(i, `res[${j}] = ${a[i]}`, 6);
    }
    st.push(i); snap(i, `<b>Push</b> index ${i}. Stack values stay decreasing: [${st.map((k) => a[k]).join(', ')}]`, 7, 'active');
  }
  st.forEach((j) => (res[j] = -1));
  snap(a.length, `Leftovers never found anything bigger → <b>-1</b>. Each index pushed & popped at most once → <b>O(n)</b>.`, 8);
  return F;
}
const monoStack = {
  id: 'mono-stack', section: 'ds', group: 'Stacks & Queues', title: 'Monotonic Stack', icon: '📉', level: 'Intermediate',
  tags: ['next greater element', 'daily temperatures', 'histogram', 'O(n)'],
  summary: 'A stack kept sorted — answers “next greater/smaller element” in O(n).',
  tldr: 'A <b>monotonic stack</b> keeps its elements in increasing or decreasing order. When a new element would break the order, you pop — and <b>each pop is an answer</b> (“I am the next greater element for you”). Brute force is O(n²); this is O(n).',
  html: `<h3>Next Greater Element — watch it</h3>
  <div class="row"><input id="ms-in" value="2 1 5 3 4 8 6" style="width:240px;font-family:var(--mono)"><button class="btn" id="ms-go">Run</button><button class="btn ghost" id="ms-rand">🎲</button></div>
  <div id="ms-p"></div>
  <h3>🎮 Your turn: be the algorithm</h3>
  <p>At each step decide: should the stack <b>pop</b> its top, or should we <b>push</b> the current element and move on? (Decreasing stack, finding next greater.)</p>
  <div class="panel" id="ms-game"></div>
  <h3>Which flavour do I need?</h3>
  ${table(['Want', 'Stack order (bottom→top)', 'Pop while'], [['Next greater element', 'decreasing', 'top < current'], ['Next smaller element', 'increasing', 'top > current'], ['Previous greater', 'decreasing', 'answer = top after popping'], ['Previous smaller', 'increasing', 'answer = top after popping']])}
  ${cards([['Daily Temperatures', 'Days until a warmer day = distance to next greater.', '🌡️'], ['Largest Rectangle in Histogram', 'Previous & next smaller bar bound each rectangle.', '📊'], ['Stock Span', 'How many consecutive days was price ≤ today?', '📈'], ['Trapping Rain Water', 'Stack-based solution pops “valleys”.', '💧'], ['Remove K Digits', 'Greedy: pop larger digits to make the smallest number.', '🔢'], ['Sum of Subarray Minimums', 'Contribution of each element via prev/next smaller.', '➗']])}`,
  mount(root) {
    const p = new Player($('#ms-p', root), {
      code: `res = [-1] * n\nst = []                  # indices\nfor i in range(n):\n    while st and a[st[-1]] < a[i]:\n        j = st.pop()\n        res[j] = a[i]\n    st.append(i)\nreturn res`,
      render: (s, f) => {
        const cls = {}; f.a.forEach((_, j) => (cls[j] = j === f.i ? 'active' : f.st.includes(j) ? 'cmp' : j < f.i ? 'dim' : ''));
        s.innerHTML = `<div class="flex-center">${arrHTML(f.a, { cls, ptrs: { i: f.i }, label: 'array' })}${stackHTML(f.st.map((j) => `${f.a[j]} <small style="opacity:.6">i${j}</small>`), { cls: f.top ? { [f.st.length - 1]: f.top } : {} })}</div>${arrHTML(f.res, { label: 'next greater', small: true, cls: Object.fromEntries(f.res.map((v, j) => [j, v === '?' ? 'ghost' : 'done'])) })}`;
      }, height: 260,
    });
    const go = () => { const a = parseNums($('#ms-in', root).value).slice(0, 12); p.load(ngeFrames(a.length ? a : [2, 1, 5])); };
    $('#ms-go', root).addEventListener('click', go);
    $('#ms-rand', root).addEventListener('click', () => { $('#ms-in', root).value = randArr(8, 1, 9).join(' '); go(); });
    go();
    // --- game
    const g = $('#ms-game', root);
    let a, i, st, score, mistakes;
    const newGame = () => { a = randArr(7, 1, 9); i = 0; st = []; score = 0; mistakes = 0; drawG(''); };
    const expected = () => (st.length && a[st[st.length - 1]] < a[i] ? 'pop' : 'push');
    const drawG = (fb) => {
      const done = i >= a.length;
      g.innerHTML = `<div class="flex-center">${arrHTML(a, { cls: Object.fromEntries(a.map((_, j) => [j, j === i ? 'active' : j < i ? 'dim' : ''])), ptrs: { cur: i } })}${stackHTML(st.map((j) => a[j]))}</div>
      <div class="row center">${done ? `<b>🎉 Finished! ${score} correct, ${mistakes} mistakes.</b> <button class="btn primary" id="g-new">Play again</button>` : `<button class="btn bad" data-g="pop">Pop top</button><button class="btn good" data-g="push">Push ${a[i]}</button>`}</div>
      <div class="viz-msg">${fb}</div>`;
    };
    g.addEventListener('click', (e) => {
      if (e.target.id === 'g-new') return newGame();
      const m = e.target.dataset.g; if (!m) return;
      const exp = expected();
      if (m !== exp) { mistakes++; return drawG(`❌ Not quite: ${exp === 'pop' ? `top ${a[st[st.length - 1]]} < ${a[i]}, so it must be popped (${a[i]} is its next greater).` : st.length ? `top ${a[st[st.length - 1]]} ≥ ${a[i]}, so stop popping and push.` : 'stack is empty — push.'}`); }
      score++;
      if (m === 'pop') { const j = st.pop(); drawG(`✅ Popped ${a[j]} — its next greater is <b>${a[i]}</b>.`); }
      else { st.push(i); i++; drawG(`✅ Pushed.`); }
    });
    newGame();
  },
  quiz: [
    { q: 'Time complexity of next-greater-element with a monotonic stack?', o: ['O(n²)', 'O(n log n)', 'O(n)', 'O(log n)'], a: 2, e: 'Every index is pushed once and popped at most once.' },
    { q: 'To find the next SMALLER element, the stack should be…', o: ['Increasing bottom→top', 'Decreasing bottom→top', 'Unordered', 'A queue'], a: 0 },
    { q: 'For [2, 7, 3, 5, 4, 6, 8], what is the next greater element of 3?', o: ['7', '5', '6', '-1'], a: 1 },
  ],
};

// ============================================================ Monotonic deque
function swmFrames(a, k) {
  const F = [], dq = [], out = [];
  for (let i = 0; i < a.length; i++) {
    F.push({ a, i, dq: [...dq], out: [...out], win: [Math.max(0, i - k + 1), i], msg: `Element a[${i}] = <b>${a[i]}</b> enters the window`, line: 3 });
    if (dq.length && dq[0] <= i - k) { F.push({ a, i, dq: [...dq], out: [...out], win: [i - k + 1, i], front: 'bad', msg: `Front index ${dq[0]} slid out of the window → <b>popleft</b>`, line: [4, 5] }); dq.shift(); }
    while (dq.length && a[dq[dq.length - 1]] <= a[i]) { F.push({ a, i, dq: [...dq], out: [...out], win: [Math.max(0, i - k + 1), i], back: 'bad', msg: `${a[dq[dq.length - 1]]} ≤ ${a[i]} — it can never be a max again while ${a[i]} is around → <b>pop back</b>`, line: [6, 7] }); dq.pop(); }
    dq.push(i); F.push({ a, i, dq: [...dq], out: [...out], win: [Math.max(0, i - k + 1), i], back: 'active', msg: `Push index ${i}. Deque values are decreasing: [${dq.map((j) => a[j]).join(', ')}]`, line: 8 });
    if (i >= k - 1) { out.push(a[dq[0]]); F.push({ a, i, dq: [...dq], out: [...out], win: [i - k + 1, i], front: 'done', msg: `Window full → max is the front: <b>${a[dq[0]]}</b>`, line: [9, 10] }); }
  }
  F.push({ a, i: -1, dq: [...dq], out: [...out], msg: `Done. Output: [${out.join(', ')}] in <b>O(n)</b>.` });
  return F;
}
const monoQueue = {
  id: 'mono-queue', section: 'ds', group: 'Stacks & Queues', title: 'Monotonic Queue', icon: '🪟', level: 'Advanced',
  tags: ['sliding window maximum', 'deque', 'O(n)'],
  summary: 'A deque kept sorted — sliding window max/min in O(n).',
  tldr: 'A <b>monotonic deque</b> stores indices whose values are decreasing. The front is always the max of the current window. Old indices fall off the front; dominated values are removed from the back.',
  html: `<h3>Sliding window maximum</h3>
  <div class="row"><input id="mq-in" value="1 3 -1 -3 5 3 6 7" style="width:240px;font-family:var(--mono)"><label>k = <input type="number" id="mq-k" value="3" min="1" max="6"></label><button class="btn" id="mq-go">Run</button></div>
  <div id="mq-p"></div>
  ${callout('<b>Key insight:</b> if a newer element is bigger than an older one, the older one is useless — it will leave the window first and can never be the maximum. So we throw it away. That keeps the deque decreasing.', 'tip')}
  ${cards([['Sliding Window Maximum', 'LeetCode 239 — the canonical use.', '🪟'], ['Shortest subarray with sum ≥ K', 'Monotonic deque over prefix sums (handles negatives).', '➕'], ['Jump game VI / constrained subsequence sum', 'DP where dp[i] needs max of last k dp values.', '🦘']])}`,
  mount(root) {
    const p = new Player($('#mq-p', root), {
      code: `dq, out = deque(), []\nfor i, x in enumerate(a):\n    # x enters window\n    if dq and dq[0] <= i - k:\n        dq.popleft()\n    while dq and a[dq[-1]] <= x:\n        dq.pop()\n    dq.append(i)\n    if i >= k - 1:\n        out.append(a[dq[0]])`,
      render: (s, f) => {
        const cls = {}; f.a.forEach((_, j) => (cls[j] = j === f.i ? 'active' : ''));
        const dcls = {}; if (f.front) dcls[0] = f.front; if (f.back) dcls[f.dq.length - 1] = f.back;
        s.innerHTML = arrHTML(f.a, { cls, win: f.win, label: 'array (blue = window)' }) + arrHTML(f.dq.map((j) => f.a[j]), { cls: dcls, label: 'deque (values; front on the left)', idx: false }) + arrHTML(f.out, { label: 'window maxima', small: true, cls: Object.fromEntries(f.out.map((_, j) => [j, 'done'])) });
      }, height: 260,
    });
    const go = () => { const a = parseNums($('#mq-in', root).value).slice(0, 12); p.load(swmFrames(a.length ? a : [1, 3, 2], clamp(+$('#mq-k', root).value || 3, 1, a.length || 1))); };
    $('#mq-go', root).addEventListener('click', go); go();
  },
  quiz: [{ q: 'In the sliding window max deque, why pop from the back when a[back] ≤ x?', o: ['To save memory only', 'Those elements can never be a future window maximum', 'To keep it increasing', 'Because the window shrank'], a: 1 }],
};

// ============================================================ Hash map
const hashMap = {
  id: 'hash-map', section: 'ds', group: 'Hashing', title: 'Hash Map / Hash Table', icon: '#️⃣', level: 'Beginner',
  tags: ['hashing', 'collisions', 'chaining', 'open addressing', 'load factor', 'dictionary'],
  summary: 'O(1) average lookups via hashing; collisions, chaining, probing and resizing.',
  tldr: 'A hash map turns a key into an array index with a <b>hash function</b>: <code>index = hash(key) % capacity</code>. Lookups, inserts and deletes are O(1) on average. Two keys landing in the same bucket is a <b>collision</b>, handled by <b>chaining</b> or <b>open addressing</b>.',
  html: `<h3>Hash map lab</h3>
  <div class="panel"><div class="row"><input id="hm-k" value="apple" style="width:110px" placeholder="key"><input id="hm-v" value="3" style="width:60px" placeholder="value"><button class="btn primary" data-h="put">put</button><button class="btn" data-h="get">get</button><button class="btn bad" data-h="del">delete</button><button class="btn ghost" data-h="many">+5 random</button>
  <span class="spacer"></span><select id="hm-mode"><option value="chain">Separate chaining</option><option value="probe">Linear probing</option></select></div>
  <div class="viz-box" style="align-items:stretch"><div class="viz-msg" id="hm-msg">hash(key) = Σ charCode × 31ⁱ, then % capacity</div><div id="hm-viz"></div></div><div class="stat-row" id="hm-stats" style="margin-top:10px"></div></div>
  <h3>Collision strategies</h3>
  ${table(['', 'Separate chaining', 'Open addressing (linear probing)'], [['Idea', 'each bucket holds a list', 'on collision, try the next slot'], ['Deletes', 'easy', 'need tombstones'], ['Cache-friendly', 'less (pointers)', 'yes (one array)'], ['Used by', 'Java HashMap (+ trees when chains get long)', 'Python dict, Rust HashMap (SwissTable)']])}
  ${callout('<b>Worst case is O(n)</b> when every key collides (bad hash or adversarial input). Good hash functions + resizing at a load factor (~0.75) keep chains short.', 'warn')}
  <h3>Patterns</h3>
  ${cards([['Two Sum', 'Store value → index; look up target − x in O(1).', '🎯'], ['Frequency counting', 'Counter(words), anagram grouping.', '🔢'], ['Dedup / seen-set', 'Detect duplicates or cycles.', '👀'], ['Prefix sum + map', 'Count subarrays summing to k.', '➕'], ['Caching / memoization', 'Map arguments → results.', '⚡']])}`,
  mount(root) {
    let cap = 8, mode = 'chain', table = [], count = 0, busy = false;
    const hashStr = (k) => { let h = 0; for (const c of String(k)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
    const reset = () => { table = mode === 'chain' ? Array.from({ length: cap }, () => []) : Array(cap).fill(null); count = 0; };
    const viz = $('#hm-viz', root), msg = $('#hm-msg', root);
    const draw = (hi = {}) => {
      viz.innerHTML = `<div style="display:grid;gap:5px">${table.map((b, i) => `<div style="display:flex;align-items:center;gap:8px"><span class="mono muted" style="width:28px;text-align:right">${i}</span>
        <div class="cell ${hi[i] || ''}" style="min-width:26px;height:30px"></div>
        ${mode === 'chain' ? b.map((e) => `<span class="ll-arrow">→</span><span class="badge-pill ${hi[i + ':' + e.k] || ''}" style="font-family:var(--mono)">${esc(e.k)}: ${esc(e.v)}</span>`).join('') : b ? `<span class="badge-pill ${hi[i + ':' + b.k] || ''}" style="font-family:var(--mono);${b.tomb ? 'opacity:.35;text-decoration:line-through' : ''}">${b.tomb ? '🪦 tombstone' : `${esc(b.k)}: ${esc(b.v)}`}</span>` : ''}</div>`).join('')}</div>`;
      const lf = count / cap; if (!$('#hm-stats', root)) return;
      $('#hm-stats', root).innerHTML = `<div class="stat"><b>${count}</b><span>entries</span></div><div class="stat"><b>${cap}</b><span>buckets</span></div><div class="stat"><b style="color:${lf > 0.75 ? 'var(--bad)' : 'var(--good)'}">${lf.toFixed(2)}</b><span>load factor</span></div>`;
    };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    async function put(k, v, silent = false) {
      const h = hashStr(k), idx = h % cap;
      if (!silent) { msg.innerHTML = `hash("${esc(k)}") = ${h} → ${h} % ${cap} = <b>${idx}</b>`; draw({ [idx]: 'active' }); await wait(500); }
      if (mode === 'chain') {
        const e = table[idx].find((x) => x.k === k);
        if (e) e.v = v; else { table[idx].push({ k, v }); count++; }
        if (!silent) { msg.innerHTML += table[idx].length > 1 ? ` — <b style="color:var(--warn)">collision!</b> appended to the chain` : ''; draw({ [idx]: 'done', [idx + ':' + k]: 'good' }); }
      } else {
        let i = idx, steps = 0;
        while (table[i] && !table[i].tomb && table[i].k !== k) { if (!silent) { draw({ [i]: 'swap' }); msg.innerHTML = `slot ${i} taken by "${esc(table[i].k)}" → probe ${(i + 1) % cap}`; await wait(380); } i = (i + 1) % cap; steps++; }
        if (!table[i] || table[i].tomb) count++;
        table[i] = { k, v };
        if (!silent) { draw({ [i]: 'done', [i + ':' + k]: 'good' }); msg.innerHTML = `Stored at slot <b>${i}</b>${steps ? ` after ${steps} probe(s)` : ''}`; }
      }
      if (count / cap > 0.75) {
        if (!silent) { msg.innerHTML = `Load factor ${(count / cap).toFixed(2)} > 0.75 → <b>resize to ${cap * 2}</b> and rehash everything`; await wait(900); }
        const old = mode === 'chain' ? table.flat() : table.filter((x) => x && !x.tomb);
        cap *= 2; reset(); for (const e of old) await put(e.k, e.v, true);
        if (!silent) draw();
      }
    }
    async function find(k) {
      const h = hashStr(k), idx = h % cap;
      msg.innerHTML = `hash("${esc(k)}") % ${cap} = <b>${idx}</b>`; draw({ [idx]: 'active' }); await wait(450);
      if (mode === 'chain') { const e = table[idx].find((x) => x.k === k); return e ? [idx, e] : [idx, null]; }
      let i = idx;
      for (let s = 0; s < cap && table[i]; s++) { if (!table[i].tomb && table[i].k === k) return [i, table[i]]; draw({ [i]: 'cmp' }); await wait(300); i = (i + 1) % cap; }
      return [i, null];
    }
    root.querySelector('.panel').addEventListener('click', async (e) => {
      const a = e.target.dataset.h; if (!a || busy) return; busy = true;
      const k = $('#hm-k', root).value.trim() || 'key', v = $('#hm-v', root).value.trim() || '0';
      try {
        if (a === 'put') await put(k, v);
        if (a === 'get') { const [i, en] = await find(k); draw({ [i]: en ? 'done' : 'bad', [i + ':' + k]: 'good' }); msg.innerHTML += en ? ` → found <b>${esc(en.v)}</b>` : ' → <b>not found</b>'; }
        if (a === 'del') { const [i, en] = await find(k); if (en) { if (mode === 'chain') table[i] = table[i].filter((x) => x.k !== k); else table[i] = { tomb: true }; count--; } draw(); msg.innerHTML += en ? ' → deleted' + (mode === 'probe' ? ' (left a tombstone so probing chains don\'t break)' : '') : ' → not found'; }
        if (a === 'many') { const words = ['cat', 'dog', 'emu', 'fox', 'gnu', 'hen', 'yak', 'owl', 'ram', 'bee', 'ant', 'cow', 'pig', 'eel']; for (let j = 0; j < 5; j++) await put(words[rand(0, words.length - 1)] + rand(1, 9), rand(1, 99), true); draw(); msg.innerHTML = 'Inserted 5 random keys'; }
      } finally { busy = false; }
    });
    $('#hm-mode', root).addEventListener('change', (e) => { mode = e.target.value; cap = 8; reset(); ['apple', 'banana', 'cherry'].forEach((k, i) => put(k, i + 1, true)); draw(); });
    reset(); ['apple', 'banana', 'cherry'].forEach((k, i) => put(k, i + 1, true)); draw();
  },
  code: `def two_sum(nums, target):
    seen = {}                       # value -> index
    for i, x in enumerate(nums):
        if target - x in seen:      # O(1) average lookup
            return [seen[target - x], i]
        seen[x] = i`,
  quiz: [
    { q: 'Average time for get/put in a well-implemented hash map?', o: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'], a: 0 },
    { q: 'Why do open-addressing tables use tombstones on delete?', o: ['To save memory', 'So later probe sequences that passed through this slot still find their keys', 'To sort keys', 'Security'], a: 1 },
    { q: 'Which is NOT a valid hash map key in Python?', o: ['"hello"', '(1, 2)', '[1, 2]', '42'], a: 2, e: 'Lists are mutable and therefore unhashable.' },
  ],
};

export default [arrays, linkedList, stack, queue, monoStack, monoQueue, hashMap];
