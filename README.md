# Concepts — see how computer science works

An interactive, visual playground for computer-science fundamentals: 53 concepts across six sections, each with an animated visualisation, hands-on exercises and a quiz.

| Section | Highlights |
|---|---|
| Foundations | Big-O curve racer, recursion call stack & memoised fib tree, OOP pillars, stack vs heap, bit playground |
| Data Structures | dynamic arrays, linked lists (reverse step-through), stacks, queues & ring buffers, monotonic stack (with a "be the algorithm" game), monotonic deque, hash maps (chaining vs probing), heaps, BST, trie, graphs, union-find, LRU cache |
| Algorithms | sorting (6 algorithms + race mode), binary search (+ game), two pointers & Floyd's cycle detection, sliding window, prefix sums, Kadane, BFS/DFS, pathfinding playground (A*, Dijkstra, BFS, DFS, greedy), Dijkstra, topological sort, Kruskal MST, greedy, N-Queens backtracking, DP table lab (LCS, edit distance, knapsack, coin change) |
| Design Principles | SOLID with interactive demos, DRY/KISS/YAGNI "spot the violation" game, design patterns (observer, strategy, decorator, factory, adapter, singleton) |
| System Concepts | CAP partition simulator & PACELC, ACID & isolation levels, Amdahl/Little/Two Generals/FLP, load balancer sim, cache hit-rate sim, consistent hashing ring, sharding, Docker layer cache & Kubernetes reconciler, URL lifecycle, microservices failure sim, message queues, token bucket, Bloom filter |
| System Design Cases | framework + estimation calculator, URL shortener, notification service, chat app, news feed |

## Engineering subjects

Four full university courses, basics to advanced, each topic with an interactive lab, quiz and glossary terms:

- **Theory of Computation** — alphabets & languages, DFA (editable), NFA & subset construction, regex playground, DFA minimisation, pumping-lemma game, CFGs with parse trees & ambiguity detection, PDAs, Turing machines, Chomsky hierarchy / halting problem / PCP puzzle, P vs NP with a 3-SAT playground.
- **Computer Networks** — OSI/TCP-IP encapsulation, line encoding & delay calculator, CRC & Hamming codes, Stop-and-Wait / Go-Back-N / Selective Repeat simulator, ALOHA & CSMA, subnet calculator, distance-vector routing & count-to-infinity, TCP handshake, congestion control (Tahoe/Reno), DNS/DHCP/HTTP, RSA & Diffie-Hellman by hand.
- **DBMS** — three-schema architecture, ER → tables, keys & ON DELETE, relational algebra evaluator, SQL joins & GROUP BY, FD closure / candidate keys / normal forms / BCNF decomposition, schedule serializability checker, 2PL lock manager with deadlock detection, crash recovery, B+ tree builder, join cost calculator.
- **Digital Logic & Design** — base converter, complements, codes & IEEE 754, gate playground & Boolean expression checker, K-map minimiser (Quine–McCluskey), 4-bit adder/subtractor, MUX/decoder/encoder, flip-flops with timing diagrams, counters & shift registers, Mealy/Moore sequence detectors, ROM & memory expansion, noise margins & SAR ADC.

## Sound & voice-over (free, built into the browser)

- **Sound effects** are synthesized live with the Web Audio API — clicks, pushes/pops, swaps, right/wrong answers, a fanfare when you finish a topic. No audio files.
- **Voice-over** uses the browser's Speech Synthesis API — no keys, no cost:
  - **Listen to this lesson** reads the whole page, highlighting each paragraph as it goes.
  - The speaker button next to the summary and each section heading reads just that part.
  - **Read-aloud mode** (topbar): click any paragraph, card, quiz question or step message to hear it.
  - The speech button in any animation player **narrates each step**; playback waits for the narration to finish.
- The topbar menu toggles effects, volume, voice and speed. Press `Esc` to stop speaking.

## Run locally

No build step — it's plain HTML/CSS/ES modules.

```bash
python3 -m http.server 5173
```

Then open http://localhost:5173.

## Structure

- `index.html`, `css/style.css`
- `js/core.js` — step player, renderers (arrays, bars, graphs, trees, grids), quiz, tabs, architecture diagrams
- `js/glossary.js` — one-line description + "use it for" of every concept (merged with each topic's `terms`)
- `js/sound.js`, `js/voice.js`, `js/audio-ui.js` — sound effects, speech, and their controls
- `js/figs.js` — declarative figures (box diagrams, trees, arrays, grids, timelines, plots, sequence charts) whose parts can be highlighted
- `js/deep.js` + `js/deep/*.js` — per-topic deep dives: walkthrough figure, intuition, mechanics, worked example, mistakes, practice questions
- `js/more/*.js` — second layer per topic: advanced theory, a harder example, real-world uses, more questions, revision sheet
- `js/kit.js` — state diagrams, tapes, truth tables, timing diagrams, relation tables for the subjects
- `js/app.js` — router, sidebar, search (press `/`), progress tracking (localStorage), theme
- `js/topics/*.js` — one file per area; each topic is a plain object (`html`, `mount`, `quiz`, `code`…)

Adding a topic = adding an object to one of the topic arrays.

## Design

Headings and prose are set in Source Serif 4, controls and tables in Source Sans 3. Colour is reserved for meaning and is defined once at the top of `css/style.css`: blue for the key idea, teal for examples and references, green for what is correct or worth remembering, ochre for "take care", red for mistakes. The site uses no emoji; ✓ and ✗ mark right and wrong. Light is the default theme and the toggle in the top bar remembers your choice.
