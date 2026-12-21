import { $, $$, Player, tabs, callout, cards, table, steps, codeBlock, graphSVG, layoutNary, esc, toast, parseNums } from '../core.js';
import { fsmSVG, relHTML } from '../kit.js';

const S = 'dbms';

// ---------- tiny relational engine
const rel = (cols, rows) => ({ cols, rows });
const obj = (r, row) => Object.fromEntries(r.cols.map((c, i) => [c, row[i]]));
const dedupe = (rows) => { const s = new Set(); return rows.filter((x) => { const k = JSON.stringify(x); return s.has(k) ? false : (s.add(k), true); }); };
const sel = (r, f) => rel(r.cols, r.rows.filter((row) => f(obj(r, row))));
const proj = (r, a) => rel(a, dedupe(r.rows.map((row) => a.map((c) => row[r.cols.indexOf(c)]))));
const join = (r, s) => { const com = r.cols.filter((c) => s.cols.includes(c)), extra = s.cols.filter((c) => !com.includes(c)); return rel([...r.cols, ...extra], r.rows.flatMap((a) => s.rows.filter((b) => com.every((c) => a[r.cols.indexOf(c)] === b[s.cols.indexOf(c)])).map((b) => [...a, ...extra.map((c) => b[s.cols.indexOf(c)])]))); };
const prod = (r, s) => rel([...r.cols, ...s.cols.map((c) => (r.cols.includes(c) ? `${c}'` : c))], r.rows.flatMap((a) => s.rows.map((b) => [...a, ...b])));
const setop = (r, s, op) => { const ks = new Set(s.rows.map((x) => JSON.stringify(x))); return rel(r.cols, op === '∪' ? dedupe([...r.rows, ...s.rows]) : r.rows.filter((x) => (op === '∩') === ks.has(JSON.stringify(x)))); };
const divide = (r, s) => { const a = r.cols.filter((c) => !s.cols.includes(c)), cand = proj(r, a).rows; const have = new Set(r.rows.map((x) => JSON.stringify(x))); return rel(a, cand.filter((x) => s.rows.every((y) => have.has(JSON.stringify(r.cols.map((c) => (a.includes(c) ? x[a.indexOf(c)] : y[s.cols.indexOf(c)]))))))); };
const show = (r, title, o) => relHTML(r.cols, r.rows, { title, ...o });

const STUDENT = rel(['sid', 'name', 'dept', 'age'], [[1, 'Asha', 'CS', 20], [2, 'Ben', 'EE', 22], [3, 'Chen', 'CS', 21], [4, 'Dina', 'ME', 23], [5, 'Eli', 'CS', 19]]);
const COURSE = rel(['cid', 'title', 'dept'], [['C1', 'DBMS', 'CS'], ['C2', 'Networks', 'CS'], ['C3', 'Circuits', 'EE']]);
const ENROLL = rel(['sid', 'cid', 'grade'], [[1, 'C1', 'A'], [1, 'C2', 'B'], [1, 'C3', 'A'], [2, 'C3', 'A'], [3, 'C1', 'B'], [3, 'C2', 'A'], [5, 'C1', 'C']]);

// ============================================================ 1. Intro & architecture
const intro = {
  id: 'dbms-intro', section: S, group: 'Foundations', title: 'DBMS Basics & Three-Schema Architecture', icon: '🗄️', level: 'Beginner',
  tags: ['schema', 'data independence', 'views', 'DBMS vs files'],
  summary: 'Why databases beat plain files, the three-level architecture, schemas vs instances and data independence.',
  tldr: 'A <b>DBMS</b> stores data once and lets many users and programs share it safely. The <b>three-schema architecture</b> separates how users see data (external), what is stored (conceptual) and how it is stored (internal), which gives <b>data independence</b>: you can change one level without breaking the others.',
  html: `<h3>Same data, different external views</h3>
  <p>One conceptual table, three user groups. Each sees only what it needs — that is the <b>external level</b>.</p>
  <div class="panel"><div class="row" id="vw-btn"><button class="btn primary" data-v="all">Conceptual (DBA)</button><button class="btn" data-v="stu">Student portal view</button><button class="btn" data-v="acc">Accounts view</button><button class="btn" data-v="lib">Library view</button></div><div id="vw-out"></div><div class="arch3"><div class="a3 ext">External level · views</div><div class="a3-arrow">↕ logical data independence</div><div class="a3 con">Conceptual level · tables, constraints</div><div class="a3-arrow">↕ physical data independence</div><div class="a3 int">Internal level · files, indexes, pages</div></div></div>
  ${table(['Problem with plain files', 'How a DBMS fixes it'], [['Redundancy & inconsistency (address stored in 3 files)', 'one copy, normalised tables'], ['Hard to query (write a program for each question)', 'declarative SQL'], ['Integrity rules buried in code', 'constraints in the schema'], ['Concurrent updates clobber each other', 'transactions & locking'], ['Crash leaves half-written data', 'logging & recovery'], ['All-or-nothing access', 'users, roles, GRANT/REVOKE']])}
  ${cards([['Schema vs instance', 'Schema = the structure (changes rarely). Instance = the data at a moment (changes constantly).', '📐'], ['Logical independence', 'Change the conceptual schema (add a column) without rewriting views/apps.', '🧩'], ['Physical independence', 'Change storage (add an index, move files) without changing the conceptual schema.', '💽'], ['Data models', 'Relational, ER, hierarchical, network, document, key-value, graph.', '🗺️'], ['DDL / DML / DCL / TCL', 'Define schema · manipulate data · control access · control transactions.', '🗣️'], ['DBMS users', 'DBA, designers, application programmers, end users.', '👥'], ['Architectures', '1-tier, 2-tier client-server, 3-tier (app server in between).', '🏗️'], ['Data dictionary', 'Metadata about tables, columns, constraints, users (the catalog).', '📖']])}`,
  mount(root) {
    const T = rel(['roll', 'name', 'dept', 'fee_due', 'books_issued', 'phone'], [[101, 'Asha', 'CS', 0, 2, '98xxx'], [102, 'Ben', 'EE', 15000, 0, '97xxx'], [103, 'Chen', 'CS', 5000, 1, '99xxx']]);
    const V = { all: T.cols, stu: ['roll', 'name', 'dept'], acc: ['roll', 'name', 'fee_due'], lib: ['roll', 'name', 'books_issued'] };
    const draw = (k) => { $$('#vw-btn .btn', root).forEach((b) => b.classList.toggle('primary', b.dataset.v === k)); $('#vw-out', root).innerHTML = show(proj(T, V[k]), k === 'all' ? 'STUDENT (conceptual)' : `CREATE VIEW … AS SELECT ${V[k].join(', ')} FROM STUDENT`); };
    $('#vw-btn', root).addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) draw(b.dataset.v); });
    draw('all');
  },
  quiz: [
    { q: 'Adding an index without changing any query is an example of…', o: ['Logical data independence', 'Physical data independence', 'Normalisation', 'Referential integrity'], a: 1 },
    { q: 'The database schema is…', o: ['The data at a point in time', 'The structure/description of the database', 'A backup', 'A query'], a: 1 },
    { q: 'GRANT and REVOKE belong to…', o: ['DDL', 'DML', 'DCL', 'TCL'], a: 2 },
  ],
  terms: [
    ['DBMS', 'Software that stores, queries and protects shared data (MySQL, PostgreSQL, Oracle).', 'Any multi-user application data.'],
    ['Three-schema architecture', 'External (views), conceptual (logical schema) and internal (storage) levels.', 'Separating concerns in database design.'],
    ['Data independence', 'Changing one schema level without affecting the level above it.', 'Evolving a database without breaking apps.'],
    ['Schema vs instance', 'The structure of the database vs the data it holds right now.', 'Precise database vocabulary.'],
    ['DDL / DML / DCL / TCL', 'SQL sub-languages for defining, manipulating, controlling access and controlling transactions.', 'Classifying SQL statements.'],
  ],
};

