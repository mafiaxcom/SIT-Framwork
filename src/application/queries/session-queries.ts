// ============================================================
// src/application/queries/session-queries.ts
//
// Session query handlers — read-only operations for retrieving
// session data.
//
// UC-S3: GetSession — returns full SessionDTO by ID.
// UC-S4: ListSessions — returns SessionSummaryDTO[] with filtering.
// ============================================================

import type { AnalysisSession, SessionId, SessionStatus } from '../../domain';
import type { SessionRepository, SessionFilter } from '../ports/session-repository-port';
import { validateInstrument } from '../../instruments';

import {
  SESSION_NOT_FOUND,
  success,
  failure,
} from '../errors';

import { toSessionDTO, toSessionSummaryDTO } from '../commands/mappers';
import type { SessionDTO, SessionSummaryDTO } from '../dtos';
import type { Result, AppError } from '../errors';

// ============================================================
// Query result types
// ============================================================

export interface GetSessionQuery {
  type: 'GET_SESSION';
  payload: {
    sessionId: SessionId;
  };
}

export interface ListSessionsQuery {
  type: 'LIST_SESSIONS';
  payload: {
    filter?: {
      status?: 'active' | 'completed' | 'abandoned' | 'all';
      instrument?: string;
    };
  };
}

export type SessionQuery = GetSessionQuery | ListSessionsQuery;

// ============================================================
// UC-S3: GetSession
// ============================================================

/**
 * Retrieve a single session by ID with full detail.
 *
 * Returns SessionDTO or SESSION_NOT_FOUND error.
 */
export function handleGetSession(
  query: GetSessionQuery,
  sessionRepo: SessionRepository,
): Result<SessionDTO, AppError> {
  const session = sessionRepo.findById(query.payload.sessionId);
  if (!session) {
    return failure(SESSION_NOT_FOUND);
  }
  return success(toSessionDTO(session));
}

// ============================================================
// UC-S4: ListSessions
// ============================================================

/**
 * Map user-facing filter values to repository filter.
 */
function mapListFilter(
  filter?: ListSessionsQuery['payload']['filter'],
): SessionFilter | undefined {
  if (!filter) return undefined;

  const result: SessionFilter = {};

  if (filter.instrument && validateInstrument(filter.instrument)) {
    result.instrument = filter.instrument;
  }

  if (filter.status && filter.status !== 'all') {
    const statusMap: Record<string, SessionStatus> = {
      active: 'IN_PROGRESS' as SessionStatus,
      completed: 'COMPLETED' as SessionStatus,
      abandoned: 'ABANDONED' as SessionStatus,
    };
    result.status = statusMap[filter.status];
  }

  return Object.keys(result).length > 0 ? result : undefined;
}

/**
 * List sessions with optional filtering.
 *
 * Returns SessionSummaryDTO[].
 */
export function handleListSessions(
  query: ListSessionsQuery,
  sessionRepo: SessionRepository,
): Result<SessionSummaryDTO[], AppError> {
  const filter = mapListFilter(query.payload.filter);
  const sessions = sessionRepo.findByFilter(filter);
  return success(sessions.map(toSessionSummaryDTO));
}
