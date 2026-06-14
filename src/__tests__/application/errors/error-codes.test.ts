// ============================================================
// error-codes.test.ts
//
// Tests for error code constants and catalog.
//
// Covers:
//   - Every error code entry exists with all required fields
//   - Code uniqueness across all entries
//   - HTTP status correctness per APPLICATION_ARCHITECTURE.md §6.3
//   - Category/severity assignments
//   - Recoverable flag correctness
//   - All 18 codes present
//   - Error catalog utility functions
// ============================================================

import { describe, it, expect } from 'vitest';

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
} from '../../../application/errors/error-codes';

import {
  ERROR_CODES,
  ALL_ERROR_CODES,
  getErrorCode,
  getErrorCodesByCategory,
  getErrorCodesBySeverity,
  getRecoverableErrors,
} from '../../../application/errors/error-catalog';

import {
  ErrorCategory,
  ErrorSeverity,
} from '../../../application/errors/application-error';

// ============================================================
// 1. All Error Codes Exist with Correct Structure
// ============================================================

function assertValidErrorCodeEntry(entry: ErrorCodeEntry): void {
  expect(entry).toBeDefined();
  expect(typeof entry.code).toBe('string');
  expect(entry.code.length).toBeGreaterThan(0);
  expect(typeof entry.httpStatus).toBe('number');
  expect(typeof entry.message).toBe('string');
  expect(typeof entry.displayMessage).toBe('string');
  expect(Object.values(ErrorCategory)).toContain(entry.category);
  expect(Object.values(ErrorSeverity)).toContain(entry.severity);
  expect(typeof entry.recoverable).toBe('boolean');
}

