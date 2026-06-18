import type { LoggerConfig } from "./types";

/**
 * Default configuration for the logging middleware.
 *
 * The endpoint is fixed by the evaluation service. The Bearer token is supplied
 * at runtime (never hardcoded) via `configureLogger` or an environment variable
 * resolved by the host application. See README for wiring details.
 */
export const DEFAULT_ENDPOINT =
  "http://4.224.186.213/evaluation-service/logs";

export const DEFAULT_TIMEOUT_MS = 5000;

let activeConfig: LoggerConfig = {
  endpoint: DEFAULT_ENDPOINT,
  token: undefined,
  enabled: true,
  timeoutMs: DEFAULT_TIMEOUT_MS,
};

/**
 * Override logger configuration. Partial updates are merged into the current
 * config so a host can, for example, set only the token after authentication.
 */
export function configureLogger(overrides: Partial<LoggerConfig>): LoggerConfig {
  activeConfig = { ...activeConfig, ...overrides };
  return activeConfig;
}

export function getLoggerConfig(): LoggerConfig {
  return activeConfig;
}
