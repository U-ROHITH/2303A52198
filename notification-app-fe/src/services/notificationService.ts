/**
 * Notification service — API abstraction layer.
 *
 * Wraps the HTTP client, normalizes the wire format to the app's `Notification`
 * type, and is the single place feature code calls for notification data.
 */
import { getJson } from "../api/client";
import {
  NOTIFICATION_TYPES,
  type ApiNotification,
  type Notification,
  type NotificationPage,
  type NotificationType,
} from "../types/notification";
import { parseTimestamp } from "../utils/datetime";
import { logInfo, logWarn } from "../middleware";

/** The API may wrap the array or return it bare; handle both defensively. */
interface NotificationsResponse {
  notifications?: ApiNotification[];
  data?: ApiNotification[];
  total?: number;
}

const VALID_TYPES = new Set<string>(NOTIFICATION_TYPES);

function coerceType(raw: string): NotificationType {
  return VALID_TYPES.has(raw) ? (raw as NotificationType) : "Event";
}

/** Convert a raw API record into a normalized, validated Notification. */
export function normalize(raw: ApiNotification): Notification {
  const timestamp = raw.Timestamp ?? "";
  return {
    id: String(raw.ID ?? crypto.randomUUID()),
    type: coerceType(raw.Type),
    message: raw.Message ?? "",
    timestamp,
    timestampMs: parseTimestamp(timestamp),
  };
}

function extractList(payload: NotificationsResponse | ApiNotification[]) {
  if (Array.isArray(payload)) return payload;
  return payload.notifications ?? payload.data ?? [];
}

/** The API constrains limit to [MIN_LIMIT, MAX_LIMIT]. */
export const MIN_LIMIT = 5;
export const MAX_LIMIT = 10;

function clampLimit(limit: number): number {
  return Math.min(MAX_LIMIT, Math.max(MIN_LIMIT, Math.trunc(limit)));
}

export interface FetchParams {
  page?: number;
  limit?: number;
  type?: NotificationType;
  signal?: AbortSignal;
}

/**
 * Fetch a page of notifications, optionally filtered by type.
 * Mirrors: GET /notifications?limit=&page=&notification_type=
 */
export async function fetchNotifications(
  params: FetchParams = {},
): Promise<NotificationPage> {
  const { page = 1, type, signal } = params;
  const limit = clampLimit(params.limit ?? MAX_LIMIT);

  const payload = await getJson<NotificationsResponse | ApiNotification[]>(
    "/notifications",
    {
      query: {
        limit,
        page,
        notification_type: type,
      },
      signal,
    },
  );

  const rawList = extractList(payload);
  if (!Array.isArray(rawList)) {
    logWarn("api", "Notifications response was not an array; defaulting to []");
  }

  const notifications = (Array.isArray(rawList) ? rawList : []).map(normalize);
  const total = Array.isArray(payload)
    ? notifications.length
    : (payload.total ?? notifications.length);
  // No total is returned by the API; a full page implies another may follow.
  const hasNextPage = notifications.length === limit;

  logInfo(
    "api",
    `Notifications fetched successfully: ${notifications.length} item(s), page ${page}`,
  );

  return { notifications, total, page, limit, hasNextPage };
}

/**
 * Build a broad sample for client-side priority ranking.
 *
 * The API caps `limit` at 10 and returns no total, so we page through (up to
 * `maxPages`) and aggregate, de-duplicating by id and stopping early once a
 * short page signals the end of the feed.
 */
export async function fetchNotificationsForRanking(
  maxPages = 10,
  signal?: AbortSignal,
): Promise<Notification[]> {
  const byId = new Map<string, Notification>();

  for (let page = 1; page <= maxPages; page += 1) {
    const { notifications, hasNextPage } = await fetchNotifications({
      page,
      limit: MAX_LIMIT,
      signal,
    });

    for (const notification of notifications) {
      byId.set(notification.id, notification);
    }

    if (!hasNextPage) break;
  }

  logInfo(
    "api",
    `Priority sample aggregated: ${byId.size} unique notification(s)`,
  );
  return [...byId.values()];
}
