// Renders the "big picture" figure and the in-depth sections that every topic shares.
import { $, $$ } from './core.js';
import basics from './deep/basics.js';
import ds from './deep/ds.js';
import algo from './deep/algo.js';
import design from './deep/design.js';
import systems from './deep/systems.js';
import cases from './deep/cases.js';
import toc from './deep/toc.js';
import net from './deep/net.js';
import dbms from './deep/dbms.js';
import dld from './deep/dld.js';
import { MORE } from './more/index.js';

export const DEEP = { ...basics, ...ds, ...algo, ...design, ...systems, ...cases, ...toc, ...net, ...dbms, ...dld };

const para = (b) => (/^\s*<(p|div|ul|ol|pre|table)/.test(b) ? b : `<p>${b}</p>`);
const cards = (l) => `<div class="deep-how">${l.map(([t, b], i) => `<div class="how"><span class="how-n">${i + 1}</span><div><h4>${t}</h4>${para(b)}</div></div>`).join('')}</div>`;
const example = (x) => `<div class="wx"><p class="wx-q">${x.q}</p><ol class="wx-s">${x.s.map((s) => `<li hidden>${s}</li>`).join('')}</ol><div class="wx-ctl"><button class="btn small primary" data-wx="1">Show first step</button><button class="btn small ghost" data-wx="all">Show all</button></div></div>`;

export function introHTML(id) {
  const d = DEEP[id]; if (!d) return '';
  return `<section class="deep-intro" id="sec-picture"><h3>The big picture</h3><p class="why">${d.why}</p>
    <figure class="fig"><div class="fig-stage">${d.fig}</div>
      <figcaption><p class="fig-msg" aria-live="polite"></p><div class="fig-ctl"><button class="btn small ghost" data-fg="-1" aria-label="Previous step">‹</button><span class="fig-dots"></span><button class="btn small primary" data-fg="1">Walk me through it ›</button></div></figcaption></figure></section>`;
}
export function detailHTML(id) {
  const d = DEEP[id], m = MORE[id]; if (!d) return '';
  return `<section class="deep" id="sec-depth"><h3>In depth</h3>${cards(d.how)}</section>
    <section class="deep" id="sec-example"><h3>Worked example</h3>${example(d.ex)}</section>
    ${m ? `<section class="deep" id="sec-advanced"><h3>Going further</h3>${cards(m.adv)}</section>
    <section class="deep" id="sec-harder"><h3>A harder example</h3>${example(m.ex)}</section>
    <section class="deep" id="sec-uses"><h3>Where it is used</h3><div class="uses">${m.use.map(([t, b]) => `<div class="use"><h4>${t}</h4><p>${b}</p></div>`).join('')}</div></section>` : ''}
    <section class="deep" id="sec-mistakes"><h3>Common mistakes</h3><div class="pits">${d.pit.map(([bad, good]) => `<div class="pit"><p class="pit-b">${bad}</p><p class="pit-g">${good}</p></div>`).join('')}</div></section>
    <section class="deep" id="sec-practice"><h3>Exam and interview questions</h3>${[...d.ask, ...(m?.ask || [])].map(([q, a]) => `<details class="qa"><summary>${q}</summary><p>${a}</p></details>`).join('')}</section>
    ${m ? `<section class="deep" id="sec-revise"><h3>Quick revision</h3><ul class="rev">${m.sum.map((x) => `<li>${x}</li>`).join('')}</ul></section>` : ''}`;
}
export function jumpHTML(id, quiz) {
  if (!DEEP[id]) return '';
  return `<nav class="jump" aria-label="On this page">${[['picture', 'Big picture'], ['lab', 'Interactive lab'], ['depth', 'In depth'], ['example', 'Worked example'], ...(MORE[id] ? [['advanced', 'Going further']] : []), ['mistakes', 'Mistakes'], ['practice', 'Questions'], ...(MORE[id] ? [['revise', 'Revision']] : []), ...(quiz ? [['quiz', 'Quiz']] : [])].map(([k, l]) => `<button data-j="${k}">${l}</button>`).join('')}</nav>`;
}
export function mountDeep(root, id) {
  const d = DEEP[id]; if (!d) return;
  root.addEventListener('click', (e) => { const j = e.target.closest('[data-j]'); if (j) document.getElementById(`sec-${j.dataset.j}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
  const fig = $('.fig', root), st = $('.fig-stage', fig), S = d.walk; let i = -1;
  $('.fig-dots', fig).innerHTML = S.map((_, k) => `<button data-fd="${k}" aria-label="Step ${k + 1}"></button>`).join('');
  const show = () => {
    const on = i >= 0; st.classList.toggle('focus', on);
    const keys = on ? S[i][0].split(' ').filter(Boolean) : [];
    if (!keys.length) st.classList.remove('focus');
    $$('[data-k]', st).forEach((n) => n.classList.toggle('on', keys.includes(n.dataset.k)));
    const lit = $$('.on[data-k]', st).map((n) => n.getBoundingClientRect()); // narrow screens: bring the lit part into view
    if (lit.length && st.scrollWidth > st.clientWidth + 2) {
      const mid = (Math.min(...lit.map((r) => r.left)) + Math.max(...lit.map((r) => r.right))) / 2, r = st.getBoundingClientRect();
      st.scrollBy({ left: mid - r.left - r.width / 2, behavior: 'smooth' });
    }
    $('.fig-msg', fig).innerHTML = on ? `<b>${i + 1}/${S.length}</b> ${S[i][1]}` : d.cap || 'Step through the figure to see how the parts work together.';
    $$('[data-fd]', fig).forEach((b, k) => b.classList.toggle('on', k === i));
    $('[data-fg="-1"]', fig).disabled = !on;
    $('[data-fg="1"]', fig).textContent = !on ? 'Walk me through it ›' : i === S.length - 1 ? '↺ Whole figure' : 'Next ›';
  };
  fig.addEventListener('click', (e) => {
    const g = e.target.closest('[data-fg]'), f = e.target.closest('[data-fd]');
    if (g) { i += +g.dataset.fg; if (i >= S.length) i = -1; show(); } else if (f) { i = +f.dataset.fd; show(); }
  });
  show();
  $$('.wx', root).forEach((wx) => {
    const items = $$('.wx-s > li', wx); let n = 0;
    wx.addEventListener('click', (e) => {
      const b = e.target.closest('[data-wx]'); if (!b) return;
      n = b.dataset.wx === 'all' ? items.length : n + 1; items.forEach((x, k) => { x.hidden = k >= n; });
      if (n >= items.length) $('.wx-ctl', wx).remove(); else $('[data-wx="1"]', wx).textContent = `Next step (${n}/${items.length})`;
    });
  });
}
