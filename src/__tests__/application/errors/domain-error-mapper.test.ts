// ============================================================
// domain-error-mapper.test.ts
//
// Tests for mapping domain-layer thrown errors to application
// layer ApplicationError instances.
//
// Covers:
//   - Each domain error message pattern maps correctly
//   - Unknown errors fall back to UnexpectedApplicationError
//   - isDomainError recognition
//   - Non-Error values return false from isDomainError
//   - Operation context influences mapping where applicable
// ============================================================

import { describe, it, expect } from 'vitest';

import {
  mapDomainError,
  isDomainError,
} from '../../../application/errors/domain-error-mapper';

import {
  ApplicationError,
  StateMachineApplicationError,
  WorkflowApplicationError,
  ValidationApplicationError,
  UnexpectedApplicationError,
  ErrorCategory,
  ErrorSeverity,
} from '../../../application/errors/application-error';

// ============================================================
// 1. Session Status Errors
// ============================================================

describe('mapDomainError — session status errors', () => {
  it('maps abandoned session error to INVALID_SESSION_STATUS', () => {
    const error = new Error(
      "Cannot abandon session 'abc': session is in 'COMPLETED' status. Only IN_PROGRESS sessions can be abandoned.",
    );
    const result = mapDomainError(error);

    expect(result).toBeInstanceOf(StateMachineApplicationError);
    expect(result.code).toBe('INVALID_SESSION_STATUS');
    expect(result.httpStatus).toBe(409);
    expect(result.recoverable).toBe(false);
    expect(result.category).toBe(ErrorCategory.WORKFLOW_ERROR);
    expect(result.severity).toBe(ErrorSeverity.ERROR);
  });

  it('maps "Session is COMPLETED" error to INVALID_SESSION_STATUS', () => {
    const error = new Error(
      "Session 'abc' is COMPLETED. No current step.",
    );
    const result = mapDomainError(error);

    expect(result).toBeInstanceOf(StateMachineApplicationError);
    expect(result.code).toBe('INVALID_SESSION_STATUS');
  });

  it('maps "session is in X status" error to INVALID_SESSION_STATUS', () => {
    const error = new Error(
      "Cannot start step 'htf_bias': session 'abc' is in 'ABANDONED' status. Session must be IN_PROGRESS.",
    );
    const result = mapDomainError(error);

    expect(result).toBeInstanceOf(StateMachineApplicationError);
    expect(result.code).toBe('INVALID_SESSION_STATUS');
  });
});

// ============================================================
// 2. Prior Steps Not Completed
// ============================================================

describe('mapDomainError — prior steps not completed', () => {
  it('maps to PRIOR_STEPS_NOT_COMPLETED', () => {
    const error = new Error(
      "Cannot start step 'htf_poi': not all prior steps are COMPLETED. All preceding steps must be completed before this step can be started.",
    );
    const result = mapDomainError(error);

    expect(result).toBeInstanceOf(WorkflowApplicationError);
    expect(result.code).toBe('PRIOR_STEPS_NOT_COMPLETED');
    expect(result.httpStatus).toBe(409);
    expect(result.recoverable).toBe(true);
  });

  it('maps from completeStep as well', () => {
    const error = new Error(
      "Cannot complete step 'htf_poi': not all prior steps are COMPLETED. All preceding steps must be completed before this step can be completed.",
    );
    const result = mapDomainError(error, 'completeStep');

    expect(result.code).toBe('PRIOR_STEPS_NOT_COMPLETED');
    expect(result.recoverable).toBe(true);
  });
});

// ============================================================
// 3. Step Status Errors
// ============================================================

describe('mapDomainError — step status: not AVAILABLE', () => {
  it('maps to STEP_NOT_AVAILABLE', () => {
    const error = new Error(
      "Cannot start step 'htf_bias': step is in 'LOCKED' status. Only AVAILABLE steps can be started.",
    );
    const result = mapDomainError(error);

    expect(result).toBeInstanceOf(WorkflowApplicationError);
    expect(result.code).toBe('STEP_NOT_AVAILABLE');
    expect(result.httpStatus).toBe(409);
    expect(result.recoverable).toBe(true);
  });
});