describe('Error code entries — structure', () => {
  it('SESSION_NOT_FOUND has correct structure', () => {
    assertValidErrorCodeEntry(SESSION_NOT_FOUND);
    expect(SESSION_NOT_FOUND.code).toBe('SESSION_NOT_FOUND');
    expect(SESSION_NOT_FOUND.httpStatus).toBe(404);
  });

  it('INVALID_INSTRUMENT has correct structure', () => {
    assertValidErrorCodeEntry(INVALID_INSTRUMENT);
    expect(INVALID_INSTRUMENT.code).toBe('INVALID_INSTRUMENT');
    expect(INVALID_INSTRUMENT.httpStatus).toBe(400);
  });

  it('INVALID_TIMEFRAME has correct structure', () => {
    assertValidErrorCodeEntry(INVALID_TIMEFRAME);
    expect(INVALID_TIMEFRAME.code).toBe('INVALID_TIMEFRAME');
    expect(INVALID_TIMEFRAME.httpStatus).toBe(400);
  });

  it('SESSION_ALREADY_ACTIVE has correct structure', () => {
    assertValidErrorCodeEntry(SESSION_ALREADY_ACTIVE);
    expect(SESSION_ALREADY_ACTIVE.code).toBe('SESSION_ALREADY_ACTIVE');
    expect(SESSION_ALREADY_ACTIVE.httpStatus).toBe(409);
  });

  it('INVALID_SESSION_STATUS has correct structure', () => {
    assertValidErrorCodeEntry(INVALID_SESSION_STATUS);
    expect(INVALID_SESSION_STATUS.code).toBe('INVALID_SESSION_STATUS');
    expect(INVALID_SESSION_STATUS.httpStatus).toBe(409);
  });

  it('PRIOR_STEPS_NOT_COMPLETED has correct structure', () => {
    assertValidErrorCodeEntry(PRIOR_STEPS_NOT_COMPLETED);
    expect(PRIOR_STEPS_NOT_COMPLETED.code).toBe('PRIOR_STEPS_NOT_COMPLETED');
    expect(PRIOR_STEPS_NOT_COMPLETED.httpStatus).toBe(409);
  });

  it('STEP_NOT_AVAILABLE has correct structure', () => {
    assertValidErrorCodeEntry(STEP_NOT_AVAILABLE);
    expect(STEP_NOT_AVAILABLE.code).toBe('STEP_NOT_AVAILABLE');
    expect(STEP_NOT_AVAILABLE.httpStatus).toBe(409);
  });

  it('STEP_NOT_IN_PROGRESS has correct structure', () => {
    assertValidErrorCodeEntry(STEP_NOT_IN_PROGRESS);
    expect(STEP_NOT_IN_PROGRESS.code).toBe('STEP_NOT_IN_PROGRESS');
    expect(STEP_NOT_IN_PROGRESS.httpStatus).toBe(409);
  });

  it('STEP_NOT_COMPLETED has correct structure', () => {
    assertValidErrorCodeEntry(STEP_NOT_COMPLETED);
    expect(STEP_NOT_COMPLETED.code).toBe('STEP_NOT_COMPLETED');
    expect(STEP_NOT_COMPLETED.httpStatus).toBe(409);
  });

  it('UNKNOWN_STEP_ID has correct structure', () => {
    assertValidErrorCodeEntry(UNKNOWN_STEP_ID);
    expect(UNKNOWN_STEP_ID.code).toBe('UNKNOWN_STEP_ID');
    expect(UNKNOWN_STEP_ID.httpStatus).toBe(400);
  });

  it('VALIDATION_FAILED has correct structure', () => {
    assertValidErrorCodeEntry(VALIDATION_FAILED);
    expect(VALIDATION_FAILED.code).toBe('VALIDATION_FAILED');
    expect(VALIDATION_FAILED.httpStatus).toBe(422);
  });

  it('DEPENDENCY_FAILED has correct structure', () => {
    assertValidErrorCodeEntry(DEPENDENCY_FAILED);
    expect(DEPENDENCY_FAILED.code).toBe('DEPENDENCY_FAILED');
    expect(DEPENDENCY_FAILED.httpStatus).toBe(422);
  });

  it('OUTPUT_INVALID has correct structure', () => {
    assertValidErrorCodeEntry(OUTPUT_INVALID);
    expect(OUTPUT_INVALID.code).toBe('OUTPUT_INVALID');
    expect(OUTPUT_INVALID.httpStatus).toBe(422);
  });

  it('TIMESTAMP_VIOLATION has correct structure', () => {
    assertValidErrorCodeEntry(TIMESTAMP_VIOLATION);
    expect(TIMESTAMP_VIOLATION.code).toBe('TIMESTAMP_VIOLATION');
    expect(TIMESTAMP_VIOLATION.httpStatus).toBe(409);
  });

  it('SESSION_NOT_AT_JOURNAL_STEP has correct structure', () => {
    assertValidErrorCodeEntry(SESSION_NOT_AT_JOURNAL_STEP);
    expect(SESSION_NOT_AT_JOURNAL_STEP.code).toBe('SESSION_NOT_AT_JOURNAL_STEP');
    expect(SESSION_NOT_AT_JOURNAL_STEP.httpStatus).toBe(409);
  });

  it('JOURNAL_FIELD_REQUIRED has correct structure', () => {
    assertValidErrorCodeEntry(JOURNAL_FIELD_REQUIRED);
    expect(JOURNAL_FIELD_REQUIRED.code).toBe('JOURNAL_FIELD_REQUIRED');
    expect(JOURNAL_FIELD_REQUIRED.httpStatus).toBe(422);
  });

  it('INVALID_SESSION_OUTCOME has correct structure', () => {
    assertValidErrorCodeEntry(INVALID_SESSION_OUTCOME);
    expect(INVALID_SESSION_OUTCOME.code).toBe('INVALID_SESSION_OUTCOME');
    expect(INVALID_SESSION_OUTCOME.httpStatus).toBe(422);
  });

  it('INTERNAL_ERROR has correct structure', () => {
    assertValidErrorCodeEntry(INTERNAL_ERROR);
    expect(INTERNAL_ERROR.code).toBe('INTERNAL_ERROR');
    expect(INTERNAL_ERROR.httpStatus).toBe(500);
  });
});

// ============================================================
// 2. Code Uniqueness
// ============================================================

describe('Error code uniqueness', () => {
  it('all error codes have unique code strings', () => {
    const codes = ALL_ERROR_CODES.map((e) => e.code);
    const uniqueCodes = new Set(codes);
    expect(uniqueCodes.size).toBe(codes.length);
  });

  it('all error codes have unique code/HTTP pairs', () => {
    const pairs = ALL_ERROR_CODES.map((e) => `${e.code}:${e.httpStatus}`);
    const uniquePairs = new Set(pairs);
    expect(uniquePairs.size).toBe(pairs.length);
  });
});

// ============================================================
// 3. HTTP Status Code References
// ============================================================