// ============================================================ 2. ER model
const ERS = {
  pp: { name: 'Person — owns — Passport (1:1)', A: 'Person', B: 'Passport', R: 'owns', ca: '1', cb: '1', ak: ['pid', 'name'], bk: ['pno', 'expiry'], tot: [false, true], map: [['Person', 'pid, name'], ['Passport', 'pno, expiry, <u>pid</u>* (FK, UNIQUE, NOT NULL)']], note: '1:1 → put the foreign key on the side with total participation (every passport has an owner) and make it UNIQUE.' },
  de: { name: 'Department — employs — Employee (1:N)', A: 'Department', B: 'Employee', R: 'employs', ca: '1', cb: 'N', ak: ['did', 'dname'], bk: ['eid', 'ename'], tot: [false, true], map: [['Department', 'did, dname'], ['Employee', 'eid, ename, did* (FK → Department)']], note: '1:N → the "many" side gets a foreign key to the "one" side. Total participation of Employee → did is NOT NULL.' },
  sc: { name: 'Student — enrolls — Course (M:N)', A: 'Student', B: 'Course', R: 'enrolls', ca: 'M', cb: 'N', ak: ['roll', 'name'], bk: ['cid', 'title'], ratt: 'grade', tot: [false, false], map: [['Student', 'roll, name'], ['Course', 'cid, title'], ['Enrolls', '<u>roll*, cid*</u>, grade — PK is (roll, cid)']], note: 'M:N → a new table for the relationship, whose key combines both foreign keys. Relationship attributes (grade) live here.' },
  lp: { name: 'Loan — has — Payment (weak entity)', A: 'Loan', B: 'Payment', R: 'has', ca: '1', cb: 'N', ak: ['loan_no', 'amount'], bk: ['pay_no', 'paid'], tot: [false, true], weak: true, map: [['Loan', 'loan_no, amount'], ['Payment', '<u>loan_no*, pay_no</u>, paid — PK = owner key + partial key']], note: 'A weak entity has no key of its own. Its key = owner\'s key + its partial key (dashed underline). Identifying relationship = double diamond.' },
};
function erSVG(e) {
  const W = 680, H = 240, ax = 120, bx = 560, y = 140, rx = W / 2;
  const box = (x, t, weak) => `<rect class="er-e ${weak ? 'weak' : ''}" x="${x - 60}" y="${y - 22}" width="120" height="44" rx="4"/>${weak ? `<rect class="er-e" x="${x - 55}" y="${y - 17}" width="110" height="34" rx="3"/>` : ''}<text class="er-t" x="${x}" y="${y + 5}">${t}</text>`;
  const att = (x, yy, t, key, part) => `<ellipse class="er-a" cx="${x}" cy="${yy}" rx="48" ry="17"/><text class="er-t sm ${key ? 'key' : ''} ${part ? 'part' : ''}" x="${x}" y="${yy + 4}">${t}</text>`;
  const ln = (x1, y1, x2, y2, dbl) => dbl ? `<line class="er-l" x1="${x1}" y1="${y1 - 3}" x2="${x2}" y2="${y2 - 3}"/><line class="er-l" x1="${x1}" y1="${y1 + 3}" x2="${x2}" y2="${y2 + 3}"/>` : `<line class="er-l" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  let s = `<svg class="er" viewBox="0 0 ${W} ${H}">`;
  s += ln(ax + 60, y, rx - 50, y, e.tot[0]) + ln(rx + 50, y, bx - 60, y, e.tot[1]);
  e.ak.forEach((a, i) => (s += `<line class="er-l" x1="${ax}" y1="${y - 22}" x2="${ax - 50 + i * 100}" y2="52"/>` + att(ax - 50 + i * 100, 40, a, i === 0)));
  e.bk.forEach((a, i) => (s += `<line class="er-l" x1="${bx}" y1="${y - 22}" x2="${bx - 50 + i * 100}" y2="52"/>` + att(bx - 50 + i * 100, 40, a, i === 0 && !e.weak, i === 0 && e.weak)));
  if (e.ratt) s += `<line class="er-l" x1="${rx}" y1="${y + 28}" x2="${rx}" y2="200"/>` + att(rx, 212, e.ratt);
  s += `<polygon class="er-r" points="${rx - 50},${y} ${rx},${y - 30} ${rx + 50},${y} ${rx},${y + 30}"/>${e.weak ? `<polygon class="er-r" points="${rx - 42},${y} ${rx},${y - 24} ${rx + 42},${y} ${rx},${y + 24}"/>` : ''}<text class="er-t sm" x="${rx}" y="${y + 4}">${e.R}</text>`;
  s += box(ax, e.A) + box(bx, e.B, e.weak);
  s += `<text class="er-c" x="${ax + 75}" y="${y - 8}">${e.ca}</text><text class="er-c" x="${bx - 75}" y="${y - 8}">${e.cb}</text>`;
  return s + '</svg>';
}
const er = {
  id: 'er-model', section: S, group: 'Foundations', title: 'ER Model & Mapping to Tables', icon: '🔷', level: 'Beginner',
  tags: ['entity', 'relationship', 'cardinality', 'weak entity'],
  summary: 'Entities, attributes, relationships, cardinality and participation, and the rules to turn an ER diagram into tables.',
  tldr: 'An <b>ER diagram</b> models the world as <b>entities</b> (rectangles) with <b>attributes</b> (ovals) connected by <b>relationships</b> (diamonds). <b>Cardinality</b> (1:1, 1:N, M:N) and <b>participation</b> (total = double line) decide how the diagram maps to tables.',
  html: `<h3>From diagram to tables</h3>
  <div class="panel"><div class="row"><select id="er-pre">${Object.entries(ERS).map(([k, e]) => `<option value="${k}">${e.name}</option>`).join('')}</select></div><div id="er-out"></div></div>
  ${cards([['Entity / entity set', 'A distinguishable thing (a student) / the set of all of them.', '🟦'], ['Simple vs composite attribute', 'age vs address (street, city, pin).', '🧱'], ['Single vs multivalued', 'name vs phone numbers (double oval) → own table.', '📞'], ['Derived attribute', 'age computed from date of birth (dashed oval).', '🧮'], ['Key attribute', 'Underlined; uniquely identifies an entity.', '🔑'], ['Weak entity', 'Depends on an owner for identity (double rectangle).', '🪶'], ['Participation', 'Total (every entity takes part, double line) vs partial.', '➖'], ['Degree', 'Unary (recursive), binary, ternary relationships.', '🔺'], ['Generalisation / specialisation', 'Pull common attributes up into a superclass (ISA), or split a class into subclasses.', '🔼'], ['Aggregation', 'Treat a relationship as an entity so it can join another relationship.', '📦']])}
  ${table(['ER construct', 'Becomes'], [['Strong entity', 'table with its attributes; key → primary key'], ['Composite attribute', 'one column per component'], ['Multivalued attribute', 'separate table (entity key, value)'], ['1:1 relationship', 'FK on either side (prefer the total-participation side), UNIQUE'], ['1:N relationship', 'FK on the N side'], ['M:N relationship', 'new table with both keys as composite PK'], ['Weak entity', 'table with owner key + partial key as PK'], ['ISA hierarchy', 'one table per class, or one table for all, or tables for leaves only']])}`,
  mount(root) {
    const draw = () => { const e = ERS[$('#er-pre', root).value]; $('#er-out', root).innerHTML = `${erSVG(e)}<div class="er-map">${e.map.map(([t, c]) => `<div class="er-tbl"><b>${t}</b>(${c})</div>`).join('')}</div>${callout(e.note, 'tip')}`; };
    $('#er-pre', root).addEventListener('change', draw); draw();
  },
  quiz: [
    { q: 'An M:N relationship between Student and Course maps to…', o: ['A foreign key in Student', 'A foreign key in Course', 'A separate table with both keys', 'Nothing'], a: 2 },
    { q: 'A weak entity\'s primary key is…', o: ['Its partial key', 'Owner\'s key + its partial key', 'A surrogate key', 'Any attribute'], a: 1 },
    { q: 'A double line between an entity and a relationship means…', o: ['Many cardinality', 'Total participation', 'Weak entity', 'Derived attribute'], a: 1 },
  ],
  terms: [
    ['ER diagram', 'A picture of entities, attributes and relationships used for conceptual design.', 'Designing a schema before writing SQL.'],
    ['Cardinality ratio', 'How many entities on each side can be related: 1:1, 1:N or M:N.', 'Deciding where foreign keys go.'],
    ['Participation constraint', 'Total (every entity must take part) or partial.', 'Choosing NOT NULL on foreign keys.'],
    ['Weak entity', 'An entity identified only together with its owner entity\'s key.', 'Line items, payments, dependants.'],
    ['Generalisation / specialisation', 'Organising entities into superclass/subclass (ISA) hierarchies.', 'Modelling shared attributes.'],
  ],
};

// ============================================================ 3. Keys & constraints
const keys = {
  id: 'keys', section: S, group: 'Foundations', title: 'Relational Model, Keys & Integrity Constraints', icon: '🔑', level: 'Beginner',
  tags: ['super key', 'candidate key', 'foreign key', 'referential integrity'],
  summary: 'Tables as relations, super/candidate/primary/foreign keys, and the constraints that keep data valid.',
  tldr: 'A <b>relation</b> is a table: a set of tuples (rows) over attributes (columns). A <b>super key</b> uniquely identifies rows; a <b>candidate key</b> is a minimal super key; the chosen one is the <b>primary key</b>. A <b>foreign key</b> must match a key in another table — <b>referential integrity</b>.',
  html: `<div id="k-tabs"></div>
  ${table(['Key', 'Definition', 'Example in STUDENT'], [['Super key', 'any set of attributes that is unique for every row', '{roll}, {roll, name}, {email, phone}'], ['Candidate key', 'a minimal super key — remove any attribute and it stops being unique', '{roll}, {email}, {phone}'], ['Primary key', 'the candidate key chosen as the main identifier; NOT NULL', '{roll}'], ['Alternate key', 'candidate keys not chosen as primary', '{email}, {phone}'], ['Composite key', 'a key with more than one attribute', '{roll, cid} in ENROLLED'], ['Foreign key', 'attributes referencing a key in another (or the same) table', 'ENROLLED.roll → STUDENT.roll'], ['Surrogate key', 'an artificial id (auto-increment, UUID)', 'student_id']])}
  ${cards([['Domain constraint', 'Values come from the attribute\'s domain (type, CHECK age > 0).', '🎯'], ['Entity integrity', 'Primary key attributes can never be NULL.', '🆔'], ['Referential integrity', 'Every non-null foreign key value must exist in the referenced table.', '🔗'], ['Key constraint', 'No two rows share a candidate key value (UNIQUE).', '1️⃣'], ['Relation properties', 'No duplicate rows, row order and column order don\'t matter, values are atomic (1NF).', '📏'], ['Degree & cardinality', 'Degree = number of columns; cardinality = number of rows.', '🔢']])}
  ${callout('<b>Careful:</b> real keys come from the <i>meaning</i> of the data (functional dependencies), not from today\'s rows. The lab below checks uniqueness on sample data — a set that happens to be unique now might not stay unique.', 'warn')}`,
  mount(root) {
    const T = rel(['roll', 'name', 'email', 'dept', 'phone'], [[1, 'Asha', 'asha@u.in', 'CS', '9000001'], [2, 'Ben', 'ben@u.in', 'EE', '9000002'], [3, 'Asha', 'asha2@u.in', 'ME', '9000003'], [4, 'Dina', 'dina@u.in', 'CS', '9000004'], [5, 'Ben', 'benk@u.in', 'CS', '9000005']]);
    const uniq = (set) => set.length && new Set(T.rows.map((r) => set.map((c) => r[T.cols.indexOf(c)]).join('|'))).size === T.rows.length;
    const subsets = (arr) => arr.reduce((a, x) => a.concat(a.map((s) => [...s, x])), [[]]).filter((s) => s.length);
    const cands = subsets(T.cols).filter((s) => uniq(s) && s.every((_, i) => !uniq(s.filter((__, j) => j !== i)))).sort((a, b) => a.length - b.length);
    tabs($('#k-tabs', root), [
      { label: 'Key finder', mount: (el) => {
        let pick = new Set(['name', 'dept']);
        const draw = () => {
          const s = T.cols.filter((c) => pick.has(c)), u = uniq(s), minimal = u && s.every((_, i) => !uniq(s.filter((__, j) => j !== i)));
          const groups = {}; T.rows.forEach((r, i) => { const k = s.map((c) => r[T.cols.indexOf(c)]).join('|'); (groups[k] ||= []).push(i); });
          const dup = new Set(Object.values(groups).filter((g) => g.length > 1).flat());
          el.innerHTML = `<p class="small muted">Click column headers to build an attribute set.</p><div class="row">${T.cols.map((c) => `<button class="btn ${pick.has(c) ? 'primary' : ''}" data-c="${c}">${c}</button>`).join('')}</div>
            ${show(T, 'STUDENT', { hi: s.length && u ? new Set(T.rows.map((_, i) => i)) : new Set(), bad: dup })}
            <p class="center">{${s.join(', ') || '∅'}} → ${!s.length ? 'pick some columns' : !u ? `<span class="badge-pill bad">not a super key — rows ${[...dup].map((i) => T.rows[i][0]).join(', ')} clash</span>` : minimal ? '<span class="badge-pill good">candidate key ✓ (minimal)</span>' : '<span class="badge-pill warn">super key, but not minimal</span>'}</p>
            <p class="center muted small">Candidate keys in this data: ${cands.map((c) => `{${c.join(', ')}}`).join(' · ')}</p>`;
        };
        el.addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) { pick.has(b.dataset.c) ? pick.delete(b.dataset.c) : pick.add(b.dataset.c); draw(); } });
        draw();
      } },
      { label: 'Foreign keys: ON DELETE', mount: (el) => {
        let mode = 'RESTRICT', D, E, msg = '';
        const reset = () => { D = rel(['did', 'dname'], [[10, 'CS'], [20, 'EE'], [30, 'ME']]); E = rel(['eid', 'ename', 'did'], [[1, 'Ira', 10], [2, 'Jay', 20], [3, 'Kim', 10], [4, 'Lee', 30]]); msg = 'Click a department row to DELETE it.'; };
        const draw = () => {
          el.innerHTML = `<div class="row">${['RESTRICT', 'CASCADE', 'SET NULL'].map((m) => `<button class="btn ${m === mode ? 'primary' : ''}" data-m="${m}">ON DELETE ${m}</button>`).join('')}<button class="btn ghost" data-reset="1">reset</button></div>
            <div class="rel-row"><div class="clickrows">${show(D, 'DEPT (parent)')}</div>${show(E, 'EMP (child) — did → DEPT.did')}</div><p class="center">${msg}</p>`;
          $$('.clickrows tr', el).slice(1).forEach((tr, i) => tr.addEventListener('click', () => del(i)));
        };
        const del = (i) => {
          const did = D.rows[i][0], kids = E.rows.filter((r) => r[2] === did);
          if (mode === 'RESTRICT' && kids.length) { msg = `❌ Rejected: ${kids.length} employee(s) still reference did=${did}.`; return draw(); }
          D = rel(D.cols, D.rows.filter((_, j) => j !== i));
          if (mode === 'CASCADE') E = rel(E.cols, E.rows.filter((r) => r[2] !== did));
          if (mode === 'SET NULL') E = rel(E.cols, E.rows.map((r) => (r[2] === did ? [r[0], r[1], null] : r)));
          msg = `✅ Deleted did=${did}. ${kids.length ? (mode === 'CASCADE' ? `Also deleted ${kids.length} employee(s).` : mode === 'SET NULL' ? `${kids.length} employee(s) now have did = NULL.` : '') : 'No children referenced it.'}`; draw();
        };
        el.addEventListener('click', (e) => { const m = e.target.closest('[data-m]'); if (m) { mode = m.dataset.m; reset(); draw(); } if (e.target.closest('[data-reset]')) { reset(); draw(); } });
        reset(); draw();
      } },
    ]);
  },
  quiz: [
    { q: 'A candidate key is…', o: ['Any unique set of attributes', 'A minimal super key', 'Always one attribute', 'A foreign key'], a: 1 },
    { q: 'Entity integrity says…', o: ['Foreign keys must match', 'Primary key values cannot be NULL', 'No duplicate tables', 'Columns are atomic'], a: 1 },
    { q: 'A relation with n attributes can have at most how many super keys?', o: ['n', 'n²', '2ⁿ − 1', 'n!'], a: 2, e: 'Every non-empty subset could be a super key (e.g. if one attribute alone is a key).' },
  ],
  terms: [
    ['Super key', 'Any set of attributes whose values uniquely identify a row.', 'Reasoning about uniqueness.'],
    ['Candidate key', 'A minimal super key — no attribute can be removed.', 'Choosing a primary key; normalisation.'],
    ['Primary key', 'The candidate key chosen to identify rows; unique and NOT NULL.', 'Table design.'],
    ['Foreign key', 'Columns that must match a key in a referenced table.', 'Linking tables, enforcing relationships.'],
    ['Referential integrity', 'Every foreign-key value must exist in the referenced table (or be NULL).', 'Preventing orphan rows.'],
    ['ON DELETE CASCADE', 'Deleting a parent row automatically deletes its children.', 'Owned data such as order lines.'],
  ],
};

// ============================================================ 4. Relational algebra
const RA = [
  { e: 'σ<sub>dept=\'CS\'</sub>(Student)', sql: "SELECT * FROM Student WHERE dept = 'CS';", st: () => [['Student', STUDENT], ['σ dept=\'CS\' — keep matching rows', sel(STUDENT, (r) => r.dept === 'CS')]] },
  { e: 'π<sub>name, dept</sub>(Student)', sql: 'SELECT DISTINCT name, dept FROM Student;', st: () => [['Student', STUDENT], ['π name, dept — keep only these columns (duplicates removed)', proj(STUDENT, ['name', 'dept'])]] },
  { e: 'π<sub>name</sub>(σ<sub>age>20</sub>(Student))', sql: 'SELECT name FROM Student WHERE age > 20;', st: () => { const a = sel(STUDENT, (r) => r.age > 20); return [['Student', STUDENT], ['σ age>20', a], ['π name', proj(a, ['name'])]]; } },
  { e: 'Student ⋈ Enrolled', sql: 'SELECT * FROM Student NATURAL JOIN Enrolled;', st: () => [['Student', STUDENT], ['Enrolled', ENROLL], ['⋈ natural join on sid — pair rows with equal sid', join(STUDENT, ENROLL)]] },
  { e: 'π<sub>name</sub>(Student ⋈ σ<sub>grade=\'A\'</sub>(Enrolled))', sql: "SELECT DISTINCT s.name FROM Student s JOIN Enrolled e ON s.sid = e.sid WHERE e.grade = 'A';", st: () => { const a = sel(ENROLL, (r) => r.grade === 'A'), j = join(STUDENT, a); return [['σ grade=\'A\'(Enrolled)', a], ['Student ⋈ that', j], ['π name', proj(j, ['name'])]]; } },
  { e: 'π<sub>sid</sub>(Student) − π<sub>sid</sub>(Enrolled)', sql: 'SELECT sid FROM Student EXCEPT SELECT sid FROM Enrolled;', st: () => { const a = proj(STUDENT, ['sid']), b = proj(ENROLL, ['sid']); return [['π sid(Student)', a], ['π sid(Enrolled)', b], ['− set difference: students not enrolled anywhere', setop(a, b, '−')]]; } },
  { e: 'π<sub>sid</sub>(σ<sub>cid=C1</sub>E) ∩ π<sub>sid</sub>(σ<sub>cid=C2</sub>E)', sql: "SELECT sid FROM Enrolled WHERE cid='C1' INTERSECT SELECT sid FROM Enrolled WHERE cid='C2';", st: () => { const a = proj(sel(ENROLL, (r) => r.cid === 'C1'), ['sid']), b = proj(sel(ENROLL, (r) => r.cid === 'C2'), ['sid']); return [['took C1', a], ['took C2', b], ['∩ took both', setop(a, b, '∩')]]; } },
  { e: 'π<sub>sid</sub>(σ<sub>cid=C1</sub>E) ∪ π<sub>sid</sub>(σ<sub>cid=C3</sub>E)', sql: "SELECT sid FROM Enrolled WHERE cid='C1' UNION SELECT sid FROM Enrolled WHERE cid='C3';", st: () => { const a = proj(sel(ENROLL, (r) => r.cid === 'C1'), ['sid']), b = proj(sel(ENROLL, (r) => r.cid === 'C3'), ['sid']); return [['took C1', a], ['took C3', b], ['∪ took either', setop(a, b, '∪')]]; } },
  { e: 'π<sub>sid,cid</sub>(Enrolled) ÷ π<sub>cid</sub>(Course)', sql: '-- students enrolled in ALL courses (no direct SQL ÷)\nSELECT sid FROM Enrolled GROUP BY sid\nHAVING COUNT(DISTINCT cid) = (SELECT COUNT(*) FROM Course);', st: () => { const a = proj(ENROLL, ['sid', 'cid']), b = proj(COURSE, ['cid']); return [['π sid,cid(Enrolled)', a], ['π cid(Course)', b], ['÷ division: sids paired with EVERY cid', divide(a, b)]]; } },
  { e: 'Student × Course', sql: 'SELECT * FROM Student CROSS JOIN Course;', st: () => [['Student (5 rows)', STUDENT], ['Course (3 rows)', COURSE], ['× every pairing: 5 × 3 = 15 rows', prod(STUDENT, COURSE)]] },
];
const relAlg = {
  id: 'rel-algebra', section: S, group: 'Query Languages', title: 'Relational Algebra', icon: 'σ', level: 'Intermediate',
  tags: ['select', 'project', 'join', 'division'],
  summary: 'The six basic operators (σ π ∪ − × ρ) plus join, intersection and division, evaluated step by step.',
  tldr: 'Relational algebra is the maths behind SQL: operators take relations and return relations. Basic: <b>σ</b> select rows, <b>π</b> project columns, <b>∪</b>, <b>−</b>, <b>×</b> cartesian product, <b>ρ</b> rename. Derived: <b>⋈</b> join, <b>∩</b>, <b>÷</b> division ("for all").',
  html: `<h3>Evaluate a query</h3>
  <div class="panel"><select id="ra-q" style="max-width:100%">${RA.map((q, i) => `<option value="${i}">${q.e.replace(/<[^>]+>/g, '')}</option>`).join('')}</select><div id="ra-e" class="ra-expr"></div><div id="ra-p"></div><div id="ra-sql"></div></div>
  <h3>The sample database</h3><div class="rel-row">${show(STUDENT, 'Student')}${show(ENROLL, 'Enrolled')}${show(COURSE, 'Course')}</div>
  ${table(['Operator', 'Symbol', 'Result'], [['Select', 'σ<sub>p</sub>(R)', 'rows of R satisfying p'], ['Project', 'π<sub>A</sub>(R)', 'columns A, duplicates removed'], ['Union / difference / intersection', 'R ∪ S, R − S, R ∩ S', 'need union-compatible schemas'], ['Cartesian product', 'R × S', 'every pair: |R|·|S| rows'], ['Rename', 'ρ<sub>S</sub>(R)', 'same rows, new name'], ['Theta join', 'R ⋈<sub>θ</sub> S = σ<sub>θ</sub>(R × S)', 'pairs satisfying θ'], ['Natural join', 'R ⋈ S', 'equi-join on common attributes, one copy kept'], ['Outer joins', '⟕ ⟖ ⟗', 'keep unmatched rows with NULLs'], ['Division', 'R ÷ S', 'values of R paired with all of S']])}
  ${callout('<b>Relational calculus</b> is the declarative cousin: tuple calculus {t | Student(t) ∧ t.age > 20} and domain calculus. Codd\'s theorem: safe calculus and algebra have the same expressive power — "relationally complete".', 'info')}`,
  mount(root) {
    const p = new Player($('#ra-p', root), { render: (s, f) => { s.innerHTML = `<div class="rel-row">${f.parts.map(([t, r], i) => show(r, t, { hi: i === f.parts.length - 1 ? new Set(r.rows.map((_, k) => k)) : new Set() })).join('')}</div>`; }, height: 200 });
    const go = () => {
      const q = RA[+$('#ra-q', root).value], st = q.st();
      $('#ra-e', root).innerHTML = q.e; $('#ra-sql', root).innerHTML = codeBlock(q.sql, 'sql');
      p.load(st.map((x, i) => ({ parts: st.slice(Math.max(0, i - 1), i + 1), msg: `<b>${x[0]}</b> → ${x[1].rows.length} row(s)` })));
      p.show(st.length - 1, true);
    };
    $('#ra-q', root).addEventListener('change', go); go();
  },
  quiz: [
    { q: 'Which operator removes columns?', o: ['σ', 'π', '×', '∪'], a: 1 },
    { q: 'R has 4 rows, S has 6 rows. |R × S| = ?', o: ['10', '24', '6', '4'], a: 1 },
    { q: '"Students who took ALL courses" is naturally expressed with…', o: ['Union', 'Division', 'Projection', 'Rename'], a: 1 },
  ],
  terms: [
    ['Relational algebra', 'Procedural query language of operators on relations (σ, π, ⋈ …).', 'Understanding what SQL does internally.'],
    ['Selection (σ)', 'Keeps the rows that satisfy a condition.', 'WHERE clauses.'],
    ['Projection (π)', 'Keeps chosen columns and removes duplicate rows.', 'SELECT column lists.'],
    ['Natural join (⋈)', 'Combines rows with equal values on all common attributes.', 'Linking related tables.'],
    ['Division (÷)', 'Finds values related to every value in another relation.', '"For all" queries.'],
    ['Relational calculus', 'Declarative logic-based query language with the same power as relational algebra.', 'Theory of query languages.'],
  ],
};

// ============================================================ 5. SQL
const EMP = rel(['eid', 'name', 'dept_id', 'salary'], [[1, 'Ira', 10, 70], [2, 'Jay', 20, 55], [3, 'Kim', 10, 90], [4, 'Lee', null, 40], [5, 'Max', 30, 65], [6, 'Nia', 20, 80]]);
const DEP = rel(['dept_id', 'dname'], [[10, 'Eng'], [20, 'Sales'], [40, 'Legal']]);
function sqlJoin(kind) {
  const out = [], di = DEP.cols.indexOf('dept_id'), ei = EMP.cols.indexOf('dept_id'), mD = new Set();
  if (kind === 'CROSS') return rel(['name', 'e.dept_id', 'd.dept_id', 'dname'], EMP.rows.flatMap((e) => DEP.rows.map((d) => [e[1], e[ei], d[di], d[1]])));
  for (const e of EMP.rows) {
    const ms = DEP.rows.filter((d) => e[ei] != null && d[di] === e[ei]);
    ms.forEach((d) => { mD.add(d); out.push([e[1], e[ei], d[di], d[1]]); });
    if (!ms.length && (kind === 'LEFT' || kind === 'FULL')) out.push([e[1], e[ei], null, null]);
  }
  if (kind === 'RIGHT' || kind === 'FULL') DEP.rows.filter((d) => !mD.has(d)).forEach((d) => out.push([null, null, d[di], d[1]]));
  if (kind === 'RIGHT') return rel(['name', 'e.dept_id', 'd.dept_id', 'dname'], out.filter((r) => r[2] != null));
  return rel(['name', 'e.dept_id', 'd.dept_id', 'dname'], out);
}
const sql = {
  id: 'sql', section: S, group: 'Query Languages', title: 'SQL: Joins, Grouping & Execution Order', icon: '🧾', level: 'Beginner',
  tags: ['JOIN', 'GROUP BY', 'HAVING', 'subquery'],
  summary: 'Every kind of JOIN side by side, how GROUP BY/HAVING work, and the order SQL really runs in.',
  tldr: 'SQL is declarative: you say <i>what</i> you want. <b>JOINs</b> combine tables (INNER keeps matches, OUTER keeps unmatched rows with NULLs). <b>GROUP BY</b> collapses rows into groups for aggregates; <b>HAVING</b> filters groups. Logically SQL runs <b>FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT</b>.',
  html: `<div id="sql-tabs"></div>
  ${table(['Category', 'Statements'], [['DDL', 'CREATE, ALTER, DROP, TRUNCATE, RENAME'], ['DML', 'SELECT, INSERT, UPDATE, DELETE, MERGE'], ['DCL', 'GRANT, REVOKE'], ['TCL', 'COMMIT, ROLLBACK, SAVEPOINT']])}
  ${cards([['Subquery', 'A query inside another: WHERE salary > (SELECT AVG(salary) FROM Emp).', '🪆'], ['Correlated subquery', 'Inner query refers to the outer row; re-evaluated per row (EXISTS).', '🔁'], ['View', 'A saved query that acts like a table; can restrict access.', '🪟'], ['Index', 'CREATE INDEX speeds lookups at the cost of slower writes.', '📇'], ['Trigger', 'Code that runs automatically on INSERT/UPDATE/DELETE.', '⚡'], ['Stored procedure', 'Named SQL program stored in the database.', '📦'], ['NULL logic', 'Three-valued: NULL = NULL is UNKNOWN; use IS NULL. COUNT(col) skips NULLs.', '❓'], ['Window functions', 'RANK() OVER (PARTITION BY dept ORDER BY salary) — aggregates without collapsing rows.', '🪟']])}
  ${codeBlock(`-- departments whose average salary is above 60, highest first
SELECT d.dname, COUNT(*) AS staff, AVG(e.salary) AS avg_sal
FROM   Emp e
JOIN   Dept d ON d.dept_id = e.dept_id
WHERE  e.salary > 30
GROUP  BY d.dname
HAVING AVG(e.salary) > 60
ORDER  BY avg_sal DESC;`, 'sql')}`,
  mount(root) {
    tabs($('#sql-tabs', root), [
      { label: 'JOIN visualiser', mount: (el) => {
        let k = 'INNER';
        const draw = () => {
          const r = sqlJoin(k), venn = { INNER: 'm', LEFT: 'l m', RIGHT: 'm r', FULL: 'l m r', CROSS: 'x' }[k];
          el.innerHTML = `<div class="row">${['INNER', 'LEFT', 'RIGHT', 'FULL', 'CROSS'].map((x) => `<button class="btn ${x === k ? 'primary' : ''}" data-j="${x}">${x} JOIN</button>`).join('')}</div>
            <div class="join-top"><svg class="venn ${venn}" viewBox="0 0 200 110"><circle class="vl" cx="75" cy="55" r="45"/><circle class="vr" cx="125" cy="55" r="45"/><text x="45" y="59">Emp</text><text x="138" y="59">Dept</text></svg>${codeBlock(k === 'CROSS' ? 'SELECT e.name, e.dept_id, d.dept_id, d.dname\nFROM Emp e CROSS JOIN Dept d;' : `SELECT e.name, e.dept_id, d.dept_id, d.dname\nFROM Emp e ${k === 'INNER' ? '' : `${k} OUTER `}JOIN Dept d\n  ON e.dept_id = d.dept_id;`, 'sql')}</div>
            <div class="rel-row">${show(EMP, 'Emp')}${show(DEP, 'Dept')}${show(r, `Result: ${r.rows.length} rows`)}</div>
            <p class="muted small center">Lee has no department (NULL); Max's dept 30 doesn't exist; Legal (40) has nobody.</p>`;
        };
        el.addEventListener('click', (e) => { const b = e.target.closest('[data-j]'); if (b) { k = b.dataset.j; draw(); } });
        draw();
      } },
      { label: 'GROUP BY step by step', mount: (el) => {
        const j = rel(['name', 'dname', 'salary'], EMP.rows.flatMap((e) => DEP.rows.filter((d) => d[0] === e[2]).map((d) => [e[1], d[1], e[3]])));
        const w = sel(j, (r) => r.salary > 30);
        const groups = {}; w.rows.forEach((r) => (groups[r[1]] ||= []).push(r));
        const agg = rel(['dname', 'staff', 'avg_sal'], Object.entries(groups).map(([d, rs]) => [d, rs.length, rs.reduce((a, r) => a + r[2], 0) / rs.length]));
        const hv = sel(agg, (r) => r.avg_sal > 60), ord = rel(hv.cols, [...hv.rows].sort((a, b) => b[2] - a[2]));
        new Player(el, { render: (s, f) => { s.innerHTML = `<div class="rel-row">${f.html}</div>`; }, height: 180 }).load([
          { html: show(EMP, 'Emp') + show(DEP, 'Dept'), msg: '<b>FROM</b> Emp JOIN Dept — first build the joined rows.' },
          { html: show(j, 'FROM … JOIN'), msg: 'Joined: Lee (NULL dept) and Max (dept 30) drop out of an INNER JOIN.' },
          { html: show(w, 'WHERE salary > 30'), msg: '<b>WHERE</b> filters individual rows before grouping.' },
          { html: Object.entries(groups).map(([d, rs]) => show(rel(j.cols, rs), `group: ${d}`)).join(''), msg: '<b>GROUP BY</b> dname splits rows into buckets.' },
          { html: show(agg, 'aggregates per group'), msg: 'Each group collapses to one row: COUNT(*), AVG(salary).' },
          { html: show(hv, 'HAVING AVG(salary) > 60'), msg: '<b>HAVING</b> filters whole groups (WHERE can\'t see aggregates).' },
          { html: show(ord, 'SELECT … ORDER BY avg_sal DESC'), msg: '<b>SELECT</b> picks output columns, then <b>ORDER BY</b> sorts. Done!' },
        ]);
      } },
      { label: 'Execution order', mount: (el) => { el.innerHTML = `<div class="exec-order">${[['FROM / JOIN', 'pick and combine tables'], ['WHERE', 'filter rows'], ['GROUP BY', 'form groups'], ['HAVING', 'filter groups'], ['SELECT', 'compute output columns & aliases'], ['DISTINCT', 'remove duplicates'], ['ORDER BY', 'sort (can use SELECT aliases)'], ['LIMIT / OFFSET', 'take a slice']].map(([a, b], i) => `<div class="eo"><b>${i + 1}</b><span class="mono">${a}</span><small>${b}</small></div>`).join('')}</div>${callout('That is why <code>WHERE avg_sal > 60</code> fails (alias not defined yet) but <code>ORDER BY avg_sal</code> works.', 'tip')}`; } },
    ]);
  },
  quiz: [
    { q: 'Which join keeps employees with no matching department?', o: ['INNER', 'LEFT (Emp on the left)', 'RIGHT (Emp on the left)', 'CROSS'], a: 1 },
    { q: 'To filter on an aggregate like AVG(salary) > 60, use…', o: ['WHERE', 'HAVING', 'ORDER BY', 'LIMIT'], a: 1 },
    { q: 'What is NULL = NULL in SQL?', o: ['TRUE', 'FALSE', 'UNKNOWN', 'Error'], a: 2 },
  ],
  terms: [
    ['INNER JOIN', 'Returns only row pairs that match the join condition.', 'Combining related data.'],
    ['OUTER JOIN', 'LEFT/RIGHT/FULL joins also keep unmatched rows, filling missing columns with NULL.', 'Finding things with no match ("customers without orders").'],
    ['GROUP BY / HAVING', 'Groups rows for aggregates; HAVING filters the groups.', 'Reports and summaries.'],
    ['Subquery', 'A SELECT nested inside another statement.', 'Comparing against aggregates or sets.'],
    ['View', 'A named stored query that behaves like a virtual table.', 'Simplifying queries and restricting access.'],
    ['Trigger', 'Procedural code run automatically when data changes.', 'Auditing, derived columns, complex constraints.'],
    ['Window function', 'Computes values over a set of related rows without collapsing them (RANK, SUM OVER).', 'Rankings, running totals.'],
  ],
};

// ============================================================ 6. Normalisation
function parseFDs(s) { return s.split(/[,;\n]+/).map((x) => x.split(/->|→/)).filter((p) => p.length === 2).map(([l, r]) => [[...new Set(l.replace(/[^A-Za-z]/g, '').toUpperCase())], [...new Set(r.replace(/[^A-Za-z]/g, '').toUpperCase())]]).filter(([l, r]) => l.length && r.length); }
const closure = (X, F) => { const c = new Set(X); let ch = true; while (ch) { ch = false; for (const [l, r] of F) if (l.every((a) => c.has(a)) && r.some((a) => !c.has(a))) { r.forEach((a) => c.add(a)); ch = true; } } return c; };
const subsetsOf = (arr) => arr.reduce((a, x) => a.concat(a.map((s) => [...s, x])), [[]]);
function candKeys(R, F) { const ks = []; for (const s of subsetsOf(R).sort((a, b) => a.length - b.length)) { if (!s.length || ks.some((k) => k.every((a) => s.includes(a)))) continue; if (closure(s, F).size >= R.length && R.every((a) => closure(s, F).has(a))) ks.push(s); } return ks; }
function nfCheck(R, F) {
  const ks = candKeys(R, F), prime = new Set(ks.flat()), isSK = (X) => R.every((a) => closure(X, F).has(a)), notes = [];
  const fds = F.flatMap(([l, r]) => r.filter((a) => !l.includes(a)).map((a) => [l, a]));
  let nf2 = true; for (const k of ks) for (const s of subsetsOf(k)) { if (!s.length || s.length === k.length) continue; const c = closure(s, F); for (const a of R) if (!prime.has(a) && !s.includes(a) && c.has(a)) { nf2 = false; notes.push(`2NF ✗: ${a} depends on part of key {${k.join('')}} — ${s.join('')} → ${a} (partial dependency)`); } }
  let nf3 = true; for (const [l, a] of fds) if (!isSK(l) && !prime.has(a)) { nf3 = false; notes.push(`3NF ✗: ${l.join('')} → ${a}: ${l.join('')} is not a super key and ${a} is not prime (transitive dependency)`); }
  let bc = true; for (const [l, a] of fds) if (!isSK(l)) { bc = false; notes.push(`BCNF ✗: ${l.join('')} → ${a} but ${l.join('')} is not a super key`); }
  return { ks, prime, nf: bc ? 'BCNF' : nf3 ? '3NF' : nf2 ? '2NF' : '1NF', notes: [...new Set(notes)] };
}
function bcnf(R, F) {
  const out = [], log = [];
  const go = (Ri) => {
    for (const X of subsetsOf(Ri)) {
      if (!X.length || X.length === Ri.length) continue;
      const c = [...closure(X, F)].filter((a) => Ri.includes(a));
      if (c.length > X.length && c.length < Ri.length) { const R1 = Ri.filter((a) => c.includes(a)), R2 = Ri.filter((a) => X.includes(a) || !c.includes(a)); log.push(`In (${Ri.join('')}): ${X.join('')} → ${c.filter((a) => !X.includes(a)).join('')} violates BCNF → split into (${R1.join('')}) and (${R2.join('')})`); go(R1); go(R2); return; }
    }
    out.push(Ri);
  };
  go(R); return { out, log };
}
const NFP = [
  ['ABCD', 'A->B, B->C', 'Transitive chain'],
  ['ABCD', 'AB->C, B->D', 'Partial dependency'],
  ['ABC', 'AB->C, C->B', 'Classic 3NF but not BCNF'],
  ['ABCDE', 'A->B, BC->E, ED->A', 'Multiple candidate keys'],
  ['SCIG', 'SC->G, S->I', 'Student, Course, Instructor?, Grade'],
  ['ABCDEF', 'AB->C, C->D, D->E, E->F', 'Long chain'],
];
const norm = {
  id: 'normalization', section: S, group: 'Design', title: 'Functional Dependencies & Normalisation', icon: '🧹', level: 'Advanced',
  tags: ['FD', 'closure', '3NF', 'BCNF'],
  summary: 'Attribute closure, candidate keys, 1NF→BCNF checks and lossless BCNF decomposition — computed live.',
  tldr: 'A <b>functional dependency</b> X → Y means rows that agree on X agree on Y. <b>Normal forms</b> remove redundancy: <b>2NF</b> no partial dependency on a key, <b>3NF</b> no transitive dependency of non-prime attributes, <b>BCNF</b> every determinant is a super key. Fix violations by <b>decomposing</b> the table.',
  html: `<h3>Normalisation calculator</h3>
  <div class="panel"><div class="row"><label>R(<input id="nf-r" class="mono" value="ABCD" style="width:90px">)</label><label>FDs <input id="nf-f" class="mono" value="A->B, B->C" style="width:220px"></label><select id="nf-pre"><option value="">examples…</option>${NFP.map((p, i) => `<option value="${i}">${p[2]}</option>`).join('')}</select></div>
    <div class="row"><label>closure of <input id="nf-x" class="mono" value="A" style="width:70px"></label><span id="nf-cl" class="mono"></span></div><div id="nf-out"></div></div>
  <h3>Why bother? Anomalies</h3>
  ${relHTML(['roll', 'name', 'cid', 'course', 'instructor'], [[1, 'Asha', 'C1', 'DBMS', 'Rao'], [1, 'Asha', 'C2', 'Networks', 'Iyer'], [2, 'Ben', 'C1', 'DBMS', 'Rao']], { title: 'One big table' })}
  ${cards([['Update anomaly', 'Rao is stored twice; change one copy and the data disagrees.', '✏️'], ['Insertion anomaly', 'Can\'t record a new course until a student enrols in it.', '➕'], ['Deletion anomaly', 'Delete Ben and we lose nothing; delete the last DBMS student and lose who teaches it.', '🗑️']])}
  ${table(['Normal form', 'Rule'], [['1NF', 'atomic values; no repeating groups'], ['2NF', '1NF + no non-prime attribute depends on part of a candidate key'], ['3NF', 'for every X → A: X is a super key or A is prime'], ['BCNF', 'for every non-trivial X → A: X is a super key'], ['4NF', 'BCNF + no non-trivial multivalued dependencies (X ↠ Y)'], ['5NF', 'no non-trivial join dependencies']])}
  ${cards([['Armstrong\'s axioms', 'Reflexivity (Y ⊆ X ⇒ X → Y), augmentation (X → Y ⇒ XZ → YZ), transitivity. Sound and complete.', '📐'], ['Minimal (canonical) cover', 'Single-attribute right sides, no extraneous left attributes, no redundant FDs.', '🪒'], ['Lossless join', 'Decomposition R1, R2 is lossless if R1 ∩ R2 → R1 or R1 ∩ R2 → R2.', '🧩'], ['Dependency preservation', 'Every FD can be checked within one table. 3NF synthesis always preserves; BCNF may not.', '🔒']])}`,
  mount(root) {
    const draw = () => {
      const R = [...new Set($('#nf-r', root).value.toUpperCase().replace(/[^A-Z]/g, ''))], F = parseFDs($('#nf-f', root).value);
      const X = [...$('#nf-x', root).value.toUpperCase().replace(/[^A-Z]/g, '')];
      $('#nf-cl', root).innerHTML = X.length ? `{${X.join('')}}⁺ = {${[...closure(X, F)].sort().join('')}} ${R.every((a) => closure(X, F).has(a)) ? '<span class="badge-pill good">super key</span>' : ''}` : '';
      if (!R.length) return;
      const r = nfCheck(R, F), d = bcnf(R, F);
      $('#nf-out', root).innerHTML = `<div class="stat-row"><div class="stat"><b class="mono">${r.ks.map((k) => k.join('')).join(', ')}</b><span>candidate keys</span></div><div class="stat"><b class="mono">${[...r.prime].sort().join('') || '—'}</b><span>prime attributes</span></div><div class="stat"><b>${r.nf}</b><span>highest normal form</span></div></div>
        <div class="nf-ladder">${['1NF', '2NF', '3NF', 'BCNF'].map((n) => `<span class="${['1NF', '2NF', '3NF', 'BCNF'].indexOf(n) <= ['1NF', '2NF', '3NF', 'BCNF'].indexOf(r.nf) ? 'ok' : 'no'}">${n}</span>`).join('')}</div>
        ${r.notes.length ? `<ul class="small">${r.notes.map((n) => `<li>${n}</li>`).join('')}</ul>` : '<p class="center good">No violations — already in BCNF.</p>'}
        ${d.log.length ? `<h4>BCNF decomposition</h4><ol class="small">${d.log.map((l) => `<li>${l}</li>`).join('')}</ol><p>Result: ${d.out.map((t) => `<b class="mono">(${t.join('')})</b>`).join(' ')} — lossless by construction.</p>` : ''}`;
    };
    $('#nf-pre', root).addEventListener('change', (e) => { const p = NFP[e.target.value]; if (p) { $('#nf-r', root).value = p[0]; $('#nf-f', root).value = p[1]; $('#nf-x', root).value = p[1][0]; draw(); } e.target.value = ''; });
    root.addEventListener('input', (e) => { if (e.target.id?.startsWith('nf-')) draw(); });
    draw();
  },
  quiz: [
    { q: 'R(ABCD) with A → B, B → C, A → D. The candidate key is…', o: ['A', 'B', 'AB', 'ABCD'], a: 0, e: 'A⁺ = ABCD.' },
    { q: 'R(ABC) with AB → C, C → B is in…', o: ['2NF only', '3NF but not BCNF', 'BCNF', '1NF only'], a: 1, e: 'C → B: C is not a super key (BCNF ✗) but B is prime (3NF ✓).' },
    { q: 'A partial dependency violates…', o: ['1NF', '2NF', 'BCNF only', 'Nothing'], a: 1 },
  ],
  terms: [
    ['Functional dependency', 'X → Y: any two rows equal on X are equal on Y.', 'Finding keys and redundancy.'],
    ['Attribute closure (X⁺)', 'All attributes functionally determined by X.', 'Testing super keys and implied FDs.'],
    ['Prime attribute', 'An attribute that belongs to some candidate key.', 'Checking 2NF and 3NF.'],
    ['2NF', 'No non-prime attribute depends on only part of a candidate key.', 'Tables with composite keys.'],
    ['3NF', 'For every X → A, X is a super key or A is prime.', 'The usual practical design target.'],
    ['BCNF', 'Every non-trivial FD has a super key on the left.', 'Removing all FD-based redundancy.'],
    ['Lossless decomposition', 'Splitting a table so a natural join recovers exactly the original.', 'Safe normalisation.'],
    ['Armstrong\'s axioms', 'Reflexivity, augmentation and transitivity — rules that derive all implied FDs.', 'Reasoning about FDs.'],
  ],
};

// ============================================================ 7. Transactions & serializability
const SCHED = [
  ['Serializable (T1 before T2)', 'R1(A) W1(A) R2(A) W2(A) R1(B) W1(B) C1 R2(B) W2(B) C2'],
  ['Lost update (not serializable)', 'R1(A) R2(A) W1(A) W2(A) C1 C2'],
  ['Dirty read, non-recoverable', 'R1(A) W1(A) R2(A) W2(A) C2 R1(B) A1'],
  ['Recoverable but cascading', 'W1(A) R2(A) W2(B) C1 C2'],
  ['Three transactions with a cycle', 'R1(X) R2(Y) W3(X) R2(X) W1(Y) C1 C2 C3'],
];
function analyse(str) {
  const ops = [...str.matchAll(/([RWCA])(\d+)(?:\((\w+)\))?/gi)].map((m) => ({ t: m[1].toUpperCase(), tx: +m[2], x: m[3] }));
  const txs = [...new Set(ops.map((o) => o.tx))].sort();
  const edges = new Set(), why = [];
  ops.forEach((a, i) => ops.slice(i + 1).forEach((b) => { if (a.x && b.x && a.x === b.x && a.tx !== b.tx && (a.t === 'W' || b.t === 'W')) { const k = `${a.tx}-${b.tx}`; if (!edges.has(k)) why.push(`${a.t}${a.tx}(${a.x}) before ${b.t}${b.tx}(${b.x}) → T${a.tx} → T${b.tx}`); edges.add(k); } }));
  // cycle + topo
  const indeg = Object.fromEntries(txs.map((t) => [t, 0])); for (const e of edges) indeg[e.split('-')[1]]++;
  const q = txs.filter((t) => !indeg[t]), order = [];
  while (q.length) { const t = q.shift(); order.push(t); for (const e of edges) { const [u, v] = e.split('-').map(Number); if (u === t && --indeg[v] === 0) q.push(v); } }
  const ser = order.length === txs.length;
  // recoverability
  const endAt = {}; ops.forEach((o, i) => { if (o.t === 'C' || o.t === 'A') endAt[o.tx] = { i, t: o.t }; });
  let recov = true, cascadeless = true, strict = true; const rnotes = [];
  ops.forEach((o, i) => {
    if (!o.x) return;
    const lastW = [...ops.slice(0, i)].reverse().find((p) => p.x === o.x && p.t === 'W' && p.tx !== o.tx);
    if (!lastW) return;
    const wEnd = endAt[lastW.tx]; const uncommitted = !wEnd || wEnd.i > i;
    if (uncommitted) { strict = false; if (o.t === 'R') { cascadeless = false; rnotes.push(`T${o.tx} reads ${o.x} written by uncommitted T${lastW.tx} (dirty read)`); const rEnd = endAt[o.tx]; if (rEnd && rEnd.t === 'C' && (!wEnd || wEnd.i > rEnd.i || wEnd.t === 'A')) { recov = false; rnotes.push(`…and T${o.tx} commits before T${lastW.tx} finishes → NOT recoverable`); } } }
  });
  return { ops, txs, edges: [...edges], why, ser, order, recov, cascadeless, strict, rnotes };
}
const txn = {
  id: 'transactions', section: S, group: 'Transactions', title: 'Transactions, Schedules & Serializability', icon: '🔄', level: 'Intermediate',
  tags: ['ACID', 'schedule', 'precedence graph', 'recoverable'],
  summary: 'Transaction states, interleaved schedules, conflict serializability via precedence graphs, and recoverability.',
  tldr: 'A <b>transaction</b> is a unit of work that must be ACID. A <b>schedule</b> interleaves operations of many transactions. It is <b>conflict serializable</b> if its <b>precedence graph</b> (edge Ti → Tj when Ti\'s op conflicts with a later op of Tj) has <b>no cycle</b>. It is <b>recoverable</b> if no transaction commits before those it read from.',
  html: `<h3>Schedule analyser</h3>
  <div class="panel"><div class="row"><select id="sc-pre">${SCHED.map((s, i) => `<option value="${i}">${s[0]}</option>`).join('')}</select></div>
    <div class="row"><input id="sc-in" class="mono" style="flex:1"></div><p class="muted small">Format: R1(A) = T1 reads A, W2(B) = T2 writes B, C1 = commit, A1 = abort.</p><div id="sc-out"></div></div>
  <h3>Transaction states</h3>
  <div class="center">${fsmSVG({ states: [{ id: 'Active', x: 80, y: 110 }, { id: 'Partially committed', label: 'Partial', x: 260, y: 50 }, { id: 'Committed', x: 470, y: 50, accept: true }, { id: 'Failed', x: 260, y: 180 }, { id: 'Aborted', x: 470, y: 180, accept: true }], trans: [{ from: 'Active', to: 'Partially committed', label: 'last op' }, { from: 'Partially committed', to: 'Committed', label: 'flushed' }, { from: 'Active', to: 'Failed', label: 'error' }, { from: 'Partially committed', to: 'Failed', label: 'fail' }, { from: 'Failed', to: 'Aborted', label: 'rollback' }], start: 'Active', w: 580, h: 230, r: 30 })}</div>
  ${table(['Problem', 'What happens'], [['Lost update', 'T1 and T2 both read A, both write — one write is lost'], ['Dirty read', 'T2 reads a value T1 later rolls back'], ['Unrepeatable read', 'T1 reads A twice and gets different values because T2 updated it'], ['Phantom', 'T1 re-runs a range query and new rows appear']])}
  ${cards([['Conflicting operations', 'Same item, different transactions, at least one write: RW, WR, WW.', '⚔️'], ['View serializability', 'Weaker than conflict; allows blind writes. Testing it is NP-complete.', '👁️'], ['Recoverable', 'Tj commits only after every Ti it read from commits.', '♻️'], ['Cascadeless', 'Read only committed data — no cascading rollbacks.', '🌊'], ['Strict', 'No read or overwrite of X until its last writer finishes. Strict 2PL guarantees this.', '🧷'], ['ACID', 'See the ACID & isolation levels topic for the full story.', '🧪']])}`,
  mount(root) {
    const draw = () => {
      const a = analyse($('#sc-in', root).value);
      if (!a.ops.length) { $('#sc-out', root).innerHTML = ''; return; }
      const grid = `<div class="tbl-wrap"><table class="tbl sched"><tr><th>#</th>${a.txs.map((t) => `<th>T${t}</th>`).join('')}</tr>${a.ops.map((o, i) => `<tr><td class="muted">${i + 1}</td>${a.txs.map((t) => `<td>${t === o.tx ? `<b class="op-${o.t}">${o.t === 'C' ? 'commit' : o.t === 'A' ? 'abort' : `${o.t}(${o.x})`}</b>` : ''}</td>`).join('')}</tr>`).join('')}</table></div>`;
      const nodes = a.txs.map((t, i) => ({ id: `T${t}`, x: 90 + i * (360 / Math.max(1, a.txs.length - 1)), y: i % 2 ? 150 : 60 }));
      const cyc = !a.ser ? new Set(a.txs.filter((t) => !a.order.includes(t)).map((t) => `T${t}`)) : new Set();
      const g = graphSVG({ nodes, edges: a.edges.map((e) => { const [u, v] = e.split('-'); return { u: `T${u}`, v: `T${v}` }; }), directed: true, nodeCls: Object.fromEntries([...cyc].map((x) => [x, 'bad'])), w: 540, h: 210 });
      $('#sc-out', root).innerHTML = `<div class="sched-wrap">${grid}<div><div class="center muted small">precedence graph</div>${g}</div></div>
        <ul class="small">${a.why.map((w) => `<li>${w}</li>`).join('') || '<li>No conflicting pairs.</li>'}</ul>
        <div class="stat-row"><div class="stat"><b>${a.ser ? '✅' : '❌'}</b><span>${a.ser ? `conflict serializable ≡ ${a.order.map((t) => `T${t}`).join(' → ')}` : 'cycle → not conflict serializable'}</span></div><div class="stat"><b>${a.recov ? '✅' : '❌'}</b><span>recoverable</span></div><div class="stat"><b>${a.cascadeless ? '✅' : '❌'}</b><span>cascadeless</span></div><div class="stat"><b>${a.strict ? '✅' : '❌'}</b><span>strict</span></div></div>
        ${a.rnotes.length ? `<ul class="small">${a.rnotes.map((n) => `<li>${n}</li>`).join('')}</ul>` : ''}`;
    };
    const load = () => { $('#sc-in', root).value = SCHED[+$('#sc-pre', root).value][1]; draw(); };
    $('#sc-pre', root).addEventListener('change', load); $('#sc-in', root).addEventListener('input', draw); load();
  },
  quiz: [
    { q: 'A schedule is conflict serializable iff its precedence graph…', o: ['Is connected', 'Has no cycle', 'Has a cycle', 'Has one node'], a: 1 },
    { q: 'Which pair of operations does NOT conflict?', o: ['R1(A), W2(A)', 'W1(A), W2(A)', 'R1(A), R2(A)', 'W1(A), R2(A)'], a: 2 },
    { q: 'T2 reads A written by T1, then T2 commits, then T1 aborts. The schedule is…', o: ['Strict', 'Cascadeless', 'Not recoverable', 'Serial'], a: 2 },
  ],
  terms: [
    ['Transaction', 'A sequence of operations executed as one logical unit (all or nothing).', 'Bank transfers, orders.'],
    ['Schedule', 'An ordering of the operations of concurrent transactions.', 'Reasoning about concurrency.'],
    ['Conflict serializability', 'A schedule equivalent to some serial order by swapping non-conflicting operations.', 'Proving concurrent execution is correct.'],
    ['Precedence graph', 'Graph with an edge Ti → Tj for each conflict where Ti\'s op comes first; acyclic ⇔ conflict serializable.', 'Testing serializability.'],
    ['Recoverable schedule', 'No transaction commits before the transactions it read from commit.', 'Making rollbacks safe.'],
    ['Cascadeless schedule', 'Transactions only read committed data, so one abort never forces others to abort.', 'Avoiding cascading rollbacks.'],
  ],
};

