/**
 * Domain types for notifications.
 *
 * The API returns records with PascalCase keys (ID, Type, Message, Timestamp).
 * We keep an `ApiNotification` mirror of the wire format and a normalized
 * `Notification` used everywhere inside the app.
 */

export const NOTIFICATION_TYPES = ["Placement", "Result", "Event"] as const;
export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

/** Raw shape as returned by GET /notifications. */
export interface ApiNotification {
  ID: string;
  Type: string;
  Message: string;
  Timestamp: string;
}

/** Normalized notification used throughout the UI and algorithms. */
export interface Notification {
  id: string;
  type: NotificationType;
  message: string;
  /** Original timestamp string from the API. */
  timestamp: string;
  /** Epoch milliseconds parsed from `timestamp` (NaN-safe; 0 if unparsable). */
  timestampMs: number;
}

/** A notification annotated with its computed priority score. */
export interface RankedNotification extends Notification {
  score: number;
}

/** Filter selection for the type filter control. */
export type NotificationTypeFilter = NotificationType | "All";

/** Result of a paginated fetch. */
export interface NotificationPage {
  notifications: Notification[];
  /** Total items reported by the API (falls back to page length). */
  total: number;
  page: number;
  limit: number;
  /**
   * The API returns no total count, so we infer "more pages exist" from a full
   * page: a page that returns exactly `limit` items likely has a successor.
   */
  hasNextPage: boolean;
}
