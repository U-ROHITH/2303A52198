/**
 * Centralised, validated access to environment configuration.
 *
 * All external configuration is read here so the rest of the app never touches
 * `import.meta.env` directly. Values are validated/defaulted at this boundary.
 */

const DEFAULT_API_BASE_URL = "http://4.224.186.213/evaluation-service";
const DEFAULT_LOG_ENDPOINT = `${DEFAULT_API_BASE_URL}/logs`;

export interface AppEnv {
  apiBaseUrl: string;
  logEndpoint: string;
  /** Bearer access token; may be empty until the user supplies the access code. */
  accessToken: string;
}

function read(key: string, fallback: string): string {
  const value = import.meta.env[key as keyof ImportMetaEnv];
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : fallback;
}

export const env: AppEnv = {
  apiBaseUrl: read("VITE_API_BASE_URL", DEFAULT_API_BASE_URL),
  logEndpoint: read("VITE_LOG_ENDPOINT", DEFAULT_LOG_ENDPOINT),
  accessToken: read("VITE_ACCESS_TOKEN", ""),
};

export const hasAccessToken = (): boolean => env.accessToken.length > 0;
