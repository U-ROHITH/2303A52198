/**
 * Thin HTTP client for the evaluation service.
 *
 * Centralises base URL, Bearer authentication, timeout handling and error
 * normalization so service modules stay declarative. Throws `ApiError` on
 * failure so callers can present meaningful error states.
 */
import { env } from "../config/env";
import { logError } from "../middleware";

const DEFAULT_TIMEOUT_MS = 10000;

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface RequestOptions {
  /** Query parameters; undefined/null values are omitted. */
  query?: Record<string, string | number | undefined | null>;
  signal?: AbortSignal;
}

function buildUrl(
  path: string,
  query?: RequestOptions["query"],
): string {
  const url = new URL(`${env.apiBaseUrl}${path}`);
  if (query) {
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    }
  }
  return url.toString();
}

export async function getJson<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  if (!env.accessToken) {
    const message =
      "Missing access token. Set VITE_ACCESS_TOKEN in .env.local to authenticate.";
    logError("api", message);
    throw new ApiError(message, 401);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);
  // Respect an externally provided abort signal as well.
  options.signal?.addEventListener("abort", () => controller.abort());

  const url = buildUrl(path, options.query);

  try {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${env.accessToken}`,
        Accept: "application/json",
      },
      signal: controller.signal,
    });

    if (!response.ok) {
      const message = `Request to ${path} failed (${response.status})`;
      logError("api", message);
      throw new ApiError(message, response.status);
    }

    return (await response.json()) as T;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    const aborted = err instanceof DOMException && err.name === "AbortError";
    const message = aborted
      ? `Request to ${path} timed out`
      : `Network error calling ${path}`;
    logError("api", message);
    throw new ApiError(message);
  } finally {
    clearTimeout(timer);
  }
}