// ============================================================ 8. Concurrency control
const LOCKP = [
  ['Two transactions, no conflict', 'R1(A) R2(B) W1(A) W2(B) C1 C2'],
  ['Shared locks coexist, X must wait', 'R1(A) R2(A) W1(A) C2 C1'],
  ['Deadlock!', 'W1(A) W2(B) W1(B) W2(A) C1 C2'],
  ['Three-way wait', 'W1(A) W2(B) W3(C) R1(B) R2(C) C2 C3 C1'],
];
function lockSim(str) {
  let ops = [...str.matchAll(/([RWC])(\d+)(?:\((\w+)\))?/gi)].map((m, i) => ({ t: m[1].toUpperCase(), tx: +m[2], x: m[3], id: i }));
  const locks = {}, blocked = {}, aborted = new Set(), F = [];
  const snap = (msg, cur) => F.push({ locks: JSON.parse(JSON.stringify(locks)), blocked: { ...blocked }, done: ops.length, aborted: [...aborted], cur, msg });
  const release = (tx) => { for (const x of Object.keys(locks)) { locks[x].holders = locks[x].holders.filter((h) => h !== tx); if (!locks[x].holders.length) delete locks[x]; } for (const k of Object.keys(blocked)) if (blocked[k].includes(tx)) delete blocked[k]; };
  snap('Strict 2PL: R needs a shared (S) lock, W an exclusive (X) lock; all locks are held until commit.');
  for (let guard = 0; guard < 80 && ops.length; guard++) {
    const op = ops.find((o) => !blocked[o.tx] && ops.find((p) => p.tx === o.tx) === o);
    if (!op) break;
    if (op.t === 'C') { ops = ops.filter((o) => o !== op); release(op.tx); snap(`C${op.tx}: T${op.tx} commits and releases all its locks.`, op); continue; }
    const L = locks[op.x], others = L ? L.holders.filter((h) => h !== op.tx) : [];
    const ok = !L || !others.length || (op.t === 'R' && L.mode === 'S');
    if (ok) {
      if (!L) locks[op.x] = { mode: op.t === 'W' ? 'X' : 'S', holders: [op.tx] };
      else { if (!L.holders.includes(op.tx)) L.holders.push(op.tx); if (op.t === 'W') L.mode = 'X'; }
      ops = ops.filter((o) => o !== op);
      snap(`${op.t}${op.tx}(${op.x}): ${op.t === 'W' ? 'X' : 'S'}-lock on ${op.x} granted${L && others.length ? ' (shared with others)' : ''}.`, op);
    } else {
      blocked[op.tx] = others;
      // deadlock detection on waits-for graph
      const seen = new Set(); let cyc = null;
      const dfs = (t, path) => { if (path.includes(t)) { cyc = path.slice(path.indexOf(t)); return; } if (seen.has(t)) return; seen.add(t); for (const n of blocked[t] || []) dfs(n, [...path, t]); };
      dfs(op.tx, []);
      snap(`${op.t}${op.tx}(${op.x}): ${op.x} is ${L.mode}-locked by T${others.join(', T')} → T${op.tx} <b>waits</b>.`, op);
      if (cyc) {
        const victim = Math.max(...cyc); aborted.add(victim);
        snap(`💀 <b>Deadlock</b>: waits-for cycle ${cyc.map((t) => `T${t}`).join(' → ')} → T${cyc[0]}. Abort the youngest, T${victim}.`, op);
        ops = ops.filter((o) => o.tx !== victim); release(victim); delete blocked[victim];
        snap(`T${victim} rolled back and its locks released; others continue (T${victim} would be restarted later).`);
      }
    }
  }
  snap(ops.length ? 'Stuck.' : 'All transactions finished.');
  return F;
}
const conc = {
  id: 'concurrency', section: S, group: 'Transactions', title: 'Concurrency Control: Locks, 2PL, Timestamps, Deadlocks', icon: '🔒', level: 'Advanced',
  tags: ['2PL', 'deadlock', 'timestamp', 'MVCC'],
  summary: 'Shared and exclusive locks, two-phase locking, deadlock detection, wait-die/wound-wait and timestamp ordering.',
  tldr: '<b>Two-phase locking (2PL)</b> — a growing phase where locks are acquired, then a shrinking phase where they are released — guarantees conflict serializability. <b>Strict 2PL</b> holds X-locks until commit (no cascading aborts). Locking can <b>deadlock</b>, so DBMSs detect cycles in a <b>waits-for graph</b> or prevent them with timestamps.',
  html: `<h3>Lock manager simulation (strict 2PL)</h3>
  <div class="panel"><div class="row"><select id="lk-pre">${LOCKP.map((s, i) => `<option value="${i}">${s[0]}</option>`).join('')}</select><input id="lk-in" class="mono" style="flex:1;min-width:220px"><button class="btn primary" id="lk-go">Run</button></div><div id="lk-p"></div></div>
  ${table(['Requested ↓ / Held →', 'S', 'X'], [['S', '✅ compatible', '❌ wait'], ['X', '❌ wait', '❌ wait']])}
  ${table(['Variant', 'Rule', 'Property'], [['Basic 2PL', 'no lock after the first unlock', 'conflict serializable; cascading aborts possible'], ['Strict 2PL', 'hold X-locks until commit', 'strict schedules, no cascading aborts'], ['Rigorous 2PL', 'hold all locks until commit', 'serialisation order = commit order'], ['Conservative 2PL', 'take all locks up front', 'deadlock-free, less concurrency']])}
  ${table(['Deadlock prevention', 'Older Ti wants lock held by younger Tj', 'Younger Ti wants lock held by older Tj'], [['Wait-die (non-preemptive)', 'Ti waits', 'Ti dies (restarts with same timestamp)'], ['Wound-wait (preemptive)', 'Ti wounds Tj (Tj aborts)', 'Ti waits']])}
  ${cards([['Timestamp ordering', 'Each item keeps read-TS and write-TS; an operation arriving "too late" aborts its transaction. No locks, no deadlock.', '⏱️'], ['Thomas write rule', 'An obsolete write (older than the item\'s write-TS) is simply ignored instead of aborting.', '✍️'], ['Validation (optimistic)', 'Read → validate → write phases; great when conflicts are rare.', '🤞'], ['MVCC', 'Keep multiple versions; readers see a snapshot and never block writers (PostgreSQL, Oracle).', '📚'], ['Lock granularity', 'Database → table → page → row; intention locks (IS, IX, SIX) make hierarchies work.', '🔍'], ['Starvation', 'A transaction repeatedly loses; fix with fair queues or keeping the original timestamp.', '🥀']])}`,
  mount(root) {
    const p = new Player($('#lk-p', root), {
      render: (s, f) => {
        const lt = Object.entries(f.locks).map(([x, l]) => [x, l.mode, l.holders.map((h) => `T${h}`).join(', ')]);
        const wf = Object.entries(f.blocked).flatMap(([t, hs]) => hs.map((h) => ({ u: `T${t}`, v: `T${h}` })));
        const txs = [...new Set([...wf.flatMap((e) => [e.u, e.v]), ...lt.flatMap((r) => r[2].split(', ')).filter(Boolean)])].sort();
        s.innerHTML = `<div class="sched-wrap">${relHTML(['item', 'mode', 'held by'], lt, { title: 'Lock table' })}<div><div class="center muted small">waits-for graph</div>${txs.length ? graphSVG({ nodes: txs.map((t, i) => ({ id: t, x: 70 + i * 130, y: i % 2 ? 120 : 50 })), edges: wf, directed: true, nodeCls: Object.fromEntries(Object.keys(f.blocked).map((t) => [`T${t}`, 'frontier'])), w: 460, h: 170 }) : '<p class="muted center">—</p>'}</div></div>`;
      }, height: 220,
    });
    const run = () => p.load(lockSim($('#lk-in', root).value));
    const load = () => { $('#lk-in', root).value = LOCKP[+$('#lk-pre', root).value][1]; run(); };
    $('#lk-pre', root).addEventListener('change', load); $('#lk-go', root).addEventListener('click', run); load();
  },
  quiz: [
    { q: 'Two-phase locking guarantees…', o: ['No deadlocks', 'Conflict serializability', 'No starvation', 'Maximum concurrency'], a: 1 },
    { q: 'In wait-die, a younger transaction requesting a lock held by an older one…', o: ['Waits', 'Dies (restarts)', 'Wounds the older', 'Gets the lock'], a: 1 },
    { q: 'MVCC lets readers…', o: ['Block writers', 'Read a consistent snapshot without blocking writers', 'Skip transactions', 'Avoid logging'], a: 1 },
  ],
  terms: [
    ['Shared / exclusive lock', 'S-locks allow concurrent reads; an X-lock gives one transaction sole read/write access.', 'Coordinating concurrent access.'],
    ['Two-phase locking (2PL)', 'Acquire all locks before releasing any; guarantees conflict serializability.', 'Lock-based concurrency control.'],
    ['Strict 2PL', 'Hold exclusive locks until commit or abort.', 'Avoiding cascading rollbacks.'],
    ['Deadlock', 'Transactions waiting on each other in a cycle, so none can proceed.', 'Lock-based systems.'],
    ['Waits-for graph', 'Graph of which transaction waits for which; a cycle means deadlock.', 'Deadlock detection.'],
    ['Wait-die / wound-wait', 'Timestamp-based schemes that prevent deadlocks by aborting one side.', 'Deadlock prevention.'],
    ['Timestamp ordering', 'Order conflicting operations by transaction timestamps; late operations abort.', 'Lock-free concurrency control.'],
    ['MVCC', 'Multi-version concurrency control: writers create new versions, readers use snapshots.', 'PostgreSQL, Oracle, MySQL InnoDB.'],
  ],
};

