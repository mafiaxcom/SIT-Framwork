// ============================================================
// src/application/errors/error-codes.ts
//
// Complete error code catalog as specified in
// APPLICATION_ARCHITECTURE.md §6.3.
//
// Each error code entry carries:
//   code          — Stable machine-readable identifier
//   httpStatus    — HTTP status code equivalent
//   message       — Developer-facing description
//   displayMessage— User-facing message (no technical jargon)
//   category      — ErrorCategory classification
//   severity      — ErrorSeverity level
//   recoverable   — Whether the operation can be retried
//
// These constants are used by the error hierarchy to construct
// ApplicationError instances with consistent metadata.
// ============================================================

import { ErrorCategory, ErrorSeverity } from './application-error';

// ============================================================
// 1. Error Code Entry Type
// ============================================================

/**
 * Metadata record for a single error code.
 *
 * Every error code in the system appears as an entry in this
 * catalog. The entry provides the stable metadata that is used
 * when constructing ApplicationError instances.
 */
export interface ErrorCodeEntry {
  /** Stable machine-readable error code (e.g. 'SESSION_NOT_FOUND'). */
  readonly code: string;

  /** HTTP status code equivalent — maps to REST/gRPC conventions. */
  readonly httpStatus: number;

  /** Developer-facing human-readable description. */
  readonly message: string;

  /** User-facing message — no internal details. */
  readonly displayMessage: string;

  /** Error category for grouping and routing. */
  readonly category: ErrorCategory;

  /** Severity for logging and alerting. */
  readonly severity: ErrorSeverity;

  /** Whether the caller can retry the operation. */
  readonly recoverable: boolean;
}

// ============================================================
// 2. Session Error Codes
// ============================================================

/** 404 — Session ID does not exist. */
export const SESSION_NOT_FOUND: ErrorCodeEntry = {
  code: 'SESSION_NOT_FOUND',
  httpStatus: 404,
  message: 'Session ID does not exist.',
  displayMessage: 'Session not found. It may have been deleted or never existed.',
  category: ErrorCategory.USER_ERROR,
  severity: ErrorSeverity.ERROR,
  recoverable: true,
};

/** 400 — Instrument identifier is empty or invalid. */
export const INVALID_INSTRUMENT: ErrorCodeEntry = {
  code: 'INVALID_INSTRUMENT',
  httpStatus: 400,
  message: 'Instrument identifier is empty or invalid.',
  displayMessage: 'Please select a valid trading instrument (Volatility 75 Index or Volatility 25 Index).',
  category: ErrorCategory.USER_ERROR,
  severity: ErrorSeverity.ERROR,
  recoverable: true,
};

/** 400 — Timeframe is not in VALID_TIMEFRAMES. */
export const INVALID_TIMEFRAME: ErrorCodeEntry = {
  code: 'INVALID_TIMEFRAME',
  httpStatus: 400,
  message: 'Timeframe is not in VALID_TIMEFRAMES.',
  displayMessage: 'Please select a valid timeframe (e.g., H1, H4, D1).',
  category: ErrorCategory.USER_ERROR,
  severity: ErrorSeverity.ERROR,
  recoverable: true,
};

/** 409 — Active session exists for this instrument+timeframe. */
export const SESSION_ALREADY_ACTIVE: ErrorCodeEntry = {
  code: 'SESSION_ALREADY_ACTIVE',
  httpStatus: 409,
  message: 'An active session already exists for this instrument and timeframe.',
  displayMessage: 'An active session already exists for this instrument and timeframe. Please complete or abandon it first.',
  category: ErrorCategory.USER_ERROR,
  severity: ErrorSeverity.WARNING,
  recoverable: true,
};

/** 409 — Session is not in IN_PROGRESS status. */
export const INVALID_SESSION_STATUS: ErrorCodeEntry = {
  code: 'INVALID_SESSION_STATUS',
  httpStatus: 409,
  message: 'Session is not in IN_PROGRESS status.',
  displayMessage: 'This action requires the session to be in progress. The session may already be completed or abandoned.',
  category: ErrorCategory.WORKFLOW_ERROR,
  severity: ErrorSeverity.ERROR,
  recoverable: false,
};

// ============================================================
// 3. Workflow Error Codes
// ============================================================

/** 409 — Cannot start or complete step before prior steps. */
export const PRIOR_STEPS_NOT_COMPLETED: ErrorCodeEntry = {
  code: 'PRIOR_STEPS_NOT_COMPLETED',
  httpStatus: 409,
  message: 'Cannot start or complete step before prior steps are completed.',
  displayMessage: 'All previous steps must be completed before this step becomes available.',
  category: ErrorCategory.WORKFLOW_ERROR,
  severity: ErrorSeverity.ERROR,
  recoverable: true,
};

/** 409 — Step is not in AVAILABLE status. */
export const STEP_NOT_AVAILABLE: ErrorCodeEntry = {
  code: 'STEP_NOT_AVAILABLE',
  httpStatus: 409,
  message: 'Step is not in AVAILABLE status.',
  displayMessage: 'This step cannot be started right now. Complete the previous steps first.',
  category: ErrorCategory.WORKFLOW_ERROR,
  severity: ErrorSeverity.ERROR,
  recoverable: true,
};

