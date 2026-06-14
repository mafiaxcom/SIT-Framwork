// ============================================================
// src/application/errors/index.ts
//
// Application error framework barrel export.
//
// Re-exports:
//   - Error types: ApplicationError hierarchy
//   - Result type and factories
//   - Error/enums: ErrorSeverity, ErrorCategory
//   - Error code entries: all 18 error code constants
//   - Error catalog: ERROR_CODES, lookup functions
//   - Domain error mapper: mapDomainError, isDomainError
//   - User-safe message utilities: toUserMessage, toUserSafeError
// ============================================================

// Error hierarchy
export {
  ApplicationError,
  ValidationApplicationError,
  WorkflowApplicationError,
  StateMachineApplicationError,
  PersistenceApplicationError,
  SerializationApplicationError,
  UnexpectedApplicationError,
} from './application-error';

// Result type & factories
export {
  type Result,
  success,
  failure,
} from './application-error';

// Enums
export {
  ErrorSeverity,
  ErrorCategory,
} from './application-error';

// Error code entry type
export {
  type ErrorCodeEntry,
} from './error-codes';

// Convenience union for command/query results
import type { ApplicationError as _ApplicationError } from './application-error';
import type { ErrorCodeEntry as _ErrorCodeEntry } from './error-codes';
export type AppError = _ApplicationError | _ErrorCodeEntry;

// Individual error code constants
export {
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

// Error catalog
export {
  ERROR_CODES,
  ALL_ERROR_CODES,
  getErrorCode,
  getErrorCodesByCategory,
  getErrorCodesBySeverity,
  getRecoverableErrors,
} from './error-catalog';

// Domain error mapper
export {
  mapDomainError,
  isDomainError,
} from './domain-error-mapper';

export type {
  DomainOperation,
} from './domain-error-mapper';

// User-safe messages
export {
  toUserMessage,
  toUserSafeError,
  DEFAULT_USER_MESSAGE,
} from './user-message';
