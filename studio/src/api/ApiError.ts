import type { ErrorCode, ErrorDetail } from "./types.gen";

/** A failed API request: what happened, what to do next, and the ID to find it in the log. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: ErrorCode;
  /** What to do next, for a person. */
  readonly fix: string;
  readonly requestId: string;

  constructor(status: number, detail: ErrorDetail) {
    super(detail.message);
    this.name = "ApiError";
    this.status = status;
    this.code = detail.code;
    this.fix = detail.fix;
    this.requestId = detail.requestId;
  }
}

/** Whether `value` is the error body every failed API request answers with. */
export function isErrorBody(value: unknown): value is { error: ErrorDetail } {
  if (typeof value !== "object" || value === null || !("error" in value)) {
    return false;
  }
  const { error } = value;
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    "message" in error &&
    "fix" in error &&
    "requestId" in error &&
    typeof error.code === "string" &&
    typeof error.message === "string" &&
    typeof error.fix === "string" &&
    typeof error.requestId === "string"
  );
}
