/**
 * Public surface of the reusable logging middleware.
 *
 * Usage:
 *   import { Log, configureLogger } from "logging-middleware";
 *   configureLogger({ token: accessToken });
 *   Log("frontend", "info", "api", "Notifications fetched successfully");
 */
export { Log, getLastLogError } from "./logger";
export { configureLogger, getLoggerConfig, DEFAULT_ENDPOINT } from "./config";
export type {
  Stack,
  Level,
  PackageName,
  FrontendPackage,
  SharedPackage,
  LogPayload,
  LogResult,
  LoggerConfig,
} from "./types";
export {
  STACKS,
  LEVELS,
  FRONTEND_PACKAGES,
  SHARED_PACKAGES,
} from "./types";
