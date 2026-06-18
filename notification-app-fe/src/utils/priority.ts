/**
 * Stage 1 — Priority Inbox algorithm.
 *
 * Goal: select the Top-N most important notifications given (a) a type weight
 * and (b) recency, with a strict priority order: Placement > Result > Event.
 *
 * Scoring model (tiered):
 *   score = TYPE_WEIGHT[type] + recencyScore
 *
 * TYPE_WEIGHT tiers are spaced wider than the maximum possible recencyScore
 * (RECENCY_WEIGHT). This guarantees the required ordering — even the freshest
 * Event can never outrank a stale Placement — while recency strictly breaks
 * ties *within* a type. See Notification_System_Design.md for the rationale and
 * complexity analysis.
 *
 * Recency uses exponential decay with a configurable half-life, so importance
 * fades smoothly rather than via arbitrary cut-offs.
 *
 * Top-N is maintained with a size-bounded Min-Heap: O(n log N), single pass,
 * no full re-sort. This also models continuously arriving notifications.
 */
import type {
  Notification,
  NotificationType,
  RankedNotification,
} from "../types/notification";
import { MinHeap } from "./minHeap";
import { logDebug, logInfo } from "../middleware";

/** Base weight per type. Gaps (200) exceed RECENCY_WEIGHT (100) → strict order. */
export const TYPE_WEIGHT: Record<NotificationType, number> = {
  Placement: 600,
  Result: 400,
  Event: 200,
};

/** Maximum contribution of recency to a score. */
export const RECENCY_WEIGHT = 100;

/** Half-life of recency decay, in hours. After this long, recency halves. */
export const RECENCY_HALF_LIFE_HOURS = 24;

const HOUR_MS = 60 * 60 * 1000;

/**
 * Recency score in [0, RECENCY_WEIGHT]. Newest items approach RECENCY_WEIGHT;
 * older items decay exponentially. Future timestamps are treated as "now".
 */
export function recencyScore(timestampMs: number, now = Date.now()): number {
  if (!timestampMs) return 0;
  const ageHours = Math.max(0, (now - timestampMs) / HOUR_MS);
  const decay = Math.pow(0.5, ageHours / RECENCY_HALF_LIFE_HOURS);
  return RECENCY_WEIGHT * decay;
}

/** Compute the composite priority score for a single notification. */
export function scoreNotification(
  notification: Notification,
  now = Date.now(),
): number {
  const typeWeight = TYPE_WEIGHT[notification.type] ?? 0;
  return typeWeight + recencyScore(notification.timestampMs, now);
}

/**
 * Order ranked notifications for display: highest score first, with the more
 * recent item winning exact ties (deterministic output).
 */
function byDisplayOrder(a: RankedNotification, b: RankedNotification): number {
  if (b.score !== a.score) return b.score - a.score;
  return b.timestampMs - a.timestampMs;
}

/**
 * Return the Top-N notifications by priority score.
 *
 * Implementation: maintain a Min-Heap bounded to N. For each notification, push
 * if the heap is not yet full; otherwise replace the root only when the new
 * score beats the current minimum. Finally drain and sort the (≤ N) survivors.
 *
 * Complexity: O(n log N) time, O(N) space — independent of how large the full
 * notification set grows, which is what makes it suitable for a continuous feed.
 */
export function getTopNotifications(
  notifications: readonly Notification[],
  limit = 10,
  now = Date.now(),
): RankedNotification[] {
  logDebug(
    "utils",
    `Priority ranking started: ${notifications.length} notifications, top ${limit}`,
  );

  if (limit <= 0 || notifications.length === 0) {
    logInfo("utils", "Priority ranking produced 0 results (empty input)");
    return [];
  }

  // Min-Heap keyed by score (smallest score at root for O(log N) eviction).
  const heap = new MinHeap<RankedNotification>((a, b) => {
    if (a.score !== b.score) return a.score - b.score;
    // Tie-break so the *older* item is evicted first (kept at root).
    return a.timestampMs - b.timestampMs;
  });

  for (const notification of notifications) {
    const ranked: RankedNotification = {
      ...notification,
      score: scoreNotification(notification, now),
    };

    if (heap.size < limit) {
      heap.push(ranked);
      continue;
    }

    const min = heap.peek();
    if (min && ranked.score > min.score) {
      heap.pop();
      heap.push(ranked);
    }
  }

  const top = heap.toArray().sort(byDisplayOrder);
  logInfo(
    "utils",
    `Priority ranking complete: selected ${top.length} of ${notifications.length}`,
  );
  return top;
}