describe('HTTP status code assignments', () => {
  it('all 4xx codes are user or workflow errors', () => {
    const fourXxErrors = ALL_ERROR_CODES.filter(
      (e) => e.httpStatus >= 400 && e.httpStatus < 500,
    );
    for (const entry of fourXxErrors) {
      expect(entry.category === ErrorCategory.USER_ERROR ||
             entry.category === ErrorCategory.WORKFLOW_ERROR ||
             entry.category === ErrorCategory.VALIDATION_ERROR).toBe(true);
    }
  });

  it('5xx code (INTERNAL_ERROR) is SYSTEM_ERROR', () => {
    const fiveXxErrors = ALL_ERROR_CODES.filter((e) => e.httpStatus >= 500);
    for (const entry of fiveXxErrors) {
      expect(entry.category).toBe(ErrorCategory.SYSTEM_ERROR);
    }
  });

  it('422 errors are VALIDATION_ERROR or WORKFLOW_ERROR', () => {
    const unprocessable = ALL_ERROR_CODES.filter((e) => e.httpStatus === 422);
    for (const entry of unprocessable) {
      expect(entry.category === ErrorCategory.VALIDATION_ERROR ||
             entry.category === ErrorCategory.WORKFLOW_ERROR).toBe(true);
    }
  });
});

// ============================================================
// 4. Category Assignments
// ============================================================

describe('Category assignments', () => {
  it('SESSION_NOT_FOUND is USER_ERROR', () => {
    expect(SESSION_NOT_FOUND.category).toBe(ErrorCategory.USER_ERROR);
  });

  it('INTERNAL_ERROR is SYSTEM_ERROR', () => {
    expect(INTERNAL_ERROR.category).toBe(ErrorCategory.SYSTEM_ERROR);
  });

  it('VALIDATION_FAILED is VALIDATION_ERROR', () => {
    expect(VALIDATION_FAILED.category).toBe(ErrorCategory.VALIDATION_ERROR);
  });
});

// ============================================================
// 5. Recoverable Flag
// ============================================================

describe('Recoverable flag', () => {
  it('INTERNAL_ERROR is not recoverable', () => {
    expect(INTERNAL_ERROR.recoverable).toBe(false);
  });

  it('INVALID_SESSION_STATUS is not recoverable', () => {
    expect(INVALID_SESSION_STATUS.recoverable).toBe(false);
  });

  it('TIMESTAMP_VIOLATION is not recoverable', () => {
    expect(TIMESTAMP_VIOLATION.recoverable).toBe(false);
  });

  it('user errors are recoverable', () => {
    const userErrors = ALL_ERROR_CODES.filter(
      (e) => e.category === ErrorCategory.USER_ERROR,
    );
    for (const entry of userErrors) {
      expect(entry.recoverable).toBe(true);
    }
  });
});

// ============================================================
// 6. Error Catalog
// ============================================================

describe('ERROR_CODES catalog', () => {
  it('contains exactly 18 entries', () => {
    expect(ALL_ERROR_CODES).toHaveLength(18);
  });

  it('keys match each entry\'s code property', () => {
    for (const [key, entry] of Object.entries(ERROR_CODES)) {
      expect(key).toBe(entry.code);
    }
  });

  it('getErrorCode returns entry for valid code', () => {
    expect(getErrorCode('SESSION_NOT_FOUND')).toBe(SESSION_NOT_FOUND);
  });

  it('getErrorCode returns undefined for unknown code', () => {
    expect(getErrorCode('UNKNOWN_CODE')).toBeUndefined();
  });

  it('getErrorCodesByCategory returns correct count', () => {
    expect(getErrorCodesByCategory(ErrorCategory.USER_ERROR)).toHaveLength(5);
    expect(getErrorCodesByCategory(ErrorCategory.WORKFLOW_ERROR)).toHaveLength(8);
    expect(getErrorCodesByCategory(ErrorCategory.VALIDATION_ERROR)).toHaveLength(4);
    expect(getErrorCodesByCategory(ErrorCategory.PERSISTENCE_ERROR)).toHaveLength(0);
    expect(getErrorCodesByCategory(ErrorCategory.SYSTEM_ERROR)).toHaveLength(1);
  });

  it('getErrorCodesBySeverity returns correct count', () => {
    expect(getErrorCodesBySeverity(ErrorSeverity.ERROR)).toHaveLength(16);
    expect(getErrorCodesBySeverity(ErrorSeverity.FATAL)).toHaveLength(1);
    expect(getErrorCodesBySeverity(ErrorSeverity.WARNING)).toHaveLength(1);
    expect(getErrorCodesBySeverity(ErrorSeverity.INFO)).toHaveLength(0);
  });

  it('getRecoverableErrors returns correct codes', () => {
    const recoverable = getRecoverableErrors(true);
    const nonRecoverable = getRecoverableErrors(false);

    expect(recoverable.length + nonRecoverable.length).toBe(18);
    for (const entry of recoverable) {
      expect(entry.recoverable).toBe(true);
    }
    for (const entry of nonRecoverable) {
      expect(entry.recoverable).toBe(false);
    }
  });
});
