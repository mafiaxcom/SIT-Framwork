// ============================================================
// src/application/queries/query-dispatcher.ts
//
// Query Dispatcher — routes queries to their handlers by type.
//
// Provides:
//   - createQueryDispatcher() — registers all handlers and
//     returns a dispatch function.
// ============================================================

import type { SessionRepository } from '../ports/session-repository-port';
import type { Result, AppError } from '../errors';

import {
  handleGetSession,
  handleListSessions,
} from './session-queries';
import type { SessionQuery } from './session-queries';
import type { SessionDTO, SessionSummaryDTO } from '../dtos';

import {
  handleGetCurrentStep,
} from './workflow-queries';
import type { WorkflowQuery } from './workflow-queries';
import type { StepDTO } from '../dtos';

import {
  handleGetSessionScore,
} from './scoring-queries';
import type { ScoringQuery } from './scoring-queries';
import type { ScoreDTO } from '../dtos';

import {
  handleGetJournalEntry,
} from './journal-queries';
import type { JournalQuery } from './journal-queries';
import type { JournalDTO } from '../dtos';

// ============================================================
// Query Union Type
// ============================================================

export type Query =
  | SessionQuery
  | WorkflowQuery
  | ScoringQuery
  | JournalQuery;

// ============================================================
// Query Result Union
// ============================================================

export type QueryResult =
  | Result<SessionDTO, AppError>
  | Result<SessionSummaryDTO[], AppError>
  | Result<StepDTO, AppError>
  | Result<ScoreDTO, AppError>
  | Result<JournalDTO, AppError>;

// ============================================================
// Dispatcher
// ============================================================

/**
 * Dispatch a query to the appropriate handler.
 *
 * @param query       The query to dispatch.
 * @param sessionRepo The SessionRepository for data access.
 * @returns           The result from the matched handler.
 */
export function dispatchQuery(
  query: Query,
  sessionRepo: SessionRepository,
): QueryResult {
  switch (query.type) {
    case 'GET_SESSION':
      return handleGetSession(query, sessionRepo);
    case 'LIST_SESSIONS':
      return handleListSessions(query, sessionRepo);
    case 'GET_CURRENT_STEP':
      return handleGetCurrentStep(query, sessionRepo);
    case 'GET_SESSION_SCORE':
      return handleGetSessionScore(query, sessionRepo);
    case 'GET_JOURNAL_ENTRY':
      return handleGetJournalEntry(query, sessionRepo);
    default:
      throw new Error(`Unknown query type: ${(query as any).type}`);
  }
}

/**
 * Create a dispatch function with pre-bound SessionRepository.
 */
export function createQueryDispatcher(sessionRepo: SessionRepository) {
  return (query: Query): QueryResult => {
    return dispatchQuery(query, sessionRepo);
  };
}
