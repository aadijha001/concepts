import { $, $$, tabs, codeBlock, callout, cards, table, arch, steps, every, rand, clamp, esc, toast, sleep } from '../core.js';

// ============================================================ Framework
const framework = {
  id: 'sd-framework', section: 'cases', group: 'Approach', title: 'How to Approach System Design', icon: '🧭', level: 'Beginner',
  tags: ['interview', 'requirements', 'estimation', 'API design', 'trade-offs'],
  summary: 'A repeatable 7-step framework plus a back-of-the-envelope calculator.',
  tldr: 'System design is about <b>trade-offs</b>, not a single right answer. Clarify requirements, estimate scale, sketch a simple design that works, then deepen the bottlenecks — explaining <i>why</i> at each step.',
  html: `<h3>The 7 steps</h3>
  ${steps(['<b>Clarify requirements</b> — functional (what it does) and non-functional (scale, latency, availability, consistency). Ask; don\'t assume.', '<b>Estimate</b> — users, QPS (reads vs writes), storage, bandwidth. Numbers drive design.', '<b>Define the API</b> — e.g. <code>POST /urls {long_url}</code> → <code>{short}</code>.', '<b>Model the data</b> — entities, access patterns, SQL vs NoSQL.', '<b>High-level design</b> — clients, LB, services, DBs, caches, queues. Get something end-to-end first.', '<b>Deep dives</b> — the hardest parts: hot keys, fan-out, consistency, ID generation, failure handling.', '<b>Wrap up</b> — bottlenecks, monitoring, trade-offs you made and what you\'d do with more time.'])}
  <h3>Back-of-the-envelope calculator</h3>
  <div class="panel"><div class="row"><label>daily active users <input type="number" id="be-dau" value="10000000" style="width:120px"></label><label>actions / user / day <input type="number" id="be-a" value="5"></label><label>read : write <input type="number" id="be-rw" value="10"> : 1</label><label>bytes / write <input type="number" id="be-b" value="500"></label><label>retention (years) <input type="number" id="be-y" value="5"></label></div><div class="stat-row" id="be-out"></div></div>
  ${table(['Handy number', 'Value'], [['Seconds per day', '~86,400 ≈ 10⁵'], ['1 million requests/day', '≈ 12 req/s'], ['Peak traffic', '≈ 2–3× average'], ['One modern server', 'thousands of simple req/s'], ['Redis', '~100k ops/s per node'], ['Postgres (single node)', 'thousands–tens of thousands of simple queries/s']])}`,
  mount(root) {
    const fmt = (x) => x >= 1e15 ? (x / 1e15).toFixed(1) + ' PB' : x >= 1e12 ? (x / 1e12).toFixed(1) + ' TB' : x >= 1e9 ? (x / 1e9).toFixed(1) + ' GB' : (x / 1e6).toFixed(1) + ' MB';
    const go = () => {
      const dau = +$('#be-dau', root).value, a = +$('#be-a', root).value, rw = +$('#be-rw', root).value, b = +$('#be-b', root).value, y = +$('#be-y', root).value;
      const wps = (dau * a) / 86400, rps = wps * rw;
      $('#be-out', root).innerHTML = `<div class="stat"><b>${Math.round(wps).toLocaleString()}</b><span>writes/s</span></div><div class="stat"><b>${Math.round(rps).toLocaleString()}</b><span>reads/s</span></div><div class="stat"><b>${Math.round(rps * 3).toLocaleString()}</b><span>peak reads/s</span></div><div class="stat"><b>${fmt(dau * a * b)}</b><span>new data/day</span></div><div class="stat"><b>${fmt(dau * a * b * 365 * y)}</b><span>total storage</span></div>`;
    };
    $$('#be-out', root); $$('.panel input', root).forEach((i) => i.addEventListener('input', go)); go();
  },
  quiz: [{ q: '100 million requests per day is roughly how many per second on average?', o: ['~120', '~1,200', '~12,000', '~100,000'], a: 1 }],
};

