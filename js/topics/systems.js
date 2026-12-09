import { $, $$, tabs, codeBlock, callout, cards, table, arch, every, rand, clamp, esc, toast, sleep } from '../core.js';

// ============================================================ CAP theorem
const cap = {
  id: 'cap', section: 'systems', group: 'Distributed fundamentals', title: 'CAP Theorem & PACELC', icon: '🔺', level: 'Intermediate',
  tags: ['consistency', 'availability', 'partition tolerance', 'PACELC', 'distributed systems'],
  summary: 'During a network partition you must choose: consistent or available. Simulate it.',
  tldr: 'The <b>CAP theorem</b>: a distributed data store can\'t simultaneously guarantee <b>C</b>onsistency (every read sees the latest write), <b>A</b>vailability (every request gets a non-error response) and <b>P</b>artition tolerance. Networks <i>will</i> partition, so in practice the choice is <b>CP or AP</b> <i>while a partition is happening</i>.',
  html: `<h3>Partition simulator</h3>
  <div class="panel"><div class="row"><label>System type <select id="cap-mode"><option value="CP">CP — e.g. ZooKeeper, etcd, HBase</option><option value="AP">AP — e.g. Cassandra, DynamoDB, CouchDB</option></select></label><button class="btn bad" id="cap-cut">✂️ Cut network</button></div>
  <div class="viz-box"><div class="flex-center" id="cap-nodes"></div><div class="row center"><button class="btn primary" id="cap-w">Client A: write x = <span id="cap-nv">2</span> → Node 1</button><button class="btn" id="cap-r">Client B: read x ← Node 2</button></div><div class="log" id="cap-log"></div></div></div>
  <h3>The triangle</h3>
  ${table(['Choice', 'During a partition…', 'Good for', 'Examples'], [['CP', 'refuses requests it can\'t make consistent (errors / timeouts)', 'banking ledgers, locks, leader election, inventory', 'ZooKeeper, etcd, Consul, HBase, MongoDB (default)'], ['AP', 'keeps answering, possibly with stale data; reconciles later', 'shopping carts, social feeds, DNS, likes counters', 'Cassandra, DynamoDB, Riak, CouchDB'], ['CA', 'only possible if partitions never happen — i.e. a single node', 'a single-server RDBMS', 'PostgreSQL on one box']])}
  <h3>PACELC — the fuller picture</h3>
  <p>CAP only talks about partitions. <b>PACELC</b> adds: <b>if P</b>artition, choose <b>A</b> or <b>C</b>; <b>E</b>lse (normal operation), choose <b>L</b>atency or <b>C</b>onsistency. Even without failures, waiting for replicas to agree costs latency.</p>
  ${table(['System', 'PACELC', 'Meaning'], [['DynamoDB, Cassandra', 'PA/EL', 'available under partition, fast otherwise'], ['BigTable, HBase', 'PC/EC', 'always consistent'], ['MongoDB', 'PA/EC', 'available in partition, consistent normally'], ['Google Spanner', 'PC/EC', 'consistent everywhere — uses atomic clocks (TrueTime) to keep latency low']])}
  <h3>Consistency models (strong → weak)</h3>
  ${cards([['Linearizable', 'Behaves like a single copy; reads see the latest write. Expensive.', '🔒'], ['Sequential', 'Everyone sees the same order of operations.', '📋'], ['Causal', 'Cause-and-effect ordering preserved (reply after the message).', '➡️'], ['Read-your-writes', 'You always see your own updates.', '🪞'], ['Eventual', 'If writes stop, all replicas converge… eventually.', '⏳']])}`,
  mount(root) {
    let cut = false, n1 = 1, n2 = 1, nv = 2, pending = false;
    const L = (m, c = '') => $('#cap-log', root).insertAdjacentHTML('afterbegin', `<div class="${c}">${m}</div>`);
    const draw = () => {
      $('#cap-nodes', root).innerHTML = `<div class="srv" style="width:150px"><div style="font-size:1.6rem">🗄️</div><b>Node 1</b><div class="mono">x = ${n1}</div></div>
        <div style="width:140px;text-align:center"><div style="height:4px;border-radius:4px;background:${cut ? 'repeating-linear-gradient(90deg,var(--bad) 0 8px,transparent 8px 16px)' : 'var(--good)'}"></div><div class="small ${cut ? '' : 'muted'}" style="color:${cut ? 'var(--bad)' : ''}">${cut ? '⚡ partitioned' : 'replicating'}</div></div>
        <div class="srv" style="width:150px"><div style="font-size:1.6rem">🗄️</div><b>Node 2</b><div class="mono">x = ${n2}${n1 !== n2 ? ' <span class="badge-pill warn">stale</span>' : ''}</div></div>`;
      $('#cap-cut', root).textContent = cut ? '🔗 Heal network' : '✂️ Cut network';
      $('#cap-nv', root).textContent = nv;
    };
    $('#cap-cut', root).addEventListener('click', () => {
      cut = !cut;
      if (!cut) { if (n1 !== n2) { n2 = n1; L(`🔗 Partition healed → nodes reconcile (last-write-wins): Node 2 x = ${n1}`, 'ok'); } else L('🔗 Network healed', 'ok'); }
      else L('✂️ Network partition! Nodes can\'t talk to each other.', 'err');
      draw();
    });
    $('#cap-w', root).addEventListener('click', () => {
      const mode = $('#cap-mode', root).value;
      if (!cut) { n1 = n2 = nv; L(`write x=${nv} → Node 1 replicated to Node 2 → ✔ ack`, 'ok'); }
      else if (mode === 'CP') L(`write x=${nv} → Node 1 can\'t reach a quorum → ❌ <b>rejected</b> (chose Consistency over Availability)`, 'err');
      else { n1 = nv; L(`write x=${nv} → Node 1 accepts locally → ✔ ack (will sync later; chose Availability)`, 'warn'); }
      nv++; draw();
    });
    $('#cap-r', root).addEventListener('click', () => {
      const mode = $('#cap-mode', root).value;
      if (!cut) L(`read from Node 2 → x = ${n2} ✔ (consistent)`, 'ok');
      else if (mode === 'CP') L('read from Node 2 → ❌ <b>error / timeout</b>: can\'t confirm it\'s up to date', 'err');
      else L(`read from Node 2 → x = ${n2} ${n1 !== n2 ? '⚠️ <b>stale!</b> (available but not consistent)' : '✔'}`, n1 !== n2 ? 'warn' : 'ok');
    });
    $('#cap-mode', root).addEventListener('change', () => L(`Switched to ${$('#cap-mode', root).value} mode`, 'info'));
    draw(); L('Try: cut the network, then write and read in both modes.', 'info');
  },
  quiz: [
    { q: 'During a partition, a CP system will…', o: ['Return stale data', 'Reject or time out some requests', 'Lose data', 'Become CA'], a: 1 },
    { q: 'A shopping cart that must always accept "add to cart" should favour…', o: ['CP', 'AP', 'CA', 'None'], a: 1 },
    { q: 'PACELC says that even without partitions there\'s a trade-off between…', o: ['Cost and speed', 'Latency and consistency', 'Availability and durability', 'Reads and writes'], a: 1 },
  ],
};

// ============================================================ ACID vs BASE
const acid = {
  id: 'acid', section: 'systems', group: 'Distributed fundamentals', title: 'ACID, BASE & Isolation Levels', icon: '🏦', level: 'Intermediate',
  tags: ['transactions', 'isolation', 'dirty read', 'phantom', 'SQL vs NoSQL'],
  summary: 'What transactions guarantee, and which anomalies each isolation level allows.',
  tldr: '<b>ACID</b> transactions are <b>A</b>tomic (all or nothing), <b>C</b>onsistent (rules hold), <b>I</b>solated (concurrent transactions don\'t trip over each other) and <b>D</b>urable (committed data survives crashes). <b>BASE</b> systems trade some of that for scale: <b>B</b>asically <b>A</b>vailable, <b>S</b>oft state, <b>E</b>ventually consistent.',
  html: `${cards([['Atomicity', 'Transfer $100: debit AND credit both happen, or neither. Implemented with undo logs / WAL.', '⚛️'], ['Consistency', 'Constraints (balance ≥ 0, foreign keys) are never violated after a commit.', '📏'], ['Isolation', 'Concurrent transactions behave as if run in some serial order (depending on level).', '🧍'], ['Durability', 'Once committed, it survives power loss — write-ahead log fsync\'d to disk.', '💾']])}
  <h3>Isolation levels — click a level</h3><div class="panel" id="iso"></div>
  ${table(['', 'ACID (most SQL DBs)', 'BASE (many NoSQL stores)'], [['Priority', 'correctness', 'availability & scale'], ['Consistency', 'strong, immediate', 'eventual'], ['Scaling', 'vertical first; sharding is hard', 'horizontal by design'], ['Use for', 'payments, orders, inventory', 'feeds, analytics, sessions, logs']])}`,
  mount(root) {
    const levels = ['Read Uncommitted', 'Read Committed', 'Repeatable Read', 'Serializable'];
    const anomalies = [['Dirty read', 'Reading another transaction\'s uncommitted change, which may be rolled back.', 1], ['Non-repeatable read', 'Reading the same row twice gives different values because someone committed in between.', 2], ['Phantom read', 'Re-running a range query returns new rows inserted by someone else.', 3], ['Write skew', 'Two transactions read overlapping data and make disjoint writes that together break a rule (two doctors both go off-call).', 4]];
    const h = $('#iso', root);
    const draw = (lv) => {
      h.innerHTML = `<div class="row center">${levels.map((l, i) => `<button class="btn ${i === lv ? 'on' : ''}" data-lv="${i}">${l}</button>`).join('')}</div>
      <div class="mini-cards">${anomalies.map(([n, d, fix]) => { const prevented = lv + 1 >= fix; return `<div class="mini-card" style="border-color:${prevented ? 'var(--good)' : 'var(--bad)'}"><div class="mc-t">${prevented ? '🛡️' : '⚠️'} ${n} <span class="badge-pill ${prevented ? 'good' : 'bad'}">${prevented ? 'prevented' : 'possible'}</span></div><div class="mc-d">${d}</div></div>`; }).join('')}</div>
      <div class="viz-msg">${['Fastest, almost never used.', 'Default in PostgreSQL, Oracle, SQL Server.', 'Default in MySQL InnoDB (uses MVCC snapshots; InnoDB also blocks most phantoms with gap locks).', 'Strongest: equivalent to running one at a time. Slowest — more aborts/locking.'][lv]}</div>`;
    };
    h.addEventListener('click', (e) => { if (e.target.dataset.lv) draw(+e.target.dataset.lv); });
    draw(1);
  },
  quiz: [{ q: 'Which property guarantees a committed transfer survives a crash?', o: ['Atomicity', 'Consistency', 'Isolation', 'Durability'], a: 3 }],
};