// ============================================================ 9. Recovery
const LOG = [
  ['start', 1], ['w', 1, 'A', 100, 50], ['start', 2], ['w', 2, 'B', 200, 250], ['commit', 1], ['ckpt', [2]], ['start', 3], ['w', 3, 'C', 300, 330], ['w', 2, 'A', 50, 40], ['commit', 2], ['w', 3, 'B', 250, 260], ['start', 4], ['w', 4, 'D', 400, 420], ['commit', 4], ['w', 3, 'C', 330, 340],
];
const recovery = {
  id: 'recovery', section: S, group: 'Transactions', title: 'Recovery: Logs, Checkpoints & ARIES', icon: '🩹', level: 'Advanced',
  tags: ['WAL', 'undo/redo', 'checkpoint', 'ARIES'],
  summary: 'Write-ahead logging, undo and redo after a crash, checkpoints, and how ARIES does it.',
  tldr: 'Every change is first written to a <b>log</b> (<b>write-ahead logging</b>). After a crash, the DBMS <b>redoes</b> committed transactions and <b>undoes</b> uncommitted ones, so atomicity and durability hold. <b>Checkpoints</b> bound how far back it has to look.',
  html: `<h3>Crash and recover</h3>
  <p>Drag the crash point. The recovery manager scans the log from the last checkpoint and decides what to redo and undo.</p>
  <div class="panel"><div class="row"><label>crash after record <input type="range" id="rc-c" min="1" max="${LOG.length}" value="11"> <b id="rc-cv"></b></label></div><div id="rc-out"></div></div>
  ${table(['Policy', 'Meaning', 'Needs'], [['Steal', 'uncommitted changes may be written to disk', 'UNDO'], ['No-force', 'committed changes need not be on disk at commit', 'REDO'], ['Deferred update', 'write to DB only after commit (no-steal)', 'REDO only'], ['Immediate update', 'write to DB any time (steal)', 'UNDO and REDO'], ['Shadow paging', 'copy-on-write page table; switch pointer at commit', 'no log, but fragmentation']])}
  <h3>ARIES in three passes</h3>
  ${steps(['<b>Analysis</b>: from the last checkpoint, rebuild the transaction table and dirty page table.', '<b>Redo</b>: "repeat history" — reapply every logged update (even of losers) from the oldest dirty page\'s LSN, skipping pages already up to date (page LSN ≥ record LSN).', '<b>Undo</b>: roll back losers in reverse LSN order, writing compensation log records (CLRs) so a crash during recovery is safe.'])}
  ${cards([['WAL rule', 'Log record hits stable storage before the data page; all log records before the commit record are flushed at commit.', '📝'], ['LSN', 'Log sequence number; each page remembers the LSN of its last update.', '🔢'], ['Checkpoint', 'Flush (or note) state so recovery starts near the end of the log, not the beginning.', '📍'], ['Failure types', 'Transaction failure, system crash (lose RAM), media failure (lose disk → restore backup + replay log).', '💥']])}`,
  mount(root) {
    const draw = () => {
      const c = +$('#rc-c', root).value; $('#rc-cv', root).textContent = c;
      const L = LOG.slice(0, c), ck = L.map((r) => r[0]).lastIndexOf('ckpt');
      const committed = new Set(L.filter((r) => r[0] === 'commit').map((r) => r[1])), started = new Set(L.filter((r) => r[0] === 'start').map((r) => r[1]));
      const losers = [...started].filter((t) => !committed.has(t)), committedAfterCk = new Set(L.slice(ck + 1).filter((r) => r[0] === 'commit').map((r) => r[1]));
      const fmt = (r) => r[0] === 'start' ? `&lt;T${r[1]} start&gt;` : r[0] === 'commit' ? `&lt;T${r[1]} commit&gt;` : r[0] === 'ckpt' ? `&lt;checkpoint {${r[1].map((t) => `T${t}`).join(',')}}&gt;` : `&lt;T${r[1]}, ${r[2]}, old=${r[3]}, new=${r[4]}&gt;`;
      const db = { A: 100, B: 200, C: 300, D: 400 }; for (const r of L) if (r[0] === 'w' && committed.has(r[1])) db[r[2]] = r[4];
      const redo = L.map((r, i) => [r, i]).filter(([r, i]) => r[0] === 'w' && committed.has(r[1]) && (i > ck || committedAfterCk.has(r[1])));
      const undo = L.map((r, i) => [r, i]).filter(([r]) => r[0] === 'w' && losers.includes(r[1])).reverse();
      $('#rc-out', root).innerHTML = `<div class="sched-wrap"><ol class="log mono">${LOG.map((r, i) => `<li class="${i >= c ? 'gone' : ''} ${i === ck ? 'ck' : ''} ${r[0] === 'w' && i < c ? (committed.has(r[1]) ? 'redo' : 'undo') : ''}">${fmt(r)}${i === c - 1 ? ' <b class="crash">💥 CRASH</b>' : ''}</li>`).join('')}</ol>
        <div><p><b>Winners</b> (committed): ${[...committed].map((t) => `T${t}`).join(', ') || '—'}<br><b>Losers</b> (no commit): ${losers.map((t) => `T${t}`).join(', ') || '—'}</p>
        <p><b>UNDO</b> (backwards, restore old): ${undo.map(([r]) => `T${r[1]}: ${r[2]} ← ${r[3]}`).join('; ') || '—'}</p>
        <p><b>REDO</b> (forwards, reapply new${ck >= 0 ? '; work committed before the checkpoint is already on disk' : ''}): ${redo.map(([r]) => `T${r[1]}: ${r[2]} ← ${r[4]}`).join('; ') || '—'}</p>
        ${relHTML(['A', 'B', 'C', 'D'], [[db.A, db.B, db.C, db.D]], { title: 'Database after recovery' })}</div></div>`;
    };
    $('#rc-c', root).addEventListener('input', draw); draw();
  },
  quiz: [
    { q: 'After a crash, committed transactions must be…', o: ['Undone', 'Redone (if their changes may not be on disk)', 'Ignored', 'Restarted by the user'], a: 1 },
    { q: 'The write-ahead logging rule says…', o: ['Write data before the log', 'Write the log record before the data page', 'Never write the log', 'Log only commits'], a: 1 },
    { q: 'Why take checkpoints?', o: ['To speed up queries', 'To limit how much log recovery must scan', 'To encrypt data', 'To release locks'], a: 1 },
  ],
  terms: [
    ['Write-ahead logging (WAL)', 'Log records are forced to stable storage before the data they describe.', 'Crash recovery in every major DBMS.'],
    ['UNDO / REDO', 'Undo rolls back uncommitted changes; redo reapplies committed ones.', 'Restoring atomicity and durability after a crash.'],
    ['Checkpoint', 'A point recorded in the log after which recovery can start.', 'Fast restarts.'],
    ['ARIES', 'Recovery algorithm with analysis, redo (repeat history) and undo phases using LSNs and CLRs.', 'Industrial-strength recovery.'],
    ['Shadow paging', 'Copy-on-write recovery that swaps a page table pointer at commit.', 'Simple systems, some file systems.'],
  ],
};

