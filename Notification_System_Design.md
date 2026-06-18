# Notification System Design — Priority Inbox

This document describes the Stage-1 **Priority Inbox** algorithm: how
notifications are scored, how the Top-10 are selected, and why a Min-Heap /
priority queue is the right data structure — especially for a continuously
arriving feed.

Reference implementation:
- Scoring + Top-N: [`notification-app-fe/src/utils/priority.ts`](notification-app-fe/src/utils/priority.ts)
- Min-Heap: [`notification-app-fe/src/utils/minHeap.ts`](notification-app-fe/src/utils/minHeap.ts)

---

## 1. Ranking strategy

Each notification is reduced to a single comparable **score** built from two
signals:

```
score(n) = TYPE_WEIGHT[n.type] + recencyScore(n.timestamp)
```

The design is **tiered**, not blended. The type weights are spaced so that the
gap between adjacent types (200) is strictly larger than the maximum possible
recency contribution (100). Consequences:

- The required ordering **Placement > Result > Event** always holds — the
  freshest possible `Event` (recency ≈ 100, score ≈ 300) can never overtake the
  stalest `Placement` (recency → 0, score → 600).
- **Recency is a tie-breaker _within_ a type.** Among two Placements, the more
  recent one ranks higher; the same applies within Results and within Events.

This is a deliberate product decision: an interview call (Placement) should
outrank a club meetup (Event) even if the meetup notification is newer. Recency
keeps the list fresh inside each tier without violating business priority.

### Type weight assignment

| Type      | Weight | Rationale                                   |
| --------- | ------ | ------------------------------------------- |
| Placement | 600    | Highest business impact (jobs, interviews). |
| Result    | 400    | Time-sensitive academic outcomes.           |
| Event     | 200    | Informational; lowest urgency.              |

Spacing rule: `min gap between tiers (200) > RECENCY_WEIGHT (100)` guarantees
strict tier ordering. Weights live in one constant (`TYPE_WEIGHT`) and are
trivial to retune.

### Recency calculation

Recency uses **exponential decay** with a configurable half-life rather than
hard age buckets, so importance fades smoothly:

```
ageHours     = max(0, (now - timestampMs) / 3_600_000)
recencyScore = RECENCY_WEIGHT * 0.5 ^ (ageHours / RECENCY_HALF_LIFE_HOURS)
```

- `RECENCY_WEIGHT = 100` — the maximum recency contribution (brand-new item).
- `RECENCY_HALF_LIFE_HOURS = 24` — recency halves every 24h (100 → 50 → 25 …).
- Future timestamps are clamped to "now" (`ageHours ≥ 0`).
- Unparsable timestamps score `0` recency, never crash.

Timestamps arrive as `"YYYY-MM-DD HH:mm:ss"`; they are normalized to ISO
(`parseTimestamp`) before `Date.parse`, with a NaN-safe fallback.

---

## 2. Selecting the Top-10 with a Min-Heap

Sorting the entire list (`O(n log n)`) just to read off the first 10 wastes work
when `n` is large or growing. Instead we keep a **Min-Heap bounded to K = 10**:

```
heap = MinHeap ordered by score ascending   // smallest score at the root
for each notification:
    ranked = { ...notification, score: score(notification) }
    if heap.size < K:
        heap.push(ranked)
    else if ranked.score > heap.peek().score:   // beats the current worst
        heap.pop()                               // evict smallest, O(log K)
        heap.push(ranked)                        // insert,          O(log K)
return heap.toArray().sort(byDisplayOrder)       // ≤ K items, O(K log K)
```

The heap always holds the **K best scores seen so far**. Its root is the
_weakest_ of the current winners, so a newcomer only needs one comparison
against `peek()` to decide whether it belongs.

### Why a Min-Heap / priority queue is suitable

- **Top-K, not full order.** We only need the 10 best, not a total ordering of
  everything. A heap gives `O(1)` access to the current threshold (`peek`) and
  `O(log K)` eviction/insertion — far cheaper than maintaining a fully sorted
  list.
- **Bounded memory.** The heap never exceeds `K = 10` entries regardless of how
  many notifications stream in. Memory is `O(K)`, independent of `n`.
- **Streaming-friendly.** It processes notifications one at a time and never
  needs the whole dataset in memory at once — exactly the access pattern of a
  continuously arriving feed.
- **Cheap threshold test.** Because the smallest qualifying score sits at the
  root, the "should I keep this?" check is a single `O(1)` comparison; most
  arrivals are rejected without any heap mutation.

### Maintaining Top-10 without re-sorting everything

For a live feed, when a new notification arrives we **do not** re-rank the world:

1. Compute its score — `O(1)`.
2. Compare against `heap.peek()` (the current 10th-best) — `O(1)`.
3. If it loses, drop it — no mutation.
4. If it wins, `pop()` the weakest and `push()` the newcomer — `O(log K)`.

So each arrival costs `O(log K) = O(log 10)` ≈ constant work, and the Top-10 set
stays correct incrementally. Only the final, already-tiny `K`-element result is
sorted (`O(K log K)`) for display order. A periodic full recompute is never
required.

> Note: because recency decays with wall-clock time, scores drift as time
> passes. For absolute correctness over long idle periods the sample is
> re-scored on (re)fetch; between refreshes the relative ordering within the
> short window is stable, which is what the UI needs.

---

## 3. Complexity analysis

Let `n` = number of notifications considered, `K` = 10.

| Operation                         | Time         | Space  |
| --------------------------------- | ------------ | ------ |
| Score one notification            | `O(1)`       | `O(1)` |
| Build Top-K over a batch of `n`   | `O(n log K)` | `O(K)` |
| Insert one streamed notification  | `O(log K)`   | `O(1)` |
| `peek()` current threshold        | `O(1)`       | `O(1)` |
| Final sort of the K winners       | `O(K log K)` | `O(K)` |

Since `K = 10` is a small constant, `O(n log K)` is effectively **`O(n)`** with a
tiny constant factor — strictly better than the `O(n log n)` of a full sort, and
with `O(K)` instead of `O(n)` working memory.

---

## 4. Handling continuously arriving notifications

The same heap is the streaming engine:

- **Per-event cost is ~constant** (`O(log 10)`), so throughput scales linearly
  with arrival rate.
- **Memory is fixed** at `K` entries — safe for an unbounded stream.
- **No global re-sort** is ever triggered by a new arrival.
- A real-time source (WebSocket / SSE / polling) would push each event through
  `tryOffer(notification)` → score → `peek` compare → maybe `pop`+`push`. The
  current implementation batches a fetched window through exactly this loop in
  `getTopNotifications`; swapping the source for a live stream requires no change
  to the ranking logic.

---

## 5. Observability

Every ranking pass emits structured logs through the logging middleware
(`debug` on start, `info` on completion with counts) using the `utils` package,
so priority-calculation events are traceable without any `console.*` usage.
