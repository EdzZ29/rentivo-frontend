/** Error codes produced by the client itself (not by the API). */
export const CLIENT_ERROR_CODES = {
  network: "NETWORK_ERROR",
  badResponse: "BAD_RESPONSE",
  notConfigured: "API_NOT_CONFIGURED",
} as const;

/** One invalid field from a 422 Problem Details body (`errors[]`). */
export interface ApiFieldError {
  field: string;
  code: string;
  message: string;
}

/**
 * An API failure, normalised from an RFC 9457 Problem Details body (`code`, `traceId`) or from a
 * transport problem (`NETWORK_ERROR`). The message is for logs only — never shown to visitors;
 * pages map `code` (and `fieldErrors` for 422) to their own copy.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly traceId?: string;
  readonly detail?: string;
  readonly fieldErrors: ApiFieldError[];

  constructor(init: {
    status: number;
    code: string;
    message?: string;
    traceId?: string;
    detail?: string;
    fieldErrors?: ApiFieldError[];
  }) {
    super(init.message ?? init.code);
    this.name = "ApiError";
    this.status = init.status;
    this.code = init.code;
    this.traceId = init.traceId;
    this.detail = init.detail;
    this.fieldErrors = init.fieldErrors ?? [];
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}
