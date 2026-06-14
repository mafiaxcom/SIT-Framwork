// ============================================================
// src/application/errors/error-catalog.ts
//
// Central registry of all error codes.
//
// Provides:
//   - ERROR_CODES: Record<string, ErrorCodeEntry>  — full map
//   - getErrorCode(code): lookup by code string
//   - getErrorCodesByCategory(cat): filter by category
//   - getErrorCodesBySeverity(sev): filter by severity
//   - ALL_ERROR_CODES: array of all entries
// ============================================================

import {
  type ErrorCodeEntry,
  SESSION_NOT_FOUND,
  INVALID_INSTRUMENT,
  INVALID_TIMEFRAME,
  SESSION_ALREADY_ACTIVE,
  INVALID_SESSION_STATUS,
  PRIOR_STEPS_NOT_COMPLETED,
  STEP_NOT_AVAILABLE,
  STEP_NOT_IN_PROGRESS,
  STEP_NOT_COMPLETED,
  UNKNOWN_STEP_ID,
  VALIDATION_FAILED,
  DEPENDENCY_FAILED,
  OUTPUT_INVALID,
  TIMESTAMP_VIOLATION,
  SESSION_NOT_AT_JOURNAL_STEP,
  JOURNAL_FIELD_REQUIRED,
  INVALID_SESSION_OUTCOME,
  INTERNAL_ERROR,
} from './error-codes';

import { ErrorCategory, ErrorSeverity } from './application-error';

// ============================================================
// 1. Full Error Code Registry
// ============================================================

/**
 * Complete catalog of all error codes, keyed by code string.
 *
 * Every ApplicationError code in the system must have an entry
 * in this record. Use getErrorCode() for safe lookup.
 */
export const ERROR_CODES: Record<string, ErrorCodeEntry> = {
  SESSION_NOT_FOUND,
  INVALID_INSTRUMENT,
  INVALID_TIMEFRAME,
  SESSION_ALREADY_ACTIVE,
  INVALID_SESSION_STATUS,
  PRIOR_STEPS_NOT_COMPLETED,
  STEP_NOT_AVAILABLE,
  STEP_NOT_IN_PROGRESS,
  STEP_NOT_COMPLETED,
  UNKNOWN_STEP_ID,
  VALIDATION_FAILED,
  DEPENDENCY_FAILED,
  OUTPUT_INVALID,
  TIMESTAMP_VIOLATION,
  SESSION_NOT_AT_JOURNAL_STEP,
  JOURNAL_FIELD_REQUIRED,
  INVALID_SESSION_OUTCOME,
  INTERNAL_ERROR,
};

// ============================================================
// 2. Accessor Functions
// ============================================================

/**
 * Array of all error code entries for iteration.
 */
export const ALL_ERROR_CODES: ErrorCodeEntry[] = Object.values(ERROR_CODES);

/**
 * Look up an error code entry by its code string.
 *
 * @param code  The error code string (e.g. 'SESSION_NOT_FOUND').
 * @returns     The ErrorCodeEntry, or undefined if not found.
 */
export function getErrorCode(code: string): ErrorCodeEntry | undefined {
  return ERROR_CODES[code];
}

/**
 * Get all error codes belonging to the given category.
 *
 * @param category  The ErrorCategory to filter by.
 * @returns         Array of matching ErrorCodeEntry objects.
 */
export function getErrorCodesByCategory(
  category: ErrorCategory,
): ErrorCodeEntry[] {
  return ALL_ERROR_CODES.filter((entry) => entry.category === category);
}

/**
 * Get all error codes at the given severity level.
 *
 * @param severity  The ErrorSeverity to filter by.
 * @returns         Array of matching ErrorCodeEntry objects.
 */
export function getErrorCodesBySeverity(
  severity: ErrorSeverity,
): ErrorCodeEntry[] {
  return ALL_ERROR_CODES.filter((entry) => entry.severity === severity);
}

/**
 * Get all recoverable (or non-recoverable) error codes.
 *
 * @param recoverable  Whether to return recoverable codes.
 * @returns            Array of matching ErrorCodeEntry objects.
 */
export function getRecoverableErrors(recoverable: boolean = true): ErrorCodeEntry[] {
  return ALL_ERROR_CODES.filter((entry) => entry.recoverable === recoverable);
}
