// ============================================================
// src/application/commands/index.ts
//
// Commands barrel export.
//
// Re-exports command types, handlers, mappers, and dispatcher.
// ============================================================

// Command type definitions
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
} from './command-types';

// Command dispatcher
export { dispatch, createDispatcher } from './command-dispatcher';

// DTO mappers
export {
  toSessionDTO,
  toStepDTO,
  toScoreDTO,
  toJournalDTO,
  toValidationResultDTO,
  toSessionSummaryDTO,
} from './mappers';

// Command handlers (for direct use in tests)
export { handleCreateSession, handleAbandonSession } from './session-commands';
export {
  handleStartStep,
  handleCompleteStep,
  handleEditStep,
  handleAbandonStep,
} from './workflow-commands';
export { handleCreateJournalEntry } from './journal-commands';
