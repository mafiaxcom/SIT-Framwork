// ============================================================
// src/application/errors/application-error.ts
//
// Application error hierarchy, Result type, and error severity/
// category enums for the Trading Process Application.
//
// Architecture reference: APPLICATION_ARCHITECTURE.md §6
//
// The ApplicationError class hierarchy provides:
//   - A discriminated Result<TSuccess, TError> type for all
//     use-case return values
//   - A base ApplicationError class with code, category,
//     severity, httpStatus, recoverable flag, and displayMessage
//   - Specialized subclasses for each error domain:
//       Validation  → input validation failures
//       Workflow    → workflow ordering/status violations
//       StateMachine→ invalid state transitions
//       Persistence → data storage failures
//       Serialization → data format failures
//       Unexpected  → catch-all for internal failures
//
// User-safe messaging is built in: every error carries a
// displayMessage separate from the developer-facing message.
// Internal details are never exposed via displayMessage.
// ============================================================

// ============================================================
// 1. Error Severity
// ============================================================

/**
 * System-level error severity.
 * Controls logging, alerting, and UI presentation behaviour.
 *
 * INFO    — Non-error condition worth recording (e.g. operation not attempted).
 * WARNING — The operation succeeded but something unexpected occurred.
 * ERROR   — The operation failed; user or system action may be needed.
 * FATAL   — The operation failed catastrophically; the application is unsafe.
 */
export enum ErrorSeverity {
  INFO = 'INFO',
  WARNING = 'WARNING',
  ERROR = 'ERROR',
  FATAL = 'FATAL',
}

// ============================================================
// 2. Error Category
// ============================================================

/**
 * High-level category for grouping and filtering errors.
 *
 * USER_ERROR       — The user provided invalid input (recoverable).
 * WORKFLOW_ERROR   — A workflow/state-machine rule was violated.
 * VALIDATION_ERROR — Step-specific validation failed.
 * PERSISTENCE_ERROR— Data storage or retrieval failed.
 * SYSTEM_ERROR     — An unexpected internal failure occurred.
 */
export enum ErrorCategory {
  USER_ERROR = 'USER_ERROR',
  WORKFLOW_ERROR = 'WORKFLOW_ERROR',
  VALIDATION_ERROR = 'VALIDATION_ERROR',
  PERSISTENCE_ERROR = 'PERSISTENCE_ERROR',
  SYSTEM_ERROR = 'SYSTEM_ERROR',
}

// ============================================================
// 3. Result Type
// ============================================================

/**
 * Discriminated result type returned by every use case.
 *
 * Use `if (result.success)` for exhaustive narrowing:
 *
 *   const result = executeCommand(someCommand);
 *   if (result.success) {
 *     result.data;  // TSuccess
 *   } else {
 *     result.error; // TError
 *   }
 */
export type Result<TSuccess, TError> =
  | { success: true; data: TSuccess }
  | { success: false; error: TError; details?: unknown };

/**
 * Create a success result.
 */
export function success<T>(data: T): { success: true; data: T } {
  return { success: true, data };
}

/**
 * Create a failure result.
 */
export function failure<T>(
  error: T,
  details?: unknown,
): { success: false; error: T; details?: unknown } {
  return { success: false, error, details };
}

// ============================================================
// 4. ApplicationError Base Class
// ============================================================

/**
 * Base application error — every use-case error extends this.
 *
 * Implements APPLICATION_ARCHITECTURE.md §6.2:
 *   code, message, displayMessage, httpStatus, details
 *
 * Additionally provides:
 *   category, severity, recoverable flag
 *
 * @extends Error — native Error so instanceof Error works,
 *   and the stack trace is captured automatically.
 */
export class ApplicationError extends Error {
  /** Machine-readable error code (e.g. 'SESSION_NOT_FOUND'). */
  public readonly code: string;

  /** Human-readable message for developers — NOT user-safe. */
  public override readonly message: string;

  /** Human-readable message for end users — always user-safe. */
  public readonly displayMessage: string;

  /** HTTP status code equivalent (for API exposure). */
  public readonly httpStatus: number;

  /** High-level error category. */
  public readonly category: ErrorCategory;

  /** System severity level. */
  public readonly severity: ErrorSeverity;

  /** Whether the caller can reasonably retry the operation. */
  public readonly recoverable: boolean;

  /** Additional context (validation failures, debug info, etc.). */
  public readonly details?: unknown;