// ============================================================ Load balancing
const loadBalancing = {
  id: 'load-balancing', section: 'systems', group: 'Scaling', title: 'Load Balancing', icon: '⚖️', level: 'Beginner',
  tags: ['round robin', 'least connections', 'consistent hashing', 'L4', 'L7', 'health checks', 'nginx'],
  summary: 'Spread traffic across servers — compare algorithms and kill servers live.',
  tldr: 'A <b>load balancer</b> sits in front of a pool of servers and distributes incoming requests so no single server is overwhelmed. It also performs <b>health checks</b> and routes around failures, enabling horizontal scaling and zero-downtime deploys.',
  html: `<h3>Live simulator</h3>
  <div class="panel"><div class="row"><label>Algorithm <select id="lb-alg"><option value="rr">Round robin</option><option value="lc">Least connections</option><option value="wrr">Weighted round robin</option><option value="hash">IP hash (sticky)</option><option value="rand">Random</option></select></label><label>traffic <input type="range" id="lb-rate" min="1" max="10" value="5"></label><button class="btn" id="lb-pause">⏸ pause</button></div>
  <div class="viz-box"><div style="font-size:1.8rem">👥 → ⚖️</div><div class="server-grid" id="lb-srv"></div><div class="viz-msg">Click a server to crash/recover it. Server C is twice as powerful (weight 2). Some requests are slow (🐢).</div></div><div class="stat-row" id="lb-stats" style="margin-top:10px"></div></div>
  ${table(['Algorithm', 'How', 'Best when'], [['Round robin', 'next server in order', 'identical servers, similar requests'], ['Weighted RR', 'bigger servers get more turns', 'mixed hardware'], ['Least connections', 'server with fewest active requests', 'requests vary in duration (websockets, uploads)'], ['IP / consistent hash', 'hash(client) → server', 'sticky sessions, local caches'], ['Least response time', 'fastest + fewest active', 'latency-sensitive APIs'], ['Power of two choices', 'pick 2 at random, take the less loaded', 'huge fleets — simple & near-optimal']])}
  ${cards([['Layer 4 (transport)', 'Routes by IP/port, very fast, no HTTP awareness. e.g. AWS NLB.', '🚚'], ['Layer 7 (application)', 'Reads HTTP: route /api vs /images, cookies, headers. e.g. Nginx, HAProxy, AWS ALB, Envoy.', '🧠'], ['Health checks', 'Ping /health every few seconds; eject failing nodes.', '❤️‍🩹'], ['DNS / global LB', 'GeoDNS & anycast send users to the nearest region.', '🌍'], ['Avoid a single point of failure', 'Run LBs in active-passive pairs with a floating IP.', '👯']])}`,
  mount(root) {
    const S = [{ n: 'A', w: 1, up: true, act: 0, tot: 0 }, { n: 'B', w: 1, up: true, act: 0, tot: 0 }, { n: 'C', w: 2, up: true, act: 0, tot: 0 }, { n: 'D', w: 1, up: true, act: 0, tot: 0 }];
    let rr = 0, wseq = 0, paused = false, dropped = 0, total = 0, tick = 0;
    const box = $('#lb-srv', root);
    const draw = (flash) => {
      box.innerHTML = S.map((s, i) => { const cap = 6 * s.w, pct = Math.min(100, (s.act / cap) * 100); return `<div class="srv ${s.up ? '' : 'down'} ${i === flash ? 'flash' : ''}" data-i="${i}"><div style="font-size:1.4rem">${s.up ? '🖥️' : '💥'}</div><b>Server ${s.n}</b>${s.w > 1 ? ' <span class="badge-pill">×2</span>' : ''}<div class="small muted">${s.act} active · ${s.tot} total</div><div class="load"><i style="width:${pct}%;background:${pct > 80 ? 'var(--bad)' : pct > 50 ? 'var(--warn)' : 'var(--good)'}"></i></div></div>`; }).join('');
      $('#lb-stats', root).innerHTML = `<div class="stat"><b>${total}</b><span>requests</span></div><div class="stat"><b style="color:var(--bad)">${dropped}</b><span>failed</span></div><div class="stat"><b>${Math.max(...S.map((s) => s.act))}</b><span>max active</span></div>`;
    };
    box.addEventListener('click', (e) => { const s = e.target.closest('.srv'); if (!s) return; const x = S[+s.dataset.i]; x.up = !x.up; if (!x.up) x.act = 0; draw(); toast(x.up ? `Server ${x.n} recovered — health check passes` : `Server ${x.n} crashed — LB stops routing to it`, x.up ? 'good' : 'bad'); });
    const pick = (alg, ip) => {
      const up = S.map((s, i) => [s, i]).filter(([s]) => s.up); if (!up.length) return -1;
      if (alg === 'rr') { rr = (rr + 1) % up.length; return up[rr][1]; }
      if (alg === 'wrr') { const seq = up.flatMap(([s, i]) => Array(s.w).fill(i)); wseq = (wseq + 1) % seq.length; return seq[wseq]; }
      if (alg === 'lc') return up.reduce((b, c) => (c[0].act / c[0].w < b[0].act / b[0].w ? c : b))[1];
      if (alg === 'hash') return up[ip % up.length][1];
      return up[rand(0, up.length - 1)][1];
    };
    every(100, () => {
      if (paused) return; tick++;
      const rate = +$('#lb-rate', root).value;
      if (tick % Math.max(1, 11 - rate) !== 0) return;
      total++; const slow = Math.random() < 0.2; const i = pick($('#lb-alg', root).value, rand(1, 6));
      if (i < 0) { dropped++; return draw(); }
      const s = S[i]; s.act++; s.tot++; draw(i);
      setTimeout(() => { if (s.act > 0) s.act--; }, (slow ? 4000 : 900) / s.w);
    }, box);
    every(300, () => !paused && draw(), box);
    $('#lb-pause', root).addEventListener('click', (e) => { paused = !paused; e.target.textContent = paused ? '▶ resume' : '⏸ pause'; });
    draw();
  },
  quiz: [{ q: 'Requests have wildly different durations. Which algorithm balances best?', o: ['Round robin', 'Least connections', 'Random', 'IP hash'], a: 1 }, { q: 'Routing /api/* and /static/* to different pools requires a…', o: ['Layer 4 LB', 'Layer 7 LB', 'DNS server', 'CDN only'], a: 1 }],
};

