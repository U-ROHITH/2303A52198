/**
 * Hook for the paginated, optionally-filtered "All notifications" list.
 *
 * Owns fetch lifecycle (loading/error/data), cancels stale requests, and logs
 * fetch start/success/failure plus pagination and filter changes.
 */
import { useCallback, useEffect, useState } from "react";
import { ApiError } from "../api/client";
import { fetchNotifications } from "../services/notificationService";
import type {
  Notification,
  NotificationType,
  NotificationTypeFilter,
} from "../types/notification";
import { logError, logInfo } from "../middleware";

export interface UseNotificationsResult {
  notifications: Notification[];
  total: number;
  totalPages: number;
  page: number;
  limit: number;
  filter: NotificationTypeFilter;
  loading: boolean;
  error: string | null;
  setPage: (page: number) => void;
  setFilter: (filter: NotificationTypeFilter) => void;
  reload: () => void;
}

export function useNotifications(limit = 10): UseNotificationsResult {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [total, setTotal] = useState(0);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [page, setPageState] = useState(1);
  const [filter, setFilterState] = useState<NotificationTypeFilter>("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const type: NotificationType | undefined =
      filter === "All" ? undefined : filter;

    setLoading(true);
    setError(null);
    logInfo(
      "hook",
      `Notification fetch start (page ${page}, filter ${filter})`,
    );

    fetchNotifications({ page, limit, type, signal: controller.signal })
      .then((result) => {
        if (controller.signal.aborted) return;
        setNotifications(result.notifications);
        setTotal(result.total);
        setHasNextPage(result.hasNextPage);
        logInfo(
          "hook",
          `Notification fetch success: ${result.notifications.length} item(s)`,
        );
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const message =
          err instanceof ApiError ? err.message : "Failed to load notifications";
        setError(message);
        setNotifications([]);
        setHasNextPage(false);
        logError("hook", `Notification fetch failure: ${message}`);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [page, limit, filter, reloadToken]);

  const setPage = useCallback(
    (next: number) => {
      logInfo("hook", `Pagination change: page ${next}`);
      setPageState(next);
    },
    [],
  );

  const setFilter = useCallback((next: NotificationTypeFilter) => {
    logInfo("hook", `Filter change: ${next}`);
    setFilterState(next);
    setPageState(1); // reset to first page on filter change
  }, []);

  const reload = useCallback(() => {
    logInfo("hook", "Manual reload requested");
    setReloadToken((token) => token + 1);
  }, []);

  // The API returns no total, so derive a page count that always lets the user
  // advance while a full page suggests more data, and caps at the last page.
  const totalPages = hasNextPage ? page + 1 : page;

  return {
    notifications,
    total,
    totalPages,
    page,
    limit,
    filter,
    loading,
    error,
    setPage,
    setFilter,
    reload,
  };
}
