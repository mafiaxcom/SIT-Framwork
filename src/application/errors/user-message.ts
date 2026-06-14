// ============================================================
// src/application/errors/user-message.ts
//
// User-safe error message utilities.
//
// Ensures that internal implementation details are never
// exposed through error messages that reach the UI layer.
//
// The ApplicationError already carries a separate displayMessage
// for this purpose. These utilities provide:
//   1. Safe extraction of displayMessage from ApplicationError
//   2. Construction of user-safe error payloads for API responses
//   3. Fallback handling for non-ApplicationError errors
// ============================================================

import { ApplicationError, UnexpectedApplicationError } from './application-error';

// ============================================================
// 1. Constants
// ============================================================

/** Default user-safe message for unexpected/non-application errors. */
export const DEFAULT_USER_MESSAGE =
  'An unexpected error occurred. Please try again.';

// ============================================================
// 2. Extraction Functions
// ============================================================

/**
 * Extract the user-safe message from an error.
 *
 * For ApplicationError instances, returns the dedicated
 * displayMessage field. For all other errors, returns the
 * fallback default message — never the raw Error.message
 * (which may contain internal details).
 *
 * @param error  Any error value.
 * @returns      A user-safe message string.
 */
export function toUserMessage(error: unknown): string {
  if (error instanceof ApplicationError) {
    return error.displayMessage;
  }
  // Never expose raw Error.message to users — it may contain
  // internal implementation details (class names, file paths,
  // debug info).
  return DEFAULT_USER_MESSAGE;
}

/**
 * Construct a user-safe error payload suitable for API responses
 * or UI consumption.
 *
 * Only the code, user-safe message, and (optionally) sanitised
 * details are surfaced. Internal fields (stack trace, developer
 * message, etc.) are never included.
 *
 * @param error  Any error value.
 * @returns      A plain object with code, message, and optional details.
 */
export function toUserSafeError(
  error: unknown,
): { code: string; message: string; details?: unknown } {
  if (error instanceof ApplicationError) {
    // Only include details if they are plain objects — never
    // include Error instances, class instances, or functions.
    const safeDetails = isSafeToExpose(error.details)
      ? error.details
      : undefined;

    return {
      code: error.code,
      message: error.displayMessage,
      ...(safeDetails !== undefined ? { details: safeDetails } : {}),
    };
  }

  // Non-application errors are always mapped to INTERNAL_ERROR
  // with the default message.
  return {
    code: 'INTERNAL_ERROR',
    message: DEFAULT_USER_MESSAGE,
  };
}

// ============================================================
// 3. Helpers
// ============================================================

/**
 * Check whether a value is safe to expose to the user.
 *
 * Safe values are:
 *   - undefined or null (omitted from output)
 *   - plain objects (POJOs)
 *   - primitive values (string, number, boolean)
 *
 * Unsafe values include Error instances, class instances,
 * functions, and symbols.
 */
function isSafeToExpose(value: unknown): boolean {
  if (value === undefined || value === null) {
    return false; // omit from output
  }
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return true;
  }
  // A plain object is safe; class instances and errors are not.
  if (typeof value === 'object') {
    // Check for plain object via constructor
    const proto = Object.getPrototypeOf(value);
    return proto === null || proto === Object.prototype;
  }
  return false;
}