// ============================================================ Caching
const caching = {
  id: 'caching', section: 'systems', group: 'Scaling', title: 'Caching Strategies', icon: '⚡', level: 'Intermediate',
  tags: ['cache-aside', 'write-through', 'write-back', 'TTL', 'eviction', 'Redis', 'CDN', 'invalidation'],
  summary: 'Keep hot data close. Tune cache size and eviction and watch the hit rate.',
  tldr: 'A <b>cache</b> stores copies of frequently-read data in a faster layer (memory, CDN edge, browser) so most requests skip the slow source of truth. The hard parts are <b>what to evict</b> and <b>keeping it fresh</b> (invalidation).',
  html: `<h3>Cache-aside read path</h3><div id="ca-arch"></div><div class="row"><button class="btn primary" id="ca-req">Send GET /user/42</button><span class="muted small">First request misses, second hits.</span></div>
  <h3>Hit-rate simulator</h3>
  <div class="panel"><div class="row"><label>cache size <input type="range" id="cs-size" min="1" max="30" value="8"> <b id="cs-sz">8</b></label><label>eviction <select id="cs-ev"><option>LRU</option><option>LFU</option><option>FIFO</option><option>Random</option></select></label><label>traffic skew <select id="cs-skew"><option value="1.1">Zipf (realistic)</option><option value="0">Uniform</option></select></label><button class="btn" id="cs-run">Run 2,000 requests</button></div>
  <div class="stat-row" id="cs-out"></div></div>
  <h3>Write strategies</h3>
  ${table(['Strategy', 'How', 'Pros', 'Cons'], [['Cache-aside (lazy)', 'app reads cache; on miss reads DB & fills cache; writes go to DB and invalidate', 'simple, only caches what\'s used', 'first read is slow; stale window'], ['Read-through', 'cache itself loads from DB on miss', 'cleaner app code', 'cache needs DB access'], ['Write-through', 'write to cache and DB synchronously', 'cache always fresh', 'slower writes'], ['Write-back (behind)', 'write to cache, flush to DB later', 'very fast writes', 'data loss if cache dies'], ['Write-around', 'write only to DB', 'no cache pollution by one-off writes', 'next read misses']])}
  ${cards([['Browser cache', 'Cache-Control, ETag headers.', '🌐'], ['CDN', 'Static assets & pages at edge locations near users.', '🛰️'], ['App / distributed cache', 'Redis, Memcached in front of the DB.', '🧱'], ['DB buffer pool', 'Hot pages kept in RAM by the DB itself.', '🗄️'], ['Thundering herd', 'Hot key expires → thousands hit the DB. Fix: request coalescing, jittered TTLs, early refresh.', '🐃'], ['“Two hard things”', 'Cache invalidation and naming things (and off-by-one errors).', '😅']])}`,
  mount(root) {
    const A = arch($('#ca-arch', root), { w: 720, h: 200, nodes: [
      { id: 'c', label: 'Client', icon: '👤', x: 80, y: 100, kind: 'client', info: 'Makes the request.' },
      { id: 'app', label: 'App server', icon: '🖥️', x: 280, y: 100, info: 'Checks the cache first; on a miss, reads the DB and populates the cache with a TTL.' },
      { id: 'cache', label: 'Redis', icon: '⚡', sub: '~1 ms', x: 500, y: 40, kind: 'store', info: 'In-memory key-value store. Sub-millisecond reads.' },
      { id: 'db', label: 'Database', icon: '🗄️', sub: '~20-100 ms', x: 500, y: 160, kind: 'db', info: 'Source of truth. Slower and expensive to scale.' } ],
      edges: [['c', 'app'], ['app', 'cache'], ['app', 'db']] });
    let cached = false;
    $('#ca-req', root).addEventListener('click', async (e) => {
      e.target.disabled = true; await A.send(['c', 'app', 'cache']);
      if (cached) { A.mark('cache', 'ok'); await A.send(['cache', 'app', 'c'], { cls: 'good' }); toast('Cache HIT — 1 ms ⚡', 'good'); }
      else { A.mark('cache', 'down'); await A.send(['cache', 'app'], { cls: 'bad' }); A.mark('cache', 'down', false); await A.send(['app', 'db']); await A.send(['db', 'app'], { cls: 'warn' }); await A.send(['app', 'cache'], { cls: 'warn', label: 'SET' }); await A.send(['app', 'c'], { cls: 'good' }); toast('Cache MISS — 80 ms, cache now populated', 'bad'); cached = true; setTimeout(() => (cached = false), 15000); }
      A.clearMarks('ok'); e.target.disabled = false;
    });
    const sim = () => {
      const size = +$('#cs-size', root).value, ev = $('#cs-ev', root).value, s = +$('#cs-skew', root).value, K = 100;
      $('#cs-sz', root).textContent = size;
      const w = Array.from({ length: K }, (_, i) => (s ? 1 / Math.pow(i + 1, s) : 1)), W = w.reduce((a, b) => a + b, 0);
      const draw = () => { let r = Math.random() * W; for (let i = 0; i < K; i++) { r -= w[i]; if (r <= 0) return i; } return K - 1; };
      const cache = new Map(); let hits = 0, t = 0;
      for (let q = 0; q < 2000; q++) {
        const k = draw(); t++;
        if (cache.has(k)) { hits++; const e = cache.get(k); e.last = t; e.freq++; continue; }
        if (cache.size >= size) { let victim; const arr = [...cache.entries()];
          if (ev === 'LRU') victim = arr.reduce((a, b) => (b[1].last < a[1].last ? b : a))[0];
          else if (ev === 'LFU') victim = arr.reduce((a, b) => (b[1].freq < a[1].freq ? b : a))[0];
          else if (ev === 'FIFO') victim = arr.reduce((a, b) => (b[1].born < a[1].born ? b : a))[0];
          else victim = arr[rand(0, arr.length - 1)][0];
          cache.delete(victim); }
        cache.set(k, { last: t, freq: 1, born: t });
      }
      const hr = hits / 2000, lat = hr * 1 + (1 - hr) * 50;
      $('#cs-out', root).innerHTML = `<div class="stat"><b style="color:var(--good)">${(hr * 100).toFixed(1)}%</b><span>hit rate</span></div><div class="stat"><b>${lat.toFixed(1)} ms</b><span>avg latency</span></div><div class="stat"><b>${2000 - hits}</b><span>DB queries</span></div><div class="stat"><b>${size}/${K}</b><span>keys cached</span></div>`;
    };
    ['#cs-size', '#cs-ev', '#cs-skew'].forEach((s) => $(s, root).addEventListener('input', sim)); $('#cs-run', root).addEventListener('click', sim); sim();
  },
  quiz: [{ q: 'Write-back caching risks…', o: ['Stale reads', 'Data loss if the cache node fails before flushing', 'Slow writes', 'Cache misses'], a: 1 }, { q: 'Why does a small cache often get a high hit rate in practice?', o: ['Compression', 'Access patterns are skewed (a few keys are very popular)', 'TTL', 'Replication'], a: 1 }],
};

// ============================================================ Consistent hashing
const consistentHashing = {
  id: 'consistent-hashing', section: 'systems', group: 'Scaling', title: 'Consistent Hashing', icon: '💍', level: 'Advanced',
  tags: ['hash ring', 'virtual nodes', 'sharding', 'rebalancing', 'DynamoDB', 'Cassandra'],
  summary: 'Add or remove servers and move only ~1/n of the keys — a hash ring you can play with.',
  tldr: 'With plain <code>hash(key) % N</code>, changing N remaps almost <b>every</b> key. <b>Consistent hashing</b> places servers and keys on a ring; each key belongs to the next server clockwise. Adding or removing a server only moves the keys in one arc — about <b>1/N</b> of them.',
  html: `<div class="panel"><div class="row"><button class="btn primary" id="ch-add">+ add server</button><button class="btn bad" id="ch-rm">− remove server</button><label><input type="checkbox" id="ch-v"> 3 virtual nodes per server</label></div>
  <div class="ring-wrap"><div id="ch-ring"></div><div style="min-width:240px"><div class="stat-row" id="ch-stats"></div><div class="log" id="ch-log" style="margin-top:10px"></div></div></div></div>
  ${cards([['Virtual nodes', 'Each server appears at many ring positions → smoother load and fairer redistribution.', '👥'], ['Used by', 'DynamoDB, Cassandra, Riak, Memcached clients, Discord, Akamai CDN.', '🏢'], ['Alternatives', 'Rendezvous (HRW) hashing; jump consistent hash.', '🔀']])}`,
  mount(root) {
    const H = (s) => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
    const colors = ['#8b6cff', '#22d3ee', '#34d399', '#fbbf24', '#f472b6', '#fb923c', '#60a5fa', '#a3e635'];
    let servers = ['S0', 'S1', 'S2'], nextId = 3;
    const keys = Array.from({ length: 40 }, (_, i) => 'key' + i);
    let prev = null;
    const owner = () => {
      const vn = $('#ch-v', root).checked ? 3 : 1;
      const pts = servers.flatMap((s) => Array.from({ length: vn }, (_, v) => ({ s, p: H(s + '#' + v) }))).sort((a, b) => a.p - b.p);
      const map = {}; keys.forEach((k) => { const p = H(k); map[k] = (pts.find((x) => x.p >= p) || pts[0]).s; });
      return { pts, map };
    };
    const draw = (msg) => {
      const { pts, map } = owner(); const R = 120, cx = 150, cy = 150; let moved = 0;
      if (prev) keys.forEach((k) => { if (prev[k] !== map[k]) moved++; });
      const col = (s) => colors[+s.slice(1) % colors.length];
      let s = `<svg viewBox="0 0 300 300" style="width:300px"><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="var(--border2)" stroke-width="3"/>`;
      keys.forEach((k) => { const a = H(k) * 2 * Math.PI - Math.PI / 2; const mv = prev && prev[k] !== map[k]; s += `<circle cx="${cx + (R - 16) * Math.cos(a)}" cy="${cy + (R - 16) * Math.sin(a)}" r="${mv ? 5 : 3.5}" fill="${col(map[k])}" ${mv ? 'stroke="#fff" stroke-width="1.5"' : ''}/>`; });
      pts.forEach(({ s: sv, p }) => { const a = p * 2 * Math.PI - Math.PI / 2; s += `<g transform="translate(${cx + R * Math.cos(a)},${cy + R * Math.sin(a)})"><rect x="-15" y="-10" width="30" height="20" rx="6" fill="${col(sv)}"/><text text-anchor="middle" dy="0.35em" font-size="10" font-weight="800" fill="#0a0e1c">${sv}</text></g>`; });
      s += `<text x="${cx}" y="${cy}" text-anchor="middle" fill="var(--muted)" font-size="11">keys → next server clockwise</text></svg>`;
      $('#ch-ring', root).innerHTML = s;
      const cnt = {}; servers.forEach((x) => (cnt[x] = 0)); keys.forEach((k) => cnt[map[k]]++);
      const modMoved = prev ? Math.round(keys.length * (1 - 1 / Math.max(servers.length, 1))) : 0;
      $('#ch-stats', root).innerHTML = servers.map((x) => `<div class="stat" style="min-width:60px"><b style="color:${col(x)}">${cnt[x]}</b><span>${x}</span></div>`).join('');
      if (msg) $('#ch-log', root).insertAdjacentHTML('afterbegin', `<div>${msg}: <b class="ok">${moved}/${keys.length}</b> keys moved with consistent hashing <span class="err">(~${modMoved} with % N)</span></div>`);
      prev = map;
    };
    $('#ch-add', root).addEventListener('click', () => { if (servers.length >= 8) return; servers.push('S' + nextId++); draw(`+ ${servers[servers.length - 1]}`); });
    $('#ch-rm', root).addEventListener('click', () => { if (servers.length <= 1) return; const x = servers.splice(rand(0, servers.length - 1), 1)[0]; draw(`− ${x}`); });
    $('#ch-v', root).addEventListener('change', () => { prev = null; draw(); });
    draw();
  },
  quiz: [{ q: 'With 10 servers and consistent hashing, adding an 11th moves roughly…', o: ['All keys', '1/11 of keys', 'Half the keys', 'No keys'], a: 1 }],
};