/** 409 — Step is not in IN_PROGRESS status. */
export const STEP_NOT_IN_PROGRESS: ErrorCodeEntry = {
  code: 'STEP_NOT_IN_PROGRESS',
  httpStatus: 409,
  message: 'Step is not in IN_PROGRESS status.',
  displayMessage: 'This step must be started before it can be completed.',
  category: ErrorCategory.WORKFLOW_ERROR,
  severity: ErrorSeverity.ERROR,
  recoverable: true,
};

/** 409 — Step is not in COMPLETED status. */
export const STEP_NOT_COMPLETED: ErrorCodeEntry = {
  code: 'STEP_NOT_COMPLETED',
  httpStatus: 409,
  message: 'Step is not in COMPLETED status.',
  displayMessage: 'Only completed steps can be reopened for editing.',
  category: ErrorCategory.WORKFLOW_ERROR,
  severity: ErrorSeverity.ERROR,
  recoverable: true,
};

/** 400 — Step ID does not match a known workflow step. */
export const UNKNOWN_STEP_ID: ErrorCodeEntry = {
  code: 'UNKNOWN_STEP_ID',
  httpStatus: 400,
  message: 'Step ID does not match a known workflow step.',
  displayMessage: 'The requested step does not exist in the trading process workflow.',
  category: ErrorCategory.USER_ERROR,
  severity: ErrorSeverity.ERROR,
  recoverable: true,
};

// ============================================================
// 4. Validation Error Codes
// ============================================================

/** 422 — Step-specific validation failures exist. */
export const VALIDATION_FAILED: ErrorCodeEntry = {
  code: 'VALIDATION_FAILED',
  httpStatus: 422,
  message: 'Step-specific validation failures exist.',
  displayMessage: 'Please review and correct the highlighted input errors before continuing.',
  category: ErrorCategory.VALIDATION_ERROR,
  severity: ErrorSeverity.ERROR,
  recoverable: true,
};

/** 422 — Prerequisite step not completed. */
export const DEPENDENCY_FAILED: ErrorCodeEntry = {
  code: 'DEPENDENCY_FAILED',
  httpStatus: 422,
  message: 'A required prerequisite step has not been completed.',
  displayMessage: 'A required prerequisite step must be completed first.',
  category: ErrorCategory.WORKFLOW_ERROR,
  severity: ErrorSeverity.ERROR,
  recoverable: true,
};

/** 422 — Step output structure is invalid. */
export const OUTPUT_INVALID: ErrorCodeEntry = {
  code: 'OUTPUT_INVALID',
  httpStatus: 422,
  message: 'Step output structure is invalid.',
  displayMessage: 'The output data for this step has an unexpected format. Please try again.',
  category: ErrorCategory.VALIDATION_ERROR,
  severity: ErrorSeverity.ERROR,
  recoverable: true,
};

// ============================================================
// 5. Timestamp / Sequencing Error Codes
// ============================================================

/** 409 — CompletedAt would be before prior step's completedAt. */
export const TIMESTAMP_VIOLATION: ErrorCodeEntry = {
  code: 'TIMESTAMP_VIOLATION',
  httpStatus: 409,
  message: 'CompletedAt would be before prior step\'s completedAt.',
  displayMessage: 'Step timestamps must be in sequence. Please try completing the steps in order.',
  category: ErrorCategory.WORKFLOW_ERROR,
  severity: ErrorSeverity.ERROR,
  recoverable: false,
};

// ============================================================
// 6. Journal Error Codes
// ============================================================

/** 409 — Journal can only be created at step 13. */
export const SESSION_NOT_AT_JOURNAL_STEP: ErrorCodeEntry = {
  code: 'SESSION_NOT_AT_JOURNAL_STEP',
  httpStatus: 409,
  message: 'Session is not at the journal step (step 13).',
  displayMessage: 'Journal entries can only be created during the final review step.',
  category: ErrorCategory.WORKFLOW_ERROR,
  severity: ErrorSeverity.ERROR,
  recoverable: true,
};

/** 422 — Required journal field is empty. */
export const JOURNAL_FIELD_REQUIRED: ErrorCodeEntry = {
  code: 'JOURNAL_FIELD_REQUIRED',
  httpStatus: 422,
  message: 'A required journal field is empty.',
  displayMessage: 'All required journal fields must be filled in before completing the session.',
  category: ErrorCategory.VALIDATION_ERROR,
  severity: ErrorSeverity.ERROR,
  recoverable: true,
};

/** 422 — Session outcome is not from the allowed set. */
export const INVALID_SESSION_OUTCOME: ErrorCodeEntry = {
  code: 'INVALID_SESSION_OUTCOME',
  httpStatus: 422,
  message: 'Session outcome is not from the allowed set.',
  displayMessage: 'Please select a valid session outcome from the available options.',
  category: ErrorCategory.VALIDATION_ERROR,
  severity: ErrorSeverity.ERROR,
  recoverable: true,
};

// ============================================================
// 7. Internal / System Error Codes
// ============================================================

/** 500 — Unexpected internal error. */
export const INTERNAL_ERROR: ErrorCodeEntry = {
  code: 'INTERNAL_ERROR',
  httpStatus: 500,
  message: 'An unexpected internal error occurred.',
  displayMessage: 'An unexpected error occurred. Please try again.',
  category: ErrorCategory.SYSTEM_ERROR,
  severity: ErrorSeverity.FATAL,
  recoverable: false,
};