// ============================================================ URL shortener
const B62 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
const urlShortener = {
  id: 'url-shortener', section: 'cases', group: 'Case studies', title: 'Design a URL Shortener', icon: '🔗', level: 'Intermediate',
  tags: ['bit.ly', 'base62', 'ID generation', 'caching', 'redirect', '301 vs 302'],
  summary: 'bit.ly from scratch: base62 IDs, read-heavy caching, and the redirect path.',
  tldr: 'Map a long URL to a short code like <code>sho.rt/aZ3k9</code>. It\'s extremely <b>read-heavy</b> (~100:1), so the design centres on fast lookups (cache!) and generating <b>unique, short IDs</b> at scale.',
  html: `<h3>1 · Requirements</h3>
  ${cards([['Functional', 'Shorten a URL; redirect short → long; optional custom alias & expiry; click analytics.', '✅'], ['Non-functional', 'Low-latency redirects (< 50 ms), highly available, codes not guessable in sequence.', '⚙️'], ['Scale', '100M new URLs/month, 10B redirects/month → ~40 writes/s, ~4,000 reads/s (peak ×3).', '📈']])}
  <h3>2 · Generating the short code — try it</h3>
  <div class="panel"><div class="row"><label>numeric ID <input type="number" id="b62-n" value="125" style="width:150px"></label><span class="muted">→ base62 →</span><b class="mono" id="b62-o" style="font-size:1.3rem"></b><span class="spacer"></span><button class="btn ghost small" id="b62-big">ID = 3.5 trillion</button></div><div class="log" id="b62-steps"></div></div>
  ${table(['Approach', 'How', 'Trade-offs'], [['Counter + base62', 'Unique ID from a DB sequence / Snowflake / ticket server, then encode', 'no collisions; sequential codes are guessable (shuffle bits / add salt)'], ['Hash + truncate', 'first 7 chars of base62(MD5(url))', 'same URL → same code; must detect & resolve collisions'], ['Pre-generated key pool', 'Key Generation Service hands out unused random codes', 'fast & non-sequential; must manage the pool']])}
  ${callout('7 base62 characters → 62⁷ ≈ <b>3.5 trillion</b> codes. At 100M/month that lasts ~2,900 years.', 'tip')}
  <h3>3 · Architecture — run the flows</h3><div id="us-arch"></div>
  <div class="row"><button class="btn primary" id="us-w">✍️ POST /shorten</button><button class="btn" id="us-r">🔁 GET /aZ3k9 (cold)</button><button class="btn" id="us-r2">⚡ GET /aZ3k9 (cached)</button></div>
  <h3>4 · Deep dives</h3>
  ${cards([['301 vs 302', '301 (permanent) lets browsers cache → less load but you lose analytics. 302 keeps every click visible.', '↪️'], ['Data store', 'Simple key → value lookups at huge scale: DynamoDB / Cassandra, or sharded Postgres keyed by code.', '🗄️'], ['Cache', 'Hot links follow a power law — an LRU Redis cache absorbs most reads.', '⚡'], ['Analytics', 'Don\'t slow redirects: emit click events to Kafka, aggregate asynchronously.', '📊'], ['Abuse', 'Rate-limit creation, scan URLs against malware lists.', '🛡️'], ['Custom aliases', 'Unique constraint on code; check-and-insert atomically.', '🏷️']])}`,
  mount(root) {
    const enc = (n) => { n = Math.max(0, Math.floor(n)); const st = []; if (n === 0) return ['0', ['0 → "0"']]; let s = ''; while (n > 0) { const r = n % 62; st.push(`${n} % 62 = ${r} → '${B62[r]}' , ${n} // 62 = ${Math.floor(n / 62)}`); s = B62[r] + s; n = Math.floor(n / 62); } return [s, st]; };
    const go = () => { const [s, st] = enc(+$('#b62-n', root).value); $('#b62-o', root).textContent = 'sho.rt/' + s; $('#b62-steps', root).innerHTML = st.map((x) => `<div>${x}</div>`).join('') + '<div class="info">read remainders bottom-up → ' + s + '</div>'; };
    $('#b62-n', root).addEventListener('input', go); $('#b62-big', root).addEventListener('click', () => { $('#b62-n', root).value = 3521614606207; go(); }); go();
    const A = arch($('#us-arch', root), { w: 820, h: 300, nodes: [
      { id: 'c', label: 'Client', icon: '👤', x: 70, y: 150, kind: 'client', info: 'Browser or API user.' },
      { id: 'lb', label: 'Load balancer', icon: '⚖️', x: 220, y: 150, info: 'Spreads traffic over stateless app servers.' },
      { id: 'api', label: 'URL service', icon: '🖥️', sub: 'stateless', x: 400, y: 150, info: 'Write: get ID → base62 → store. Read: cache → DB → 302 redirect.' },
      { id: 'kgs', label: 'ID generator', icon: '🔢', sub: 'Snowflake / KGS', x: 400, y: 40, info: 'Hands out unique IDs (e.g. Snowflake: timestamp + machine + sequence) so app servers never collide.' },
      { id: 'cache', label: 'Redis cache', icon: '⚡', sub: 'code → long URL', x: 610, y: 75, kind: 'store', info: 'LRU cache of hot codes. Most redirects never touch the DB.' },
      { id: 'db', label: 'Key-value DB', icon: '🗄️', sub: 'sharded by code', x: 610, y: 225, kind: 'db', info: 'code (PK), long_url, created_at, expires_at, owner. Sharded by hash(code).' },
      { id: 'mq', label: 'Click events', icon: '📨', sub: 'Kafka → analytics', x: 230, y: 265, kind: 'queue', info: 'Async analytics pipeline; never blocks the redirect.' } ],
      edges: [['c', 'lb'], ['lb', 'api'], ['api', 'kgs'], ['api', 'cache'], ['api', 'db'], ['api', 'mq', '', { dashed: true }]] });
    const busy = (b) => $$('#us-w, #us-r, #us-r2', root).forEach((x) => (x.disabled = b));
    $('#us-w', root).addEventListener('click', async () => { busy(true); await A.send(['c', 'lb', 'api']); await A.send(['api', 'kgs'], { label: 'id' }); await A.send(['kgs', 'api'], { cls: 'good' }); await A.send(['api', 'db'], { label: 'PUT' }); await A.send(['db', 'api'], { cls: 'good' }); await A.send(['api', 'lb', 'c'], { cls: 'good' }); toast('201 Created → sho.rt/aZ3k9', 'good'); busy(false); });
    $('#us-r', root).addEventListener('click', async () => { busy(true); await A.send(['c', 'lb', 'api', 'cache']); A.mark('cache', 'down'); await A.send(['cache', 'api'], { cls: 'bad' }); A.mark('cache', 'down', false); await A.send(['api', 'db']); await A.send(['db', 'api'], { cls: 'good' }); await A.send(['api', 'cache'], { cls: 'warn', label: 'SET' }); A.send(['api', 'mq'], { cls: 'warn' }); await A.send(['api', 'lb', 'c'], { cls: 'good' }); toast('302 → https://very-long-url.example/… (cache miss)', ''); busy(false); });
    $('#us-r2', root).addEventListener('click', async () => { busy(true); await A.send(['c', 'lb', 'api', 'cache'], { ms: 300 }); A.mark('cache', 'ok'); await A.send(['cache', 'api', 'lb', 'c'], { cls: 'good', ms: 300 }); A.mark('cache', 'ok', false); toast('302 in ~5 ms ⚡ (cache hit)', 'good'); busy(false); });
  },
  quiz: [{ q: 'Why is a URL shortener a great fit for caching?', o: ['Writes are frequent', 'Reads vastly outnumber writes and popularity is skewed', 'Data is large', 'It needs strong consistency'], a: 1 }, { q: 'Which redirect code preserves click analytics?', o: ['301', '302', '404', '500'], a: 1 }],
};