// ============================================================ Sharding & replication
const sharding = {
  id: 'sharding', section: 'systems', group: 'Scaling', title: 'Replication & Sharding', icon: '🧩', level: 'Intermediate',
  tags: ['leader-follower', 'read replicas', 'partitioning', 'shard key', 'hot spots', 'quorum'],
  summary: 'Copy data for availability, split it for scale — and pick a shard key wisely.',
  tldr: '<b>Replication</b> keeps copies of the same data on several machines (availability, read scaling). <b>Sharding</b> (partitioning) splits data across machines so each holds a subset (write & storage scaling). The <b>shard key</b> decides everything: pick one that spreads load evenly.',
  html: `<h3>Choose a shard key</h3><p>10,000 orders from a marketplace. Which key spreads them evenly across 4 shards?</p>
  <div class="panel"><div class="row center" id="sk-btns"></div><div class="viz-box" id="sk-out"></div></div>
  <h3>Replication topologies</h3>
  ${table(['Topology', 'Writes go to', 'Trade-offs'], [['Leader–follower (primary–replica)', 'one leader', 'simple; replicas may lag → stale reads; failover needed'], ['Multi-leader', 'several leaders (e.g. per region)', 'low-latency writes everywhere; write conflicts to resolve'], ['Leaderless (Dynamo-style)', 'any replica; quorum W + R > N', 'highly available; read repair, hinted handoff']])}
  ${callout('<b>Quorums:</b> with N replicas, require W acks per write and R replies per read. If <b>W + R > N</b>, every read overlaps at least one replica with the latest write. Typical: N=3, W=2, R=2.', 'tip')}
  ${cards([['Range sharding', 'Keys a–f, g–m… Great for range scans; risk of hot ranges.', '📏'], ['Hash sharding', 'hash(key) % N or consistent hashing. Even spread; no range scans.', '#️⃣'], ['Directory sharding', 'A lookup service maps key → shard. Flexible; extra hop.', '📒'], ['Resharding pain', 'Moving data live is hard → over-provision logical shards up front.', '🚚'], ['Cross-shard queries', 'Joins & transactions across shards are slow → design to avoid them.', '🕸️']])}`,
  mount(root) {
    const keys = { 'hash(order_id)': () => [25, 25, 25, 25].map((x) => x + rand(-2, 2)), 'country': () => [62, 21, 11, 6], 'created_date (range)': () => [3, 6, 19, 72], 'hash(seller_id)': () => [24, 27, 22, 27].map((x, i) => (i === 1 ? 41 : x)) };
    const notes = { 'hash(order_id)': '✅ Even spread. Downside: “all orders of a seller” must query every shard (scatter-gather).', 'country': '❌ Most customers are in one country → shard 1 is a hot spot.', 'created_date (range)': '❌ All new writes hit the newest shard — a moving hot spot. Fine for archival range scans though.', 'hash(seller_id)': '⚠️ Mostly even, but one mega-seller overloads a shard (celebrity problem). Fix: split hot keys with a suffix.' };
    $('#sk-btns', root).innerHTML = Object.keys(keys).map((k) => `<button class="btn" data-k="${k}">${k}</button>`).join('');
    const show = (k) => {
      $$('[data-k]', root).forEach((b) => b.classList.toggle('on', b.dataset.k === k));
      const d = keys[k](); const m = Math.max(...d);
      $('#sk-out', root).innerHTML = `<div class="bars" style="height:160px;max-width:420px">${d.map((v, i) => `<div class="bar ${v === m && m > 35 ? 'swap' : 'done'}" style="height:${v}%"><span>${v}%</span></div>`).join('')}</div><div class="row center" style="gap:60px">${d.map((_, i) => `<span class="muted small">shard ${i + 1}</span>`).join('')}</div><div class="viz-msg">${notes[k]}</div>`;
    };
    $('#sk-btns', root).addEventListener('click', (e) => { if (e.target.dataset.k) show(e.target.dataset.k); });
    show('country');
  },
  quiz: [{ q: 'N = 5 replicas. Which (W, R) guarantees reads see the latest write?', o: ['W=2, R=2', 'W=3, R=3', 'W=1, R=3', 'W=2, R=1'], a: 1, e: 'W + R must exceed N: 3 + 3 = 6 > 5.' }],
};

