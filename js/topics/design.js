import { $, $$, tabs, codeBlock, callout, cards, table, esc, toast } from '../core.js';

const badGood = (h, bad, good, lang = 'python') => {
  h.insertAdjacentHTML('beforeend', `<div class="row"><button class="btn bad small on" data-bg="bad">✗ Violates</button><button class="btn good small" data-bg="good">✓ Follows</button></div><div class="bg-code"></div>`);
  const show = (k) => { $('.bg-code', h).innerHTML = codeBlock(k === 'bad' ? bad : good, lang); $$('[data-bg]', h).forEach((b) => b.classList.toggle('on', b.dataset.bg === k)); };
  h.addEventListener('click', (e) => { if (e.target.dataset.bg) show(e.target.dataset.bg); });
  show('bad');
};

// ============================================================ SOLID
const solid = {
  id: 'solid', section: 'design', group: 'Principles', title: 'SOLID Principles', icon: '🧱', level: 'Intermediate',
  tags: ['SRP', 'OCP', 'LSP', 'ISP', 'DIP', 'clean architecture'],
  summary: 'Five principles for code that is easy to change — each with a hands-on demo.',
  tldr: '<b>SOLID</b> is five object-oriented design principles by Robert C. Martin: <b>S</b>ingle responsibility, <b>O</b>pen/closed, <b>L</b>iskov substitution, <b>I</b>nterface segregation, <b>D</b>ependency inversion. Together they keep code <b>loosely coupled</b> and <b>easy to change</b> without breaking things.',
  html: `<div id="so-tabs"></div>
  ${callout('<b>Don\'t worship it.</b> SOLID is a means to an end — code that\'s easy to change. Applying every principle to a 50-line script is over-engineering (see YAGNI). Reach for them when change starts to hurt.', 'warn')}`,
  mount(root) {
    tabs($('#so-tabs', root), [
      { label: 'S — Single Responsibility', mount: (h) => {
        const jobs = [['🧮', 'calculate pay', 'Accounting'], ['💾', 'save to DB', 'DBA team'], ['📄', 'format report', 'HR'], ['📧', 'email payslip', 'Ops']];
        h.innerHTML = `<p><b>A class should have one, and only one, reason to change.</b> “Reason to change” = one actor/stakeholder. If Accounting and HR both ask for edits to the same class, their changes collide.</p>
          <div class="viz-box"><div id="srp" class="flex-center"></div><button class="btn primary" id="srp-btn">✂️ Split responsibilities</button></div>`;
        let split = false;
        const draw = () => {
          $('#srp', h).innerHTML = split ? jobs.map(([i, j, who]) => `<div class="card-choice on" style="width:150px;text-align:center;animation:pop .3s"><div style="font-size:1.6rem">${i}</div><b>${j.split(' ')[0][0].toUpperCase() + j.split(' ')[0].slice(1)}er</b><div class="muted small">${j}<br/>changes when <b>${who}</b> asks</div></div>`).join('')
            : `<div class="card-choice" style="width:280px;border-color:var(--bad)"><b>class Employee</b> <span class="badge-pill bad">God class</span>${jobs.map(([i, j, who]) => `<div class="small">${i} ${j} <span class="muted">← ${who}</span></div>`).join('')}</div>`;
          $('#srp-btn', h).textContent = split ? '↩ Merge back' : '✂️ Split responsibilities';
        };
        $('#srp-btn', h).addEventListener('click', () => { split = !split; draw(); }); draw();
        badGood(h, `class Employee:
    def calculate_pay(self): ...      # Accounting's rules
    def save(self): ...               # DB schema
    def report_hours(self): ...       # HR's format
    def email_payslip(self): ...      # SMTP details`, `class PayCalculator:   def calculate(self, emp): ...
class EmployeeRepo:    def save(self, emp): ...
class HoursReporter:   def report(self, emp): ...
class PayslipMailer:   def send(self, emp, slip): ...`);
        h.insertAdjacentHTML('beforeend', callout('<b>Real life:</b> a React component that fetches data, transforms it and renders it → split into a data hook, a pure transform function, and a presentational component.', 'tip'));
      } },
      { label: 'O — Open/Closed', mount: (h) => {
        const shapes = { Circle: 'π·r²', Square: 's²' }; const extra = { Triangle: '½·b·h', Hexagon: '(3√3/2)·s²', Star: '…' };
        h.innerHTML = `<p><b>Open for extension, closed for modification.</b> Add new behaviour by adding new code (a new class / plugin), not by editing tested code.</p>
          <div class="split"><div class="viz-box"><b>❌ if/elif chain</b><div class="log" id="oc-bad" style="min-height:140px"></div></div><div class="viz-box"><b>✅ polymorphism / plugins</b><div class="log" id="oc-good" style="min-height:140px"></div></div></div>
          <div class="row center">${Object.keys(extra).map((k) => `<button class="btn" data-add="${k}">+ add ${k}</button>`).join('')}</div>`;
        let edits = 0;
        const draw = (added) => {
          $('#oc-bad', h).innerHTML = `<div>def area(shape):</div>${Object.keys(shapes).map((k, i) => `<div class="${k === added ? 'err' : ''}">&nbsp;&nbsp;${i ? 'elif' : 'if'} shape.type == "${k}": ...${k === added ? '  ← edited tested code!' : ''}</div>`).join('')}<div class="warn">files modified: ${edits} · regressions risk ↑</div>`;
          $('#oc-good', h).innerHTML = Object.keys(shapes).map((k) => `<div class="${k === added ? 'ok' : ''}">class ${k}(Shape): area = ${shapes[k]}${k === added ? '  ← new file' : ''}</div>`).join('') + `<div class="ok">existing files modified: 0 ✨</div>`;
        };
        h.addEventListener('click', (e) => { const k = e.target.dataset.add; if (!k || shapes[k]) return; shapes[k] = extra[k]; edits++; e.target.disabled = true; draw(k); });
        draw();
        h.insertAdjacentHTML('beforeend', callout('<b>Real life:</b> VS Code extensions, Express middleware, payment providers behind a <code>PaymentGateway</code> interface, Strategy pattern for discount rules.', 'tip'));
      } },
      { label: 'L — Liskov Substitution', mount: (h) => {
        h.innerHTML = `<p><b>Subtypes must be usable anywhere their base type is expected</b> — without surprises. The classic trap: is a Square a Rectangle?</p>
          <div class="viz-box"><div class="row center"><label>Using a <select id="lsp-t"><option value="r">Rectangle</option><option value="s">Square (extends Rectangle)</option></select></label></div>
          <div class="log" style="max-width:520px" id="lsp-log"></div><button class="btn primary" id="lsp-run">Run client code</button></div>`;
        $('#lsp-run', h).addEventListener('click', () => {
          const sq = $('#lsp-t', h).value === 's'; let w = 2, hh = 2;
          const L = ['shape.set_width(5)', 'shape.set_height(4)'];
          const setW = (x) => { w = x; if (sq) hh = x; }, setH = (x) => { hh = x; if (sq) w = x; };
          setW(5); setH(4);
          const area = w * hh, ok = area === 20;
          $('#lsp-log', h).innerHTML = L.map((l) => `<div class="info">${l}</div>`).join('') + `<div>assert shape.area() == 20  → area is ${area}</div><div class="${ok ? 'ok' : 'err'}">${ok ? '✔ passes' : '✘ AssertionError! Square silently changed width when we set height. Substituting Square broke the client → LSP violated.'}</div>`;
        });
        badGood(h, `class Rectangle:
    def set_width(self, w): self.w = w
    def set_height(self, h): self.h = h

class Square(Rectangle):          # "is-a" in maths, not in behaviour
    def set_width(self, w): self.w = self.h = w
    def set_height(self, h): self.w = self.h = h`, `class Shape(ABC):
    @abstractmethod
    def area(self): ...

class Rectangle(Shape): ...       # siblings, not parent/child
class Square(Shape): ...`);
        h.insertAdjacentHTML('beforeend', callout('<b>Smell test:</b> subclasses that throw <code>NotImplementedError</code> for inherited methods, or callers doing <code>isinstance</code> checks, usually signal an LSP violation. Real example: a read-only collection that inherits <code>add()</code> and throws.', 'tip'));
      } },
      { label: 'I — Interface Segregation', mount: (h) => {
        const methods = ['work()', 'eat()', 'sleep()', 'charge()'];
        h.innerHTML = `<p><b>Clients shouldn't be forced to depend on methods they don't use.</b> Prefer several small, focused interfaces over one fat one.</p>
          <div class="split"><div class="viz-box"><b>❌ One fat <code>Worker</code> interface</b><div id="isp-fat"></div></div><div class="viz-box"><b>✅ Small role interfaces</b><div id="isp-thin"></div></div></div>`;
        const cl = { Human: ['work()', 'eat()', 'sleep()'], Robot: ['work()', 'charge()'] };
        $('#isp-fat', h).innerHTML = Object.entries(cl).map(([k, uses]) => `<div style="margin:8px 0"><b>${k}</b> must implement: ${methods.map((m) => `<span class="badge-pill ${uses.includes(m) ? 'good' : 'bad'}">${m}${uses.includes(m) ? '' : ' 🤷 raise!'}</span>`).join(' ')}</div>`).join('');
        $('#isp-thin', h).innerHTML = `<div class="small muted">Workable · Eater · Sleeper · Chargeable</div>` + Object.entries(cl).map(([k, uses]) => `<div style="margin:8px 0"><b>${k}</b> implements: ${uses.map((m) => `<span class="badge-pill good">${m}</span>`).join(' ')}</div>`).join('');
        h.insertAdjacentHTML('beforeend', callout('<b>Real life:</b> Go\'s tiny <code>io.Reader</code> / <code>io.Writer</code> interfaces; splitting a giant <code>UserService</code> API into <code>Auth</code>, <code>Profile</code> and <code>Billing</code> clients.', 'tip'));
      } },
      { label: 'D — Dependency Inversion', mount: (h) => {
        const impls = { MySQL: '🐬', Postgres: '🐘', MongoDB: '🍃', InMemory: '🧪 (tests)' };
        h.innerHTML = `<p><b>High-level modules shouldn't depend on low-level modules — both should depend on abstractions.</b> Inject the dependency instead of hard-coding it. Swap the plug below: <code>OrderService</code> doesn't change at all.</p>
          <div class="viz-box"><div class="flex-center"><div class="card-choice on" style="text-align:center"><b>OrderService</b><div class="muted small">business logic</div></div><span style="font-size:1.5rem">→</span><div class="card-choice" style="text-align:center;border-style:dashed"><b>«interface»<br/>OrderRepository</b></div><span style="font-size:1.5rem">←</span><div id="dip-impl" class="card-choice" style="text-align:center;min-width:120px"></div></div>
          <div class="row center">${Object.keys(impls).map((k) => `<button class="btn small" data-impl="${k}">${impls[k]} ${k}</button>`).join('')}</div><div class="viz-msg" id="dip-msg"></div></div>`;
        const set = (k) => { $('#dip-impl', h).innerHTML = `<div style="font-size:1.5rem">${impls[k].split(' ')[0]}</div><b>${k}Repository</b>`; $('#dip-impl', h).style.animation = 'none'; void $('#dip-impl', h).offsetWidth; $('#dip-impl', h).style.animation = 'pop .3s'; $('#dip-msg', h).innerHTML = `Plugged in <b>${k}</b>. Lines changed in OrderService: <b>0</b>.`; };
        h.addEventListener('click', (e) => { if (e.target.dataset.impl) set(e.target.dataset.impl); }); set('Postgres');
        badGood(h, `class OrderService:
    def __init__(self):
        self.db = MySQLDatabase("prod-host")   # hard-wired, untestable`, `class OrderService:
    def __init__(self, repo: OrderRepository):  # injected abstraction
        self.repo = repo

svc = OrderService(PostgresRepo(conn))   # production
svc = OrderService(InMemoryRepo())       # unit tests`);
        h.insertAdjacentHTML('beforeend', callout('<b>Real life:</b> Spring / NestJS / Angular dependency injection containers; hexagonal (“ports and adapters”) architecture.', 'tip'));
      } },
    ]);
  },
  quiz: [
    { q: 'A `Square` subclass that breaks code expecting a `Rectangle` violates…', o: ['SRP', 'OCP', 'LSP', 'DIP'], a: 2 },
    { q: 'Adding a new payment method by writing a new class (no edits to checkout code) follows…', o: ['ISP', 'OCP', 'SRP', 'LSP'], a: 1 },
    { q: 'Passing a repository into a service\'s constructor instead of creating it inside is…', o: ['Dependency inversion / injection', 'Interface segregation', 'Encapsulation', 'Liskov substitution'], a: 0 },
    { q: 'A `Printer` interface with print(), scan(), fax() forced on a simple printer violates…', o: ['SRP', 'ISP', 'OCP', 'DIP'], a: 1 },
  ],
};