// ============================================================ Notification service
const notification = {
  id: 'notification-service', section: 'cases', group: 'Case studies', title: 'Design a Notification Service', icon: '🔔', level: 'Intermediate',
  tags: ['push', 'email', 'SMS', 'fan-out', 'queues', 'retries', 'idempotency', 'preferences'],
  summary: 'Push, email, SMS at scale — queues per channel, retries, DLQs and user preferences.',
  tldr: 'A notification service accepts “notify user X about event Y”, applies <b>user preferences</b> and templates, then fans out to channel-specific workers (push, email, SMS) through <b>queues</b>, with <b>retries</b>, <b>rate limits</b> and <b>dedup</b> so users get each message exactly once — and not at 3 a.m.',
  html: `<h3>Simulate a notification</h3>
  <div class="panel"><div class="row"><label>event <select id="ns-ev"><option value="otp">🔐 OTP code (critical)</option><option value="order">📦 Order shipped</option><option value="promo">🏷️ Weekend sale (marketing)</option></select></label><span class="muted small">user prefs:</span>${['push', 'email', 'sms'].map((c) => `<label><input type="checkbox" class="ns-pref" value="${c}" checked> ${c}</label>`).join('')}<label><input type="checkbox" id="ns-quiet"> quiet hours</label><label><input type="checkbox" id="ns-fail"> SMS provider flaky</label><button class="btn primary" id="ns-go">Send</button></div>
  <div id="ns-arch"></div><div class="log" id="ns-log"></div></div>
  <h3>Key design decisions</h3>
  ${cards([['Queue per channel (and priority)', 'A slow email provider must not delay OTP SMS. Separate queues → independent scaling & isolation.', '🚥'], ['Idempotency key', 'Producers retry; the service dedupes on (event_id, user, channel) so nobody gets two OTPs.', '🔁'], ['Retries + backoff + DLQ', 'Exponential backoff with jitter; after N failures, park in a dead-letter queue and alert.', '☠️'], ['Provider failover', 'Twilio down? Fail over to a second SMS vendor.', '🔀'], ['Preferences & compliance', 'Opt-outs, quiet hours, per-user rate caps, unsubscribe links (CAN-SPAM, GDPR).', '⚖️'], ['Templates & i18n', 'Store templates centrally; render with user locale.', '🌍'], ['Tracking', 'Delivered / opened / clicked events back into analytics.', '📈'], ['Bulk fan-out', 'A marketing blast to 50M users: batch, throttle, schedule off-peak.', '📢']])}
  ${table(['Channel', 'Provider examples', 'Notes'], [['Push', 'APNs (iOS), FCM (Android/web)', 'needs device tokens; tokens expire'], ['Email', 'SES, SendGrid, Mailgun', 'reputation, bounces, spam filters'], ['SMS', 'Twilio, Vonage, SNS', 'expensive; keep for critical messages'], ['In-app', 'WebSocket / polling + inbox table', 'persistent history']])}`,
  mount(root) {
    const A = arch($('#ns-arch', root), { w: 860, h: 380, nodes: [
      { id: 'src', label: 'Services', icon: '🧩', sub: 'orders, auth, marketing', x: 75, y: 165, kind: 'client', info: 'Any internal service calls POST /notify with user_id, event type and data.' },
      { id: 'ns', label: 'Notification API', icon: '🔔', x: 240, y: 165, info: 'Validates, dedupes by idempotency key, looks up preferences & templates, decides channels, enqueues.' },
      { id: 'pref', label: 'Prefs + templates', icon: '⚙️', x: 240, y: 50, kind: 'db', info: 'User opt-ins, quiet hours, device tokens, emails, phone numbers, templates.' },
      { id: 'qp', label: 'Push queue', icon: '📨', x: 440, y: 70, kind: 'queue' }, { id: 'qe', label: 'Email queue', icon: '📨', x: 440, y: 165, kind: 'queue' }, { id: 'qs', label: 'SMS queue', icon: '📨', x: 440, y: 260, kind: 'queue' },
      { id: 'wp', label: 'Push workers', icon: '👷', x: 620, y: 70 }, { id: 'we', label: 'Email workers', icon: '👷', x: 620, y: 165 }, { id: 'ws', label: 'SMS workers', icon: '👷', x: 620, y: 260 },
      { id: 'pp', label: 'APNs / FCM', icon: '📱', x: 790, y: 70, kind: 'store' }, { id: 'pe', label: 'SES', icon: '📧', x: 790, y: 165, kind: 'store' }, { id: 'ps', label: 'Twilio', icon: '💬', x: 790, y: 260, kind: 'store' },
      { id: 'dlq', label: 'Dead-letter Q', icon: '☠️', x: 790, y: 345, kind: 'queue', info: 'Messages that failed every retry. Alert & inspect.' } ],
      edges: [['src', 'ns'], ['ns', 'pref'], ['ns', 'qp'], ['ns', 'qe'], ['ns', 'qs'], ['qp', 'wp'], ['qe', 'we'], ['qs', 'ws'], ['wp', 'pp'], ['we', 'pe'], ['ws', 'ps']] });
    const log = (m, c = '') => $('#ns-log', root).insertAdjacentHTML('afterbegin', `<div class="${c}">${m}</div>`);
    const lane = { push: ['qp', 'wp', 'pp'], email: ['qe', 'we', 'pe'], sms: ['qs', 'ws', 'ps'] };
    $('#ns-go', root).addEventListener('click', async (e) => {
      e.target.disabled = true;
      const ev = $('#ns-ev', root).value, prefs = $$('.ns-pref:checked', root).map((x) => x.value), quiet = $('#ns-quiet', root).checked, flaky = $('#ns-fail', root).checked;
      log(`▶ event "${ev}" for user 42`, 'info');
      await A.send(['src', 'ns']); await A.send(['ns', 'pref'], { label: '?' }); await A.send(['pref', 'ns'], { cls: 'good' });
      let channels = ev === 'otp' ? ['sms', 'push'] : ev === 'order' ? ['push', 'email'] : ['email', 'push'];
      channels = channels.filter((c) => (ev === 'otp' ? true : prefs.includes(c)));
      if (ev === 'otp') log('OTP is transactional & critical → sent regardless of marketing prefs', 'warn');
      if (ev === 'promo' && quiet) { log('🌙 Quiet hours: marketing notification <b>scheduled for 9 a.m.</b> instead of sent now', 'warn'); e.target.disabled = false; return; }
      if (!channels.length) { log('User opted out of all relevant channels → nothing sent ✋', 'warn'); e.target.disabled = false; return; }
      log(`Channels: ${channels.join(', ')} · idempotency key evt-${rand(1000, 9999)}`, 'info');
      await Promise.all(channels.map(async (c) => {
        const [q, w, p] = lane[c]; await A.send(['ns', q]); await A.send([q, w]);
        if (c === 'sms' && flaky) {
          for (let i = 1; i <= 3; i++) { await A.send([w, p], { cls: 'bad' }); A.mark(p, 'down'); log(`SMS attempt ${i} failed → retry in ${2 ** i}s (exponential backoff)`, 'err'); await sleep(300 * i); A.mark(p, 'down', false); }
          log('SMS failed 3× → moved to <b>dead-letter queue</b>; alert on-call; push still delivered ✔', 'err'); await A.send([w, 'dlq'], { cls: 'bad' });
        } else { await A.send([w, p]); A.mark(p, 'ok'); log(`✔ ${c} delivered`, 'ok'); setTimeout(() => A.mark(p, 'ok', false), 800); }
      }));
      e.target.disabled = false;
    });
  },
  quiz: [{ q: 'Why use separate queues per channel?', o: ['Cheaper storage', 'Isolation: a slow/failing channel doesn\'t delay others', 'Ordering', 'Encryption'], a: 1 }, { q: 'How do you avoid sending a user the same OTP twice when the caller retries?', o: ['Bigger queue', 'Idempotency key / dedup', 'More workers', 'Longer TTL'], a: 1 }],
};

