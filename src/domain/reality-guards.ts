// ============================================================
// src/domain/reality-guards.ts
//
// Pure guard-condition functions for the Reality Workflow.
//
// SOURCE: WORKFLOW_REALITY_STATEMACHINE.md §9 (Guard Conditions)
//         WORKFLOW_REALITY_DOMAIN.md §7 (Validation Rules)
//
// DESIGN RULES:
//   1. Every guard is a pure function.
//   2. Every guard returns a GuardResult (allowed + reason).
//   3. No side effects. No mutations. No persistence calls.
//   4. Guards check preconditions only — they do NOT execute transitions.
// ============================================================

import {
  SessionStatus,
  SessionPhase,
  PhaseStatus,
  ComponentStatus,
  WaitingStatus,
  EntrySequenceStatus,
  ContactStatus,
  RealityComponentId,
  RealitySession,
} from './reality-types';

import {
  LEGAL_SESSION_TRANSITIONS,
  LEGAL_PHASE_TRANSITIONS,
  LEGAL_COMPONENT_TRANSITIONS,
  LEGAL_WAITING_TRANSITIONS,
  LEGAL_ENTRY_TRANSITIONS,
  LEGAL_PHASE_TO_PHASE_TRANSITIONS,
  PHASE_COMPONENT_ORDER,
} from './reality-state-machine';

// ============================================================
// Guard Result Type
// ============================================================

/** Result of a guard condition check. */
export interface GuardResult {
  allowed: boolean;
  reason: string;
}

/** Convenience — a passing guard. */
export const GUARD_PASS: GuardResult = { allowed: true, reason: '' };

/** Convenience — create a failing guard with a reason. */
export function guardFail(reason: string): GuardResult {
  return { allowed: false, reason };
}

// ============================================================
// 1. Session-Level Guards
//
// Per WORKFLOW_REALITY_STATEMACHINE.md §9 — Session-Level Guards:
//   G-SESSION-START: No other active session for this instrument
//   G-PHASE-TRANSITION: Current phase is COMPLETED
//   G-COMPLETION: All components in current phase are COMPLETED
// ============================================================

/**
 * G-PHASE-TRANSITION: Check whether a phase-to-phase transition is legal.
 * The target phase must be a legal next phase from the current phase.
 */
export function canTransitionPhase(
  currentPhase: SessionPhase,
  targetPhase: SessionPhase,
): GuardResult {
  const allowedNext = LEGAL_PHASE_TO_PHASE_TRANSITIONS.get(currentPhase);
  if (!allowedNext) {
    return guardFail(`Phase ${currentPhase} has no defined transitions.`);
  }
  if ((allowedNext as (SessionPhase | null)[]).includes(targetPhase)) {
    return GUARD_PASS;
  }
  return guardFail(
    `Cannot transition from ${currentPhase} to ${targetPhase}. Allowed: ${allowedNext.join(', ') ?? 'none'}.`,
  );
}

/**
 * G-COMPLETION: Check whether all components in the current phase are COMPLETED.
 * Uses the component order from the state machine spec.
 */
export function canCompletePhase(
  currentPhase: SessionPhase,
  componentStatuses: Map<RealityComponentId, ComponentStatus>,
): GuardResult {
  const componentOrder = PHASE_COMPONENT_ORDER.get(currentPhase);
  if (!componentOrder || componentOrder.length === 0) {
    // Waiting phase has no components — completion check is different
    return currentPhase === SessionPhase.WAITING
      ? GUARD_PASS
      : guardFail(`Phase ${currentPhase} has no defined components.`);
  }

  for (const componentId of componentOrder) {
    const status = componentStatuses.get(componentId);
    if (status !== ComponentStatus.COMPLETED) {
      return guardFail(
        `Component ${componentId} is not COMPLETED (status: ${status ?? 'undefined'}). Cannot complete phase ${currentPhase}.`,
      );
    }
  }

  return GUARD_PASS;
}

/**
 * G-SESSION-START: Check whether a new session can be created for an instrument.
 * (Initial guard — always passes for a fresh session.)
 */
export function canStartSession(): GuardResult {
  return GUARD_PASS;
}

