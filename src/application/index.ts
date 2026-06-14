// ============================================================
// src/application/index.ts
//
// Application layer barrel export.
//
// Re-exports all public application types and functions.
// Consumers (infrastructure, state, UI) import from this barrel.
// ============================================================

// Error framework
export type {
  ApplicationError,
  Result,
  ErrorCodeEntry,
  DomainOperation,
  ValidationApplicationError,
  WorkflowApplicationError,
  StateMachineApplicationError,
  PersistenceApplicationError,
  SerializationApplicationError,
  UnexpectedApplicationError,
} from './errors';

export {
  success,
  failure,
  ErrorSeverity,
  ErrorCategory,
  mapDomainError,
  isDomainError,
  toUserMessage,
  toUserSafeError,
  // Error code constants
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
  // Error catalog
  ERROR_CODES,
  ALL_ERROR_CODES,
  getErrorCode,
  getErrorCodesByCategory,
  getErrorCodesBySeverity,
  getRecoverableErrors,
} from './errors';

// Port interfaces
export type {
  Clock,
  EventStore,
  SessionRepository,
  SessionFilter,
} from './ports';

// DTOs
export type {
  ValidationResultDTO,
  StepDTO,
  JournalDTO,
  ScoreDTO,
  SessionDTO,
  SessionSummaryDTO,
} from './dtos';

export {
  getScoreBucketLabel,
} from './dtos';

// Event framework
export type {
  EventBus,
  EventHandler,
  UnsubscribeFn,
} from './events';

export {
  InProcessEventBus,
  ReadModelUpdater,
  createEventPersistenceHandler,
  wireEventHandlers,
} from './events';

// Command types and dispatcher
export type {
  Command,
  CreateSessionCommand,
  AbandonSessionCommand,
  StartStepCommand,
  CompleteStepCommand,
  EditStepCommand,
  AbandonStepCommand,
  CreateJournalEntryCommand,
  CommandHandler,
  CommandHandlerRegistry,
  HandlerDeps,
} from './commands';

export {
  dispatch,
  createDispatcher,
  toSessionDTO,
  toStepDTO,
  toScoreDTO,
  toJournalDTO,
  toValidationResultDTO,
  toSessionSummaryDTO,
  handleCreateSession,
  handleAbandonSession,
  handleStartStep,
  handleCompleteStep,
  handleEditStep,
  handleAbandonStep,
  handleCreateJournalEntry,
} from './commands';

// Query types and dispatcher
export type {
  Query,
  QueryResult,
  GetSessionQuery,
  ListSessionsQuery,
  GetCurrentStepQuery,
  GetSessionScoreQuery,
  GetJournalEntryQuery,
} from './queries';

export {
  dispatchQuery,
  createQueryDispatcher,
  handleGetSession,
  handleListSessions,
  handleGetCurrentStep,
  handleGetSessionScore,
  handleGetJournalEntry,
} from './queries';
