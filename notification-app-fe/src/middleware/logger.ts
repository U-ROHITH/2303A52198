import {
  FRONTEND_PACKAGES,
  LEVELS,
  SHARED_PACKAGES,
  STACKS,
  type Level,
  type LogPayload,
  type LogResult,
  type PackageName,
  type Stack,
} from "./types";
import { getLoggerConfig } from "./config";

/**
 * Reusable logging middleware.
 *
 * `Log(stack, level, packageName, message)` validates its arguments at the
 * boundary, then POSTs a structured record to the evaluation logging service
 * using Bearer authentication.
 *
 * Design constraints honoured here:
 *  - Never uses console.* (prohibited by the assessment).
 *  - Never throws: a logging failure must not break the calling feature, so all
 *    errors are captured and surfaced via the returned LogResult.
 *  - Fire-and-forget friendly: returns a Promise the caller may ignore.
 */

const VALID_STACKS = new Set<string>(STACKS);
const VALID_LEVELS = new Set<string>(LEVELS);
const VALID_PACKAGES = new Set<string>([
  ...FRONTEND_PACKAGES,
  ...SHARED_PACKAGES,
]);

/** Last error encountered while logging, for diagnostics without console use. */
let lastLogError: string | undefined;

export function getLastLogError(): string | undefined {
  return lastLogError;
}

function validate(
  stack: string,
  level: string,
  packageName: string,
  message: string,
): string | null {
  if (!VALID_STACKS.has(stack)) {
    return `invalid stack "${stack}"`;
  }
  if (!VALID_LEVELS.has(level)) {
    return `invalid level "${level}"`;
  }
  if (!VALID_PACKAGES.has(packageName)) {
    return `invalid package "${packageName}"`;
  }
  if (typeof message !== "string" || message.trim().length === 0) {
    return "message must be a non-empty string";
  }
  return null;
}

/**
 * Send a structured log entry to the evaluation logging service.
 *
 * @returns A LogResult describing success/failure. Resolves (never rejects).
 */
export async function Log(
  stack: Stack,
  level: Level,
  packageName: PackageName,
  message: string,
): Promise<LogResult> {
  const validationError = validate(stack, level, packageName, message);
  if (validationError) {
    lastLogError = validationError;
    return { ok: false, error: validationError };
  }

  const config = getLoggerConfig();

  // Allow the host to disable transport (e.g. during automated tests) while
  // still exercising validation above.
  if (!config.enabled) {
    return { ok: true };
  }

  if (!config.token) {
    lastLogError = "missing Bearer token";
    return { ok: false, error: lastLogError };
  }

  const payload: LogPayload = {
    stack,
    level,
    package: packageName,
    message,
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.timeoutMs);

  try {
    const response = await fetch(config.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${config.token}`,
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) {
      lastLogError = `log request failed with status ${response.status}`;
      return { ok: false, error: lastLogError };
    }

    const data = (await response.json().catch(() => ({}))) as {
      logID?: string;
      logId?: string;
    };
    return { ok: true, logID: data.logID ?? data.logId };
  } catch (err) {
    lastLogError =
      err instanceof Error ? err.message : "unknown logging transport error";
    return { ok: false, error: lastLogError };
  } finally {
    clearTimeout(timer);
  }
}