// ============================================================
// 2. Session Status Transition Guards
//
// Per WORKFLOW_REALITY_STATEMACHINE.md §7:
//   Session status must follow the defined legal transitions.
// ============================================================

/**
 * Check whether a session status transition is legal.
 */
export function canTransitionSessionStatus(
  current: SessionStatus,
  next: SessionStatus,
): GuardResult {
  const allowedNext = LEGAL_SESSION_TRANSITIONS.get(current);
  if (!allowedNext) {
    return guardFail(`Session status ${current} is terminal — no transitions allowed.`);
  }
  if (allowedNext.includes(next)) {
    return GUARD_PASS;
  }
  return guardFail(
    `Cannot transition session from ${current} to ${next}. Allowed: ${allowedNext.join(', ')}.`,
  );
}

// ============================================================
// 3. Phase/Component Status Transition Guards
//
// Per WORKFLOW_REALITY_STATEMACHINE.md §9 — Component-Level Guards:
//   G-COMPONENT-AVAILABLE: All dependency components COMPLETED
//   G-COMPONENT-VALIDATE: All validation rules pass
//   G-COMPONENT-INVALIDATE: Prior component not IN_PROGRESS
// ============================================================

/**
 * Check whether a phase status transition is legal.
 */
export function canTransitionPhaseStatus(
  current: PhaseStatus,
  next: PhaseStatus,
): GuardResult {
  const allowedNext = LEGAL_PHASE_TRANSITIONS.get(current);
  if (!allowedNext) {
    return guardFail(`Phase status ${current} is terminal.`);
  }
  if (allowedNext.includes(next)) {
    return GUARD_PASS;
  }
  return guardFail(
    `Cannot transition phase from ${current} to ${next}. Allowed: ${allowedNext.join(', ')}.`,
  );
}

/**
 * Check whether a component status transition is legal.
 */
export function canTransitionComponentStatus(
  current: ComponentStatus,
  next: ComponentStatus,
): GuardResult {
  const allowedNext = LEGAL_COMPONENT_TRANSITIONS.get(current);
  if (!allowedNext) {
    return guardFail(`Component status ${current} is terminal.`);
  }
  if (allowedNext.includes(next)) {
    return GUARD_PASS;
  }
  return guardFail(
    `Cannot transition component from ${current} to ${next}. Allowed: ${allowedNext.join(', ')}.`,
  );
}

/**
 * G-COMPONENT-AVAILABLE: A component can only transition to AVAILABLE
 * when all preceding components in the same phase are COMPLETED.
 */
export function canUnlockComponent(
  phase: SessionPhase,
  componentId: RealityComponentId,
  componentStatuses: Map<RealityComponentId, ComponentStatus>,
): GuardResult {
  const order = PHASE_COMPONENT_ORDER.get(phase);
  if (!order) {
    return guardFail(`Phase ${phase} has no component order defined.`);
  }

  const componentIndex = order.indexOf(componentId);
  if (componentIndex === -1) {
    return guardFail(`Component ${componentId} is not in phase ${phase} ordering.`);
  }

  // First component in a phase is always unlockable
  if (componentIndex === 0) {
    return GUARD_PASS;
  }

  // All prior components must be COMPLETED
  for (let i = 0; i < componentIndex; i++) {
    const priorId = order[i];
    const priorStatus = componentStatuses.get(priorId);
    if (priorStatus !== ComponentStatus.COMPLETED) {
      return guardFail(
        `Cannot unlock ${componentId}: prior component ${priorId} is not COMPLETED (status: ${priorStatus ?? 'undefined'}).`,
      );
    }
  }

  return GUARD_PASS;
}

// ============================================================
// 4. Waiting Phase Guards
//
// Per WORKFLOW_REALITY_STATEMACHINE.md §4:
//   G-PHASE-B1-ENTER: Phase A is COMPLETED
//   G-PHASE-B1-EXIT: Price contact event fires OR invalidation
//   G-PHASE-B2-ENTER: Price contact status is "contacted"
// ============================================================

/**
 * Check whether a waiting status transition is legal.
 */