// ============================================================ Containers
const containers = {
  id: 'containers', section: 'systems', group: 'Infrastructure', title: 'Containers, Docker & Kubernetes', icon: '🐳', level: 'Beginner',
  tags: ['containerisation', 'Docker', 'images', 'layers', 'Kubernetes', 'pods', 'orchestration', 'VM'],
  summary: 'Why “works on my machine” died: images, layers, and orchestration.',
  tldr: 'A <b>container</b> packages an app with everything it needs (runtime, libraries, config) and runs it as an isolated process sharing the host\'s OS kernel. Lighter than a VM — starts in milliseconds. <b>Docker</b> builds and runs them; <b>Kubernetes</b> runs thousands of them across a cluster.',
  html: `<div id="ct-tabs"></div>
  ${cards([['Image', 'Read-only template built from a Dockerfile, stored in a registry.', '📀'], ['Container', 'A running instance of an image, with a thin writable layer.', '📦'], ['Namespaces & cgroups', 'Linux kernel features that isolate processes and limit CPU/memory.', '🔒'], ['Registry', 'Docker Hub, ECR, GHCR — where images are pushed/pulled.', '🏪'], ['docker compose', 'Run multi-container apps locally (app + DB + cache).', '🎼'], ['Immutable infra', 'Never patch a running container; build a new image and replace it.', '🧊']])}`,
  mount(root) {
    tabs($('#ct-tabs', root), [
      { label: '🖥️ VM vs Container', mount: (h) => {
        h.innerHTML = `<div class="split"><div class="viz-box"><b>Virtual machines</b><div style="display:flex;gap:6px">${['A', 'B', 'C'].map((x) => `<div style="display:grid;gap:4px"><div class="layer app">App ${x}</div><div class="layer rt">Libs</div><div class="layer os">Guest OS<br/><small>~GBs</small></div></div>`).join('')}</div><div class="layer" style="width:100%;background:var(--panel3)">Hypervisor</div><div class="layer hw" style="width:100%">Host OS + Hardware</div><div class="muted small">Boot: minutes · Full OS per app · Strong isolation</div></div>
        <div class="viz-box"><b>Containers</b><div style="display:flex;gap:6px">${['A', 'B', 'C', 'D', 'E'].map((x) => `<div style="display:grid;gap:4px"><div class="layer app">App ${x}</div><div class="layer rt">Libs</div></div>`).join('')}</div><div class="layer" style="width:100%;background:var(--info-soft);border-color:var(--info)">Container runtime (Docker / containerd)</div><div class="layer os" style="width:100%">Shared host OS kernel</div><div class="layer hw" style="width:100%">Hardware</div><div class="muted small">Start: milliseconds · MBs · More per host</div></div></div>`;
      } },
      { label: '🧅 Docker layer cache', mount: (h) => {
        const good = ['FROM python:3.12-slim', 'WORKDIR /app', 'COPY requirements.txt .', 'RUN pip install -r requirements.txt', 'COPY . .', 'CMD ["python", "app.py"]'];
        const bad = ['FROM python:3.12-slim', 'WORKDIR /app', 'COPY . .', 'RUN pip install -r requirements.txt', 'CMD ["python", "app.py"]'];
        const cost = (l) => (l.startsWith('RUN pip') ? 45 : l.startsWith('FROM') ? 20 : 1);
        h.innerHTML = `<p>Each Dockerfile instruction creates a cached <b>layer</b>. When a layer changes, it <b>and every layer after it</b> must be rebuilt. Order matters! Simulate editing your source code:</p>
          <div class="row"><label><select id="dk-ord"><option value="good">✅ Copy requirements first</option><option value="bad">❌ Copy everything first</option></select></label><button class="btn primary" id="dk-edit">✏️ edit app.py & rebuild</button></div><div class="viz-box" id="dk-out"></div>`;
        const run = (edited) => {
          const L = $('#dk-ord', h).value === 'good' ? good : bad; let dirty = false, t = 0;
          $('#dk-out', h).innerHTML = L.map((l) => { if (edited && l.startsWith('COPY .')) dirty = true; const reb = edited && dirty; if (reb) t += cost(l); return `<div class="layer ${reb ? 'rebuild' : 'cached'}" style="width:100%;max-width:560px;text-align:left;font-family:var(--mono);font-size:.8rem">${reb ? '🔨' : '✅'} ${esc(l)} <span style="float:right">${reb ? `rebuilt ${cost(l)}s` : 'CACHED'}</span></div>`; }).join('') + `<div class="viz-msg">${edited ? `Build time: <b>${t}s</b>${t > 40 ? ' — dependencies reinstalled for a one-line code change 😩' : ' ⚡ dependencies came from cache'}` : 'Click “edit & rebuild”.'}</div>`;
        };
        $('#dk-edit', h).addEventListener('click', () => run(true)); $('#dk-ord', h).addEventListener('change', () => run(false)); run(false);
      } },
      { label: '☸️ Kubernetes', mount: (h) => {
        let desired = 3, pods = [{ s: 'run' }, { s: 'run' }, { s: 'run' }], cpu = 40;
        h.innerHTML = `<p>Kubernetes is a <b>control loop</b>: you declare the desired state (“3 replicas of this image”), and controllers constantly work to make reality match. Kill pods, change replicas, or push CPU to trigger the autoscaler.</p>
          <div class="panel"><div class="row"><label>replicas (desired) <input type="range" id="k8-r" min="1" max="8" value="3"> <b id="k8-rv">3</b></label><label>CPU load <input type="range" id="k8-cpu" min="5" max="100" value="40"> <b id="k8-cv">40%</b></label><label><input type="checkbox" id="k8-hpa"> HPA (target 60% CPU)</label></div>
          <div class="viz-box"><div class="server-grid" id="k8-pods"></div><div class="viz-msg" id="k8-msg">Click a pod to kill it 💀</div></div></div>
          ${cards([['Pod', 'Smallest unit: one or more containers sharing network/storage.', '🫛'], ['Deployment', 'Desired replicas + rolling updates & rollbacks.', '🚀'], ['Service', 'Stable virtual IP / DNS that load-balances to pods.', '🔗'], ['Ingress', 'HTTP routing from outside the cluster.', '🚪'], ['ConfigMap / Secret', 'Configuration injected at runtime.', '🔑'], ['HPA', 'Horizontal Pod Autoscaler adds pods when CPU/metrics rise.', '📈']])}`;
        const draw = () => { $('#k8-pods', h).innerHTML = pods.map((p, i) => `<div class="srv ${p.s === 'dead' ? 'down' : ''}" data-i="${i}" style="width:96px"><div style="font-size:1.3rem">${p.s === 'run' ? '🫛' : p.s === 'start' ? '⏳' : '💀'}</div><div class="small">${p.s === 'run' ? 'Running' : p.s === 'start' ? 'Creating' : 'Terminated'}</div><div class="load"><i style="width:${p.s === 'run' ? Math.min(100, cpu * 3 / Math.max(1, pods.filter((x) => x.s === 'run').length)) : 0}%"></i></div></div>`).join(''); $('#k8-rv', h).textContent = desired; };
        const msg = (m) => ($('#k8-msg', h).innerHTML = m);
        $('#k8-pods', h).addEventListener('click', (e) => { const s = e.target.closest('.srv'); if (!s) return; const p = pods[+s.dataset.i]; if (p.s !== 'run') return; p.s = 'dead'; draw(); msg('💀 Pod killed! ReplicaSet controller notices actual (' + pods.filter((x) => x.s === 'run').length + ') ≠ desired (' + desired + ')…'); });
        every(900, () => {
          if ($('#k8-hpa', h).checked) { const per = cpu * 3 / Math.max(1, pods.filter((x) => x.s === 'run').length); const want = clamp(Math.ceil((cpu * 3) / 60), 1, 8); if (want !== desired) { desired = want; $('#k8-r', h).value = want; msg(`📈 HPA: per-pod CPU ≈ ${Math.round(per)}% → scaling to <b>${want}</b> replicas`); } }
          pods = pods.filter((p) => p.s !== 'dead');
          pods.forEach((p) => { if (p.s === 'start') p.s = 'run'; });
          const live = pods.length;
          if (live < desired) { pods.push({ s: 'start' }); msg(`🔁 Reconciling: creating pod (${live + 1}/${desired})`); }
          else if (live > desired) { pods.pop(); msg(`⬇️ Scaling down to ${desired}`); }
          draw();
        }, h);
        $('#k8-r', h).addEventListener('input', (e) => { desired = +e.target.value; $('#k8-hpa', h).checked = false; draw(); });
        $('#k8-cpu', h).addEventListener('input', (e) => { cpu = +e.target.value; $('#k8-cv', h).textContent = cpu + '%'; });
        draw();
      } },
    ]);
  },
  code: `# Dockerfile — dependencies before source for better caching
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8000
CMD ["gunicorn", "-b", "0.0.0.0:8000", "app:server"]`, lang: 'dockerfile',
  quiz: [{ q: 'Containers on one host share the…', o: ['Guest OS', 'Host OS kernel', 'Hypervisor only', 'Nothing'], a: 1 }, { q: 'You change one line of app code. Why reinstall all dependencies?', o: ['Docker always does', 'Because COPY . . came before RUN pip install, invalidating its cache', 'Registry policy', 'Kubernetes requires it'], a: 1 }],
};

