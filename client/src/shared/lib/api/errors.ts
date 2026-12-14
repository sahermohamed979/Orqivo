export interface NormalizedApiError {
  code: string;
  message: string;
  statusCode: number;
  requestId?: string;
  retryAfterSeconds?: number;
}

export class ApiClientError extends Error {
  readonly code: string;
  readonly statusCode: number;
  readonly requestId?: string;
  readonly retryAfterSeconds?: number;

  constructor(details: NormalizedApiError) {
    super(details.message);
    this.name = "ApiClientError";
    this.code = details.code;
    this.statusCode = details.statusCode;
    this.requestId = details.requestId;
    this.retryAfterSeconds = details.retryAfterSeconds;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function normalizeApiError(
  payload: unknown,
  statusCode: number,
  retryAfterHeader?: string | null,
): NormalizedApiError {
  const retryAfterSeconds =
    retryAfterHeader && /^\d+$/.test(retryAfterHeader.trim())
      ? Number.parseInt(retryAfterHeader.trim(), 10)
      : undefined;

  if (isRecord(payload) && isRecord(payload.error)) {
    const errObj = payload.error;
    return {
      code:
        typeof errObj.code === "string"
          ? errObj.code
          : `HTTP_${statusCode}`,
      message:
        typeof errObj.message === "string"
          ? errObj.message
          : `Request failed with status ${statusCode}`,
      statusCode:
        typeof errObj.statusCode === "number" ? errObj.statusCode : statusCode,
      requestId:
        typeof errObj.requestId === "string" ? errObj.requestId : undefined,
      retryAfterSeconds,
    };
  }

  if (isRecord(payload) && typeof payload.error === "string") {
    return {
      code: payload.error,
      message: `Request rejected (${payload.error})`,
      statusCode,
      retryAfterSeconds:
        typeof payload.retryAfterSeconds === "number"
          ? payload.retryAfterSeconds
          : retryAfterSeconds,
    };
  }

  return {
    code: `HTTP_${statusCode}`,
    message: `Request failed with status ${statusCode}`,
    statusCode,
    retryAfterSeconds,
  };
}