export function canTransitionWaitingStatus(
  current: WaitingStatus,
  next: WaitingStatus,
): GuardResult {
  const allowedNext = LEGAL_WAITING_TRANSITIONS.get(current);
  if (!allowedNext) {
    return guardFail(`Waiting status ${current} is terminal.`);
  }
  if (allowedNext.includes(next)) {
    return GUARD_PASS;
  }
  return guardFail(
    `Cannot transition waiting from ${current} to ${next}. Allowed: ${allowedNext.join(', ')}.`,
  );
}

/**
 * G-PHASE-B1-ENTER: Can the session enter the waiting phase?
 * Requires Phase A (planning) to be complete.
 */
export function canEnterWaiting(session: RealitySession): GuardResult {
  if (session.currentPhase !== SessionPhase.PLANNING) {
    return guardFail(`Cannot enter waiting: current phase is ${session.currentPhase}, not PLANNING.`);
  }
  if (session.topDownAnalysis === null) {
    return guardFail('Cannot enter waiting: top-down analysis (Phase A) is not complete.');
  }
  return GUARD_PASS;
}

/**
 * G-PHASE-B2-ENTER: Can execution begin from waiting?
 * Requires price to have arrived at the KPOI (contact status = contacted).
 */
export function canEnterExecution(session: RealitySession): GuardResult {
  if (session.currentPhase !== SessionPhase.WAITING) {
    return guardFail(`Cannot enter execution: current phase is ${session.currentPhase}, not WAITING.`);
  }
  if (session.poiContact === null || session.poiContact.contactStatus !== ContactStatus.CONTACTED) {
    return guardFail('Cannot enter execution: price has not contacted the KPOI.');
  }
  return GUARD_PASS;
}

// ============================================================
// 5. Entry Sequence Guards
//
// Per WORKFLOW_REALITY_STATEMACHINE.md §9 — Entry Sequence Guards:
//   G-ENTRY-PROGRESSION: Step N completed before step N+1
//   G-ENTRY-DIRECTION: Entry direction matches Phase A final bias (non-blocking)
//   G-ENTRY-SL-LEVEL: Stop loss references a derived level
// ============================================================

/**
 * Check whether an entry sequence status transition is legal.
 */
export function canTransitionEntryStatus(
  current: EntrySequenceStatus,
  next: EntrySequenceStatus,
): GuardResult {
  const allowedNext = LEGAL_ENTRY_TRANSITIONS.get(current);
  if (!allowedNext) {
    return guardFail(`Entry sequence status ${current} is terminal.`);
  }
  if (allowedNext.includes(next)) {
    return GUARD_PASS;
  }
  return guardFail(
    `Cannot transition entry from ${current} to ${next}. Allowed: ${allowedNext.join(', ')}.`,
  );
}

/**
 * G-ENTRY-PROGRESSION: Strict progression guard.
 * For forward progression (not going back), each step must be taken in order.
 * This enforces: awaiting_break → break → awaiting_retest → retest → ...
 */
export function canAdvanceEntrySequence(
  current: EntrySequenceStatus,
  next: EntrySequenceStatus,
): GuardResult {
  // First check if the transition is even legal
  const baseCheck = canTransitionEntryStatus(current, next);
  if (!baseCheck.allowed) {
    return baseCheck;
  }

  // Define the strict forward progression order
  const progressionOrder: EntrySequenceStatus[] = [
    EntrySequenceStatus.AWAITING_BREAK,
    EntrySequenceStatus.BREAK_CONFIRMED,
    EntrySequenceStatus.AWAITING_RETEST,
    EntrySequenceStatus.RETEST_CONFIRMED,
    EntrySequenceStatus.AWAITING_REJECTION,
    EntrySequenceStatus.REJECTION_CONFIRMED,
    EntrySequenceStatus.ENTRY_READY,
    EntrySequenceStatus.ENTERED,
  ];

  const currentIndex = progressionOrder.indexOf(current);
  const nextIndex = progressionOrder.indexOf(next);

  // Going backwards in progression is allowed (re-observing)
  if (nextIndex < currentIndex) {
    return GUARD_PASS;
  }

  // Forward progression must go to the immediate next step
  if (nextIndex === currentIndex + 1) {
    return GUARD_PASS;
  }

  // Skipping steps is illegal
  if (nextIndex > currentIndex + 1) {
    return guardFail(
      `Cannot skip entry progression step: ${current} → ${next}. Expected: ${progressionOrder[currentIndex + 1]}.`,
    );
  }

  return GUARD_PASS;
}

