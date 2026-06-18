import type { LoggerConfig } from "./types";
import { env } from "../config/env";

/**
 * Logger configuration for the frontend app.
 *
 * Defaults are sourced from validated environment config (`config/env`). The
 * Bearer token is injected at runtime — never hardcoded.
 */
export const DEFAULT_TIMEOUT_MS = 5000;

let activeConfig: LoggerConfig = {
  endpoint: env.logEndpoint,
  token: env.accessToken || undefined,
  enabled: true,
  timeoutMs: DEFAULT_TIMEOUT_MS,
};

export function configureLogger(overrides: Partial<LoggerConfig>): LoggerConfig {
  activeConfig = { ...activeConfig, ...overrides };
  return activeConfig;
}

export function getLoggerConfig(): LoggerConfig {
  return activeConfig;
}
