/**
 * Shared type definitions for the logging middleware.
 *
 * These mirror the constraints documented by the evaluation logging service.
 * Keeping them as const tuples lets us derive both the union types (for
 * compile-time safety) and the runtime allow-lists (for boundary validation)
 * from a single source of truth.
 */

export const STACKS = ["backend", "frontend"] as const;
export type Stack = (typeof STACKS)[number];

export const LEVELS = ["debug", "info", "warn", "error", "fatal"] as const;
export type Level = (typeof LEVELS)[number];

/** Packages that are only valid on the frontend stack. */
export const FRONTEND_PACKAGES = [
  "api",
  "component",
  "hook",
  "page",
  "state",
  "style",
] as const;
export type FrontendPackage = (typeof FRONTEND_PACKAGES)[number];

/** Packages that are valid on either stack. */
export const SHARED_PACKAGES = [
  "auth",
  "config",
  "middleware",
  "utils",
] as const;
export type SharedPackage = (typeof SHARED_PACKAGES)[number];

export type FrontendOrShared = FrontendPackage | SharedPackage;
export type PackageName = FrontendOrShared;

/** Shape accepted by POST /logs. */
export interface LogPayload {
  stack: Stack;
  level: Level;
  package: PackageName;
  message: string;
}

/** Result returned by Log(); never throws so callers can stay fire-and-forget. */
export interface LogResult {
  ok: boolean;
  /** Server-issued log id, when the request succeeds. */
  logID?: string;
  /** Human-readable reason when ok === false. */
  error?: string;
}

export interface LoggerConfig {
  /** Base URL of the evaluation logging service. */
  endpoint: string;
  /** Bearer access token issued by the evaluation auth service. */
  token?: string;
  /** When false, Log() validates and resolves without performing a request. */
  enabled: boolean;
  /** Per-request timeout in milliseconds. */
  timeoutMs: number;
}