// ============================================================ Microservices
const microservices = {
  id: 'microservices', section: 'systems', group: 'Architecture', title: 'Monolith vs Microservices', icon: '🧬', level: 'Intermediate',
  tags: ['microservices', 'monolith', 'API gateway', 'service discovery', 'circuit breaker', 'saga'],
  summary: 'Split an app into independently deployable services — and see what breaks when one dies.',
  tldr: 'A <b>monolith</b> is one deployable unit containing every feature. <b>Microservices</b> split features into small, independently deployable services that own their data and talk over the network. You gain team autonomy and independent scaling — and pay with distributed-systems complexity.',
  html: `<div class="panel"><div class="row"><button class="btn on" data-arch="mono">🏛️ Monolith</button><button class="btn" data-arch="micro">🧬 Microservices</button><span class="spacer"></span><span class="muted small">Click a component to crash it, then use the app.</span></div>
  <div id="ms-arch"></div><div class="row center">${['🔐 Log in', '🛍️ Browse products', '🛒 Checkout', '📦 Track order'].map((a, i) => `<button class="btn" data-use="${i}">${a}</button>`).join('')}</div><div class="log" id="ms-log"></div></div>
  ${table(['', 'Monolith', 'Microservices'], [['Deploy', 'all-or-nothing', 'each service independently'], ['Scaling', 'scale everything together', 'scale hot services only'], ['Failure', 'a memory leak can take down all features', 'isolated (with timeouts & circuit breakers)'], ['Data', 'one shared DB, easy joins & transactions', 'DB per service; sagas & eventual consistency'], ['Complexity', 'in the code', 'in the network: latency, retries, tracing'], ['Best for', 'small teams, new products', 'many teams, large scale']])}
  ${cards([['API gateway', 'Single entry: auth, rate limiting, routing to services.', '🚪'], ['Service discovery', 'Consul / k8s DNS tells services where others live.', '🧭'], ['Circuit breaker', 'Stop calling a failing service; fail fast & fall back.', '🔌'], ['Saga pattern', 'Distributed transaction as steps + compensating actions.', '📜'], ['Observability', 'Distributed tracing (OpenTelemetry), central logs, metrics.', '🔭'], ['Start monolith-first', 'Split along clear domain boundaries once they\'re understood.', '🏁']])}`,
  mount(root) {
    let mode = 'mono'; const down = new Set();
    const feats = [['Log in', ['auth']], ['Browse products', ['catalog']], ['Checkout', ['orders', 'payments', 'catalog']], ['Track order', ['orders']]];
    const draw = () => {
      const nodes = mode === 'mono'
        ? [{ id: 'c', label: 'Users', icon: '👥', x: 90, y: 140, kind: 'client' }, { id: 'app', label: 'Monolith', icon: '🏛️', sub: 'auth·catalog·orders·payments', x: 380, y: 140, info: 'One process, one deploy. Every module shares memory and the database.' }, { id: 'db', label: 'Shared DB', icon: '🗄️', x: 640, y: 140, kind: 'db' }]
        : [{ id: 'c', label: 'Users', icon: '👥', x: 70, y: 150, kind: 'client' }, { id: 'gw', label: 'API Gateway', icon: '🚪', x: 220, y: 150, info: 'Routes requests, handles auth tokens and rate limiting.' },
          { id: 'auth', label: 'Auth', icon: '🔐', x: 420, y: 40 }, { id: 'catalog', label: 'Catalog', icon: '🛍️', x: 420, y: 115 }, { id: 'orders', label: 'Orders', icon: '📦', x: 420, y: 190 }, { id: 'payments', label: 'Payments', icon: '💳', x: 420, y: 265 },
          { id: 'q', label: 'Event bus', icon: '📨', x: 640, y: 228, kind: 'queue', info: 'Kafka/RabbitMQ: OrderPlaced events notify other services asynchronously.' }, { id: 'dbs', label: 'DB per service', icon: '🗄️', x: 640, y: 77, kind: 'db' }];
      const edges = mode === 'mono' ? [['c', 'app'], ['app', 'db']] : [['c', 'gw'], ['gw', 'auth'], ['gw', 'catalog'], ['gw', 'orders'], ['orders', 'payments'], ['orders', 'q', '', { dashed: true }], ['auth', 'dbs', '', { dashed: true }], ['catalog', 'dbs', '', { dashed: true }]];
      const A = arch($('#ms-arch', root), { nodes, edges, w: 740, h: mode === 'mono' ? 260 : 310, info: false });
      down.forEach((d) => A.mark(d, 'down'));
      A.svg.addEventListener('click', (e) => { const g = e.target.closest('.anode'); if (!g) return; const id = g.dataset.id; if (['c', 'db', 'dbs', 'q'].includes(id)) return; down.has(id) ? down.delete(id) : down.add(id); A.mark(id, 'down', down.has(id)); log(down.has(id) ? `💥 ${id} crashed` : `✅ ${id} restarted`, down.has(id) ? 'err' : 'ok'); });
    };
    const log = (m, c) => $('#ms-log', root).insertAdjacentHTML('afterbegin', `<div class="${c}">${m}</div>`);
    root.querySelector('.panel').addEventListener('click', (e) => {
      if (e.target.dataset.arch) { mode = e.target.dataset.arch; down.clear(); $$('[data-arch]', root).forEach((b) => b.classList.toggle('on', b.dataset.arch === mode)); draw(); }
      if (e.target.dataset.use) {
        const [name, deps] = feats[+e.target.dataset.use];
        if (mode === 'mono') log(down.has('app') ? `❌ ${name}: whole site is down (single point of failure)` : `✔ ${name} works`, down.has('app') ? 'err' : 'ok');
        else { const bad = deps.filter((d) => down.has(d)); log(bad.length ? `❌ ${name} fails — depends on ${bad.join(', ')}. Other features still work!` : `✔ ${name} works`, bad.length ? 'err' : 'ok'); }
      }
    });
    draw();
  },
  quiz: [{ q: 'The main operational cost of microservices is…', o: ['Bigger binaries', 'Network & distributed-systems complexity', 'Less code reuse', 'Slower CPUs'], a: 1 }, { q: 'A distributed transaction across Orders and Payments is usually handled with…', o: ['Two-phase commit always', 'The Saga pattern', 'A shared DB lock', 'Retries only'], a: 1 }],
};

// ============================================================ Message queues
const queues = {
  id: 'message-queues', section: 'systems', group: 'Architecture', title: 'Message Queues & Pub/Sub', icon: '📨', level: 'Intermediate',
  tags: ['Kafka', 'RabbitMQ', 'SQS', 'async', 'backpressure', 'at-least-once', 'idempotency'],
  summary: 'Decouple producers from consumers. Tune rates and watch the backlog.',
  tldr: 'A <b>message queue</b> lets a producer hand off work and move on; consumers process it at their own pace. Queues absorb traffic spikes, decouple services, and enable retries. <b>Pub/sub</b> broadcasts each message to every subscribed group.',
  html: `<div class="panel"><div class="row"><label>producer rate <input type="range" id="mq-p" min="1" max="20" value="8"> <b id="mq-pv"></b>/s</label><label>consumers <input type="range" id="mq-c" min="1" max="8" value="2"> <b id="mq-cv"></b></label><span class="muted small">each consumer handles 3 msg/s</span></div>
  <div class="viz-box"><div class="flex-center"><div style="font-size:2rem">🏭</div><div style="flex:1;min-width:200px;max-width:440px"><div class="arr-label">queue depth: <b id="mq-d">0</b></div><div style="height:26px;background:var(--panel3);border-radius:8px;overflow:hidden"><div id="mq-bar" style="height:100%;width:0;background:var(--grad);transition:width .3s"></div></div></div><div id="mq-cons" style="font-size:1.4rem"></div></div><div class="viz-msg" id="mq-msg"></div></div></div>
  ${table(['', 'Point-to-point queue', 'Pub/sub (topics)'], [['Delivery', 'each message to ONE consumer', 'each message to EVERY subscriber group'], ['Use for', 'job/task queues', 'events: OrderPlaced → email, analytics, inventory'], ['Examples', 'SQS, RabbitMQ queues, Celery', 'Kafka topics, SNS, Google Pub/Sub, Redis streams']])}
  ${cards([['Delivery guarantees', 'At-most-once, at-least-once (common), exactly-once (hard, needs idempotency/transactions).', '📬'], ['Idempotency', 'Consumers must handle duplicates safely: dedupe by message ID.', '🔁'], ['Dead-letter queue', 'Messages that keep failing go to a DLQ for inspection.', '☠️'], ['Ordering', 'Kafka guarantees order per partition — pick the partition key carefully.', '🔢'], ['Backpressure', 'If consumers lag, scale them out or slow producers.', '🚰'], ['Kafka = log', 'Messages are retained; consumers track offsets and can replay.', '📜']])}`,
  mount(root) {
    let depth = 0;
    const draw = () => {
      const p = +$('#mq-p', root).value, c = +$('#mq-c', root).value; $('#mq-pv', root).textContent = p; $('#mq-cv', root).textContent = c;
      $('#mq-cons', root).innerHTML = '👷'.repeat(c);
      $('#mq-d', root).textContent = Math.round(depth); $('#mq-bar', root).style.width = Math.min(100, depth) + '%';
      const net = p - c * 3; $('#mq-msg', root).innerHTML = net > 0 ? `⚠️ Producing ${p}/s but consuming ${c * 3}/s → backlog grows by ${net}/s. Add consumers!` : `✅ Consumers keep up (${c * 3}/s ≥ ${p}/s). Spikes would be absorbed by the queue.`;
    };
    every(250, () => { const p = +$('#mq-p', root).value, c = +$('#mq-c', root).value; depth = clamp(depth + (p - c * 3) / 4 + (Math.random() - 0.5), 0, 200); draw(); }, $('#mq-cons', root));
    draw();
  },
  quiz: [{ q: 'With at-least-once delivery, consumers must be…', o: ['Fast', 'Idempotent', 'Stateless', 'Ordered'], a: 1 }],
};

// ============================================================ Rate limiting
const rateLimit = {
  id: 'rate-limiting', section: 'systems', group: 'Architecture', title: 'Rate Limiting', icon: '🚦', level: 'Intermediate',
  tags: ['token bucket', 'leaky bucket', 'sliding window', 'fixed window', '429', 'throttling'],
  summary: 'Token bucket you can spam-click — plus the other algorithms compared.',
  tldr: 'A <b>rate limiter</b> caps how many requests a client can make per time window, protecting services from abuse and overload. Over the limit → HTTP <b>429 Too Many Requests</b>. The <b>token bucket</b> is the most common algorithm: it allows short bursts but enforces an average rate.',
  html: `<h3>Token bucket</h3>
  <div class="panel"><div class="row"><label>capacity <input type="number" id="tb-c" value="5" min="1" max="15"></label><label>refill <input type="number" id="tb-r" value="1" min="0.2" max="10" step="0.2">/s</label><button class="btn primary" id="tb-send">Send request</button><button class="btn bad" id="tb-burst">Burst ×8</button></div>
  <div class="viz-box"><div class="flex-center"><div id="tb-bucket" style="width:120px;min-height:150px;border:3px solid var(--border2);border-top:none;border-radius:0 0 18px 18px;display:flex;flex-wrap:wrap-reverse;align-content:flex-start;gap:4px;padding:8px;justify-content:center"></div><div class="log" id="tb-log" style="max-width:340px;height:170px"></div></div></div></div>
  ${table(['Algorithm', 'Idea', 'Pros / cons'], [['Token bucket', 'tokens refill at rate r up to capacity b; each request spends one', 'allows bursts up to b; memory-light. (Stripe, AWS)'], ['Leaky bucket', 'requests queue and leak out at a constant rate', 'smooth output; bursts get queued/dropped'], ['Fixed window counter', 'count per calendar minute', 'simple; 2× burst at window edges'], ['Sliding window log', 'store timestamps of each request', 'precise; memory-heavy'], ['Sliding window counter', 'weighted mix of current & previous window', 'good approximation, cheap — popular with Redis']])}
  ${callout('<b>In a distributed system</b> keep counters in a shared store (Redis + Lua script for atomicity) or use per-node limits with a global budget. Return <code>X-RateLimit-Remaining</code> and <code>Retry-After</code> headers so clients can back off.', 'tip')}`,
  mount(root) {
    let tokens = 5, last = performance.now();
    const refill = () => { const now = performance.now(), cap = +$('#tb-c', root).value, r = +$('#tb-r', root).value; tokens = Math.min(cap, tokens + ((now - last) / 1000) * r); last = now; };
    const draw = () => { refill(); const full = Math.floor(tokens); $('#tb-bucket', root).innerHTML = Array.from({ length: full }, () => '<span style="font-size:1.3rem">🪙</span>').join('') + `<div style="width:100%;text-align:center" class="muted small">${tokens.toFixed(1)} tokens</div>`; };
    const log = (m, c) => { const L = $('#tb-log', root); L.insertAdjacentHTML('afterbegin', `<div class="${c}">${m}</div>`); while (L.children.length > 30) L.lastChild.remove(); };
    let n = 0;
    const send = () => { if (!$('#tb-log', root)) return; refill(); n++; if (tokens >= 1) { tokens -= 1; log(`#${n} → 200 OK (spent 1 token)`, 'ok'); } else log(`#${n} → 429 Too Many Requests`, 'err'); draw(); };
    $('#tb-send', root).addEventListener('click', send);
    $('#tb-burst', root).addEventListener('click', async () => { for (let i = 0; i < 8; i++) { send(); await sleep(60); } });
    every(200, draw, $('#tb-bucket', root)); draw();
  },
  code: `import time
class TokenBucket:
    def __init__(self, capacity, rate):
        self.cap, self.rate = capacity, rate
        self.tokens, self.last = capacity, time.monotonic()
    def allow(self):
        now = time.monotonic()
        self.tokens = min(self.cap, self.tokens + (now - self.last) * self.rate)
        self.last = now
        if self.tokens >= 1:
            self.tokens -= 1
            return True
        return False          # -> HTTP 429`,
  quiz: [{ q: 'Which algorithm allows short bursts while enforcing an average rate?', o: ['Fixed window', 'Token bucket', 'Leaky bucket', 'None'], a: 1 }],
};