// ============================================================ Clean-code principles
const SPOT = [
  { code: 'def total_price(items):\n    t = 0\n    for i in items: t += i.price * 1.18\n    return t\n\ndef invoice_total(items):\n    t = 0\n    for i in items: t += i.price * 1.18\n    return t', a: 'DRY', e: 'Identical logic (and the magic tax rate 1.18) is duplicated — a tax change must be made twice.' },
  { code: 'class Config:\n    # TODO: maybe we will support XML, YAML, TOML,\n    # remote configs and hot-reloading someday\n    def load(self, path, fmt="json", remote=None,\n             hot_reload=False, plugins=[]): ...', a: 'YAGNI', e: 'Building for imagined future needs adds complexity nobody asked for.' },
  { code: 'order.customer.address.city.postal_code.zone.name', a: 'Law of Demeter', e: 'A long chain couples this code to the internal structure of five other classes. Ask, don\'t dig: order.shipping_zone().' },
  { code: 'is_even = lambda n: (n & 1) ^ 1 if n >= 0 else \\\n    not bool(abs(n) % 2 != 0) and True', a: 'KISS', e: 'n % 2 == 0 says the same thing clearly.' },
  { code: 'class Duck(Animal, Flyer, Swimmer, Quacker, Walker):\n    ...\nclass RubberDuck(Duck):   # can\'t fly, can\'t walk...\n    def fly(self): raise Exception()', a: 'Composition over inheritance', e: 'Deep, rigid hierarchies. Compose behaviours (FlyBehavior, QuackBehavior) instead.' },
];
const principles = {
  id: 'clean-code', section: 'design', group: 'Principles', title: 'DRY, KISS, YAGNI & Friends', icon: '✨', level: 'Beginner',
  tags: ['DRY', 'KISS', 'YAGNI', 'Law of Demeter', 'separation of concerns', 'composition'],
  summary: 'The everyday principles of clean code — then spot the violation.',
  tldr: 'Beyond SOLID, a handful of short principles cover most day-to-day design decisions: don\'t repeat yourself, keep it simple, don\'t build what you don\'t need, talk only to your friends, separate concerns and prefer composition.',
  html: `${cards([
    ['DRY — Don\'t Repeat Yourself', 'Every piece of knowledge should have one authoritative place. (But don\'t merge code that only <i>looks</i> similar — wrong abstractions hurt more than duplication.)', '🔁'],
    ['KISS — Keep It Simple', 'The simplest solution that works is easiest to read, test and debug.', '💋'],
    ['YAGNI — You Aren\'t Gonna Need It', 'Don\'t build features or abstractions for hypothetical futures.', '🙅'],
    ['Separation of Concerns', 'UI, business logic and data access live in different layers (MVC, clean architecture).', '🧅'],
    ['Law of Demeter', 'Only talk to your immediate friends: a.b() fine, a.b().c().d() smells.', '🗣️'],
    ['Composition over Inheritance', 'Build behaviour by combining small objects rather than deep class trees.', '🧩'],
    ['Fail fast', 'Validate inputs early and loudly; don\'t let bad state travel.', '🚨'],
    ['Principle of Least Astonishment', 'APIs should behave the way users expect.', '😲'],
    ['Boy Scout Rule', 'Leave the code a little cleaner than you found it.', '🏕️'],
  ])}
  <h3>🎮 Spot the violation</h3><div class="panel" id="spot"></div>`,
  mount(root) {
    const opts = ['DRY', 'KISS', 'YAGNI', 'Law of Demeter', 'Composition over inheritance'];
    let i = 0, score = 0; const h = $('#spot', root);
    const draw = (fb = '') => {
      if (i >= SPOT.length) { h.innerHTML = `<div class="viz-msg"><b>Score: ${score}/${SPOT.length}</b> ${score === SPOT.length ? '🏆 Clean-code master!' : ''}</div><div class="row center"><button class="btn primary" id="sp-re">Play again</button></div>`; return; }
      const s = SPOT[i];
      h.innerHTML = `<div class="muted small">Snippet ${i + 1} of ${SPOT.length} · score ${score}</div>${codeBlock(s.code)}<div class="row">${opts.map((o) => `<button class="btn" data-sp="${o}">${o}</button>`).join('')}</div><div class="explain">${fb}</div>`;
    };
    h.addEventListener('click', (e) => {
      if (e.target.id === 'sp-re') { i = score = 0; return draw(); }
      if (e.target.id === 'sp-next') { i++; return draw(); }
      const o = e.target.dataset.sp; if (!o) return; const s = SPOT[i];
      if (o === s.a) score++;
      $$('[data-sp]', h).forEach((b) => { b.disabled = true; if (b.dataset.sp === s.a) b.classList.add('good'); else if (b.dataset.sp === o) b.classList.add('bad'); });
      $('.explain', h).innerHTML = `<b>${o === s.a ? '✅ Yes!' : `❌ It\'s ${s.a}.`}</b> ${s.e} <button class="btn small primary" id="sp-next">Next →</button>`;
    });
    draw();
  },
  quiz: [{ q: 'Building a plugin system "just in case" for a 2-week prototype violates…', o: ['DRY', 'YAGNI', 'LSP', 'Demeter'], a: 1 }],
};

