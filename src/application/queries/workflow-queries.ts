// ============================================================
// src/application/queries/workflow-queries.ts
//
// Workflow query handlers — read-only operations for workflow
// state inspection.
//
// UC-W5: GetCurrentStep — returns the current active step.
// ============================================================

import type { SessionId } from '../../domain';
import { getCurrentStep, getSessionProgress } from '../../domain';
import type { SessionRepository } from '../ports/session-repository-port';

import {
  SESSION_NOT_FOUND,
  success,
  failure,
} from '../errors';

import { toStepDTO } from '../commands/mappers';
import type { StepDTO } from '../dtos';
import type { Result, AppError } from '../errors';

// ============================================================
// Query types
// ============================================================

export interface GetCurrentStepQuery {
  type: 'GET_CURRENT_STEP';
  payload: {
    sessionId: SessionId;
  };
}

export type WorkflowQuery = GetCurrentStepQuery;

// ============================================================
// UC-W5: GetCurrentStep
// ============================================================

/**
 * Retrieve the current active step for a session.
 *
 * Delegates to domain.getCurrentStep() to determine which step
 * the trader should be working on.
 */
export function handleGetCurrentStep(
  query: GetCurrentStepQuery,
  sessionRepo: SessionRepository,
): Result<StepDTO, AppError> {
  const session = sessionRepo.findById(query.payload.sessionId);
  if (!session) {
    return failure(SESSION_NOT_FOUND);
  }

  try {
    const step = getCurrentStep(session);
    return success(toStepDTO(step));
  } catch (error) {
    // Session may be completed or abandoned — return the last
    // completed step in that case.
    const progress = getSessionProgress(session);
    const lastCompleted = [...session.steps]
      .reverse()
      .find((s) => s.status === 'COMPLETED');
    if (lastCompleted) {
      return success(toStepDTO(lastCompleted));
    }
    throw error;
  }
}
