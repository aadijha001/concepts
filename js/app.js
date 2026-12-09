// ============================================================
//  app.js — router, sidebar, search, progress, page rendering
// ============================================================
import { $, $$, el, esc, codeBlock, mountQuiz, runCleanups, toast, table } from './core.js';
import basics from './topics/basics.js';
import ds from './topics/ds.js';
import ds2 from './topics/ds2.js';
import algo from './topics/algo.js';
import algo2 from './topics/algo2.js';
import design from './topics/design.js';
import systems from './topics/systems.js';
import cases from './topics/cases.js';
import { initAudioUI, enhanceTopic, stopVoice } from './audio-ui.js';
import { sfx } from './sound.js';

export const SECTIONS = [
  { id: 'basics', title: 'Foundations', icon: '🧱', color: '#a78bfa', desc: 'Big-O, OOP, recursion, memory and bits — the bedrock everything else stands on.' },
  { id: 'ds', title: 'Data Structures', icon: '🗂️', color: '#22d3ee', desc: 'Arrays to tries, monotonic stacks to union-find. Poke them, break them, watch them work.' },
  { id: 'algo', title: 'Algorithms', icon: '⚙️', color: '#f472b6', desc: 'Sorting, searching, sliding windows, graphs, greedy, backtracking and dynamic programming.' },
  { id: 'design', title: 'Design Principles', icon: '📐', color: '#fbbf24', desc: 'SOLID, clean-code principles and the classic design patterns — with real-life use cases.' },
  { id: 'systems', title: 'System Concepts', icon: '🌐', color: '#34d399', desc: 'CAP, load balancing, caching, containers, microservices, queues and the laws of distributed systems.' },
  { id: 'cases', title: 'System Design Cases', icon: '🏗️', color: '#fb923c', desc: 'Design a URL shortener, notification service, chat, news feed — step by step.' },
];
export const TOPICS = [...basics, ...ds, ...ds2, ...algo, ...algo2, ...design, ...systems, ...cases];
const byId = Object.fromEntries(TOPICS.map((t) => [t.id, t]));
const secById = Object.fromEntries(SECTIONS.map((s) => [s.id, s]));

// ---------- progress
const store = {
  get done() { try { return new Set(JSON.parse(localStorage.getItem('concepts.done') || '[]')); } catch { return new Set(); } },
  setDone(id, v) { const d = this.done; v ? d.add(id) : d.delete(id); localStorage.setItem('concepts.done', JSON.stringify([...d])); },
  get last() { return localStorage.getItem('concepts.last'); },
  set last(id) { localStorage.setItem('concepts.last', id); },
};

function updateXP() {
  const n = TOPICS.filter((t) => store.done.has(t.id)).length;
  $('#xp').innerHTML = `<span>${n}/${TOPICS.length}</span><div class="xp-bar"><i style="width:${(n / TOPICS.length) * 100}%"></i></div>`;
}
function confetti() {
  const colors = ['#8b6cff', '#22d3ee', '#34d399', '#fbbf24', '#f472b6'];
  for (let i = 0; i < 60; i++) {
    const c = el(`<div class="confetti"></div>`);
    c.style.left = Math.random() * 100 + 'vw'; c.style.background = colors[i % 5];
    c.style.animationDelay = Math.random() * 0.4 + 's'; c.style.animationDuration = 1.4 + Math.random() + 's';
    document.body.appendChild(c); setTimeout(() => c.remove(), 2600);
  }
}