  constructor(
    code: string,
    message: string,
    displayMessage: string,
    httpStatus: number,
    category: ErrorCategory,
    severity: ErrorSeverity,
    recoverable: boolean,
    details?: unknown,
  ) {
    super(message);
    this.name = 'ApplicationError';
    this.code = code;
    this.message = message;
    this.displayMessage = displayMessage;
    this.httpStatus = httpStatus;
    this.category = category;
    this.severity = severity;
    this.recoverable = recoverable;
    this.details = details;
  }
}

// ============================================================
// 5. Specialised Error Subclasses
// ============================================================

/**
 * Error caused by invalid user input or validation failures.
 * Category: VALIDATION_ERROR | Severity: ERROR
 */
export class ValidationApplicationError extends ApplicationError {
  constructor(
    code: string,
    message: string,
    displayMessage: string,
    httpStatus: number,
    recoverable: boolean,
    details?: unknown,
  ) {
    super(
      code,
      message,
      displayMessage,
      httpStatus,
      ErrorCategory.VALIDATION_ERROR,
      ErrorSeverity.ERROR,
      recoverable,
      details,
    );
    this.name = 'ValidationApplicationError';
  }
}

/**
 * Error caused by a workflow-ordering or step-status violation.
 * Category: WORKFLOW_ERROR | Severity: ERROR
 */
export class WorkflowApplicationError extends ApplicationError {
  constructor(
    code: string,
    message: string,
    displayMessage: string,
    httpStatus: number,
    recoverable: boolean,
    details?: unknown,
  ) {
    super(
      code,
      message,
      displayMessage,
      httpStatus,
      ErrorCategory.WORKFLOW_ERROR,
      ErrorSeverity.ERROR,
      recoverable,
      details,
    );
    this.name = 'WorkflowApplicationError';
  }
}

/**
 * Error caused by an invalid state machine transition.
 * Category: WORKFLOW_ERROR | Severity: ERROR
 *
 * Distinct from WorkflowApplicationError to allow specific
 * handling of state-machine violations (e.g. cannot abandon
 * an already-completed session).
 */
export class StateMachineApplicationError extends WorkflowApplicationError {
  constructor(
    code: string,
    message: string,
    displayMessage: string,
    httpStatus: number,
    recoverable: boolean,
    details?: unknown,
  ) {
    super(code, message, displayMessage, httpStatus, recoverable, details);
    this.name = 'StateMachineApplicationError';
  }
}

/**
 * Error caused by a persistence-layer failure.
 * Category: PERSISTENCE_ERROR | Severity: ERROR
 */
export class PersistenceApplicationError extends ApplicationError {
  constructor(
    code: string,
    message: string,
    displayMessage: string,
    httpStatus: number,
    recoverable: boolean,
    details?: unknown,
  ) {
    super(
      code,
      message,
      displayMessage,
      httpStatus,
      ErrorCategory.PERSISTENCE_ERROR,
      ErrorSeverity.ERROR,
      recoverable,
      details,
    );
    this.name = 'PersistenceApplicationError';
  }
}

/**
 * Error caused by a serialisation/deserialisation failure.
 * Category: PERSISTENCE_ERROR | Severity: ERROR
 */
export class SerializationApplicationError extends ApplicationError {
  constructor(
    code: string,
    message: string,
    displayMessage: string,
    httpStatus: number,
    recoverable: boolean,
    details?: unknown,
  ) {
    super(
      code,
      message,
      displayMessage,
      httpStatus,
      ErrorCategory.PERSISTENCE_ERROR,
      ErrorSeverity.ERROR,
      recoverable,
      details,
    );
    this.name = 'SerializationApplicationError';
  }
}

/**
 * Catch-all for unexpected internal errors.
 * Category: SYSTEM_ERROR | Severity: FATAL | Code: INTERNAL_ERROR
 *
 * Always returns code 'INTERNAL_ERROR' and is never recoverable.
 */
export class UnexpectedApplicationError extends ApplicationError {
  constructor(
    message: string,
    details?: unknown,
  ) {
    super(
      'INTERNAL_ERROR',
      message,
      'An unexpected error occurred. Please try again.',
      500,
      ErrorCategory.SYSTEM_ERROR,
      ErrorSeverity.FATAL,
      false,
      details,
    );
    this.name = 'UnexpectedApplicationError';
  }
}