/**
 * G-ENTRY-DIRECTION: Entry direction must match Phase A final bias.
 * This is a non-blocking warning per the spec.
 */
export function checkEntryDirection(
  tradeDirection: 'LONG' | 'SHORT',
  phaseBias: 'BULLISH' | 'BEARISH' | 'SIDEWAYS',
): GuardResult {
  if (phaseBias === 'SIDEWAYS') {
    return { allowed: true, reason: 'Warning: entering during sideways bias — confirm confluence.' };
  }
  const longMatch = tradeDirection === 'LONG' && phaseBias === 'BULLISH';
  const shortMatch = tradeDirection === 'SHORT' && phaseBias === 'BEARISH';
  if (!longMatch && !shortMatch) {
    return { allowed: true, reason: `Warning: trade direction ${tradeDirection} does not match Phase A bias ${phaseBias}.` };
  }
  return GUARD_PASS;
}

// ============================================================
// 6. Edge Case Guards
//
// Per WORKFLOW_REALITY_STATEMACHINE.md (Edge Case):
//   G-B2-TO-WAITING: Entry progression < entered AND KPOI not invalidated
// ============================================================

/**
 * G-B2-TO-WAITING: Can the session return from execution to waiting?
 * Only allowed if the entry sequence has not reached ENTERED and the KPOI
 * has not been invalidated.
 */
export function canReturnToWaiting(
  entryStatus: EntrySequenceStatus,
  kpoiInvalidated: boolean,
): GuardResult {
  if (entryStatus === EntrySequenceStatus.ENTERED) {
    return guardFail('Cannot return to waiting: trade has already been entered.');
  }
  if (kpoiInvalidated) {
    return guardFail('Cannot return to waiting: KPOI has been invalidated. Return to planning.');
  }
  return GUARD_PASS;
}

// ============================================================
// 7. Validation Rule Guards (Hook Points)
//
// Per WORKFLOW_REALITY_DOMAIN.md §7 — these are the guard hooks
// that the Phase 3 validation engine will call.
//
// Each guard checks whether the precondition for a specific
// validation rule is met. They are pure and stateless.
// ============================================================

/**
 * V-WAIT-1: Observation timestamp must be present.
 */
export function validateWaitObservationTimestamp(timestamp: Date | null | undefined): GuardResult {
  if (!timestamp) {
    return guardFail('Each waiting observation requires a timestamp.');
  }
  return GUARD_PASS;
}

/**
 * V-WAIT-2: Observation note must be non-empty (≥ 10 chars).
 */
export function validateWaitObservationNote(note: string): GuardResult {
  if (!note || note.trim().length < 10) {
    return guardFail('Each waiting observation requires a descriptive note (minimum 10 characters).');
  }
  return GUARD_PASS;
}

/**
 * V-WAIT-3: Observation price must be a valid positive number.
 */
export function validateWaitObservationPrice(price: number): GuardResult {
  if (typeof price !== 'number' || isNaN(price) || price <= 0) {
    return guardFail('Each waiting observation requires a valid positive market price.');
  }
  return GUARD_PASS;
}

/**
 * V-ENTRY-6: Break must be observed before retest can be recorded.
 */
export function validateBreakBeforeRetest(
  breakObservedAt: Date | null,
): GuardResult {
  if (breakObservedAt === null) {
    return guardFail('Level must be broken before a retest can be recorded.');
  }
  return GUARD_PASS;
}

/**
 * V-ENTRY-7: Retest must be observed before rejection can be assessed.
 */
export function validateRetestBeforeRejection(
  retestObserved: boolean,
): GuardResult {
  if (!retestObserved) {
    return guardFail('Retest must be observed before assessing rejection quality.');
  }
  return GUARD_PASS;
}