// ============================================================ Bloom filter
const bloom = {
  id: 'bloom-filter', section: 'systems', group: 'Probabilistic structures', title: 'Bloom Filter', icon: '🌸', level: 'Advanced',
  tags: ['probabilistic', 'false positive', 'hashing', 'membership', 'space-efficient'],
  summary: '“Definitely not” or “probably yes” — set membership in a few bits.',
  tldr: 'A <b>Bloom filter</b> is a bit array plus k hash functions. To add an item, set the k bits it hashes to. To check, see if all k bits are set: if any is 0 the item is <b>definitely not</b> present; if all are 1 it\'s <b>probably</b> present (false positives possible, false negatives impossible).',
  html: `<div class="panel"><div class="row"><input id="bf-w" value="cat" style="width:120px"><button class="btn primary" id="bf-add">add</button><button class="btn" id="bf-chk">check</button><span class="spacer"></span><span class="badge-pill" id="bf-fp"></span></div>
  <div class="viz-box"><div id="bf-bits" style="display:grid;grid-template-columns:repeat(16,1fr);gap:4px;width:100%;max-width:620px"></div><div class="viz-msg" id="bf-msg">32 bits · 3 hash functions</div><div class="row center" id="bf-set"></div></div></div>
  ${cards([['Databases', 'Cassandra, HBase, RocksDB skip disk reads for keys that are definitely absent.', '🗄️'], ['Web crawlers', '“Have I already visited this URL?” over billions of URLs.', '🕷️'], ['Malicious URL checks', 'Chrome used one to avoid a server call for safe URLs.', '🛡️'], ['CDNs', 'Only cache objects requested at least twice (“one-hit wonders” filtered).', '🛰️']])}
  ${callout('False-positive rate ≈ (1 − e^(−kn/m))^k for m bits, n items, k hashes. Optimal k = (m/n)·ln 2. You can\'t delete from a plain Bloom filter — use a <b>counting Bloom filter</b> or a cuckoo filter.', 'tip')}`,
  mount(root) {
    const m = 32, k = 3, bits = Array(m).fill(0), items = [];
    const hs = (s) => [1, 7, 13].map((seed) => { let h = seed * 2654435761; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 2246822519) >>> 0; return (h >>> 0) % m; });
    const draw = (hi = [], cls = 'active') => {
      $('#bf-bits', root).innerHTML = bits.map((b, i) => `<div class="bit ro ${b ? 'on' : ''}" style="width:auto;${hi.includes(i) ? `outline:3px solid var(${cls === 'bad' ? '--bad' : '--accent2'});outline-offset:1px` : ''}">${b}</div>`).join('');
      const fp = Math.pow(1 - Math.exp((-k * items.length) / m), k);
      $('#bf-fp', root).textContent = `${items.length} items · false-positive ≈ ${(fp * 100).toFixed(1)}%`;
      $('#bf-set', root).innerHTML = items.map((w) => `<span class="badge-pill">${esc(w)}</span>`).join('');
    };
    $('#bf-add', root).addEventListener('click', () => { const w = $('#bf-w', root).value.trim(); if (!w) return; const h = hs(w); h.forEach((i) => (bits[i] = 1)); if (!items.includes(w)) items.push(w); draw(h); $('#bf-msg', root).innerHTML = `add("${esc(w)}") → set bits ${h.join(', ')}`; });
    $('#bf-chk', root).addEventListener('click', () => { const w = $('#bf-w', root).value.trim(); if (!w) return; const h = hs(w); const all = h.every((i) => bits[i]); draw(h, all ? 'active' : 'bad');
      $('#bf-msg', root).innerHTML = `check("${esc(w)}") → bits ${h.join(', ')} → ${all ? (items.includes(w) ? '<b style="color:var(--good)">probably present</b> (and it really is)' : '<b style="color:var(--warn)">probably present… but it was never added! FALSE POSITIVE</b>') : '<b style="color:var(--bad)">definitely NOT present</b>'}`; });
    ['cat', 'dog', 'owl', 'fox', 'bee', 'yak'].forEach((w) => { hs(w).forEach((i) => (bits[i] = 1)); items.push(w); });
    draw(); $('#bf-msg', root).innerHTML += ' — try checking “emu”, “cow”, “ant”… some may be false positives!';
  },
  quiz: [{ q: 'A Bloom filter can return…', o: ['False negatives', 'False positives', 'Both', 'Neither'], a: 1 }],
};

// ============================================================ URL lifecycle
const urlLife = {
  id: 'what-happens-url', section: 'systems', group: 'Infrastructure', title: 'What Happens When You Type a URL', icon: '🌐', level: 'Beginner',
  tags: ['DNS', 'TCP', 'TLS', 'HTTP', 'CDN', 'browser rendering'],
  summary: 'The classic interview question, animated hop by hop.',
  tldr: 'Typing <code>https://example.com</code> triggers a chain: <b>DNS</b> resolves the name to an IP, <b>TCP</b> opens a connection, <b>TLS</b> encrypts it, an <b>HTTP</b> request travels via CDN/load balancer to an app server, and the browser <b>renders</b> the response.',
  html: `<div id="url-arch"></div><div class="row"><button class="btn primary" id="url-go">▶ Enter https://shop.example.com</button><span class="spacer"></span><span class="badge-pill" id="url-step"></span></div><div class="log" id="url-log"></div>
  ${cards([['DNS caching', 'Browser → OS → router → ISP resolver caches. TTLs control freshness.', '📒'], ['TCP handshake', 'SYN → SYN-ACK → ACK. HTTP/3 uses QUIC over UDP to save round trips.', '🤝'], ['TLS 1.3', 'One round trip to agree on keys; certificate proves identity.', '🔐'], ['Keep-alive & HTTP/2', 'Reuse connections and multiplex many requests.', '🔁'], ['Critical rendering path', 'HTML → DOM, CSS → CSSOM, render tree → layout → paint.', '🎨']])}`,
  mount(root) {
    const A = arch($('#url-arch', root), { w: 820, h: 250, nodes: [
      { id: 'b', label: 'Browser', icon: '🧑‍💻', x: 80, y: 125, kind: 'client', info: 'Parses the URL, checks its caches (HSTS, DNS, HTTP cache), then starts networking.' },
      { id: 'dns', label: 'DNS resolver', icon: '📒', x: 260, y: 40, info: 'Recursive resolver asks root → .com TLD → example.com authoritative servers for the A/AAAA record.' },
      { id: 'cdn', label: 'CDN edge', icon: '🛰️', x: 300, y: 200, info: 'Nearby edge server. Serves cached static files; forwards dynamic requests to origin.' },
      { id: 'lb', label: 'Load balancer', icon: '⚖️', x: 500, y: 200, info: 'Terminates TLS (often) and picks a healthy app server.' },
      { id: 'app', label: 'App server', icon: '🖥️', x: 680, y: 125, info: 'Runs your code: auth, business logic, templating / JSON.' },
      { id: 'db', label: 'DB / cache', icon: '🗄️', x: 700, y: 30, kind: 'db', info: 'Data needed to build the page.' } ],
      edges: [['b', 'dns'], ['b', 'cdn'], ['cdn', 'lb'], ['lb', 'app'], ['app', 'db']] });
    const L = (m, c = '') => $('#url-log', root).insertAdjacentHTML('beforeend', `<div class="${c}">${m}</div>`);
    $('#url-go', root).addEventListener('click', async (e) => {
      e.target.disabled = true; $('#url-log', root).innerHTML = ''; const st = (s) => ($('#url-step', root).textContent = s);
      st('1. DNS'); L('1️⃣ DNS lookup: shop.example.com → ?', 'info'); await A.send(['b', 'dns'], { label: '?' }); await A.send(['dns', 'b'], { cls: 'good' }); L('   ← 93.184.216.34 (cached for TTL 300s)', 'ok');
      st('2. TCP'); L('2️⃣ TCP handshake: SYN, SYN-ACK, ACK', 'info'); await A.send(['b', 'cdn'], { label: 'S' }); await A.send(['cdn', 'b'], { cls: 'warn', label: 'SA' }); await A.send(['b', 'cdn'], { label: 'A' });
      st('3. TLS'); L('3️⃣ TLS 1.3 handshake: verify certificate, agree on session keys 🔐', 'info'); await A.send(['b', 'cdn'], { cls: 'warn', label: '🔐' }); await A.send(['cdn', 'b'], { cls: 'warn', label: '🔐' });
      st('4. HTTP'); L('4️⃣ GET / HTTP/2 — CDN cache miss for HTML, forward to origin', 'info'); await A.send(['b', 'cdn', 'lb', 'app']);
      st('5. App'); L('5️⃣ App server queries DB / cache, renders the page', 'info'); await A.send(['app', 'db']); await A.send(['db', 'app'], { cls: 'good' });
      st('6. Response'); L('6️⃣ 200 OK + HTML streamed back', 'ok'); await A.send(['app', 'lb', 'cdn', 'b'], { cls: 'good' });
      st('7. Render'); L('7️⃣ Browser parses HTML, fetches CSS/JS/images (mostly CDN hits), builds DOM + CSSOM → layout → paint 🎨', 'ok'); await A.send(['b', 'cdn'], { label: 'css' }); await A.send(['cdn', 'b'], { cls: 'good' });
      st('✅ Done'); e.target.disabled = false;
    });
  },
  quiz: [{ q: 'Which step converts a hostname into an IP address?', o: ['TLS', 'DNS', 'TCP', 'HTTP'], a: 1 }],
};