// ============================================================ Chat system
const chat = {
  id: 'chat-system', section: 'cases', group: 'Case studies', title: 'Design a Chat App', icon: '💬', level: 'Advanced',
  tags: ['WhatsApp', 'WebSockets', 'presence', 'delivery receipts', 'message ordering', 'fan-out'],
  summary: 'WebSockets, presence, offline delivery and ✓✓ receipts.',
  tldr: 'Real-time chat needs a <b>persistent connection</b> (WebSocket) per online user, a way to route a message to whichever server holds the recipient\'s connection, durable storage for offline users, and acknowledgements for ✓ sent / ✓✓ delivered / 🔵 read.',
  html: `<div class="panel"><div class="row"><label><input type="checkbox" id="ch-on" checked> Bob is online</label><button class="btn primary" id="ch-send">Alice: send "hey 👋"</button><button class="btn" id="ch-read">Bob opens the chat</button></div><div id="ch-arch"></div>
  <div class="split"><div class="viz-box" style="align-items:stretch"><b>📱 Alice</b><div id="ch-alice" class="log" style="min-height:90px"></div></div><div class="viz-box" style="align-items:stretch"><b>📱 Bob</b><div id="ch-bob" class="log" style="min-height:90px"></div></div></div></div>
  ${cards([['Why WebSockets?', 'HTTP polling wastes requests; WebSockets keep one bidirectional TCP connection open per client.', '🔌'], ['Session registry', 'Redis map user_id → chat-server holding their socket, so any server can route to them.', '🗺️'], ['Message IDs & ordering', 'Per-conversation sequence numbers (or Snowflake IDs) so clients order and dedupe.', '🔢'], ['Storage', 'Write-heavy, time-ordered: Cassandra / HBase partitioned by conversation_id, clustered by message_id.', '🗄️'], ['Group chats', 'Fan-out to each member\'s server; large groups fan out lazily.', '👥'], ['Presence', 'Heartbeats every ~30s; “last seen” updated on disconnect. Publish changes only to friends.', '🟢'], ['Offline users', 'Persist + push notification via APNs/FCM; client syncs from last seen message ID on reconnect.', '📴'], ['E2E encryption', 'Signal protocol: servers relay ciphertext they can\'t read.', '🔐']])}`,
  mount(root) {
    const A = arch($('#ch-arch', root), { w: 800, h: 240, nodes: [
      { id: 'a', label: 'Alice', icon: '📱', x: 70, y: 120, kind: 'client' }, { id: 's1', label: 'Chat server 1', icon: '🖥️', sub: 'holds Alice\'s socket', x: 250, y: 120 },
      { id: 'reg', label: 'Session registry', icon: '🗺️', sub: 'Redis', x: 400, y: 35, kind: 'store', info: 'Which server is each online user connected to?' },
      { id: 'db', label: 'Message store', icon: '🗄️', sub: 'Cassandra', x: 400, y: 205, kind: 'db' },
      { id: 's2', label: 'Chat server 2', icon: '🖥️', sub: 'holds Bob\'s socket', x: 560, y: 120 }, { id: 'b', label: 'Bob', icon: '📱', x: 730, y: 120, kind: 'client' },
      { id: 'push', label: 'Push (APNs/FCM)', icon: '🔔', x: 730, y: 215, kind: 'queue' } ],
      edges: [['a', 's1', 'WebSocket', { both: true }], ['s1', 'reg'], ['s1', 'db'], ['s1', 's2'], ['s2', 'b', 'WebSocket', { both: true }], ['s1', 'push', '', { dashed: true }]] });
    let msgs = [], pending = false;
    const draw = () => {
      $('#ch-alice', root).innerHTML = msgs.map((m) => `<div style="text-align:right">${m.t} <span style="color:${m.st === 'read' ? 'var(--info)' : 'var(--muted)'}">${m.st === 'sent' ? '✓' : '✓✓'}</span></div>`).join('');
      $('#ch-bob', root).innerHTML = msgs.filter((m) => m.st !== 'sent').map((m) => `<div>${m.t}</div>`).join('');
    };
    $('#ch-send', root).addEventListener('click', async (e) => {
      e.target.disabled = true; const m = { t: 'hey 👋', st: 'sent' }; msgs.push(m);
      await A.send(['a', 's1']); await A.send(['s1', 'db'], { label: 'W' }); draw(); await A.send(['s1', 'a'], { cls: 'good', label: '✓' });
      await A.send(['s1', 'reg'], { label: '?' });
      if ($('#ch-on', root).checked) { await A.send(['reg', 's1'], { cls: 'good' }); await A.send(['s1', 's2', 'b']); m.st = 'delivered'; draw(); await A.send(['b', 's2', 's1', 'a'], { cls: 'good', label: '✓✓' }); }
      else { await A.send(['reg', 's1'], { cls: 'bad' }); await A.send(['s1', 'push'], { cls: 'warn' }); pending = true; toast('Bob offline → stored + push notification sent', ''); }
      e.target.disabled = false;
    });
    $('#ch-on', root).addEventListener('change', async (e) => { if (e.target.checked && pending) { await A.send(['b', 's2', 'db'], { label: 'sync' }); await A.send(['db', 's2', 'b'], { cls: 'good' }); msgs.forEach((m) => { if (m.st === 'sent') m.st = 'delivered'; }); pending = false; draw(); await A.send(['s2', 's1', 'a'], { cls: 'good', label: '✓✓' }); } });
    $('#ch-read', root).addEventListener('click', async () => { if (!msgs.some((m) => m.st === 'delivered')) return toast('Nothing delivered to Bob yet', 'bad'); await A.send(['b', 's2', 's1', 'a'], { cls: 'good', label: '👁' }); msgs.forEach((m) => { if (m.st === 'delivered') m.st = 'read'; }); draw(); });
    draw();
  },
  quiz: [{ q: 'How does server 1 know where to deliver Bob\'s message?', o: ['Broadcast to all servers', 'Look up Bob\'s server in a session registry', 'Ask Bob\'s phone', 'DNS'], a: 1 }],
};

