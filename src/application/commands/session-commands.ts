// ============================================================
// src/application/commands/session-commands.ts
//
// Session command handlers — UC-S1 (CreateSession) and UC-S2
// (AbandonSession).
//
// Each handler follows the pattern:
//   1. Validate input
//   2. Check preconditions via repository
//   3. Delegate to domain
//   4. Persist result
//   5. Emit domain event
//   6. Return DTO
// ============================================================

import {
  createSession as domainCreateSession,
  abandonSession as domainAbandonSession,
  createSessionCreatedEvent,
  createSessionAbandonedEvent,
  VALID_TIMEFRAMES,
} from '../../domain';

import { validateInstrument } from '../../instruments';

import {
  INVALID_INSTRUMENT,
  INVALID_TIMEFRAME,
  SESSION_ALREADY_ACTIVE,
  SESSION_NOT_FOUND,
  success,
  failure,
  mapDomainError,
  isDomainError,
} from '../errors';

import type { CreateSessionCommand, AbandonSessionCommand, HandlerDeps } from './command-types';
import { toSessionDTO } from './mappers';

// ============================================================
// UC-S1: CreateSession
// ============================================================

/**
 * Create a new AnalysisSession.
 *
 * Validates:
 *   - instrument is non-empty
 *   - timeframe is in VALID_TIMEFRAMES
 *   - no active session exists for this instrument+timeframe
 *
 * Delegates to domain.createSession() then persists and emits event.
 */
export function handleCreateSession(
  command: CreateSessionCommand,
  deps: HandlerDeps,
) {
  const { instrument, timeframe } = command.payload;

  // 1. Validate instrument
  if (!instrument || !validateInstrument(instrument)) {
    return failure(INVALID_INSTRUMENT);
  }

  // 2. Validate timeframe
  if (!VALID_TIMEFRAMES.includes(timeframe)) {
    return failure(INVALID_TIMEFRAME);
  }

  // 3. Check for existing active session
  const existing = deps.sessionRepo.findActiveByInstrumentTimeframe(
    instrument,
    timeframe,
  );
  if (existing) {
    return failure(SESSION_ALREADY_ACTIVE);
  }

  // 4. Create session via domain
  const session = domainCreateSession(instrument, timeframe);

  // 5. Persist
  deps.sessionRepo.save(session);

  // 6. Emit domain event
  const event = createSessionCreatedEvent(session.sessionId, instrument, timeframe);
  deps.eventBus.publish(event);

  // 7. Return DTO
  return success(toSessionDTO(session));
}

// ============================================================
// UC-S2: AbandonSession
// ============================================================

/**
 * Abandon an in-progress session.
 *
 * Validates:
 *   - session exists
 *
 * Delegates to domain.abandonSession() then persists and emits event.
 * Domain function throws if session is not IN_PROGRESS.
 */
export function handleAbandonSession(
  command: AbandonSessionCommand,
  deps: HandlerDeps,
) {
  const { sessionId, reason } = command.payload;

  // 1. Find existing session
  const session = deps.sessionRepo.findById(sessionId);
  if (!session) {
    return failure(SESSION_NOT_FOUND);
  }

  // 2. Delegate to domain (may throw if invalid state)
  try {
    const updatedSession = domainAbandonSession(session);

    // 3. Persist
    deps.sessionRepo.save(updatedSession);

    // 4. Emit domain event
    const event = createSessionAbandonedEvent(
      updatedSession.sessionId,
      updatedSession.currentStepNumber,
      reason,
    );
    deps.eventBus.publish(event);

    // 5. Return DTO
    return success(toSessionDTO(updatedSession));
  } catch (error) {
    if (isDomainError(error)) {
      return failure(mapDomainError(error as Error, 'abandonSession'));
    }
    throw error;
  }
}
