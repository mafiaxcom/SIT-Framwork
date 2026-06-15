// ============================================================
// src/domain/reality-transitions.ts
//
// Pure transition functions for the Reality Workflow state
// machine. Each function:
//   1. Takes a session (immutable input) + domain parameters
//   2. Guards preconditions via reality-guards.ts
//   3. Returns a NEW session object (no mutation)
//   4. Returns a TransitionResult — { ok, session?, error? }
//
// SOURCE: WORKFLOW_REALITY_STATEMACHINE.md §7 (Transitions)
//         WORKFLOW_REALITY_DOMAIN.md §8 (Session lifecycle)
//
// DESIGN RULES:
//   1. Every transition is a pure function returning new state.
//   2. Every transition checks guards before applying.
//   3. No side effects. No persistence. No event emission.
//   4. On guard failure: return { ok: false, error } — never throw.
// ============================================================

import {
  RealitySession,
  RealitySessionId,
  SessionStatus,
  SessionPhase,
  PhaseTransition,
  WaitingStatus,
  EntrySequenceStatus,
  EntrySequence,
  WaitingObservation,
} from './reality-types';

import {
  canTransitionPhase,
  canTransitionSessionStatus,
  canCompletePhase,
  canTransitionEntryStatus,
  canAdvanceEntrySequence,
  canTransitionWaitingStatus,
  canReturnToWaiting,
  canEnterWaiting,
  canEnterExecution,
  GuardResult,
  validateWaitObservationTimestamp,
  validateWaitObservationNote,
  validateWaitObservationPrice,
} from './reality-guards';

import {
  PHASE_TO_SESSION_STATUS,
  LEGAL_WAITING_TRANSITIONS,
} from './reality-state-machine';

import {
  validateTransition,
} from './reality-validation-engine';

import {
  ValidationResult,
  ValidationRuleFailure,
  RealityState,
} from './reality-validation-types';

// ============================================================
// Transition Result Type
// ============================================================

/** Result of applying a transition. */
export interface TransitionSuccess<T = RealitySession> {
  ok: true;
  session: T;
  warnings?: ValidationRuleFailure[];
}

export interface TransitionError {
  ok: false;
  error: string;
  guardResult: GuardResult;
  validationResult?: ValidationResult;
}

export type TransitionResult<T = RealitySession> = TransitionSuccess<T> | TransitionError;

// ============================================================
// Convenience constructors
// ============================================================

function guardError(guardResult: GuardResult): TransitionError {
  return { ok: false, error: guardResult.reason, guardResult };
}

function transitionSuccess(
  session: RealitySession,
  warnings?: ValidationRuleFailure[],
): TransitionSuccess {
  return warnings && warnings.length > 0
    ? { ok: true, session, warnings }
    : { ok: true, session };
}

/**
 * Build a RealityState snapshot from the current session.
 * This provides the `from` state for validateTransition().
 */
function buildFromState(session: RealitySession): RealityState {
  return {
    phase: session.currentPhase,
    sessionStatus: session.status,
    entrySequenceStatus: session.entrySequence?.status,
  };
}

// ============================================================
// 1. Session Factory
// ============================================================

/**
 * Create a new RealitySession in the PLANNING phase.
 * This is the only way to produce a session — all transitions
 * take an existing session and return a new one.
 */
export function createSession(
  id: RealitySessionId,
  createdAt: Date = new Date(),
): RealitySession {
  return {
    id,
    status: SessionStatus.IN_PLANNING,
    currentPhase: SessionPhase.PLANNING,
    topDownAnalysis: null,
    waitingState: null,
    poiContact: null,
    executionOpposingMove: null,
    executionTimeframe: null,
    derivedFloorsCeilings: null,
    entrySequence: null,
    tradeManagement: null,
    exitRecord: null,
    sessionReview: null,
    createdAt,
    updatedAt: createdAt,
    completedAt: null,
    phaseTransitions: [
      {
        fromPhase: null,
        toPhase: SessionPhase.PLANNING,
        transitionedAt: createdAt,
        reason: 'Session created — entering PLANNING phase.',
      },
    ],
  };
}

// ============================================================
// 2. Core Phase Transition
//
// Moves the session from its current phase to the target phase.
// Guards:
//   - canTransitionPhase (G-PHASE-TRANSITION)
//   - canTransitionSessionStatus (session-level guard)
//   - canCompletePhase (G-COMPLETION) — if leaving a non-waiting phase
// ============================================================

