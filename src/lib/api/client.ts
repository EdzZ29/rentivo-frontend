import "server-only";

import { ApiError, CLIENT_ERROR_CODES } from "./errors";
import type { ProblemDetails } from "./types";

/** Request timeout for catalog reads (research R3). */
const TIMEOUT_MS = 5000;

type QueryScalar = string | number | boolean | null | undefined;
export type QueryValue = QueryScalar | QueryScalar[] | Record<string, QueryScalar>;
export type Query = Record<string, QueryValue>;

/** Base URL of the Rentivo API: server-only `API_URL` first, then `NEXT_PUBLIC_API_URL`. */
export function resolveApiBaseUrl(): string {
  const base = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL;
  if (!base) {
    throw new ApiError({ status: 0, code: CLIENT_ERROR_CODES.notConfigured, message: "API base URL is not configured" });
  }
  return base.replace(/\/+$/, "");
}

const isPresent = (value: QueryScalar): value is string | number | boolean =>
  value !== undefined && value !== null && value !== "";

/** Joins `base` + `path` and serializes `query` (arrays repeat, objects become `key[sub]`, empty values are omitted). */
export function buildApiUrl(base: string, path: string, query: Query = {}): string {
  const url = new URL(`${base}/${path.replace(/^\/+/, "")}`);
  for (const [key, value] of Object.entries(query)) {
    if (Array.isArray(value)) {
      for (const item of value) if (isPresent(item)) url.searchParams.append(key, String(item));
    } else if (value !== null && typeof value === "object") {
      for (const [sub, item] of Object.entries(value)) {
        if (isPresent(item)) url.searchParams.append(`${key}[${sub}]`, String(item));
      }
    } else if (isPresent(value)) {
      url.searchParams.append(key, String(value));
    }
  }
  return url.toString();
}

function isProblemDetails(body: unknown): body is ProblemDetails {
  return typeof body === "object" && body !== null && typeof (body as ProblemDetails).code === "string";
}

function logFailure(path: string, error: ApiError) {
  // The operation path is logged, never the host (spec edge case: no internal addresses).
  console.error("[api] request failed", { path, status: error.status, code: error.code, traceId: error.traceId });
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  query?: Query;
  /** JSON request body (POST, PUT). */
  body?: unknown;
  /** Bearer access token for authenticated operations. */
  accessToken?: string;
  /** Expected 4xx answers (wrong password, taken email) are not logged as failures. */
  quietClientErrors?: boolean;
}

/** Calls the Rentivo API and returns the JSON body (`undefined` for 204). Throws `ApiError` on any failure. Server-only. */
export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", query, body: requestBody, accessToken, quietClientErrors = false } = options;
  let url: string;
  try {
    url = buildApiUrl(resolveApiBaseUrl(), path, query);
  } catch (cause) {
    const error =
      cause instanceof ApiError ? cause : new ApiError({ status: 0, code: CLIENT_ERROR_CODES.notConfigured });
    logFailure(path, error);
    throw error;
  }

  const headers: Record<string, string> = { accept: "application/json" };
  if (requestBody !== undefined) headers["content-type"] = "application/json";
  if (accessToken) headers.authorization = `Bearer ${accessToken}`;

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: requestBody === undefined ? undefined : JSON.stringify(requestBody),
      cache: method === "GET" && !accessToken ? undefined : "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (cause) {
    const error = new ApiError({
      status: 0,
      code: CLIENT_ERROR_CODES.network,
      message: cause instanceof Error ? cause.name : "fetch failed",
    });
    logFailure(path, error);
    throw error;
  }

  if (response.status === 204) return undefined as T;
  const contentType = response.headers.get("content-type") ?? "";
  const body: unknown = contentType.includes("json") ? await response.json().catch(() => undefined) : undefined;

  if (!response.ok) {
    const error = isProblemDetails(body)
      ? new ApiError({
          status: response.status,
          code: body.code,
          message: body.title,
          traceId: body.traceId,
          detail: body.detail,
          fieldErrors: body.errors,
        })
      : new ApiError({ status: response.status, code: `HTTP_${response.status}` });
    const expected = quietClientErrors && response.status >= 400 && response.status < 500;
    if (!expected) logFailure(path, error);
    throw error;
  }
  if (body === undefined) {
    const error = new ApiError({ status: response.status, code: CLIENT_ERROR_CODES.badResponse });
    logFailure(path, error);
    throw error;
  }
  return body as T;
}

/** GET a JSON resource from the Rentivo API. Throws `ApiError` on any failure. Server-only. */
export function apiGet<T>(path: string, query?: Query): Promise<T> {
  return apiRequest<T>(path, { query });
}
