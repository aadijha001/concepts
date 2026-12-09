# 🧠 Concepts — see how computer science works

An interactive, visual playground for computer-science fundamentals: 53 concepts across six sections, each with an animated visualisation, hands-on exercises and a quiz.

| Section | Highlights |
|---|---|
| 🧱 Foundations | Big-O curve racer, recursion call stack & memoised fib tree, OOP pillars, stack vs heap, bit playground |
| 🗂️ Data Structures | dynamic arrays, linked lists (reverse step-through), stacks, queues & ring buffers, monotonic stack (with a "be the algorithm" game), monotonic deque, hash maps (chaining vs probing), heaps, BST, trie, graphs, union-find, LRU cache |
| ⚙️ Algorithms | sorting (6 algorithms + race mode), binary search (+ game), two pointers & Floyd's cycle detection, sliding window, prefix sums, Kadane, BFS/DFS, pathfinding playground (A*, Dijkstra, BFS, DFS, greedy), Dijkstra, topological sort, Kruskal MST, greedy, N-Queens backtracking, DP table lab (LCS, edit distance, knapsack, coin change) |
| 📐 Design Principles | SOLID with interactive demos, DRY/KISS/YAGNI "spot the violation" game, design patterns (observer, strategy, decorator, factory, adapter, singleton) |
| 🌐 System Concepts | CAP partition simulator & PACELC, ACID & isolation levels, Amdahl/Little/Two Generals/FLP, load balancer sim, cache hit-rate sim, consistent hashing ring, sharding, Docker layer cache & Kubernetes reconciler, URL lifecycle, microservices failure sim, message queues, token bucket, Bloom filter |
| 🏗️ System Design Cases | framework + estimation calculator, URL shortener, notification service, chat app, news feed |

## Run locally

No build step — it's plain HTML/CSS/ES modules.

```bash
python3 -m http.server 5173
```

Then open http://localhost:5173.

## Structure

- `index.html`, `css/style.css`
- `js/core.js` — step player, renderers (arrays, bars, graphs, trees, grids), quiz, tabs, architecture diagrams
- `js/app.js` — router, sidebar, search (press `/`), progress tracking (localStorage), theme
- `js/topics/*.js` — one file per area; each topic is a plain object (`html`, `mount`, `quiz`, `code`…)

Adding a topic = adding an object to one of the topic arrays.