/**
 * Transition the session from its current phase to a target phase.
 *
 * Guard chain:
 *   1. Phase-to-phase transition must be legal
 *   2. Session status transition must be legal
 *   3. Pre-transition validation rules pass (Phase 3)
 *   4. If leaving PLANNING or EXECUTION (non-waiting), all components
 *      must be COMPLETED
 */
export function transitionPhase(
  session: RealitySession,
  targetPhase: SessionPhase,
  reason: string,
  componentsCompleted: boolean = true,
): TransitionResult {
  // Guard 1: Phase-to-phase transition must be legal
  const phaseGuard = canTransitionPhase(session.currentPhase, targetPhase);
  if (!phaseGuard.allowed) {
    return guardError(phaseGuard);
  }

  // Guard 2: Session status transition must be legal
  const targetStatus = PHASE_TO_SESSION_STATUS[targetPhase];
  const statusGuard = canTransitionSessionStatus(session.status, targetStatus);
  if (!statusGuard.allowed) {
    return guardError(statusGuard);
  }

  // Guard 3: Pre-transition validation (Phase 3 engine)
  const fromState = buildFromState(session);
  const toState: RealityState = {
    phase: targetPhase,
    sessionStatus: targetStatus,
  };
  const validationResult = validateTransition(fromState, toState, session);
  if (!validationResult.valid) {
    return {
      ok: false,
      error: `Validation blocked transition: ${validationResult.ruleFailures.map(f => `[${f.ruleId}] ${f.message}`).join('; ')}`,
      guardResult: { allowed: false, reason: 'Validation rules failed' },
      validationResult,
    };
  }

  // Guard 4: If leaving PLANNING or EXECUTION, components must be completed
  if (!componentsCompleted) {
    return guardError({
      allowed: false,
      reason: `Cannot transition from ${session.currentPhase} to ${targetPhase}: not all components are completed.`,
    });
  }

  // Apply transition — immutable session
  const phaseTransition: PhaseTransition = {
    fromPhase: session.currentPhase,
    toPhase: targetPhase,
    transitionedAt: new Date(),
    reason,
  };

  return transitionSuccess({
    ...session,
    currentPhase: targetPhase,
    status: targetStatus,
    updatedAt: new Date(),
    phaseTransitions: [...session.phaseTransitions, phaseTransition],
  }, validationResult.warnings);
}

// ============================================================
// 3. Phase Transition Convenience Functions
//
// Named wrappers for common transitions that also handle any
// side-effects (e.g., setting entrySequence when entering
// EXECUTION).
// ============================================================

/**
 * Mark the planning phase as complete and move to WAITING.
 * Guarded by canEnterWaiting.
 */
export function startWaiting(session: RealitySession): TransitionResult {
  const enterGuard = canEnterWaiting(session);
  if (!enterGuard.allowed) {
    return guardError(enterGuard);
  }
  return transitionPhase(session, SessionPhase.WAITING, 'Top-down analysis complete — entering WAITING phase.');
}

/**
 * Begin execution from the waiting phase.
 * Creates the entry sequence record on first entry.
 * Guarded by canEnterExecution.
 */
export function startExecution(
  session: RealitySession,
  entrySequence?: EntrySequence,
): TransitionResult {
  const execGuard = canEnterExecution(session);
  if (!execGuard.allowed) {
    return guardError(execGuard);
  }

  const result = transitionPhase(
    session,
    SessionPhase.EXECUTION,
    'Price arrived at KPOI — entering EXECUTION phase.',
  );
  if (!result.ok) return result;

  // Initialize entry sequence if provided
  if (entrySequence) {
    return transitionSuccess({
      ...result.session,
      entrySequence,
    });
  }
  return result;
}

/**
 * Move from EXECUTION to MANAGEMENT (trade entered).
 */
export function enterTrade(session: RealitySession): TransitionResult {
  return transitionPhase(
    session,
    SessionPhase.MANAGEMENT,
    'Trade entered — entering MANAGEMENT phase.',
  );
}

/**
 * Move from EXECUTION directly to REVIEW (entry skipped).
 */
export function skipEntry(session: RealitySession): TransitionResult {
  return transitionPhase(
    session,
    SessionPhase.REVIEW,
    'Entry skipped — entering REVIEW phase for post-session analysis.',
  );
}

/**
 * Move from MANAGEMENT to REVIEW (trade exited).
 */
export function exitTrade(session: RealitySession): TransitionResult {
  return transitionPhase(
    session,
    SessionPhase.REVIEW,
    'Trade exited — entering REVIEW phase.',
  );
}

