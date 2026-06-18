/**
 * Hook for the Priority Inbox section.
 *
 * Fetches a broad sample of notifications and runs the Stage-1 ranking algorithm
 * to surface the Top-N. Recomputes only when the sample or limit changes.
 */
import { useEffect, useMemo, useState } from "react";
import { ApiError } from "../api/client";
import { fetchNotificationsForRanking } from "../services/notificationService";
import { getTopNotifications } from "../utils/priority";
import type { Notification, RankedNotification } from "../types/notification";
import { logError, logInfo } from "../middleware";

export interface UsePriorityNotificationsResult {
  priority: RankedNotification[];
  loading: boolean;
  error: string | null;
}

export function usePriorityNotifications(
  topN = 10,
  sampleSize = 200,
): UsePriorityNotificationsResult {
  const [sample, setSample] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    logInfo("hook", "Priority fetch start");

    fetchNotificationsForRanking(sampleSize, controller.signal)
      .then((items) => {
        if (controller.signal.aborted) return;
        setSample(items);
        logInfo("hook", `Priority sample loaded: ${items.length} item(s)`);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const message =
          err instanceof ApiError
            ? err.message
            : "Failed to load priority notifications";
        setError(message);
        setSample([]);
        logError("hook", `Priority fetch failure: ${message}`);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [sampleSize]);

  // Ranking is pure + memoized; recomputed only when inputs change.
  const priority = useMemo(
    () => getTopNotifications(sample, topN),
    [sample, topN],
  );

  return { priority, loading, error };
}