// ============================================================ News feed
const feed = {
  id: 'news-feed', section: 'cases', group: 'Case studies', title: 'Design a News Feed', icon: '📰', level: 'Advanced',
  tags: ['Twitter', 'Instagram', 'fan-out on write', 'fan-out on read', 'celebrity problem', 'timeline'],
  summary: 'Push vs pull timelines — and the celebrity who breaks fan-out.',
  tldr: 'When someone posts, their followers\' feeds must update. <b>Fan-out on write</b> (push) precomputes every follower\'s timeline — fast reads, expensive writes. <b>Fan-out on read</b> (pull) builds timelines at read time — cheap writes, slow reads. Real systems use a <b>hybrid</b>.',
  html: `<div class="panel"><div class="row"><label>strategy <select id="nf-s"><option value="push">Fan-out on write (push)</option><option value="pull">Fan-out on read (pull)</option><option value="hybrid">Hybrid</option></select></label><label>poster <select id="nf-u"><option value="200">🙂 normal user (200 followers)</option><option value="50000000">🌟 celebrity (50M followers)</option></select></label><label>follows <input type="number" id="nf-f" value="300" style="width:80px"> accounts</label></div>
  <div class="stat-row" id="nf-out"></div><div class="viz-msg" id="nf-msg" style="margin-top:10px"></div></div>
  ${table(['', 'Push (fan-out on write)', 'Pull (fan-out on read)'], [['Post cost', 'O(followers) cache writes', 'O(1)'], ['Read cost', 'O(1): read your precomputed list', 'O(follows): merge many timelines'], ['Problem', 'celebrities → millions of writes per post', 'slow feed loads for users following many'], ['Wasted work', 'precomputes feeds for inactive users', 'none']])}
  ${cards([['Hybrid', 'Push for normal users; pull celebrity posts at read time and merge.', '🧪'], ['Timeline cache', 'Redis list of the latest ~800 post IDs per user (IDs only, hydrate later).', '⚡'], ['Ranking', 'Chronological vs ML-ranked: candidate generation → scoring → re-ranking.', '🏆'], ['Pagination', 'Cursor-based (“posts older than ID X”), not offsets.', '📄'], ['Media', 'Images/videos in object storage behind a CDN.', '🖼️']])}`,
  mount(root) {
    const go = () => {
      const s = $('#nf-s', root).value, fol = +$('#nf-u', root).value, f = +$('#nf-f', root).value, celeb = fol > 1e6;
      const pushW = s === 'push' || (s === 'hybrid' && !celeb) ? fol : 1;
      const readC = s === 'pull' ? f : s === 'hybrid' ? 1 + Math.round(f * 0.02) : 1;
      const writeT = pushW / 1e5;
      $('#nf-out', root).innerHTML = `<div class="stat"><b style="color:${pushW > 1e6 ? 'var(--bad)' : 'var(--good)'}">${pushW.toLocaleString()}</b><span>writes per post</span></div><div class="stat"><b>${writeT < 1 ? '<1 s' : Math.round(writeT / 60) + ' min'}</b><span>to deliver post</span></div><div class="stat"><b style="color:${readC > 50 ? 'var(--bad)' : 'var(--good)'}">${readC}</b><span>timelines read per feed load</span></div>`;
      $('#nf-msg', root).innerHTML = s === 'push' && celeb ? '😱 Pushing one celebrity post means 50 million cache writes — followers see it minutes late and the write tier melts.' : s === 'pull' && f > 200 ? '🐢 Every feed load merges hundreds of timelines — slow for the read-heavy majority.' : s === 'hybrid' ? '✅ Hybrid: normal posts are pushed; the few celebrities you follow are pulled and merged at read time.' : '👍 Works fine at this scale.';
    };
    $$('.panel select, .panel input', root).forEach((x) => x.addEventListener('input', go)); go();
  },
  quiz: [{ q: 'The "celebrity problem" hurts which strategy most?', o: ['Fan-out on read', 'Fan-out on write', 'Both equally', 'Neither'], a: 1 }],
};

export default [framework, urlShortener, notification, chat, feed];