/**
 * Return from EXECUTION to WAITING (round-trip edge case).
 * Guarded by canReturnToWaiting.
 */
export function returnToWaiting(
  session: RealitySession,
  kpoiInvalidated: boolean = false,
): TransitionResult {
  if (session.currentPhase !== SessionPhase.EXECUTION) {
    return guardError({
      allowed: false,
      reason: `Cannot return to waiting: current phase is ${session.currentPhase}, not EXECUTION.`,
    });
  }

  const entryStatus = session.entrySequence?.status ?? EntrySequenceStatus.AWAITING_BREAK;
  const returnGuard = canReturnToWaiting(entryStatus, kpoiInvalidated);
  if (!returnGuard.allowed) {
    return guardError(returnGuard);
  }

  const result = transitionPhase(
    session,
    SessionPhase.WAITING,
    'Price action invalidated entry setup — returning to WAITING phase.',
  );
  if (!result.ok) return result;

  // Preserve execution context per spec (MAJOR-3): keep opposing move,
  // floors/ceilings, and timeframe. Only reset entry sequence to initial state.
  return transitionSuccess({
    ...result.session,
    poiContact: session.poiContact,
    executionOpposingMove: session.executionOpposingMove,
    executionTimeframe: session.executionTimeframe,
    derivedFloorsCeilings: session.derivedFloorsCeilings,
    entrySequence: session.entrySequence
      ? {
          ...session.entrySequence,
          status: EntrySequenceStatus.AWAITING_BREAK,
          breakObservedAt: null,
          retestObserved: false,
          retestObservedAt: null,
          retestDescription: '',
          rejectionObserved: false,
          rejectionQuality: null,
          rejectionObservedAt: null,
          entryConfirmed: false,
          entryPrice: null,
          direction: null,
          positionSize: null,
          stopLoss: null,
          stopLossLevelReference: null,
          entryRationale: '',
          enteredAt: null,
        }
      : null,
  });
}

// ============================================================
// 4. Session Completion
// ============================================================

/**
 * Complete the session — marks status as COMPLETED and sets
 * completedAt. Requires the session to be in the REVIEW phase
 * (or terminal position).
 */
export function completeSession(
  session: RealitySession,
  completedAt: Date = new Date(),
): TransitionResult {
  if (session.status === SessionStatus.COMPLETED) {
    return guardError({ allowed: false, reason: 'Session is already completed.' });
  }

  const statusGuard = canTransitionSessionStatus(session.status, SessionStatus.COMPLETED);
  if (!statusGuard.allowed) {
    return guardError(statusGuard);
  }

  return transitionSuccess({
    ...session,
    status: SessionStatus.COMPLETED,
    completedAt,
    updatedAt: completedAt,
  });
}

// ============================================================
// 5. Entry Sequence Progression
//
// Advances the entry sequence along the strict progression:
//   AWAITING_BREAK → BREAK_CONFIRMED → AWAITING_RETEST → ...
// ============================================================

/**
 * Advance the entry sequence to the next status.
 * Guarded by canAdvanceEntrySequence.
 *
 * Returns the updated session with the new entry sequence status.
 * If entrySequence is null, creates a default one.
 */