// ============================================================ 10. Indexing & B+ trees
function bptree(order) {
  const max = order - 1; let id = 0; const mk = (leaf) => ({ id: id++, leaf, keys: [], kids: [] });
  let root = mk(true);
  const ins = (n, k) => {
    if (n.leaf) {
      if (n.keys.includes(k)) return null;
      n.keys.push(k); n.keys.sort((a, b) => a - b);
      if (n.keys.length <= max) return null;
      const m = Math.ceil(n.keys.length / 2), r = mk(true); r.keys = n.keys.splice(m); return { up: r.keys[0], right: r, leaf: true };
    }
    let i = n.keys.findIndex((x) => k < x); if (i < 0) i = n.keys.length;
    const sp = ins(n.kids[i], k); if (!sp) return null;
    n.keys.splice(i, 0, sp.up); n.kids.splice(i + 1, 0, sp.right);
    if (n.keys.length <= max) return null;
    const m = Math.floor(n.keys.length / 2), up = n.keys[m], r = mk(false);
    r.keys = n.keys.splice(m + 1); n.keys.pop(); r.kids = n.kids.splice(m + 1);
    return { up, right: r, leaf: false };
  };
  return {
    insert(k) { const sp = ins(root, k); let msg = ''; if (sp && sp.right) { const nr = mk(false); nr.keys = [sp.up]; nr.kids = [root, sp.right]; root = nr; msg = `root split → new root [${sp.up}], tree grows taller`; } return msg; },
    get root() { return root; },
  };
}
function bpSVG(root, hiKey) {
  const lay = layoutNary(root, (n) => (n.leaf ? [] : n.kids), { w: 680, h: 230, pad: 50, label: () => '' });
  const leaves = lay.nodes.filter((n) => n.ref.leaf).sort((a, b) => a.x - b.x);
  let s = '<svg class="bpt" viewBox="0 0 680 260">';
  for (const e of lay.edges) { const a = lay.nodes.find((n) => n.id === e.u), b = lay.nodes.find((n) => n.id === e.v); s += `<line class="bp-e" x1="${a.x}" y1="${a.y + 14}" x2="${b.x}" y2="${b.y - 14}"/>`; }
  leaves.forEach((l, i) => { if (leaves[i + 1]) s += `<line class="bp-next" x1="${l.x + l.ref.keys.length * 13 + 4}" y1="${l.y}" x2="${leaves[i + 1].x - leaves[i + 1].ref.keys.length * 13 - 6}" y2="${l.y}"/>`; });
  for (const n of lay.nodes) {
    const w = Math.max(1, n.ref.keys.length) * 26, x0 = n.x - w / 2;
    s += `<g class="bp-n ${n.ref.leaf ? 'leaf' : ''}">${n.ref.keys.map((k, i) => `<rect x="${x0 + i * 26}" y="${n.y - 14}" width="26" height="28" class="${k === hiKey && n.ref.leaf ? 'hi' : ''}"/><text x="${x0 + i * 26 + 13}" y="${n.y + 5}">${k}</text>`).join('')}</g>`;
  }
  return s + '</svg>';
}
const indexing = {
  id: 'indexing', section: S, group: 'Storage & Query Processing', title: 'Indexing, Hashing & B+ Trees', icon: '🌴', level: 'Advanced',
  tags: ['B+ tree', 'clustered index', 'extendible hashing', 'dense/sparse'],
  summary: 'Primary, clustered and secondary indexes, B+ tree insertion with splits, and hash-based indexes.',
  tldr: 'An <b>index</b> is a side structure that finds rows without scanning the whole table. Databases use <b>B+ trees</b>: balanced, high fan-out trees whose leaves hold all keys in order and are linked for range scans. Lookups touch only a few disk pages: O(log<sub>fanout</sub> n). <b>Hash indexes</b> are faster for equality but cannot do ranges.',
  html: `<h3>Build a B+ tree</h3>
  <div class="panel"><div class="row"><label>order (max children) <select id="bp-o"><option>3</option><option selected>4</option><option>5</option></select></label><input id="bp-k" class="mono" value="10 20 5 6 12 30 7 17 3 25 8" style="flex:1"><button class="btn primary" id="bp-go">Build</button></div><div id="bp-p"></div></div>
  <h3>How many disk reads?</h3>
  <div class="panel"><div class="row"><label>records <input type="number" id="ix-n" value="1000000"></label><label>block <input type="number" id="ix-b" value="4096"> B</label><label>record <input type="number" id="ix-r" value="200"> B</label><label>key+pointer <input type="number" id="ix-k" value="16"> B</label></div><div class="stat-row" id="ix-out"></div></div>
  ${table(['Index type', 'Description'], [['Primary (clustering on key)', 'file sorted on the key; one entry per block (sparse)'], ['Clustering', 'file sorted on a non-key field; one entry per distinct value'], ['Secondary', 'on a non-ordering field; must be dense (one entry per record)'], ['Dense vs sparse', 'every key vs one key per block'], ['Multilevel', 'an index on the index — a B+ tree is the dynamic version']])}
  ${cards([['B tree vs B+ tree', 'B trees store data in internal nodes too; B+ trees keep all data in leaves, so internal nodes hold more keys and leaves form a linked list for range scans.', '🌳'], ['Static hashing', 'h(key) mod buckets; overflow chains grow when buckets fill.', '#️⃣'], ['Extendible hashing', 'A directory of 2ᵈ pointers; split only the full bucket and double the directory when needed.', '📂'], ['Linear hashing', 'Split buckets in round-robin order — no directory.', '➡️'], ['File organisation', 'Heap (unordered), sequential (sorted), hashed, clustered.', '🗃️'], ['Cost of an index', 'Faster reads, slower INSERT/UPDATE/DELETE, extra space.', '⚖️']])}`,
  mount(root) {
    const p = new Player($('#bp-p', root), { render: (s, f) => { s.innerHTML = f.svg; }, height: 260 });
    const build = () => {
      const ks = parseNums($('#bp-k', root).value).slice(0, 24), t = bptree(+$('#bp-o', root).value);
      const F = [{ svg: bpSVG(t.root), msg: `Empty tree of order ${$('#bp-o', root).value}: each node holds at most ${+$('#bp-o', root).value - 1} keys.` }];
      for (const k of ks) { const before = JSON.stringify(t.root); const m = t.insert(k); const split = m || (JSON.stringify(t.root).split('"leaf"').length !== before.split('"leaf"').length); F.push({ svg: bpSVG(t.root, k), msg: `insert <b>${k}</b>${m ? ` — ${m}` : split ? ' — node overflowed and split; middle key copied/pushed up' : ''}` }); }
      p.load(F); p.show(F.length - 1, true);
    };
    $('#bp-go', root).addEventListener('click', build); $('#bp-o', root).addEventListener('change', build); build();
    const calc = () => {
      const n = +$('#ix-n', root).value, B = +$('#ix-b', root).value, R = +$('#ix-r', root).value, K = +$('#ix-k', root).value;
      const bf = Math.max(1, Math.floor(B / R)), blocks = Math.ceil(n / bf), fo = Math.max(2, Math.floor(B / K));
      let lv = 0, e = blocks; while (e > 1) { e = Math.ceil(e / fo); lv++; }
      $('#ix-out', root).innerHTML = `<div class="stat"><b>${bf}</b><span>records / block</span></div><div class="stat"><b>${blocks.toLocaleString()}</b><span>data blocks</span></div><div class="stat"><b>${Math.ceil(Math.log2(blocks + 1))}</b><span>reads: binary search on sorted file</span></div><div class="stat"><b>${fo}</b><span>index fan-out</span></div><div class="stat"><b>${lv + 1}</b><span>reads: multilevel index (${lv} levels + 1 data)</span></div><div class="stat"><b>${Math.ceil(blocks / 2).toLocaleString()}</b><span>avg reads: linear scan</span></div>`;
    };
    root.addEventListener('input', (e) => { if (e.target.id?.startsWith('ix-')) calc(); }); calc();
  },
  quiz: [
    { q: 'Why are B+ trees preferred over binary search trees on disk?', o: ['They use less memory', 'High fan-out keeps the tree very shallow → few disk reads', 'They are unbalanced', 'They avoid sorting'], a: 1 },
    { q: 'A secondary index must be…', o: ['Sparse', 'Dense', 'Hashed', 'Clustered'], a: 1, e: 'The file is not sorted on that field, so every record needs an entry.' },
    { q: 'Which index cannot answer range queries efficiently?', o: ['B+ tree', 'Hash index', 'Clustered index', 'Multilevel index'], a: 1 },
  ],
  terms: [
    ['Index', 'An auxiliary structure mapping key values to record locations.', 'Avoiding full table scans.'],
    ['B+ tree', 'Balanced multi-way tree with all keys in linked leaves; the standard database index.', 'Equality and range lookups.'],
    ['Clustered index', 'The table\'s rows are physically stored in the index\'s key order.', 'Range scans on the clustering key.'],
    ['Dense vs sparse index', 'An entry for every record vs one per block.', 'Trading index size for lookup speed.'],
    ['Extendible hashing', 'Dynamic hashing with a doubling directory and bucket splits.', 'Hash indexes that grow gracefully.'],
    ['Fan-out', 'Number of children per node; high fan-out means a shallow tree.', 'Estimating index depth.'],
  ],
};