// ---------- sidebar
function groupsOf(secId) {
  const g = new Map();
  TOPICS.filter((t) => t.section === secId).forEach((t) => { const k = t.group || ''; if (!g.has(k)) g.set(k, []); g.get(k).push(t); });
  return g;
}
function renderSidebar(activeId) {
  const done = store.done;
  const activeSec = activeId ? byId[activeId]?.section : null;
  const openSecs = new Set(JSON.parse(sessionStorage.getItem('sb.open') || '[]'));
  if (activeSec) openSecs.add(activeSec);
  $('#sidebar').innerHTML = SECTIONS.map((s) => {
    const ts = TOPICS.filter((t) => t.section === s.id), d = ts.filter((t) => done.has(t.id)).length;
    let list = '';
    for (const [g, items] of groupsOf(s.id)) {
      if (g) list += `<div class="sb-group">${g}</div>`;
      list += items.map((t) => `<a class="sb-item ${t.id === activeId ? 'active' : ''}" href="#/t/${t.id}"><span>${t.icon || '•'}</span><span>${t.title}</span>${done.has(t.id) ? '<span class="chk">✓</span>' : ''}</a>`).join('');
    }
    return `<div class="sb-sec ${openSecs.has(s.id) ? 'open' : ''}" data-s="${s.id}">
      <div class="sb-head"><span class="ico" style="color:${s.color}">${s.icon}</span><span>${s.title}</span><span class="cnt">${d}/${ts.length}</span><span class="chev">▶</span></div>
      <div class="sb-list"><a class="sb-item" href="#/s/${s.id}"><span>◎</span><span>Overview</span></a>${list}</div></div>`;
  }).join('');
  $('.sb-item.active')?.scrollIntoView({ block: 'nearest' });
}
$('#sidebar').addEventListener('click', (e) => {
  const h = e.target.closest('.sb-head');
  if (h) {
    const sec = h.parentElement; sec.classList.toggle('open');
    const open = $$('.sb-sec.open').map((x) => x.dataset.s); sessionStorage.setItem('sb.open', JSON.stringify(open));
  }
  if (e.target.closest('.sb-item')) $('#sidebar').classList.remove('open');
});
$('#menuBtn').addEventListener('click', () => $('#sidebar').classList.toggle('open'));

// ---------- pages
const main = $('#main');
function chips(t) { return `<span class="chip lv-${t.level}">${t.level}</span>${(t.tags || []).slice(0, 4).map((x) => `<span class="chip">${x}</span>`).join('')}`; }

function renderHome() {
  const done = store.done; const last = store.last && byId[store.last];
  const path = ['big-o', 'recursion', 'arrays', 'linked-list', 'stack', 'hash-map', 'binary-search', 'two-pointers', 'sliding-window', 'bfs-dfs', 'dp', 'solid', 'cap'].filter((id) => byId[id]);
  main.innerHTML = `<div class="fade-in">
    <section class="hero">
      <h1>See how <span class="grad-text">computer science</span><br/>actually works.</h1>
      <p>Interactive, visual explanations of data structures, algorithms, design principles and system design. Press play, poke the data, break things — and build intuition that sticks.</p>
      <div class="hero-stats">
        <div><b>${TOPICS.length}</b><span>concepts</span></div>
        <div><b>${TOPICS.filter((t) => t.mount).length}</b><span>interactive labs</span></div>
        <div><b>${TOPICS.reduce((a, t) => a + (t.quiz?.length || 0), 0)}</b><span>quiz questions</span></div>
        <div><b>${done.size}</b><span>learned by you</span></div>
      </div>
      ${last ? `<div class="continue"><span style="font-size:1.6rem">${last.icon}</span><div><div class="muted small">Continue where you left off</div><b>${last.title}</b></div><span class="spacer"></span><a class="btn primary" href="#/t/${last.id}">Continue →</a></div>` : `<div class="row" style="margin-top:20px"><a class="btn primary" href="#/t/big-o">Start learning →</a><a class="btn" href="#/t/pathfinding">Try the pathfinding lab 🚀</a></div>`}
    </section>
    <h3 class="group-title">Suggested path for CS grads</h3>
    <div class="path-strip">${path.map((id, i) => `<a class="path-step" href="#/t/${id}"><b>${i + 1}</b>${byId[id].icon} ${byId[id].title} ${done.has(id) ? '✓' : ''}</a>`).join('')}</div>
    <h3 class="group-title">Explore by section</h3>
    <div class="sec-grid">${SECTIONS.map((s) => {
      const ts = TOPICS.filter((t) => t.section === s.id), d = ts.filter((t) => done.has(t.id)).length;
      return `<a class="sec-card" href="#/s/${s.id}" style="--c:${s.color}"><div class="sc-ico">${s.icon}</div><h3>${s.title}</h3><p>${s.desc}</p>
        <div class="chips">${ts.slice(0, 6).map((t) => `<span class="chip">${t.title}</span>`).join('')}${ts.length > 6 ? `<span class="chip">+${ts.length - 6}</span>` : ''}</div>
        <div class="prog"><div class="bar"><i style="width:${ts.length ? (d / ts.length) * 100 : 0}%"></i></div>${d}/${ts.length}</div></a>`;
    }).join('')}</div>
  </div>`;
}

