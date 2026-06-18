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
  const { page = 1, limit = 10, type, signal } = params;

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

  logInfo(
    "api",
    `Notifications fetched successfully: ${notifications.length} item(s), page ${page}`,
  );

  return { notifications, total, page, limit };
}

/**
 * Fetch a larger window of notifications for client-side priority ranking.
 * The priority inbox needs a broad sample, not just the current page.
 */
export async function fetchNotificationsForRanking(
  sampleSize = 200,
  signal?: AbortSignal,
): Promise<Notification[]> {
  const { notifications } = await fetchNotifications({
    page: 1,
    limit: sampleSize,
    signal,
  });
  return notifications;
}