// ============================================================ Design patterns
const patterns = {
  id: 'patterns', section: 'design', group: 'Patterns', title: 'Design Patterns', icon: '🧰', level: 'Intermediate',
  tags: ['Gang of Four', 'singleton', 'factory', 'strategy', 'observer', 'decorator', 'adapter', 'builder'],
  summary: 'Reusable solutions to recurring design problems — play with six of the most used.',
  tldr: 'Design patterns are named, battle-tested solutions to common design problems (popularised by the “Gang of Four” book). They come in three families: <b>creational</b> (how objects are made), <b>structural</b> (how they\'re composed) and <b>behavioural</b> (how they communicate).',
  html: `<div id="pt-tabs"></div>
  <h3>The catalogue at a glance</h3>
  ${table(['Family', 'Pattern', 'One-liner', 'Seen in'], [
    ['Creational', 'Singleton', 'exactly one instance, global access', 'loggers, config, DB pools'],
    ['Creational', 'Factory / Abstract Factory', 'create objects without naming concrete classes', 'UI toolkits, DB drivers'],
    ['Creational', 'Builder', 'construct complex objects step by step', 'StringBuilder, HTTP request builders'],
    ['Structural', 'Adapter', 'make incompatible interfaces work together', 'payment SDK wrappers'],
    ['Structural', 'Decorator', 'add behaviour by wrapping', 'Python @decorators, Java I/O streams, middleware'],
    ['Structural', 'Facade', 'simple front for a complex subsystem', 'SDK clients, jQuery'],
    ['Structural', 'Proxy', 'stand-in that controls access', 'lazy loading, caching proxies, ORMs'],
    ['Behavioural', 'Strategy', 'swap algorithms at runtime', 'sorting comparators, pricing rules'],
    ['Behavioural', 'Observer', 'notify subscribers of changes', 'event listeners, React state, pub/sub'],
    ['Behavioural', 'Command', 'encapsulate a request as an object', 'undo/redo, job queues'],
    ['Behavioural', 'State', 'behaviour changes with internal state', 'order lifecycles, TCP connections'],
    ['Behavioural', 'Iterator', 'traverse without exposing internals', 'for-loops, generators'],
  ])}`,
  mount(root) {
    tabs($('#pt-tabs', root), [
      { label: '👀 Observer', mount: (h) => {
        const subs = new Set(['📱 App', '📧 Email']);
        const all = ['📱 App', '📧 Email', '💬 SMS', '📊 Analytics', '🔔 Slack'];
        h.innerHTML = `<p>A <b>subject</b> keeps a list of <b>observers</b> and notifies them all when something happens. Toggle subscribers, then publish.</p>
          <div class="viz-box"><div class="row center">${all.map((s) => `<button class="btn small" data-sub="${s}">${s}</button>`).join('')}</div><button class="btn primary" id="ob-pub">📦 order.status = "shipped"</button><div class="log" id="ob-log"></div></div>`;
        const draw = () => $$('[data-sub]', h).forEach((b) => b.classList.toggle('on', subs.has(b.dataset.sub)));
        h.addEventListener('click', async (e) => {
          const s = e.target.dataset.sub; if (s) { subs.has(s) ? subs.delete(s) : subs.add(s); draw(); $('#ob-log', h).insertAdjacentHTML('afterbegin', `<div class="info">${subs.has(s) ? 'subscribe' : 'unsubscribe'}(${s})</div>`); }
          if (e.target.id === 'ob-pub') { $('#ob-log', h).insertAdjacentHTML('afterbegin', `<div class="warn">notify ${subs.size} observers…</div>`); for (const x of subs) { await new Promise((r) => setTimeout(r, 200)); $('#ob-log', h).insertAdjacentHTML('afterbegin', `<div class="ok">→ ${x}.update("shipped") ✔</div>`); } }
        });
        draw();
        h.insertAdjacentHTML('beforeend', codeBlock(`class Subject:
    def __init__(self): self._obs = []
    def subscribe(self, fn): self._obs.append(fn)
    def notify(self, event):
        for fn in self._obs: fn(event)`));
      } },
      { label: '🎯 Strategy', mount: (h) => {
        const S = { 'Regular': (x) => x, '10% off': (x) => x * 0.9, 'Buy 2 get 1': (x) => x * (2 / 3), 'Black Friday': (x) => Math.max(0, x - 40) };
        h.innerHTML = `<p>Encapsulate interchangeable algorithms behind one interface and choose at runtime — no <code>if/else</code> tower.</p>
          <div class="viz-box"><div class="row center"><label>cart total $<input type="number" id="st-x" value="120"></label></div><div class="row center">${Object.keys(S).map((k) => `<div class="card-choice" data-st="${k}">${k}</div>`).join('')}</div><div class="viz-msg" id="st-out"></div></div>`;
        const pick = (k) => { $$('[data-st]', h).forEach((c) => c.classList.toggle('on', c.dataset.st === k)); $('#st-out', h).innerHTML = `checkout(cart, strategy=<b>${k}</b>) → <b style="font-size:1.3em">$${S[k](+$('#st-x', h).value || 0).toFixed(2)}</b>`; h.dataset.cur = k; };
        h.addEventListener('click', (e) => { const c = e.target.closest('[data-st]'); if (c) pick(c.dataset.st); });
        $('#st-x', h).addEventListener('input', () => pick(h.dataset.cur)); pick('Regular');
      } },
      { label: '🎁 Decorator', mount: (h) => {
        const add = { '🥛 Milk': 0.5, '🍫 Mocha': 0.8, '🍦 Whip': 0.6, '🍯 Caramel': 0.7 }; let stack = [];
        h.innerHTML = `<p>Wrap an object to add behaviour without changing its class. Each wrapper adds to <code>cost()</code> and delegates the rest inward.</p>
          <div class="viz-box"><div class="row center">${Object.keys(add).map((k) => `<button class="btn small" data-dec="${k}">+ ${k}</button>`).join('')}<button class="btn ghost small" id="dc-r">reset</button></div><div id="dc-v"></div></div>`;
        const draw = () => {
          let inner = `<div style="padding:12px 18px;border-radius:12px;background:var(--panel3);font-weight:700">☕ Espresso $2.00</div>`; let total = 2;
          stack.forEach((k) => { total += add[k]; inner = `<div style="padding:10px;border:2px dashed var(--accent);border-radius:14px;text-align:center;animation:pop .25s"><div class="small" style="color:var(--accent)">${k} +$${add[k].toFixed(2)}</div>${inner}</div>`; });
          $('#dc-v', h).innerHTML = `<div class="flex-center">${inner}</div><div class="viz-msg">${stack.length ? stack.slice().reverse().map((k) => k.split(' ')[1] + '(').join('') + 'Espresso()' + ')'.repeat(stack.length) : 'Espresso()'}.cost() = <b>$${total.toFixed(2)}</b></div>`;
        };
        h.addEventListener('click', (e) => { if (e.target.dataset.dec) { stack.push(e.target.dataset.dec); draw(); } if (e.target.id === 'dc-r') { stack = []; draw(); } }); draw();
        h.insertAdjacentHTML('beforeend', callout('Python\'s <code>@decorator</code> syntax, Express/Koa middleware and Java\'s <code>new BufferedReader(new FileReader(f))</code> are all decorators.', 'tip'));
      } },
      { label: '🏭 Factory', mount: (h) => {
        const P = { email: ['📧', 'EmailNotifier', 'SMTP'], sms: ['💬', 'SmsNotifier', 'Twilio'], push: ['📱', 'PushNotifier', 'FCM/APNs'], slack: ['🔔', 'SlackNotifier', 'Webhook'] };
        h.innerHTML = `<p>Callers ask a factory for “a notifier for <i>channel X</i>” and get the right concrete class — they never call <code>new SmsNotifier()</code> themselves.</p>
          <div class="viz-box"><div class="row center">${Object.keys(P).map((k) => `<button class="btn" data-fac="${k}">create("${k}")</button>`).join('')}</div><div class="flex-center" id="fac-out" style="min-height:90px"></div></div>
          ${codeBlock(`def notifier_factory(channel: str) -> Notifier:
    registry = {"email": EmailNotifier, "sms": SmsNotifier,
                "push": PushNotifier, "slack": SlackNotifier}
    return registry[channel]()`)}`;
        h.addEventListener('click', (e) => { const k = e.target.dataset.fac; if (!k) return; const [i, c, via] = P[k]; $('#fac-out', h).insertAdjacentHTML('afterbegin', `<div class="card-choice on" style="text-align:center;animation:pop .3s"><div style="font-size:1.5rem">${i}</div><b>${c}</b><div class="muted small">via ${via}</div></div>`); });
      } },
      { label: '🔌 Adapter', mount: (h) => {
        h.innerHTML = `<p>Your app expects <code>pay(amount_in_dollars)</code>. The new provider's SDK wants <code>createCharge({cents, currency})</code>. An adapter translates between them.</p>
          <div class="viz-box"><div class="flex-center"><div class="card-choice on"><b>Checkout</b><div class="mono small">pay(19.99)</div></div><span>→</span><div class="card-choice" style="border-color:var(--warn)"><b>StripeAdapter</b><div class="mono small">cents = round(19.99*100)</div></div><span>→</span><div class="card-choice"><b>Stripe SDK</b><div class="mono small">createCharge({cents:1999,currency:"usd"})</div></div></div></div>
          ${codeBlock(`class StripeAdapter(PaymentGateway):
    def __init__(self, sdk): self.sdk = sdk
    def pay(self, dollars):
        return self.sdk.create_charge(cents=round(dollars * 100), currency="usd")`)}`;
      } },
      { label: '1️⃣ Singleton', mount: (h) => {
        h.innerHTML = `<p>Guarantees a class has <b>one instance</b>. Handy for shared resources (config, connection pool, logger) — but it\'s global state in disguise: hard to test and can hide dependencies. Prefer dependency injection where you can.</p>
          <div class="viz-box"><button class="btn primary" id="sg">Logger.get_instance()</button><div class="log" id="sg-log"></div></div>
          ${codeBlock(`class Logger:
    _instance = None
    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)   # created once
        return cls._instance`)}`;
        let made = false;
        $('#sg', h).addEventListener('click', () => { $('#sg-log', h).insertAdjacentHTML('afterbegin', made ? '<div class="info">→ returning existing instance @0x7f3a (same object)</div>' : '<div class="ok">→ created Logger @0x7f3a</div>'); made = true; });
      } },
    ]);
  },
  quiz: [
    { q: 'Adding toppings to a coffee by wrapping it is the…', o: ['Adapter', 'Decorator', 'Facade', 'Proxy'], a: 1 },
    { q: 'An event listener system (addEventListener) is the…', o: ['Observer', 'Command', 'Strategy', 'Builder'], a: 0 },
    { q: 'Wrapping a third-party SDK so it matches your interface is the…', o: ['Singleton', 'Adapter', 'Iterator', 'Composite'], a: 1 },
  ],
};

export default [solid, principles, patterns];