describe('mapDomainError — step status: not IN_PROGRESS', () => {
  it('maps to STEP_NOT_IN_PROGRESS', () => {
    const error = new Error(
      "Cannot complete step 'htf_bias': step is in 'LOCKED' status. Only IN_PROGRESS steps can be completed.",
    );
    const result = mapDomainError(error);

    expect(result).toBeInstanceOf(WorkflowApplicationError);
    expect(result.code).toBe('STEP_NOT_IN_PROGRESS');
    expect(result.httpStatus).toBe(409);
    expect(result.recoverable).toBe(true);
  });

  it('also maps from abandonStep', () => {
    const error = new Error(
      "Cannot abandon step 'htf_bias': step is in 'LOCKED' status. Only IN_PROGRESS steps can be abandoned.",
    );
    const result = mapDomainError(error, 'abandonStep');

    expect(result.code).toBe('STEP_NOT_IN_PROGRESS');
  });
});

describe('mapDomainError — step status: not COMPLETED', () => {
  it('maps to STEP_NOT_COMPLETED', () => {
    const error = new Error(
      "Cannot invalidate from step 'htf_bias': step is in 'AVAILABLE' status. Only COMPLETED steps can be reopened for editing.",
    );
    const result = mapDomainError(error);

    expect(result).toBeInstanceOf(WorkflowApplicationError);
    expect(result.code).toBe('STEP_NOT_COMPLETED');
    expect(result.httpStatus).toBe(409);
    expect(result.recoverable).toBe(true);
  });
});

// ============================================================
// 4. Timestamp Violation
// ============================================================

describe('mapDomainError — timestamp violation', () => {
  it('maps to TIMESTAMP_VIOLATION', () => {
    const error = new Error(
      "Cannot complete step 'htf_poi': completedAt (2024-01-02T00:00:00.000Z) is before prior step's completedAt (2024-01-01T00:00:00.000Z). Timestamps must be monotonically non-decreasing.",
    );
    const result = mapDomainError(error);

    expect(result).toBeInstanceOf(ValidationApplicationError);
    expect(result.code).toBe('TIMESTAMP_VIOLATION');
    expect(result.httpStatus).toBe(409);
    expect(result.recoverable).toBe(false);
  });
});

// ============================================================
// 5. All Steps Completed
// ============================================================

describe('mapDomainError — all steps completed', () => {
  it('maps to INVALID_SESSION_STATUS', () => {
    const error = new Error(
      "Session 'abc' has all steps COMPLETED but is not marked COMPLETED. Call completeSession() to finalise.",
    );
    const result = mapDomainError(error);

    expect(result).toBeInstanceOf(StateMachineApplicationError);
    expect(result.code).toBe('INVALID_SESSION_STATUS');
    expect(result.httpStatus).toBe(409);
  });
});

// ============================================================
// 6. Unknown / Unrecognised Errors
// ============================================================

describe('mapDomainError — unknown errors', () => {
  it('maps unrecognised domain error to UnexpectedApplicationError', () => {
    const error = new Error('Something completely unexpected happened in the domain layer.');
    const result = mapDomainError(error, 'startStep');

    expect(result).toBeInstanceOf(UnexpectedApplicationError);
    expect(result.code).toBe('INTERNAL_ERROR');
    expect(result.httpStatus).toBe(500);
    expect(result.category).toBe(ErrorCategory.SYSTEM_ERROR);
    expect(result.severity).toBe(ErrorSeverity.FATAL);
    expect(result.recoverable).toBe(false);
    expect(result.displayMessage).toBe('An unexpected error occurred. Please try again.');
  });

  it('includes original error message in developer message', () => {
    const error = new Error('Original error message');
    const result = mapDomainError(error, 'completeStep');

    expect(result.message).toContain('Original error message');
    expect(result.message).toContain('completeStep');
  });
});

// ============================================================
// 7. isDomainError
// ============================================================

describe('isDomainError', () => {
  it('returns true for matched session error', () => {
    const error = new Error("session is in 'ABANDONED' status");
    expect(isDomainError(error)).toBe(true);
  });

  it('returns true for prior steps error', () => {
    const error = new Error('not all prior steps are COMPLETED');
    expect(isDomainError(error)).toBe(true);
  });

  it('returns true for step status error', () => {
    const error = new Error("step is in 'LOCKED' status. Only AVAILABLE steps");
    expect(isDomainError(error)).toBe(true);
  });

  it('returns false for unknown error message', () => {
    const error = new Error('Completely unknown error');
    expect(isDomainError(error)).toBe(false);
  });

  it('returns false for non-Error values', () => {
    expect(isDomainError(null)).toBe(false);
    expect(isDomainError(undefined)).toBe(false);
    expect(isDomainError('string error')).toBe(false);
    expect(isDomainError(42)).toBe(false);
    expect(isDomainError({ message: 'fake error' })).toBe(false);
  });
});