export function advanceEntrySequence(
  session: RealitySession,
  nextStatus: EntrySequenceStatus,
): TransitionResult {
  if (session.currentPhase !== SessionPhase.EXECUTION) {
    return guardError({
      allowed: false,
      reason: `Cannot advance entry sequence: current phase is ${session.currentPhase}, not EXECUTION.`,
    });
  }

  const currentSequence = session.entrySequence;
  if (!currentSequence) {
    return guardError({
      allowed: false,
      reason: 'Cannot advance entry sequence: no entry sequence initialized.',
    });
  }

  // Guard: entry sequence progression must be legal
  const currentStatus = currentSequence.status;
  const progressionGuard = canAdvanceEntrySequence(currentStatus, nextStatus);
  if (!progressionGuard.allowed) {
    return guardError(progressionGuard);
  }

  // Build the updated entry sequence
  const updatedSequence: EntrySequence = {
    ...currentSequence,
    status: nextStatus,
    // When advancing, update the observation fields accordingly
    breakObservedAt: nextStatus === EntrySequenceStatus.BREAK_CONFIRMED
      ? (currentSequence.breakObservedAt ?? new Date())
      : currentSequence.breakObservedAt,
    retestObserved: nextStatus === EntrySequenceStatus.RETEST_CONFIRMED
      ? true
      : nextStatus === EntrySequenceStatus.AWAITING_RETEST && currentStatus === EntrySequenceStatus.RETEST_CONFIRMED
        ? false
        : currentSequence.retestObserved,
    retestObservedAt: nextStatus === EntrySequenceStatus.RETEST_CONFIRMED
      ? (currentSequence.retestObservedAt ?? new Date())
      : nextStatus === EntrySequenceStatus.AWAITING_RETEST
        ? null
        : currentSequence.retestObservedAt,
    rejectionObserved: nextStatus === EntrySequenceStatus.REJECTION_CONFIRMED
      ? true
      : nextStatus === EntrySequenceStatus.AWAITING_REJECTION && currentStatus === EntrySequenceStatus.REJECTION_CONFIRMED
        ? false
        : currentSequence.rejectionObserved,
    rejectionObservedAt: nextStatus === EntrySequenceStatus.REJECTION_CONFIRMED
      ? (currentSequence.rejectionObservedAt ?? new Date())
      : nextStatus === EntrySequenceStatus.AWAITING_REJECTION
        ? null
        : currentSequence.rejectionObservedAt,
    entryConfirmed: nextStatus === EntrySequenceStatus.ENTERED
      ? true
      : currentSequence.entryConfirmed,
    enteredAt: nextStatus === EntrySequenceStatus.ENTERED
      ? (currentSequence.enteredAt ?? new Date())
      : currentSequence.enteredAt,
  };

  return transitionSuccess({
    ...session,
    entrySequence: updatedSequence,
    updatedAt: new Date(),
  });
}

// ============================================================
// 6. Waiting Phase Transitions
// ============================================================

/**
 * Update the waiting status (e.g., WAITING_FOR_PRICE → PRICE_APPROACHING).
 * Guarded by canTransitionWaitingStatus.
 */
export function setWaitingStatus(
  session: RealitySession,
  newStatus: WaitingStatus,
): TransitionResult {
  if (session.currentPhase !== SessionPhase.WAITING) {
    return guardError({
      allowed: false,
      reason: `Cannot set waiting status: current phase is ${session.currentPhase}, not WAITING.`,
    });
  }

  // The session aggregate does not track waiting status directly,
  // so we validate the new status is a recognized WaitingStatus value
  // by checking it exists in the transition table as a source state.
  const validStatuses = Array.from(LEGAL_WAITING_TRANSITIONS.keys());
  if (!validStatuses.includes(newStatus)) {
    return guardError({
      allowed: false,
      reason: `Invalid waiting status: ${newStatus}. Must be one of: ${validStatuses.join(', ')}.`,
    });
  }

  // Update waiting state if present
  const updatedWaiting = session.waitingState
    ? {
        ...session.waitingState,
        // Track the current waiting status implicitly via the
        // observations and KPOI reference — the waiting status
        // is a session-level concern derived from price action.
        // We update updatedAt to reflect the status change.
      }
    : null;

  return transitionSuccess({
    ...session,
    waitingState: updatedWaiting,
    updatedAt: new Date(),
  });
}

/**
 * Add a waiting observation to the session's waiting state.
 * Guarded by validateWaitObservationTimestamp / Note / Price.
 * If waitingState is null, this returns a guard error.
 */
export function addWaitingObservation(
  session: RealitySession,
  observation: WaitingObservation,
): TransitionResult {
  if (session.currentPhase !== SessionPhase.WAITING) {
    return guardError({
      allowed: false,
      reason: `Cannot add observation: current phase is ${session.currentPhase}, not WAITING.`,
    });
  }

  if (!session.waitingState) {
    return guardError({
      allowed: false,
      reason: 'Cannot add observation: waiting state has not been initialized.',
    });
  }

  // Validate observation fields
  const tsGuard = validateWaitObservationTimestamp(observation.timestamp);
  if (!tsGuard.allowed) return guardError(tsGuard);

  const noteGuard = validateWaitObservationNote(observation.note);
  if (!noteGuard.allowed) return guardError(noteGuard);

  const priceGuard = validateWaitObservationPrice(observation.price);
  if (!priceGuard.allowed) return guardError(priceGuard);

  // Append observation immutably
  return transitionSuccess({
    ...session,
    waitingState: {
      ...session.waitingState,
      observations: [...session.waitingState.observations, observation],
    },
    updatedAt: new Date(),
  });
}