// ============================================================ 11. Query processing & optimisation
const queryOpt = {
  id: 'query-opt', section: S, group: 'Storage & Query Processing', title: 'Query Processing & Optimisation', icon: '🧠', level: 'Advanced',
  tags: ['query plan', 'join algorithms', 'cost', 'heuristics'],
  summary: 'From SQL to an execution plan: equivalence rules, pushing selections down, and the cost of join algorithms.',
  tldr: 'The DBMS <b>parses</b> SQL, translates it to relational algebra, <b>optimises</b> it into an equivalent but cheaper plan, then executes it. Heuristics (push σ and π down, join small results first) plus cost estimates (block I/Os) choose between <b>nested-loop, sort-merge and hash joins</b>.',
  html: `<h3>Join cost calculator</h3>
  <div class="panel"><div class="row"><label>b<sub>R</sub> blocks <input type="number" id="jc-br" value="1000"></label><label>n<sub>R</sub> rows <input type="number" id="jc-nr" value="20000"></label><label>b<sub>S</sub> blocks <input type="number" id="jc-bs" value="500"></label><label>memory M <input type="number" id="jc-m" value="52"></label></div><div id="jc-out"></div></div>
  <h3>Heuristic optimisation</h3><div id="qo-tabs"></div>
  ${steps(['<b>Parse & validate</b> the SQL against the catalog.', '<b>Translate</b> to a relational algebra tree.', '<b>Rewrite</b> with equivalence rules (heuristics).', '<b>Choose access paths and join algorithms</b> by estimated cost.', '<b>Execute</b> the plan (pipelined or materialised).'])}
  ${table(['Equivalence rule', 'Use'], [['σ<sub>p∧q</sub>(R) = σ<sub>p</sub>(σ<sub>q</sub>(R))', 'split conditions to push each down'], ['σ<sub>p</sub>(R ⋈ S) = σ<sub>p</sub>(R) ⋈ S, if p uses only R', 'filter before joining'], ['π<sub>L</sub>(R ⋈ S) = π<sub>L</sub>(π<sub>L1</sub>(R) ⋈ π<sub>L2</sub>(S))', 'drop unused columns early'], ['R ⋈ S = S ⋈ R; (R ⋈ S) ⋈ T = R ⋈ (S ⋈ T)', 'reorder joins'], ['σ<sub>θ</sub>(R × S) = R ⋈<sub>θ</sub> S', 'never compute a raw product']])}
  ${cards([['Selectivity', 'Fraction of rows a predicate keeps; estimated from histograms in the catalog.', '📊'], ['Pipelining', 'Pass rows to the next operator as soon as they are produced, without temporary tables.', '🚰'], ['External merge sort', 'Sort data bigger than memory: sorted runs then multi-way merges, ≈ 2b(1 + ⌈log<sub>M−1</sub>(b/M)⌉) I/Os.', '🗂️'], ['EXPLAIN', 'Ask the database which plan it chose: EXPLAIN ANALYZE SELECT …', '🔎']])}`,
  mount(root) {
    const calc = () => {
      const br = +$('#jc-br', root).value, nr = +$('#jc-nr', root).value, bs = +$('#jc-bs', root).value, M = Math.max(3, +$('#jc-m', root).value);
      const sortC = (b) => 2 * b * (1 + Math.max(0, Math.ceil(Math.log(Math.ceil(b / M)) / Math.log(M - 1))));
      const rows = [['Tuple nested loop', nr * bs + br, 'for each row of R, scan all of S'], ['Block nested loop', Math.ceil(br / (M - 2)) * bs + br, 'load M−2 blocks of R at a time'], ['Sort-merge', sortC(br) + sortC(bs) + br + bs, 'sort both, then one merge pass'], ['Hash join (Grace)', 3 * (br + bs), 'partition both, then join partition pairs']];
      const mx = Math.max(...rows.map((r) => r[1]));
      $('#jc-out', root).innerHTML = rows.map(([n, c, d]) => `<div class="cost-row"><b>${n}</b><div class="cost-bar"><i style="width:${Math.max(1, (Math.log10(c + 1) / Math.log10(mx + 1)) * 100)}%"></i></div><span class="mono">${c.toLocaleString()} I/Os</span><small class="muted">${d}</small></div>`).join('') + '<p class="muted small center">Bar length is on a log scale. Smaller relation should be the outer / build input.</p>';
    };
    root.addEventListener('input', (e) => { if (e.target.id?.startsWith('jc-')) calc(); }); calc();
    const tree = (t) => { let id = 0; const conv = (n) => ({ id: id++, label: n[0], kids: (n[1] || []).map(conv) }); const r = conv(t); const lay = layoutNary(r, (n) => n.kids, { w: 520, h: 230, label: (n) => n.label }); return graphSVG({ nodes: lay.nodes.map((n) => ({ ...n, label: n.label })), edges: lay.edges, w: 520, h: 250, r: 0, cls: 'qtree' }); };
    tabs($('#qo-tabs', root), [
      { label: 'Naive plan', mount: (el) => { el.innerHTML = `<p class="mono small center">SELECT s.name FROM Student s, Enrolled e, Course c WHERE s.sid=e.sid AND e.cid=c.cid AND c.dept='CS' AND s.age>20</p><div class="center">${tree(['π name', [['σ sid=sid ∧ cid=cid ∧ dept=CS ∧ age>20', [['×', [['×', [['Student'], ['Enrolled']]], ['Course']]]]]]])}</div><p class="center bad small">Two cartesian products first: 5 × 7 × 3 = 105 intermediate rows (millions in real life).</p>`; } },
      { label: 'Optimised plan', mount: (el) => { el.innerHTML = `<div class="center">${tree(['π name', [['⋈ cid', [['⋈ sid', [['σ age>20', [['Student']]], ['Enrolled']]], ['σ dept=CS', [['Course']]]]]]])}</div><p class="center good small">Selections pushed down to the leaves, products turned into joins, filter the small Course table first.</p>`; } },
    ]);
  },
  quiz: [
    { q: 'Pushing selections down the query tree helps because…', o: ['It reduces intermediate result sizes', 'It sorts the data', 'It adds indexes', 'It avoids parsing'], a: 0 },
    { q: 'Which join needs no index and works only for equality conditions?', o: ['Tuple nested loop', 'Hash join', 'Index nested loop', 'Theta join'], a: 1 },
    { q: 'Which command shows the chosen plan in most databases?', o: ['SHOW PLAN NOW', 'EXPLAIN', 'DESCRIBE', 'ANALYZE TABLE'], a: 1 },
  ],
  terms: [
    ['Query optimiser', 'Chooses an efficient execution plan for a query from many equivalent ones.', 'Why the same SQL can be fast or slow.'],
    ['Nested-loop join', 'Compare every row (or block) of one table with every row of the other.', 'Small tables or with an index on the inner.'],
    ['Sort-merge join', 'Sort both inputs on the join key, then merge.', 'Already-sorted data, large equi-joins.'],
    ['Hash join', 'Build a hash table on the smaller input, probe with the larger.', 'Large equi-joins without useful indexes.'],
    ['Selectivity', 'The fraction of rows that satisfy a predicate.', 'Estimating plan costs.'],
    ['Query execution plan', 'The tree of physical operators the database actually runs.', 'Reading EXPLAIN output.'],
  ],
};

export default [intro, er, keys, relAlg, sql, norm, txn, conc, recovery, indexing, queryOpt];
