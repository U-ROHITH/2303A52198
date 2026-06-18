/**
 * App-facing entry point for the vendored logging middleware.
 *
 * Re-exports the canonical `Log` plus thin, strongly-typed convenience helpers
 * so feature code can write `logInfo("api", "...")` without repeating the stack
 * argument (always "frontend" here).
 */
import { Log } from "./logger";
import type { Level, PackageName } from "./types";

export { Log, getLastLogError } from "./logger";
export { configureLogger, getLoggerConfig } from "./config";
export type {
  Stack,
  Level,
  PackageName,
  FrontendPackage,
  SharedPackage,
  LogResult,
} from "./types";

/** Convenience wrapper: always logs on the "frontend" stack. */
function frontendLog(level: Level, pkg: PackageName, message: string) {
  // Fire-and-forget: Log never throws and resolves a LogResult.
  void Log("frontend", level, pkg, message);
}

export const logDebug = (pkg: PackageName, message: string) =>
  frontendLog("debug", pkg, message);
export const logInfo = (pkg: PackageName, message: string) =>
  frontendLog("info", pkg, message);
export const logWarn = (pkg: PackageName, message: string) =>
  frontendLog("warn", pkg, message);
export const logError = (pkg: PackageName, message: string) =>
  frontendLog("error", pkg, message);
export const logFatal = (pkg: PackageName, message: string) =>
  frontendLog("fatal", pkg, message);
