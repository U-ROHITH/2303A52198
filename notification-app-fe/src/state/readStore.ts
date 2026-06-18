/**
 * Read/unread state for notifications.
 *
 * The API does not persist a per-user read flag, so we track it client-side in
 * an external store (persisted to localStorage) and expose it via
 * `useSyncExternalStore`. Centralising it here keeps components pure and makes
 * read-state changes observable + loggable.
 */
import { useSyncExternalStore } from "react";
import { logInfo } from "../middleware";

const STORAGE_KEY = "notif:read-ids";

type Listener = () => void;

function loadInitial(): Set<string> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const ids = JSON.parse(raw) as unknown;
    return Array.isArray(ids) ? new Set(ids.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

let readIds: Set<string> = loadInitial();
const listeners = new Set<Listener>();
/** Stable snapshot reference; only changes when the set actually changes. */
let snapshot: ReadonlySet<string> = readIds;

function persist(): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...readIds]));
  } catch {
    // Storage may be unavailable (private mode); read-state stays in-memory.
  }
}

function emit(): void {
  snapshot = new Set(readIds);
  for (const listener of listeners) listener();
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): ReadonlySet<string> {
  return snapshot;
}

export function markAsRead(id: string): void {
  if (readIds.has(id)) return;
  readIds = new Set(readIds).add(id);
  persist();
  logInfo("state", `Notification marked read: ${id}`);
  emit();
}

export function markAllAsRead(ids: readonly string[]): void {
  const next = new Set(readIds);
  let changed = false;
  for (const id of ids) {
    if (!next.has(id)) {
      next.add(id);
      changed = true;
    }
  }
  if (!changed) return;
  readIds = next;
  persist();
  logInfo("state", `Marked ${ids.length} notification(s) read (bulk)`);
  emit();
}

/** React hook returning the current set of read notification ids. */
export function useReadIds(): ReadonlySet<string> {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
