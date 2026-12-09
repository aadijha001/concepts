// ============================================================
//  glossary.js — a short, plain-English description of every
//  concept, grouped by the topic page that teaches it.
//  Each entry: [term, what it is, when you'd use it]
// ============================================================
export const GLOSSARY = {
  'big-o': [
    ['Big-O notation', 'Describes how an algorithm\'s running time or memory grows as the input gets bigger, ignoring constants.', 'Comparing two solutions before writing them.'],
    ['Time vs space complexity', 'Time counts the steps an algorithm takes; space counts the extra memory it needs.', 'Trading memory for speed, e.g. caching results.'],
    ['Amortized cost', 'The average cost per operation over a long sequence, even if a few single operations are expensive.', 'Dynamic-array appends, hash-table resizes.'],
    ['Best / average / worst case', 'The cost on the luckiest input, a typical input, and the unluckiest input.', 'Quicksort is O(n log n) on average but O(n²) in the worst case.'],
  ],
  recursion: [
    ['Recursion', 'A function that solves a problem by calling itself on a smaller version of the same problem.', 'Trees, divide and conquer, backtracking.'],
    ['Base case', 'The smallest input the function answers directly, which stops the recursion.', 'Every recursive function needs one.'],
    ['Call stack', 'The stack of active function calls; each call gets a frame with its own local variables.', 'Understanding stack overflows and how recursion unwinds.'],
    ['Tail recursion', 'A recursive call that is the very last thing a function does, so some languages can reuse the frame.', 'Turning recursion into a loop.'],
  ],
  oop: [
    ['Encapsulation', 'Bundling data with the methods that change it, and hiding internal details behind a public interface.', 'Keeping objects valid by controlling how their state changes.'],
    ['Abstraction', 'Exposing what an object does while hiding how it does it.', 'Interfaces, APIs, abstract classes.'],
    ['Inheritance', 'A class reusing and extending the behaviour of a parent class.', 'Genuine "is-a" relationships; prefer composition otherwise.'],
    ['Polymorphism', 'One interface, many implementations: the same call does the right thing for each object type.', 'Replacing if/else chains on object type.'],
  ],
  memory: [
    ['Stack memory', 'Fast, automatically managed memory for function calls and local variables, freed when the function returns.', 'Small, short-lived values.'],
    ['Heap memory', 'Memory for objects that outlive a single function call, managed by the programmer or a garbage collector.', 'Objects, lists, anything shared or long-lived.'],
    ['Garbage collection', 'Automatic reclaiming of heap objects that nothing references any more.', 'Java, Python, JS, Go: no manual free().'],
    ['Memory leak', 'Memory that is no longer needed but never freed, so usage keeps growing.', 'Debugging apps that slow down over time.'],
  ],
  bits: [
    ['Bitwise operators', 'AND, OR, XOR, NOT and shifts act on individual binary digits of a number.', 'Flags, masks, fast multiply/divide by 2.'],
    ['Bitmask', 'An integer whose bits stand for on/off switches, e.g. which items of a set are chosen.', 'Permissions, subset enumeration, bitmask DP.'],
    ['XOR trick', 'x ^ x = 0 and x ^ 0 = x, so XOR-ing everything cancels out pairs.', 'Finding the single number that appears once.'],
    ['Two\'s complement', 'The way computers store negative integers: flip the bits and add one.', 'Understanding overflow and signed shifts.'],
  ],

  arrays: [
    ['Array', 'A fixed block of contiguous memory where every element is reached by index in O(1).', 'Random access by position.'],
    ['Dynamic array', 'An array that doubles its capacity when full, giving O(1) amortized appends (Python list, ArrayList, vector).', 'The default list in most languages.'],
    ['Cache locality', 'Neighbouring elements sit next to each other in memory, so scanning an array is very fast on real CPUs.', 'Why arrays often beat linked lists in practice.'],
  ],
  'linked-list': [
    ['Singly linked list', 'Nodes that each hold a value and a pointer to the next node.', 'O(1) insert/delete when you already have the node.'],
    ['Doubly linked list', 'Each node also points to the previous node, so you can walk and delete in both directions.', 'LRU caches, browser history, deques.'],
    ['Sentinel (dummy) node', 'A fake head node that removes special cases for empty lists and inserting at the front.', 'Cleaner linked-list code in interviews.'],
    ['Reverse a linked list', 'Walk the list once, flipping each next pointer to point backwards.', 'A classic building block for many list problems.'],
  ],
  stack: [
    ['Stack (LIFO)', 'Last in, first out: you only push to and pop from the top.', 'Undo, matching brackets, DFS, expression evaluation.'],
    ['Balanced brackets', 'Push each opener; every closer must match the opener on top of the stack.', 'Validating code, HTML, math expressions.'],
    ['Postfix evaluation', 'Push numbers; an operator pops two, applies itself and pushes the result.', 'Calculators and compilers.'],
  ],
  queue: [
    ['Queue (FIFO)', 'First in, first out: add at the back, remove from the front.', 'BFS, task scheduling, buffering.'],
    ['Deque', 'A double-ended queue that supports O(1) push and pop at both ends.', 'Sliding-window maximum, palindromes.'],
    ['Circular buffer', 'A fixed-size array whose head and tail wrap around, so a queue never needs shifting.', 'Audio buffers, logs, network packets.'],
  ],
  'mono-stack': [
    ['Monotonic stack', 'A stack kept in increasing or decreasing order; anything that breaks the order is popped.', 'Problems that ask for the "next greater" or "previous smaller" element.'],
    ['Next greater element', 'For each item, find the first item to its right that is larger. A monotonic stack does it in O(n).', 'Daily temperatures, stock span.'],
    ['Largest rectangle in histogram', 'For each bar, find how far it can extend left and right while staying the shortest bar.', 'Max rectangle problems, maximal square in a matrix.'],
  ],
  'mono-queue': [
    ['Monotonic queue', 'A deque kept in sorted order so its front is always the max (or min) of the current window.', 'Sliding-window max/min in O(n).'],
    ['Sliding window maximum', 'Report the largest value in every window of size k as it slides across an array.', 'Streaming analytics, DP optimisation.'],
  ],
  'hash-map': [
    ['Hash map', 'Stores key-value pairs; a hash function turns the key into an array index for average O(1) lookups.', 'Counting, caching, de-duplicating, "have I seen this?" checks.'],
    ['Hash function', 'Turns any key into a number deterministically, spreading keys evenly across buckets.', 'Hash maps, sharding, checksums.'],
    ['Collision', 'Two keys that land in the same bucket. Handled by chaining (a list per bucket) or open addressing (probe another slot).', 'Understanding why worst-case lookups are O(n).'],
    ['Load factor', 'Entries ÷ buckets. When it gets too high the table resizes and rehashes everything.', 'Tuning hash-map performance.'],
  ],
  heap: [
    ['Binary heap', 'A complete binary tree stored in an array where each parent is ≤ its children (min-heap) or ≥ (max-heap).', 'Getting the smallest or largest item fast.'],
    ['Priority queue', 'A queue where the highest-priority item always comes out first; usually built on a heap.', 'Dijkstra, task schedulers, merging sorted lists.'],
    ['Sift up / sift down', 'Swap a node with its parent (up) or smaller child (down) until the heap order is restored. O(log n).', 'How push and pop work.'],
    ['Top-k elements', 'Keep a heap of size k while scanning to find the k largest or smallest items in O(n log k).', 'Leaderboards, trending items.'],
  ],
  bst: [
    ['Binary search tree', 'A binary tree where everything left of a node is smaller and everything right is larger.', 'Sorted data with fast insert, delete and search.'],
    ['In-order traversal', 'Visit left subtree, node, right subtree: on a BST this yields values in sorted order.', 'Validating a BST, k-th smallest element.'],
    ['Balanced tree', 'A tree kept roughly even in height (AVL, red-black) so operations stay O(log n).', 'TreeMap, database indexes.'],
    ['Pre-order / post-order', 'Pre-order visits a node before its children (copying trees); post-order after them (deleting, computing sizes).', 'Serialising trees, bottom-up calculations.'],
  ],
  trie: [
    ['Trie (prefix tree)', 'A tree where each edge is a character, so words that share a prefix share a path.', 'Autocomplete, spell check, word games.'],
    ['Prefix search', 'Walk down the trie along the prefix; every word below that node starts with it.', 'Search-as-you-type suggestions.'],
  ],
  'graph-rep': [
    ['Graph', 'A set of nodes (vertices) connected by edges, which can be directed or undirected, weighted or not.', 'Maps, social networks, dependencies.'],
    ['Adjacency list', 'For each node, a list of its neighbours. Uses O(V + E) memory.', 'Most real graphs, which are sparse.'],
    ['Adjacency matrix', 'A V × V grid where cell [u][v] says whether there is an edge. O(1) edge checks, O(V²) memory.', 'Small or dense graphs.'],
  ],
  'union-find': [
    ['Union-Find (Disjoint Set)', 'Tracks which items belong to the same group, with near-O(1) "merge two groups" and "are these connected?".', 'Connected components, Kruskal\'s MST, cycle detection.'],
    ['Path compression', 'During find, point every visited node straight at the root so later finds are instant.', 'Making Union-Find almost constant time.'],
    ['Union by rank', 'Attach the shorter tree under the taller one so trees stay flat.', 'Used together with path compression.'],
  ],
  lru: [
    ['LRU cache', 'A fixed-size cache that evicts the least recently used item when full.', 'Browser caches, database buffers, CDNs.'],
    ['Hash map + doubly linked list', 'The map finds a node in O(1); the list keeps recency order so move-to-front and evict are O(1).', 'The standard LRU interview design.'],
  ],

  sorting: [
    ['Bubble sort', 'Repeatedly swap adjacent items that are out of order until none are. O(n²).', 'Teaching only.'],
    ['Insertion sort', 'Grow a sorted prefix by inserting each new item into its place. O(n²), but fast on nearly sorted data.', 'Small or almost-sorted arrays.'],
    ['Selection sort', 'Repeatedly pick the smallest remaining item and put it next. Always O(n²), few swaps.', 'When writes are expensive.'],
    ['Merge sort', 'Split in half, sort each half, then merge the two sorted halves. O(n log n), stable.', 'Linked lists, external sorting, stable sorts.'],
    ['Quick sort', 'Pick a pivot, put smaller items left and larger right, then recurse. O(n log n) on average, in place.', 'General-purpose in-memory sorting.'],
    ['Heap sort', 'Build a heap, then repeatedly pop the max to the end. O(n log n), in place, not stable.', 'Guaranteed O(n log n) with O(1) extra memory.'],
    ['Stable sort', 'Equal items keep their original relative order.', 'Sorting by several keys one after another.'],
  ],
  'binary-search': [
    ['Binary search', 'Halve a sorted search space each step by comparing with the middle element. O(log n).', 'Sorted arrays, "find the first position where…".'],
    ['Binary search on the answer', 'Binary-search over possible answers, using a yes/no check that is monotonic.', 'Minimum capacity, Koko eating bananas, split array.'],
    ['Lower / upper bound', 'The first index whose value is ≥ (lower) or > (upper) the target.', 'Counting occurrences, insertion points.'],
  ],
  'two-pointers': [
    ['Two pointers', 'Two indexes moving through the data, often from both ends towards the middle.', 'Pair sums in sorted arrays, reversing, partitioning.'],
    ['Fast & slow pointers', 'One pointer moves twice as fast as the other.', 'Finding the middle of a list, detecting cycles.'],
    ['Floyd\'s cycle detection', 'If a fast and a slow pointer ever meet, the list has a cycle; restarting one finds the cycle\'s start.', 'Linked-list cycles, the duplicate-number problem.'],
  ],
  'sliding-window': [
    ['Sliding window', 'A range [left, right] that grows on the right and shrinks on the left, so each element is handled once. O(n).', 'Best contiguous subarray or substring under a condition.'],
    ['Fixed-size window', 'The window always holds k items: add the new one and drop the oldest.', 'Moving averages, max sum of k items.'],
    ['Variable-size window', 'Expand until the window breaks a rule, then shrink from the left until it is valid again.', 'Longest substring without repeats, smallest subarray with sum ≥ S.'],
  ],
  'prefix-sum': [
    ['Prefix sum', 'P[i] = sum of the first i items, so the sum of any range is P[r+1] − P[l] in O(1).', 'Many range-sum queries on fixed data.'],
    ['Subarray sum equals K', 'Count earlier prefix sums equal to (current − K) with a hash map.', 'Counting subarrays with a target sum.'],
    ['2D prefix sum', 'The same idea on a grid, giving any rectangle\'s sum in O(1).', 'Image processing, matrix range queries.'],
    ['Difference array', 'Store changes at range edges, then prefix-sum once to apply many range updates.', 'Booking or range-increment problems.'],
  ],
  kadane: [
    ['Kadane\'s algorithm', 'Scan once, keeping the best sum of a subarray ending here: either extend the previous one or start fresh.', 'Maximum subarray sum in O(n).'],
    ['Maximum subarray', 'The contiguous slice of an array with the largest total.', 'Best profit period, signal processing.'],
  ],
  'bfs-dfs': [
    ['BFS (breadth-first search)', 'Explore a graph level by level using a queue: all neighbours first, then their neighbours.', 'Shortest path in an unweighted graph, nearest exit, levels of a tree.'],
    ['DFS (depth-first search)', 'Go as deep as possible along one path before backtracking, using recursion or a stack.', 'Exploring every path, cycle detection, connected components, topological sort.'],
    ['Visited set', 'Remembers which nodes you\'ve already seen so you never process one twice or loop forever.', 'Every graph traversal.'],
    ['Multi-source BFS', 'Start BFS from many nodes at once by putting them all in the queue first.', 'Rotting oranges, distance to nearest gate.'],
    ['Flood fill', 'DFS or BFS on a grid that spreads to connected cells of the same kind.', 'Paint bucket tool, counting islands.'],
  ],
  pathfinding: [
    ['A* search', 'Like Dijkstra but guided by a heuristic estimate of the distance left, so it heads towards the goal.', 'Games, maps, robot navigation.'],
    ['Heuristic', 'A quick guess of the remaining cost, e.g. Manhattan distance on a grid. It must never overestimate for A* to stay optimal.', 'Steering A* and greedy best-first search.'],
    ['Greedy best-first search', 'Always expand the node that looks closest to the goal. Fast, but the path may not be the shortest.', 'When speed matters more than optimality.'],
  ],
  dijkstra: [
    ['Dijkstra\'s algorithm', 'Finds shortest paths from one source in a graph with non-negative weights by always settling the closest unsettled node.', 'Road maps, network routing.'],
    ['Edge relaxation', 'If going through u gives a shorter route to v, update v\'s distance.', 'The core step of Dijkstra and Bellman-Ford.'],
    ['Bellman-Ford', 'Relaxes every edge V − 1 times; slower than Dijkstra but handles negative weights and detects negative cycles.', 'Graphs with negative edge weights.'],
  ],
  'topo-sort': [
    ['Topological sort', 'An ordering of a directed acyclic graph where every edge points forward, so each task comes after its prerequisites.', 'Build systems, course schedules, task pipelines.'],
    ['Kahn\'s algorithm', 'Repeatedly remove nodes with no incoming edges (in-degree 0). If nodes remain, there is a cycle.', 'BFS-style topological sort with cycle detection.'],
    ['DAG', 'A directed acyclic graph: edges have a direction and you can never loop back to where you started.', 'Dependencies, version histories, scheduling.'],
  ],
  mst: [
    ['Minimum spanning tree', 'The cheapest set of edges that connects every node with no cycles.', 'Laying cable or pipes, clustering.'],
    ['Kruskal\'s algorithm', 'Sort edges by weight and add each one unless it would form a cycle (checked with Union-Find).', 'Sparse graphs.'],
    ['Prim\'s algorithm', 'Grow one tree from a start node, always adding the cheapest edge that reaches a new node.', 'Dense graphs.'],
  ],
  greedy: [
    ['Greedy algorithm', 'Make the choice that looks best right now and never undo it. Fast, but only correct when the problem allows it.', 'Scheduling, interval problems, Huffman coding.'],
    ['Interval scheduling', 'To fit the most non-overlapping meetings, always pick the one that ends earliest.', 'Meeting rooms, activity selection.'],
    ['Exchange argument', 'A proof that swapping any optimal solution\'s choice for the greedy choice never makes it worse.', 'Convincing yourself a greedy approach is correct.'],
  ],
  backtracking: [
    ['Backtracking', 'Build a solution one choice at a time and undo the last choice as soon as it can\'t lead to a valid answer.', 'Puzzles and "generate all" problems.'],
    ['N-Queens', 'Place N queens on an N × N board so no two attack each other.', 'The classic backtracking example.'],
    ['Pruning', 'Stop exploring a branch early when it is already invalid or can\'t beat the best answer.', 'Making backtracking fast enough.'],
    ['Permutations & subsets', 'Generate every ordering, or every include/exclude combination, of a set of items.', 'Brute-force search, combinatorics.'],
  ],
  dp: [
    ['Dynamic programming', 'Solve a problem by combining answers to overlapping subproblems, computing each one only once.', 'Optimisation and counting problems with repeated subproblems.'],
    ['Memoization (top-down)', 'Write the plain recursion, then cache each result so repeated calls are instant.', 'The easiest way to turn recursion into DP.'],
    ['Tabulation (bottom-up)', 'Fill a table from the smallest subproblems up to the answer, with no recursion.', 'Avoiding deep recursion and saving memory.'],
    ['0/1 Knapsack', 'Choose items, each taken at most once, to maximise value without exceeding a weight limit.', 'Budget allocation, subset-sum style problems.'],
    ['Unbounded knapsack / coin change', 'Like knapsack, but each item can be used any number of times, e.g. fewest coins to make an amount.', 'Making change, rod cutting.'],
    ['Longest common subsequence (LCS)', 'The longest sequence of characters that appears in the same order in two strings, not necessarily next to each other.', 'diff tools, DNA comparison.'],
    ['Edit distance', 'The fewest inserts, deletes and replacements needed to turn one string into another.', 'Spell checkers, fuzzy search.'],
    ['State & transition', 'The state is what a subproblem needs to know; the transition is the formula building it from smaller states.', 'The two things to define before writing any DP.'],
  ],

  solid: [
    ['Single Responsibility', 'A class should have one reason to change.', 'Splitting a "god class" into focused pieces.'],
    ['Open/Closed', 'Open for extension, closed for modification: add new behaviour without editing working code.', 'Plug-ins, strategies, new payment types.'],
    ['Liskov Substitution', 'A subclass must work anywhere its parent is expected, without surprises.', 'Checking whether inheritance really fits.'],
    ['Interface Segregation', 'Prefer several small, specific interfaces over one large one.', 'Avoiding classes that stub out unused methods.'],
    ['Dependency Inversion', 'Depend on abstractions, not concrete classes; inject the details from outside.', 'Testable code, swapping databases or services.'],
  ],
  'clean-code': [
    ['DRY', 'Don\'t Repeat Yourself: each piece of knowledge should live in one place.', 'Removing copy-pasted logic.'],
    ['KISS', 'Keep It Simple: the simplest design that works is usually best.', 'Resisting over-engineering.'],
    ['YAGNI', 'You Aren\'t Gonna Need It: don\'t build features before they are needed.', 'Keeping scope small.'],
    ['Composition over inheritance', 'Build behaviour by combining small objects instead of deep class hierarchies.', 'Flexible designs that are easy to change.'],
  ],
  patterns: [
    ['Singleton', 'Guarantees a class has only one instance with a global access point.', 'Config, logging (use sparingly).'],
    ['Factory', 'A method or class that decides which concrete object to create.', 'Creating objects based on input or config.'],
    ['Strategy', 'Swap an algorithm at runtime by passing in an object that implements it.', 'Pricing rules, sorting strategies, payment methods.'],
    ['Observer', 'Subscribers are notified automatically when a subject changes.', 'Event systems, UI updates, pub/sub.'],
    ['Decorator', 'Wrap an object to add behaviour without changing its class.', 'Logging, caching, middleware.'],
    ['Adapter', 'Converts one interface into another that a client expects.', 'Integrating third-party or legacy code.'],
  ],

  cap: [
    ['CAP theorem', 'During a network partition, a distributed system must choose between consistency and availability.', 'Choosing a database for a distributed system.'],
    ['Consistency (C)', 'Every read sees the most recent write.', 'Banking, inventory counts.'],
    ['Availability (A)', 'Every request gets a response, even if it might be stale.', 'Social feeds, shopping carts.'],
    ['Partition tolerance (P)', 'The system keeps working when messages between nodes are lost.', 'A requirement for any real distributed system.'],
    ['PACELC', 'Extends CAP: if Partitioned choose A or C; Else choose Latency or Consistency.', 'Reasoning about the normal, non-failure case.'],
  ],
  acid: [
    ['ACID', 'Atomicity, Consistency, Isolation, Durability: the guarantees of a reliable database transaction.', 'Payments, orders, anything that must not half-happen.'],
    ['BASE', 'Basically Available, Soft state, Eventually consistent: the looser model many NoSQL systems use.', 'High-scale systems that can tolerate brief staleness.'],
    ['Isolation levels', 'How much concurrent transactions can see of each other: read uncommitted → serializable.', 'Trading safety for throughput.'],
    ['Eventual consistency', 'If writes stop, all replicas eventually agree on the same value.', 'DNS, caches, replicated NoSQL stores.'],
  ],
  laws: [
    ['Amdahl\'s law', 'The speed-up from parallelising is limited by the part that must stay sequential.', 'Deciding whether more cores will help.'],
    ['Little\'s law', 'Items in a system = arrival rate × average time each spends inside (L = λW).', 'Sizing queues, thread pools and servers.'],
    ['Conway\'s law', 'Systems end up mirroring the communication structure of the teams that build them.', 'Planning team and service boundaries.'],
    ['FLP impossibility', 'No algorithm can guarantee consensus in a fully asynchronous system if even one node may crash.', 'Why consensus protocols rely on timeouts.'],
  ],
  'load-balancing': [
    ['Load balancer', 'Spreads incoming requests across several servers so none is overloaded.', 'Scaling horizontally and surviving server failures.'],
    ['Round robin', 'Send each new request to the next server in turn.', 'Servers of equal capacity.'],
    ['Least connections', 'Send to the server currently handling the fewest requests.', 'Requests that vary a lot in duration.'],
    ['Health check', 'The balancer pings servers and stops sending traffic to ones that fail.', 'Automatic failover.'],
    ['L4 vs L7', 'Layer 4 balances by IP and port; layer 7 can route by URL, headers or cookies.', 'Path-based routing, sticky sessions.'],
  ],
  caching: [
    ['Cache', 'A fast store of recent or popular data so you don\'t recompute or refetch it.', 'Speeding up reads, reducing database load.'],
    ['Cache-aside', 'The app checks the cache, and on a miss loads from the database and fills the cache.', 'The most common caching pattern.'],
    ['Write-through / write-back', 'Write-through updates cache and DB together; write-back updates the cache and flushes to the DB later.', 'Choosing between safety and write speed.'],
    ['TTL & invalidation', 'Entries expire after a time-to-live, or are deleted when the source data changes.', 'Keeping cached data from going stale.'],
  ],
  'consistent-hashing': [
    ['Consistent hashing', 'Servers and keys are placed on a hash ring; each key goes to the next server clockwise, so adding a server moves few keys.', 'Distributed caches and databases.'],
    ['Virtual nodes', 'Each server appears at many points on the ring so load spreads more evenly.', 'Avoiding hot spots.'],
  ],
  sharding: [
    ['Replication', 'Keep copies of the same data on several machines.', 'High availability and more read capacity.'],
    ['Sharding', 'Split data across machines so each holds only part of it.', 'Data or write load too big for one machine.'],
    ['Leader-follower', 'One node accepts writes and copies them to read-only followers.', 'Read-heavy workloads.'],
    ['Shard key', 'The field that decides which shard a row lives on; a bad choice creates hot shards.', 'Designing a sharded schema.'],
  ],
  containers: [
    ['Container', 'A lightweight, isolated process bundled with everything it needs to run, sharing the host\'s OS kernel.', 'Running the same app identically everywhere.'],
    ['Docker image', 'A read-only, layered template a container starts from, built from a Dockerfile.', 'Packaging and shipping apps.'],
    ['Kubernetes', 'An orchestrator that schedules containers across machines, restarts failures and scales them.', 'Running many containers in production.'],
    ['Container vs VM', 'A VM runs a full guest OS on virtual hardware; a container shares the host kernel, so it starts faster and is smaller.', 'Choosing an isolation level.'],
  ],
  'what-happens-url': [
    ['DNS lookup', 'Turns a domain name like example.com into an IP address.', 'The first step of every web request.'],
    ['TCP handshake', 'SYN, SYN-ACK, ACK: three messages that open a reliable connection.', 'Understanding connection latency.'],
    ['TLS handshake', 'Client and server agree on keys so the rest of the traffic is encrypted (HTTPS).', 'Secure connections.'],
    ['CDN', 'A network of servers near users that caches static content.', 'Faster page loads worldwide.'],
  ],
  microservices: [
    ['Monolith', 'One deployable application containing all features.', 'Small teams and early-stage products.'],
    ['Microservices', 'Many small services, each owning one business capability and its own data, talking over the network.', 'Large teams that need to deploy independently.'],
    ['API gateway', 'A single entry point that routes requests to services and handles auth, rate limits and more.', 'Hiding internal services from clients.'],
    ['Circuit breaker', 'Stops calling a failing service for a while so failures don\'t cascade.', 'Resilient service-to-service calls.'],
  ],
  'message-queues': [
    ['Message queue', 'A buffer where producers drop messages and consumers process them later, at their own pace.', 'Decoupling services, smoothing traffic spikes.'],
    ['Pub/Sub', 'Publishers send to a topic and every subscriber gets a copy.', 'Fan-out events to many services.'],
    ['At-least-once delivery', 'Messages are retried until acknowledged, so a consumer may see duplicates and should be idempotent.', 'Reliable processing.'],
    ['Dead-letter queue', 'Where messages go after failing too many times, so they can be inspected.', 'Handling poison messages.'],
  ],
  'rate-limiting': [
    ['Rate limiting', 'Caps how many requests a client can make in a period of time.', 'Protecting APIs from abuse and overload.'],
    ['Token bucket', 'Tokens refill at a steady rate; each request spends one, and bursts are allowed up to the bucket size.', 'API limits that allow short bursts.'],
    ['Leaky bucket', 'Requests queue up and are processed at a constant rate.', 'Smoothing traffic to a steady flow.'],
    ['Sliding window counter', 'Counts requests in a rolling time window rather than fixed clock buckets.', 'Accurate per-minute limits.'],
  ],
  'bloom-filter': [
    ['Bloom filter', 'A compact bit array that says "definitely not present" or "probably present" using several hashes.', 'Skipping disk lookups for keys that don\'t exist.'],
    ['False positive', 'The filter says "maybe present" for an item that was never added. False negatives never happen.', 'Sizing the filter for an acceptable error rate.'],
  ],

  'sd-framework': [
    ['Requirements', 'Pin down functional needs (what it does) and non-functional ones (scale, latency, availability) first.', 'The first five minutes of any design interview.'],
    ['Back-of-envelope estimation', 'Rough maths on users, requests per second, and storage to size the system.', 'Deciding whether you need sharding, caching and so on.'],
    ['High-level design', 'Boxes and arrows: clients, services, databases, caches and queues and how requests flow between them.', 'Agreeing on the shape before going deep.'],
  ],
  'url-shortener': [
    ['Short code generation', 'Make a short unique ID per URL, e.g. base-62 encode a counter or hash the URL.', 'TinyURL and bit.ly-style services.'],
    ['Base62 encoding', 'Write a number using 0-9, a-z and A-Z so IDs are short and URL-safe.', 'Compact IDs.'],
    ['301 vs 302 redirect', '301 is permanent and cached by browsers; 302 is temporary, so every click reaches you (good for analytics).', 'Choosing redirect behaviour.'],
  ],
  'notification-service': [
    ['Fan-out', 'Turn one event into many deliveries, one for each recipient and channel.', 'Notifications, feeds.'],
    ['Channel workers', 'Separate workers for email, SMS and push so a slow provider doesn\'t block the others.', 'Isolating failures.'],
    ['Idempotency key', 'A unique ID per message so retries never send the same notification twice.', 'Safe retries.'],
  ],
  'chat-system': [
    ['WebSocket', 'A long-lived two-way connection so the server can push messages instantly.', 'Chat, live updates, multiplayer games.'],
    ['Presence', 'Tracking who is online, usually with heartbeats.', 'Green "online" dots.'],
    ['Message ordering', 'Per-conversation sequence numbers so messages show in the right order.', 'Consistent chat history.'],
  ],
  'news-feed': [
    ['Fan-out on write (push)', 'When someone posts, write it into every follower\'s feed right away. Reads are fast.', 'Most users with modest follower counts.'],
    ['Fan-out on read (pull)', 'Build the feed when the user opens it by pulling recent posts from everyone they follow.', 'Celebrities with millions of followers.'],
    ['Ranking', 'Score posts by recency, engagement and affinity instead of showing them purely by time.', 'Personalised feeds.'],
  ],
};

export const TERMS = Object.entries(GLOSSARY).flatMap(([topic, list]) => list.map(([term, desc, when]) => ({ term, desc, when, topic })));
export const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