function renderSection(id) {
  const s = secById[id]; if (!s) return renderHome();
  const done = store.done;
  let html = `<div class="fade-in"><div class="crumbs"><a href="#/">Home</a> / ${s.title}</div>
    <div class="t-head"><div class="t-ico" style="color:${s.color}">${s.icon}</div><div><h1>${s.title}</h1><p class="muted" style="margin:0">${s.desc}</p></div></div>`;
  for (const [g, items] of groupsOf(id)) {
    html += `<div class="group-title">${g || 'Topics'}</div><div class="topic-grid">${items.map((t) => `
      <a class="topic-card" href="#/t/${t.id}"><div class="tc-top"><span class="tc-ico">${t.icon}</span><span class="tc-title">${t.title}</span>${done.has(t.id) ? '<span class="tc-done">✓</span>' : ''}</div>
      <div class="tc-sum">${t.summary || ''}</div><div class="t-meta">${chips(t)}</div></a>`).join('')}</div>`;
  }
  main.innerHTML = html + '</div>';
}

function renderTopic(id) {
  const t = byId[id]; if (!t) return renderHome();
  store.last = id;
  const s = secById[t.section];
  const list = TOPICS.filter((x) => x.section === t.section);
  const i = TOPICS.indexOf(t), prev = TOPICS[i - 1], next = TOPICS[i + 1];
  const isDone = store.done.has(id);
  main.innerHTML = `<article class="fade-in">
    <div class="crumbs"><a href="#/">Home</a> / <a href="#/s/${s.id}">${s.title}</a>${t.group ? ` / ${t.group}` : ''}</div>
    <div class="t-head"><div class="t-ico">${t.icon}</div><div><h1>${t.title}</h1><div class="t-meta">${chips(t)}</div></div></div>
    ${t.tldr ? `<div class="tldr"><b class="lbl">In a nutshell:</b>${t.tldr}</div>` : ''}
    <div class="t-body">${typeof t.html === 'function' ? t.html() : t.html || ''}</div>
    ${t.complexity ? `<h3>Complexity cheat-sheet</h3>${table(t.complexity[0], t.complexity.slice(1))}` : ''}
    ${t.code ? `<h3>Reference implementation</h3>${codeBlock(t.code, t.lang || 'python')}` : ''}
    ${t.quiz ? `<h3>Check yourself</h3><div id="quiz"></div>` : ''}
    <div class="t-foot">
      ${prev ? `<a class="nav-card" href="#/t/${prev.id}"><small>← Previous</small>${prev.icon} ${prev.title}</a>` : '<span></span>'}
      <button class="btn done-btn ${isDone ? 'is-done' : ''}" id="doneBtn">${isDone ? '✓ Learned' : 'Mark as learned'}</button>
      ${next ? `<a class="nav-card" href="#/t/${next.id}" style="text-align:right"><small>Next →</small>${next.icon} ${next.title}</a>` : '<span></span>'}
    </div></article>`;
  try { t.mount?.(main); } catch (e) { console.error(e); }
  enhanceTopic(main);
  if (t.quiz) mountQuiz($('#quiz'), t.quiz, (c, n) => { if (c === n && !store.done.has(id)) markDone(id, true); });
  $('#doneBtn').addEventListener('click', () => markDone(id, !store.done.has(id)));
  void list;
}
function markDone(id, v) {
  store.setDone(id, v);
  const b = $('#doneBtn'); if (b) { b.classList.toggle('is-done', v); b.textContent = v ? '✓ Learned' : 'Mark as learned'; }
  if (v) { confetti(); sfx.fanfare(); toast('Nice! Concept learned 🎉', 'good'); }
  updateXP(); renderSidebar(id);
}

