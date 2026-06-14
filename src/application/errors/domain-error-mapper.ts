// ============================================================
// src/application/errors/domain-error-mapper.ts
//
// Maps domain-layer thrown errors to application-layer errors.
//
// The domain layer (src/domain/) throws native Error objects
// with descriptive messages when invariants are violated
// (invalid state transitions, guard condition failures, etc.).
//
// This mapper translates those thrown errors into typed
// ApplicationError instances with user-safe messages and
// correct HTTP status codes.
//
// The domain layer is NOT modified — all mapping is done
// here in the application layer.
// ============================================================

import {
  ApplicationError,
  UnexpectedApplicationError,
  StateMachineApplicationError,
  WorkflowApplicationError,
  ValidationApplicationError,
} from './application-error';

import {
  INVALID_SESSION_STATUS,
  PRIOR_STEPS_NOT_COMPLETED,
  STEP_NOT_AVAILABLE,
  STEP_NOT_IN_PROGRESS,
  STEP_NOT_COMPLETED,
  TIMESTAMP_VIOLATION,
} from './error-codes';

// ============================================================
// 1. Domain Error Message Patterns
//
// These constants mirror the error messages thrown by domain
// functions in src/domain/session.ts. They are used for
// pattern-matching rather than fragile string-parsing.
//
// If the domain error messages change, these patterns must be
// updated to match. This is a conscious trade-off: we keep the
// domain layer pure (no typed errors) and handle mapping here.
// ============================================================

const PATTERNS = {
  SESSION_NOT_IN_PROGRESS: /session.*?is in '(.+)' status/is,
  PRIOR_STEPS_NOT_COMPLETED: /not all prior steps are COMPLETED/i,
  STEP_NOT_AVAILABLE: /step is in '(.+)' status.*only AVAILABLE steps/is,
  STEP_NOT_IN_PROGRESS: /step is in '(.+)' status.*only IN_PROGRESS steps/is,
  STEP_NOT_COMPLETED: /step is in '(.+)' status.*only COMPLETED steps/is,
  TIMESTAMP_VIOLATION: /completedAt.*before prior step/i,
  SESSION_COMPLETED: /Session.*is COMPLETED/,
  SESSION_ABANDONED: /Session.*is ABANDONED/,
  ALL_STEPS_COMPLETED: /has all steps COMPLETED/i,
} as const;

// ============================================================
// 2. Domain Error Context
// ============================================================

/**
 * Describes the domain operation that produced the error.
 *
 * Supplying context improves mapping accuracy when multiple
 * error types could match the same error message.
 */
export type DomainOperation =
  | 'abandonSession'
  | 'completeSession'
  | 'startStep'
  | 'completeStep'
  | 'abandonStep'
  | 'invalidateStep'
  | 'invalidateFromStep'
  | 'getCurrentStep';

// ============================================================
// 3. Mapping Function
// ============================================================

/**
 * Map a domain-layer thrown Error to an ApplicationError.
 *
 * Uses pattern-matching on the error message and optional
 * operation context for disambiguation.
 *
 * If no known pattern matches, returns an UnexpectedApplicationError
 * so that internal details are never leaked to the user.
 *
 * @param error      The native Error thrown by a domain function.
 * @param operation  Optional — the domain operation being performed,
 *                   which helps disambiguate error codes.
 * @returns          An ApplicationError subclass.
 */
export function mapDomainError(
  error: Error,
  operation?: DomainOperation,
): ApplicationError {
  const message = error.message;

  // ── Session-level status errors ──────────────────────────
  // Thrown by: abandonSession, completeSession, getCurrentStep
  // Order matters: specific messages checked before general.

  if (PATTERNS.SESSION_ABANDONED.test(message)) {
    return new StateMachineApplicationError(
      'INVALID_SESSION_STATUS',
      message,
      'This action requires the session to be in progress. The session has been abandoned.',
      409,
      false,
    );
  }

  if (PATTERNS.SESSION_COMPLETED.test(message)) {
    return new StateMachineApplicationError(
      'INVALID_SESSION_STATUS',
      message,
      'This action cannot be performed on a completed session.',
      409,
      false,
    );
  }

  if (PATTERNS.SESSION_NOT_IN_PROGRESS.test(message)) {
    return new StateMachineApplicationError(
      'INVALID_SESSION_STATUS',
      message,
      'This action requires the session to be in progress. The session may already be completed or abandoned.',
      409,
      false,
    );
  }

  // ── Prior steps not completed ────────────────────────────
  // Thrown by: startStep, completeStep, abandonStep
  if (PATTERNS.PRIOR_STEPS_NOT_COMPLETED.test(message)) {
    return new WorkflowApplicationError(
      'PRIOR_STEPS_NOT_COMPLETED',
      message,
      'All previous steps must be completed before this step becomes available.',
      409,
      true,
    );
  }

  // ── Step status: not AVAILABLE ───────────────────────────
  // Thrown by: startStep
  if (PATTERNS.STEP_NOT_AVAILABLE.test(message)) {
    return new WorkflowApplicationError(
      'STEP_NOT_AVAILABLE',
      message,
      'This step cannot be started right now. Complete the previous steps first.',
      409,
      true,
    );
  }

  // ── Step status: not IN_PROGRESS ─────────────────────────
  // Thrown by: completeStep, abandonStep
  if (PATTERNS.STEP_NOT_IN_PROGRESS.test(message)) {
    return new WorkflowApplicationError(
      'STEP_NOT_IN_PROGRESS',
      message,
      'This step must be started before it can be completed.',
      409,
      true,
    );
  }

  // ── Step status: not COMPLETED ───────────────────────────
  // Thrown by: invalidateFromStep
  if (PATTERNS.STEP_NOT_COMPLETED.test(message)) {
    return new WorkflowApplicationError(
      'STEP_NOT_COMPLETED',
      message,
      'Only completed steps can be reopened for editing.',
      409,
      true,
    );
  }

  // ── Timestamp monotonicity violation ─────────────────────
  // Thrown by: completeStep
  if (PATTERNS.TIMESTAMP_VIOLATION.test(message)) {
    return new ValidationApplicationError(
      'TIMESTAMP_VIOLATION',
      message,
      'Step timestamps must be in sequence. Please try completing the steps in order.',
      409,
      false,
    );
  }

  // ── All steps completed but session not marked ───────────
  if (PATTERNS.ALL_STEPS_COMPLETED.test(message)) {
    return new StateMachineApplicationError(
      'INVALID_SESSION_STATUS',
      message,
      'The session is in an inconsistent state. Please try again.',
      409,
      false,
    );
  }

  // ── Fallback: wrap as internal error ─────────────────────
  // This ensures that unexpected domain errors never leak
  // internal details to the user.
  return new UnexpectedApplicationError(
    `Unexpected domain error during ${operation ?? 'unknown operation'}: ${error.message}`,
    { operation },
  );
}

/**
 * Determine whether an error is a domain-layer thrown error
 * (a native Error with a message matching known patterns).
 *
 * @param error  The error to check.
 * @returns      True if the error matches a known domain pattern.
 */
export function isDomainError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  return Object.values(PATTERNS).some((pattern) => pattern.test(error.message));
}
