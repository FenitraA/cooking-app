import { logger } from "./logger";
import { formatNumber } from "./utils";

export interface ApiError {
  success: false;
  code?: string;
  message?: string;
  details?: Record<string, unknown>;
  error_id?: string;
}

export class AppError extends Error {
  code: string;
  status: number;

  constructor(code: string, message?: string, status = 400) {
    super(message ?? code);
    this.code = code;
    this.status = status;
  }
}

export class UnauthorizedError extends AppError {
  constructor(message?: string) {
    super("errors.unauthorized", message, 401);
  }
}

export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === "string") return error;
  return "Something went wrong";
}
export function getApiError(error: unknown): ApiError | null {
  if (
    typeof error !== "object" ||
    error === null ||
    !("success" in error) ||
    error.success !== false
  ) {
    return null;
  }

  return error as ApiError;
}

export function logApiError(error: ApiError) {
  if (error.error_id) {
    console.error(`[API Error] ${error.error_id}`, {
      code: error.code,
    });
  }
}

export function getApiErrorTranslationParams(
  details?: Record<string, unknown>,
) {
  if (!details) return {};

  return Object.fromEntries(
    Object.entries(details).map(([key, value]) => [
      key,
      typeof value === "string" && !isNaN(Number(value))
        ? formatNumber(Number(value))
        : String(value ?? ""),
    ]),
  );
}
