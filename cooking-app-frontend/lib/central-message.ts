import type { useTranslations } from "next-intl";
import {
  getApiError,
  getApiErrorTranslationParams,
  getErrorMessage,
  logApiError,
  UnauthorizedError,
} from "./errors";

type Translator = ReturnType<typeof useTranslations>;

export function getTranslatedError(
  error: unknown,
  translations: Translator,
): string {
  if (error instanceof UnauthorizedError) {
    throw error;
  }

  const apiError = getApiError(error);

  if (apiError) {
    logApiError(apiError);

    if (apiError.code) {
      try {
        return translations(
          `errors.${apiError.code}`,
          getApiErrorTranslationParams(apiError.details),
        );
      } catch {
        // Fall back to generic error translation.
      }
    }
  }

  return translations("errors.createFailed", {
    message: getErrorMessage(error),
  });
}