// ---------- router
let firstRoute = true;
function route() {
  runCleanups();
  stopVoice();
  if (!firstRoute) sfx.whoosh(); firstRoute = false;
  const h = location.hash.replace(/^#\/?/, '');
  const [kind, id] = h.split('/');
  if (kind === 't') { renderTopic(id); renderSidebar(id); }
  else if (kind === 's') { renderSection(id); renderSidebar(null); }
  else { renderHome(); renderSidebar(null); }
  window.scrollTo({ top: 0 });
  updateXP();
}
window.addEventListener('hashchange', route);

// ---------- search
const sIn = $('#search'), sRes = $('#searchResults');
let sel = 0;
function doSearch() {
  const q = sIn.value.trim().toLowerCase();
  if (!q) { sRes.classList.remove('show'); return; }
  const scored = TOPICS.map((t) => {
    const hay = `${t.title} ${(t.tags || []).join(' ')} ${t.summary || ''} ${t.group || ''}`.toLowerCase();
    let sc = 0; if (t.title.toLowerCase().startsWith(q)) sc += 10; if (t.title.toLowerCase().includes(q)) sc += 5;
    q.split(/\s+/).forEach((w) => { if (hay.includes(w)) sc += 2; });
    return [sc, t];
  }).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).slice(0, 10);
  sel = 0;
  sRes.innerHTML = scored.length ? scored.map(([, t], i) => `<a class="sr-item ${i === 0 ? 'sel' : ''}" href="#/t/${t.id}"><span>${t.icon}</span><span>${esc(t.title)}</span><span class="sr-sec">${secById[t.section].title}</span></a>`).join('') : '<div class="muted small" style="padding:10px">No matches</div>';
  sRes.classList.add('show');
}
sIn.addEventListener('input', doSearch);
sIn.addEventListener('focus', doSearch);
sIn.addEventListener('keydown', (e) => {
  const items = $$('.sr-item', sRes);
  if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length; items.forEach((x, i) => x.classList.toggle('sel', i === sel)); }
  if (e.key === 'Enter' && items[sel]) { location.hash = items[sel].getAttribute('href'); sIn.value = ''; sIn.blur(); sRes.classList.remove('show'); }
  if (e.key === 'Escape') { sIn.blur(); sRes.classList.remove('show'); }
});
document.addEventListener('click', (e) => { if (!e.target.closest('.search')) sRes.classList.remove('show'); else if (e.target.closest('.sr-item')) { sIn.value = ''; sRes.classList.remove('show'); } });
document.addEventListener('keydown', (e) => {
  if ((e.key === '/' || (e.key === 'k' && (e.metaKey || e.ctrlKey))) && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); sIn.focus(); }
});

// ---------- theme + random
const theme = localStorage.getItem('concepts.theme') || 'dark';
document.documentElement.dataset.theme = theme;
$('#themeBtn').addEventListener('click', () => {
  const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.dataset.theme = t; localStorage.setItem('concepts.theme', t);
});
$('#randomBtn').addEventListener('click', () => { const t = TOPICS[Math.floor(Math.random() * TOPICS.length)]; location.hash = `#/t/${t.id}`; });

initAudioUI();
route();
