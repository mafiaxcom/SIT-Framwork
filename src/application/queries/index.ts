// ============================================================
// src/application/queries/index.ts
//
// Queries barrel export.
//
// Re-exports query types, handlers, and dispatcher.
// ============================================================

export type { Query, QueryResult } from './query-dispatcher';
export { dispatchQuery, createQueryDispatcher } from './query-dispatcher';

export type {
  GetSessionQuery,
  ListSessionsQuery,
  SessionQuery,
} from './session-queries';
export { handleGetSession, handleListSessions } from './session-queries';

export type {
  GetCurrentStepQuery,
  WorkflowQuery,
} from './workflow-queries';
export { handleGetCurrentStep } from './workflow-queries';

export type {
  GetSessionScoreQuery,
  ScoringQuery,
} from './scoring-queries';
export { handleGetSessionScore } from './scoring-queries';

export type {
  GetJournalEntryQuery,
  JournalQuery,
} from './journal-queries';
export { handleGetJournalEntry } from './journal-queries';
