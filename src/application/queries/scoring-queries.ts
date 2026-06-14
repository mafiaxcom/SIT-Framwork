// ============================================================
// src/application/queries/scoring-queries.ts
//
// Scoring query handlers — read-only operations for score
// retrieval and breakdown.
//
// UC-SC1: GetSessionScore — returns ScoreDTO for a session.
// UC-SC2: GetScoreBreakdown — returns detailed score breakdown.
// ============================================================

import type { SessionId } from '../../domain';
import { calculateScore } from '../../domain';
import type { SessionRepository } from '../ports/session-repository-port';

import {
  SESSION_NOT_FOUND,
  success,
  failure,
} from '../errors';

import { toScoreDTO } from '../commands/mappers';
import type { ScoreDTO } from '../dtos';
import type { Result, AppError } from '../errors';

// ============================================================
// Query types
// ============================================================

export interface GetSessionScoreQuery {
  type: 'GET_SESSION_SCORE';
  payload: {
    sessionId: SessionId;
  };
}

export type ScoringQuery = GetSessionScoreQuery;

// ============================================================
// UC-SC1: GetSessionScore
// ============================================================

/**
 * Retrieve the process-adherence score for a session.
 *
 * For completed sessions, returns the stored score (final).
 * For in-progress sessions, computes a provisional score on
 * the fly (marked isFinal: false).
 */
export function handleGetSessionScore(
  query: GetSessionScoreQuery,
  sessionRepo: SessionRepository,
): Result<ScoreDTO, AppError> {
  const session = sessionRepo.findById(query.payload.sessionId);
  if (!session) {
    return failure(SESSION_NOT_FOUND);
  }

  const isFinal = session.status === 'COMPLETED';
  const scoreData = session.score ?? calculateScore(session);

  return success(toScoreDTO(scoreData, isFinal, query.payload.sessionId));
}
