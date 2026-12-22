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
import { introHTML, detailHTML, jumpHTML, mountDeep } from './deep.js';
import toc from './topics/toc.js';
import net from './topics/net.js';
import dbms from './topics/dbms.js';
import dld from './topics/dld.js';
import { initAudioUI, enhanceTopic, stopVoice } from './audio-ui.js';
import { sfx } from './sound.js';
import { GLOSSARY, TERMS, slug } from './glossary.js';

export const SECTIONS = [
  { id: 'basics', title: 'Foundations', icon: '🧱', color: '#a78bfa', desc: 'Big-O, OOP, recursion, memory and bits — the bedrock everything else stands on.' },
  { id: 'ds', title: 'Data Structures', icon: '🗂️', color: '#22d3ee', desc: 'Arrays to tries, monotonic stacks to union-find. Poke them, break them, watch them work.' },
  { id: 'algo', title: 'Algorithms', icon: '⚙️', color: '#f472b6', desc: 'Sorting, searching, sliding windows, graphs, greedy, backtracking and dynamic programming.' },
  { id: 'design', title: 'Design Principles', icon: '📐', color: '#fbbf24', desc: 'SOLID, clean-code principles and the classic design patterns — with real-life use cases.' },
  { id: 'systems', title: 'System Concepts', icon: '🌐', color: '#34d399', desc: 'CAP, load balancing, caching, containers, microservices, queues and the laws of distributed systems.' },
  { id: 'cases', title: 'System Design Cases', icon: '🏗️', color: '#fb923c', desc: 'Design a URL shortener, notification service, chat, news feed — step by step.' },
  { id: 'toc', subject: true, title: 'Theory of Computation', icon: '🤖', color: '#c084fc', desc: 'Automata, regular expressions, grammars, pushdown automata, Turing machines, decidability and P vs NP.' },
  { id: 'net', subject: true, title: 'Computer Networks', icon: '📡', color: '#38bdf8', desc: 'OSI/TCP-IP, error control, sliding windows, MAC, IP subnetting, routing, TCP congestion control and security.' },
  { id: 'dbms', subject: true, title: 'Database Management Systems', icon: '🗄️', color: '#4ade80', desc: 'ER modelling, keys, relational algebra, SQL, normalisation, transactions, concurrency, recovery and indexing.' },
  { id: 'dld', subject: true, title: 'Digital Logic & Design', icon: '🔌', color: '#facc15', desc: 'Number systems, Boolean algebra, K-maps, adders, MUX/decoders, flip-flops, counters, FSMs, memory and logic families.' },
];
export const TOPICS = [...basics, ...ds, ...ds2, ...algo, ...algo2, ...design, ...systems, ...cases, ...toc, ...net, ...dbms, ...dld];
for (const t of TOPICS) if (t.terms && !GLOSSARY[t.id]) { GLOSSARY[t.id] = t.terms; TERMS.push(...t.terms.map(([term, desc, when]) => ({ term, desc, when, topic: t.id }))); }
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
  $('#sidebar').innerHTML = `<a class="sb-glossary ${activeId === '__glossary' ? 'active' : ''}" href="#/glossary"><span class="ico">📖</span><span>Glossary</span><span class="cnt">${TERMS.length} terms</span></a>` + SECTIONS.map((s, si) => {
    const ts = TOPICS.filter((t) => t.section === s.id), d = ts.filter((t) => done.has(t.id)).length;
    let list = '';
    for (const [g, items] of groupsOf(s.id)) {
      if (g) list += `<div class="sb-group">${g}</div>`;
      list += items.map((t) => `<a class="sb-item ${t.id === activeId ? 'active' : ''}" href="#/t/${t.id}" title="${esc(t.summary || '')}"><span>${t.icon || '•'}</span><span>${t.title}</span>${done.has(t.id) ? '<span class="chk">✓</span>' : ''}</a>`).join('');
    }
    return `${s.subject && !SECTIONS[si - 1]?.subject ? '<div class="sb-divider">🎓 Engineering subjects</div>' : ''}<div class="sb-sec ${openSecs.has(s.id) ? 'open' : ''}" data-s="${s.id}">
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
      <p>Interactive, visual explanations of data structures, algorithms, design principles, system design — and full engineering subjects: Theory of Computation, Networks, DBMS and Digital Logic. Press play, poke the data, break things — and build intuition that sticks.</p>
      <div class="hero-stats">
        <div><b>${TOPICS.length}</b><span>concepts</span></div>
        <div><b>${TOPICS.filter((t) => t.mount).length}</b><span>interactive labs</span></div>
        <div><b>${TOPICS.reduce((a, t) => a + (t.quiz?.length || 0), 0)}</b><span>quiz questions</span></div>
        <a href="#/glossary" class="hs-link"><b>${TERMS.length}</b><span>key terms explained →</span></a>
        <div><b>${done.size}</b><span>learned by you</span></div>
      </div>
      ${last ? `<div class="continue"><span style="font-size:1.6rem">${last.icon}</span><div><div class="muted small">Continue where you left off</div><b>${last.title}</b></div><span class="spacer"></span><a class="btn primary" href="#/t/${last.id}">Continue →</a></div>` : `<div class="row" style="margin-top:20px"><a class="btn primary" href="#/t/big-o">Start learning →</a><a class="btn" href="#/t/pathfinding">Try the pathfinding lab 🚀</a></div>`}
    </section>
    <h3 class="group-title">Suggested path for CS grads</h3>
    <div class="path-strip">${path.map((id, i) => `<a class="path-step" href="#/t/${id}"><b>${i + 1}</b>${byId[id].icon} ${byId[id].title} ${done.has(id) ? '✓' : ''}</a>`).join('')}</div>
    <h3 class="group-title">Explore by section</h3>
    <div class="sec-grid">${SECTIONS.filter((s) => !s.subject).map(secCard).join('')}</div>
    <h3 class="group-title">🎓 Engineering subjects</h3>
    <p class="muted" style="margin-top:-6px">Full university courses — from first principles to exam-level depth, each with labs you can play with.</p>
    <div class="sec-grid">${SECTIONS.filter((s) => s.subject).map(secCard).join('')}</div>
  </div>`;
}
function secCard(s) {
  const done = store.done, ts = TOPICS.filter((t) => t.section === s.id), d = ts.filter((t) => done.has(t.id)).length;
  return `<a class="sec-card" href="#/s/${s.id}" style="--c:${s.color}"><div class="sc-ico">${s.icon}</div><h3>${s.title}</h3><p>${s.desc}</p>
    <div class="chips">${ts.slice(0, 6).map((t) => `<span class="chip">${t.title}</span>`).join('')}${ts.length > 6 ? `<span class="chip">+${ts.length - 6}</span>` : ''}</div>
    <div class="prog"><div class="bar"><i style="width:${ts.length ? (d / ts.length) * 100 : 0}%"></i></div>${d}/${ts.length}</div></a>`;
}

function renderSection(id) {
  const s = secById[id]; if (!s) return renderHome();
  const done = store.done;
  let html = `<div class="fade-in"><div class="crumbs"><a href="#/">Home</a> / ${s.title}</div>
    <div class="t-head"><div class="t-ico" style="color:${s.color}">${s.icon}</div><div><h1>${s.title}</h1><p class="muted" style="margin:0">${s.desc}</p></div></div>`;
  for (const [g, items] of groupsOf(id)) {
    html += `<div class="group-title">${g || 'Topics'}</div><div class="topic-grid">${items.map((t) => `
      <a class="topic-card" href="#/t/${t.id}"><div class="tc-top"><span class="tc-ico">${t.icon}</span><span class="tc-title">${t.title}</span>${done.has(t.id) ? '<span class="tc-done">✓</span>' : ''}</div>
      <div class="tc-sum">${t.summary || ''}</div>${GLOSSARY[t.id] ? `<div class="tc-terms">${GLOSSARY[t.id].map(([k]) => `<span>${esc(k)}</span>`).join('')}</div>` : ''}<div class="t-meta">${chips(t)}</div></a>`).join('')}</div>`;
  }
  main.innerHTML = html + '</div>';
}

function termCard({ term, desc, when }, topicLink) {
  return `<div class="kc" id="kc-${slug(term)}"><div class="kc-term">${esc(term)}</div><p class="kc-desc">${esc(desc)}</p>${when ? `<p class="kc-when"><b>Use it for:</b> ${esc(when)}</p>` : ''}${topicLink || ''}</div>`;
}
function keyConcepts(id) {
  const list = GLOSSARY[id]; if (!list) return '';
  return `<details class="key-concepts" open><summary><span>📌 Key concepts on this page</span><span class="muted small kc-count">${list.length} terms <span class="kc-chev">▾</span></span></summary>
    <div class="kc-grid">${list.map(([term, desc, when]) => termCard({ term, desc, when })).join('')}</div></details>`;
}
const letterOf = (t) => (/[A-Z]/.test(t[0].toUpperCase()) ? t[0].toUpperCase() : '#');
function renderGlossary(q = '') {
  const letters = [...new Set(TERMS.map((x) => letterOf(x.term)))].sort();
  main.innerHTML = `<div class="fade-in"><div class="crumbs"><a href="#/">Home</a> / Glossary</div>
    <div class="t-head"><div class="t-ico">📖</div><div><h1>Glossary</h1><p class="muted" style="margin:0">Every concept in one line: what it is and when you'd use it. Click a term's topic to see it in action.</p></div></div>
    <div class="gl-tools"><input class="input" id="glQ" placeholder="Filter terms… e.g. knapsack, BFS, cache" value="${esc(q)}"/>
      <div class="gl-letters">${letters.map((l) => `<a href="#" data-l="${l}">${l}</a>`).join('')}</div>
      <select class="input" id="glSec"><option value="">All sections</option>${SECTIONS.map((s) => `<option value="${s.id}">${s.icon} ${s.title}</option>`).join('')}</select></div>
    <div id="glList"></div></div>`;
  const draw = () => {
    const qq = $('#glQ').value.trim().toLowerCase(), sec = $('#glSec').value;
    const rows = TERMS.filter((x) => (!sec || byId[x.topic]?.section === sec) && (!qq || `${x.term} ${x.desc} ${x.when} ${byId[x.topic]?.title}`.toLowerCase().includes(qq)))
      .sort((a, b) => a.term.localeCompare(b.term));
    let html = '', cur = '';
    for (const x of rows) {
      const L = letterOf(x.term);
      if (L !== cur) { if (cur) html += '</div>'; cur = L; html += `<h3 class="gl-letter" id="gl-${L}">${L}</h3><div class="kc-grid">`; }
      const t = byId[x.topic];
      html += termCard(x, t ? `<a class="kc-topic" href="#/t/${t.id}/${slug(x.term)}">${t.icon} ${esc(t.title)} →</a>` : '');
    }
    if (cur) html += '</div>';
    $('#glList').innerHTML = html || '<p class="muted">No terms match.</p>';
    $$('.gl-letters a').forEach((a) => a.classList.toggle('off', !rows.some((x) => letterOf(x.term) === a.dataset.l)));
  };
  $('#glQ').addEventListener('input', draw); $('#glSec').addEventListener('change', draw);
  $('.gl-letters').addEventListener('click', (e) => { const a = e.target.closest('a'); if (!a) return; e.preventDefault(); document.getElementById(`gl-${a.dataset.l}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  draw();
}

function renderTopic(id, focus) {
  const t = byId[id]; if (!t) return renderHome();
  store.last = id;
  const s = secById[t.section];
  const list = TOPICS.filter((x) => x.section === t.section);
  const i = TOPICS.indexOf(t), prev = TOPICS[i - 1], next = TOPICS[i + 1];
  const isDone = store.done.has(id);
  main.innerHTML = `<article class="fade-in">
    <div class="crumbs"><a href="#/">Home</a> / <a href="#/s/${s.id}">${s.title}</a>${t.group ? ` / ${t.group}` : ''}</div>
    <div class="t-head"><div class="t-ico">${t.icon}</div><div><h1>${t.title}</h1><div class="t-meta">${chips(t)}</div></div></div>
    ${t.tldr ? `<div class="tldr"><b class="lbl">In a nutshell:</b> ${t.tldr}</div>` : ''}
    ${jumpHTML(t.id, t.quiz)}
    ${introHTML(t.id)}
    ${keyConcepts(t.id)}
    <div class="t-body" id="sec-lab">${typeof t.html === 'function' ? t.html() : t.html || ''}</div>
    ${detailHTML(t.id)}
    ${t.complexity ? `<h3>Complexity cheat-sheet</h3>${table(t.complexity[0], t.complexity.slice(1))}` : ''}
    ${t.code ? `<h3>Reference implementation</h3>${codeBlock(t.code, t.lang || 'python')}` : ''}
    ${t.quiz ? `<h3 id="sec-quiz">Check yourself</h3><div id="quiz"></div>` : ''}
    <div class="t-foot">
      ${prev ? `<a class="nav-card" href="#/t/${prev.id}"><small>← Previous</small>${prev.icon} ${prev.title}</a>` : '<span></span>'}
      <button class="btn done-btn ${isDone ? 'is-done' : ''}" id="doneBtn">${isDone ? '✓ Learned' : 'Mark as learned'}</button>
      ${next ? `<a class="nav-card" href="#/t/${next.id}" style="text-align:right"><small>Next →</small>${next.icon} ${next.title}</a>` : '<span></span>'}
    </div></article>`;
  try { t.mount?.($('.t-body', main) || main); } catch (e) { console.error(e); }
  mountDeep($('article', main), t.id);
  enhanceTopic(main);
  if (focus) {
    const k = document.getElementById(`kc-${focus}`);
    if (k) setTimeout(() => { k.scrollIntoView({ behavior: 'smooth', block: 'center' }); k.classList.add('flash'); }, 60);
  }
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
  const [kind, id, extra] = h.split('/');
  if (kind === 'glossary') { renderGlossary(); renderSidebar('__glossary'); }
  else if (kind === 't') { renderTopic(id, extra); renderSidebar(id); }
  else if (kind === 's') { renderSection(id); renderSidebar(null); }
  else { renderHome(); renderSidebar(null); }
  if (!(kind === 't' && extra)) window.scrollTo({ top: 0 });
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
  }).filter(([s]) => s > 0).map(([sc, t]) => [sc, `<a class="sr-item" href="#/t/${t.id}"><span>${t.icon}</span><span>${esc(t.title)}</span><span class="sr-sec">${secById[t.section].title}</span></a>`]);
  const terms = TERMS.map((x) => {
    const n = x.term.toLowerCase(); let sc = 0;
    if (n.startsWith(q)) sc += 9; else if (n.includes(q)) sc += 6;
    else if (q.length > 2 && q.split(/\s+/).every((w) => `${n} ${x.desc}`.toLowerCase().includes(w))) sc += 1;
    const t = byId[x.topic];
    return [sc, `<a class="sr-item" href="#/t/${x.topic}/${slug(x.term)}"><span>📌</span><span><b>${esc(x.term)}</b><small class="sr-desc">${esc(x.desc)}</small></span><span class="sr-sec">${t ? esc(t.title) : ''}</span></a>`];
  }).filter(([s]) => s > 0);
  const all = [...scored, ...terms].sort((a, b) => b[0] - a[0]).slice(0, 12);
  sel = 0;
  sRes.innerHTML = all.length ? all.map(([, h], i) => i === 0 ? h.replace('class="sr-item"', 'class="sr-item sel"') : h).join('') : '<div class="muted small" style="padding:10px">No matches</div>';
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
