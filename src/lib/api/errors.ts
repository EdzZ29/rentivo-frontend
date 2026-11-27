/** Error codes produced by the client itself (not by the API). */
export const CLIENT_ERROR_CODES = {
  network: "NETWORK_ERROR",
  badResponse: "BAD_RESPONSE",
  notConfigured: "API_NOT_CONFIGURED",
} as const;

/**
 * An API failure, normalised from an RFC 9457 Problem Details body (`code`, `traceId`) or from a
 * transport problem (`NETWORK_ERROR`). The message is for logs only — never shown to visitors.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly traceId?: string;

  constructor(init: { status: number; code: string; message?: string; traceId?: string }) {
    super(init.message ?? init.code);
    this.name = "ApiError";
    this.status = init.status;
    this.code = init.code;
    this.traceId = init.traceId;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