// ============================================================ Laws & theorems
const laws = {
  id: 'laws', section: 'systems', group: 'Distributed fundamentals', title: 'Laws & Theorems Every Engineer Should Know', icon: '📜', level: 'Intermediate',
  tags: ["Amdahl's law", "Little's law", 'Two Generals', 'FLP', "Conway's law", "Brooks's law", "Hyrum's law"],
  summary: 'Amdahl, Little, Two Generals, FLP, Conway — with calculators.',
  tldr: 'A handful of laws explain most surprises in performance and distributed systems: why adding cores stops helping (<b>Amdahl</b>), how queue length relates to latency (<b>Little</b>), why perfect agreement over a lossy network is impossible (<b>Two Generals</b>, <b>FLP</b>), and why your architecture mirrors your org chart (<b>Conway</b>).',
  html: `<div id="lw-tabs"></div>
  ${cards([["Conway's law", 'Systems mirror the communication structure of the organisations that build them. Want microservices? Organise teams around them.', '🏢'], ["Brooks's law", 'Adding people to a late software project makes it later (communication paths grow as n(n−1)/2).', '👷'], ["Hyrum's law", 'With enough users, every observable behaviour of your API will be depended on by somebody.', '🕸️'], ["Gall's law", 'A complex system that works evolved from a simple system that worked.', '🌱'], ["Murphy / Postel", 'Anything that can go wrong will. Be conservative in what you send, liberal in what you accept.', '🫠'], ['Fallacies of distributed computing', 'The network is reliable, latency is zero, bandwidth is infinite… all false.', '🌐'], ['Latency numbers', 'L1 cache 1 ns · RAM 100 ns · SSD read 16 μs · same-DC round trip 0.5 ms · cross-continent 150 ms.', '⏱️'], ['Pareto (80/20)', '80% of time is spent in 20% of the code — profile before optimising.', '📊']])}`,
  mount(root) {
    tabs($('#lw-tabs', root), [
      { label: "⚙️ Amdahl's law", mount: (h) => {
        h.innerHTML = `<p>If a fraction <i>p</i> of a program can be parallelised, the max speed-up with N processors is <code>1 / ((1 − p) + p / N)</code>. The serial part caps you forever.</p>
          <div class="viz-box"><div class="row center"><label>parallel fraction p <input type="range" id="am-p" min="0" max="100" value="90"> <b id="am-pv"></b></label><label>processors N <input type="range" id="am-n" min="1" max="1024" value="16"> <b id="am-nv"></b></label></div><div class="stat-row" id="am-out"></div></div>`;
        const go = () => { const p = +$('#am-p', h).value / 100, n = +$('#am-n', h).value; $('#am-pv', h).textContent = Math.round(p * 100) + '%'; $('#am-nv', h).textContent = n; const s = 1 / ((1 - p) + p / n), mx = 1 / (1 - p || 1e-9); $('#am-out', h).innerHTML = `<div class="stat"><b style="color:var(--good)">${s.toFixed(2)}×</b><span>speed-up</span></div><div class="stat"><b>${p === 1 ? '∞' : mx.toFixed(1) + '×'}</b><span>max ever (N → ∞)</span></div><div class="stat"><b>${((s / n) * 100).toFixed(0)}%</b><span>efficiency</span></div>`; };
        $$('input', h).forEach((i) => i.addEventListener('input', go)); go();
      } },
      { label: "🧮 Little's law", mount: (h) => {
        h.innerHTML = `<p><code>L = λ × W</code>: the average number of requests in a system equals arrival rate × average time each spends inside. Use it for capacity planning: how many concurrent connections or worker threads do you need?</p>
          <div class="viz-box"><div class="row center"><label>arrival rate λ <input type="number" id="ll-l" value="2000"> req/s</label><label>latency W <input type="number" id="ll-w" value="150"> ms</label></div><div class="viz-msg" id="ll-out"></div></div>`;
        const go = () => { const l = +$('#ll-l', h).value, w = +$('#ll-w', h).value / 1000; $('#ll-out', h).innerHTML = `On average <b style="font-size:1.4em">${Math.round(l * w)}</b> requests are in flight. With 50 threads per server you need ≥ <b>${Math.ceil((l * w) / 50)}</b> servers (before headroom). If latency doubles, so does concurrency!`; };
        $$('input', h).forEach((i) => i.addEventListener('input', go)); go();
      } },
      { label: '⚔️ Two Generals', mount: (h) => {
        h.innerHTML = `<p>Two armies must attack at the same time to win, but messengers crossing the valley may be captured. Each acknowledgment needs its own acknowledgment… <b>no finite protocol guarantees agreement over an unreliable channel.</b> That's why TCP, payments and distributed commits rely on timeouts, retries and idempotency rather than certainty.</p>
          <div class="viz-box"><div class="row center"><button class="btn primary" id="tg-go">Send messenger</button><label>capture chance <input type="range" id="tg-p" min="0" max="80" value="30"></label></div><div class="log" id="tg-log"></div></div>`;
        let n = 0;
        $('#tg-go', h).addEventListener('click', () => { n++; const lost = Math.random() * 100 < +$('#tg-p', h).value; const from = n % 2 ? 'General A → B' : 'General B → A'; $('#tg-log', h).insertAdjacentHTML('afterbegin', `<div class="${lost ? 'err' : 'ok'}">${from}: "${n === 1 ? 'Attack at dawn' : `I got message #${n - 1}`}" ${lost ? '— 🗡️ captured! Sender doesn\'t know.' : `— delivered. But ${n % 2 ? 'A' : 'B'} can\'t know that without another ack…`}</div>`); });
      } },
      { label: '🎲 FLP impossibility', mount: (h) => {
        h.innerHTML = `<p><b>Fischer–Lynch–Paterson (1985):</b> in a fully <i>asynchronous</i> system where even one process may crash, no deterministic algorithm can always reach consensus. You can't distinguish a crashed node from a very slow one.</p>${callout('<b>How real systems cope:</b> Paxos and Raft assume <i>partial synchrony</i> — they use timeouts and leader election. They are always <b>safe</b> (never disagree) and are <b>live</b> (make progress) whenever the network behaves well enough. Used by etcd, ZooKeeper, Consul, CockroachDB.', 'tip')}`;
      } },
    ]);
  },
  quiz: [{ q: '95% of a job is parallel. Max possible speed-up with infinite cores?', o: ['20×', '95×', '∞', '100×'], a: 0, e: '1 / 0.05 = 20.' }, { q: '1000 req/s with 200 ms latency means how many concurrent requests?', o: ['5', '200', '1000', '200,000'], a: 1, e: 'L = λW = 1000 × 0.2 = 200.' }],
};

export default [cap, acid, laws, loadBalancing, caching, consistentHashing, sharding, containers, urlLife, microservices, queues, rateLimit, bloom];
