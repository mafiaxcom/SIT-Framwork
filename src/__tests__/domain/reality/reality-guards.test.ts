// ============================================================
// src/__tests__/domain/reality/reality-guards.test.ts
//
// Tests all guard-condition functions for the Reality Workflow.
//
// Verifies:
//   - Each guard returns a GuardResult with allowed + reason
//   - Passing guards return GUARD_PASS (allowed: true)
//   - Failing guards return guardFail with descriptive reason
//   - Edge case guards correctly reject invalid transitions
//   - Validation rule guards check preconditions
// ============================================================

import { describe, it, expect } from 'vitest';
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
  RealitySessionId,
} from '../../../domain/reality-types';

import {
  GUARD_PASS,
  guardFail,
  GuardResult,

  // Session-level guards
  canTransitionPhase,
  canCompletePhase,
  canStartSession,

  // Status transition guards
  canTransitionSessionStatus,
  canTransitionPhaseStatus,
  canTransitionComponentStatus,
  canUnlockComponent,

  // Waiting guards
  canTransitionWaitingStatus,
  canEnterWaiting,
  canEnterExecution,

  // Entry sequence guards
  canTransitionEntryStatus,
  canAdvanceEntrySequence,
  checkEntryDirection,

  // Edge case guards
  canReturnToWaiting,

  // Validation rule guards
  validateWaitObservationTimestamp,
  validateWaitObservationNote,
  validateWaitObservationPrice,
  validateBreakBeforeRetest,
  validateRetestBeforeRejection,
} from '../../../domain/reality-guards';

// ============================================================
// Helpers
// ============================================================

/** Create a minimal session in a given phase. */
function makeSession(overrides: Partial<RealitySession> = {}): RealitySession {
  return {
    id: 'ses-test-guard' as RealitySessionId,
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
    createdAt: new Date(),
    updatedAt: new Date(),
    completedAt: null,
    phaseTransitions: [],
    ...overrides,
  };
}

function expectPass(r: GuardResult) {
  expect(r.allowed).toBe(true);
}

function expectFail(r: GuardResult) {
  expect(r.allowed).toBe(false);
  expect(r.reason.length).toBeGreaterThan(0);
}

// ============================================================
// GuardResult / GUARD_PASS / guardFail
// ============================================================

describe('GuardResult basics', () => {
  it('GUARD_PASS has allowed=true and empty reason', () => {
    expect(GUARD_PASS.allowed).toBe(true);
    expect(GUARD_PASS.reason).toBe('');
  });

  it('guardFail creates a failing result', () => {
    const r = guardFail('Something is wrong.');
    expectFail(r);
    expect(r.reason).toBe('Something is wrong.');
  });
});

// ============================================================
// 1. Session-Level Guards
// ============================================================

describe('canTransitionPhase', () => {
  it('passes for legal phase transition PLANNING → WAITING', () => {
    expectPass(canTransitionPhase(SessionPhase.PLANNING, SessionPhase.WAITING));
  });

  it('passes for EXECUTION → WAITING (round-trip)', () => {
    expectPass(canTransitionPhase(SessionPhase.EXECUTION, SessionPhase.WAITING));
  });

  it('passes for EXECUTION → REVIEW (skip)', () => {
    expectPass(canTransitionPhase(SessionPhase.EXECUTION, SessionPhase.REVIEW));
  });

  it('fails for illegal transition PLANNING → REVIEW', () => {
    expectFail(canTransitionPhase(SessionPhase.PLANNING, SessionPhase.REVIEW));
  });

  it('fails for illegal transition PLANNING → MANAGEMENT', () => {
    expectFail(canTransitionPhase(SessionPhase.PLANNING, SessionPhase.MANAGEMENT));
  });

  it('fails for WAITING → MANAGEMENT (skipping execution)', () => {
    expectFail(canTransitionPhase(SessionPhase.WAITING, SessionPhase.MANAGEMENT));
  });

  it('fails for REVIEW → anything (terminal)', () => {
    expectFail(canTransitionPhase(SessionPhase.REVIEW, SessionPhase.PLANNING));
  });
});

describe('canCompletePhase', () => {
  it('passes when all components in PLANNING are COMPLETED', () => {
    const statuses = new Map<RealityComponentId, ComponentStatus>([
      [RealityComponentId.INSTRUMENT_SELECTION, ComponentStatus.COMPLETED],
      [RealityComponentId.MONTHLY_ANALYSIS, ComponentStatus.COMPLETED],
      [RealityComponentId.WEEKLY_ANALYSIS, ComponentStatus.COMPLETED],
      [RealityComponentId.DAILY_ANALYSIS, ComponentStatus.COMPLETED],
      [RealityComponentId.KPOI_IDENTIFICATION, ComponentStatus.COMPLETED],
    ]);
    expectPass(canCompletePhase(SessionPhase.PLANNING, statuses));
  });

  it('fails when any component is not COMPLETED', () => {
    const statuses = new Map<RealityComponentId, ComponentStatus>([
      [RealityComponentId.INSTRUMENT_SELECTION, ComponentStatus.COMPLETED],
      [RealityComponentId.MONTHLY_ANALYSIS, ComponentStatus.IN_PROGRESS],
      [RealityComponentId.WEEKLY_ANALYSIS, ComponentStatus.LOCKED],
      [RealityComponentId.DAILY_ANALYSIS, ComponentStatus.LOCKED],
      [RealityComponentId.KPOI_IDENTIFICATION, ComponentStatus.LOCKED],
    ]);
    expectFail(canCompletePhase(SessionPhase.PLANNING, statuses));
  });

  it('passes for WAITING phase (no components)', () => {
    expectPass(canCompletePhase(SessionPhase.WAITING, new Map()));
  });

  it('passes for WAITING phase (no component order — special case)', () => {
    expectPass(canCompletePhase(SessionPhase.WAITING, new Map()));
  });
});

describe('canStartSession', () => {
  it('always passes', () => {
    expectPass(canStartSession());
  });
});

// ============================================================
// 2. Status Transition Guards
// ============================================================

describe('canTransitionSessionStatus', () => {
  it('passes for IN_PLANNING → WAITING', () => {
    expectPass(canTransitionSessionStatus(SessionStatus.IN_PLANNING, SessionStatus.WAITING));
  });

  it('fails for IN_PLANNING → IN_TRADE (skip waiting/execution)', () => {
    expectFail(canTransitionSessionStatus(SessionStatus.IN_PLANNING, SessionStatus.IN_TRADE));
  });

  it('passes for WAITING → EXECUTING', () => {
    expectPass(canTransitionSessionStatus(SessionStatus.WAITING, SessionStatus.EXECUTING));
  });

  it('passes for WAITING → IN_PLANNING (invalidation)', () => {
    expectPass(canTransitionSessionStatus(SessionStatus.WAITING, SessionStatus.IN_PLANNING));
  });

  it('passes for EXECUTING → WAITING (round-trip)', () => {
    expectPass(canTransitionSessionStatus(SessionStatus.EXECUTING, SessionStatus.WAITING));
  });

  it('fails for WAITING → IN_TRADE (no EXECUTING transition)', () => {
    // WAITING cannot go directly to IN_TRADE — must go through EXECUTING
    expectFail(canTransitionSessionStatus(SessionStatus.WAITING, SessionStatus.IN_TRADE));
  });

  it('fails for COMPLETED (terminal)', () => {
    expectFail(canTransitionSessionStatus(SessionStatus.COMPLETED, SessionStatus.IN_PLANNING));
  });
});

describe('canTransitionPhaseStatus', () => {
  it('passes for LOCKED → AVAILABLE', () => {
    expectPass(canTransitionPhaseStatus(PhaseStatus.LOCKED, PhaseStatus.AVAILABLE));
  });

  it('passes for AVAILABLE → IN_PROGRESS', () => {
    expectPass(canTransitionPhaseStatus(PhaseStatus.AVAILABLE, PhaseStatus.IN_PROGRESS));
  });

  it('passes for COMPLETED → INVALIDATED', () => {
    expectPass(canTransitionPhaseStatus(PhaseStatus.COMPLETED, PhaseStatus.INVALIDATED));
  });

  it('fails for LOCKED → COMPLETED (skip)', () => {
    expectFail(canTransitionPhaseStatus(PhaseStatus.LOCKED, PhaseStatus.COMPLETED));
  });

  it('fails for COMPLETED → IN_PROGRESS (no regression)', () => {
    expectFail(canTransitionPhaseStatus(PhaseStatus.COMPLETED, PhaseStatus.IN_PROGRESS));
  });
});

describe('canTransitionComponentStatus', () => {
  it('mirrors phase status transitions', () => {
    expectPass(canTransitionComponentStatus(ComponentStatus.LOCKED, ComponentStatus.AVAILABLE));
    expectPass(canTransitionComponentStatus(ComponentStatus.IN_PROGRESS, ComponentStatus.COMPLETED));
    expectFail(canTransitionComponentStatus(ComponentStatus.LOCKED, ComponentStatus.IN_PROGRESS));
  });
});

describe('canUnlockComponent', () => {
  it('passes for first component in phase (no dependencies)', () => {
    const statuses = new Map<RealityComponentId, ComponentStatus>();
    expectPass(canUnlockComponent(
      SessionPhase.PLANNING,
      RealityComponentId.INSTRUMENT_SELECTION,
      statuses,
    ));
  });

  it('passes for a component when all prior components are COMPLETED', () => {
    const statuses = new Map<RealityComponentId, ComponentStatus>([
      [RealityComponentId.INSTRUMENT_SELECTION, ComponentStatus.COMPLETED],
      [RealityComponentId.MONTHLY_ANALYSIS, ComponentStatus.COMPLETED],
    ]);
    expectPass(canUnlockComponent(
      SessionPhase.PLANNING,
      RealityComponentId.WEEKLY_ANALYSIS,
      statuses,
    ));
  });

  it('fails when a prior component is still IN_PROGRESS', () => {
    const statuses = new Map<RealityComponentId, ComponentStatus>([
      [RealityComponentId.INSTRUMENT_SELECTION, ComponentStatus.COMPLETED],
      [RealityComponentId.MONTHLY_ANALYSIS, ComponentStatus.IN_PROGRESS],
    ]);
    expectFail(canUnlockComponent(
      SessionPhase.PLANNING,
      RealityComponentId.WEEKLY_ANALYSIS,
      statuses,
    ));
  });

  it('fails when a prior component is still LOCKED', () => {
    const statuses = new Map<RealityComponentId, ComponentStatus>([
      [RealityComponentId.INSTRUMENT_SELECTION, ComponentStatus.COMPLETED],
      [RealityComponentId.MONTHLY_ANALYSIS, ComponentStatus.LOCKED],
    ]);
    expectFail(canUnlockComponent(
      SessionPhase.EXECUTION,
      RealityComponentId.DROP_TO_EXECUTION_TIMEFRAME,
      statuses,
    ));
  });

  it('fails for component not in the phase order', () => {
    expectFail(canUnlockComponent(
      SessionPhase.PLANNING,
      RealityComponentId.ENTRY_SEQUENCE,
      new Map(),
    ));
  });
});

// ============================================================
// 3. Waiting Phase Guards
// ============================================================

describe('canTransitionWaitingStatus', () => {
  it('passes for WAITING_FOR_PRICE → PRICE_APPROACHING', () => {
    expectPass(canTransitionWaitingStatus(WaitingStatus.WAITING_FOR_PRICE, WaitingStatus.PRICE_APPROACHING));
  });

  it('passes for AT_KPOI → WAITING_FOR_PRICE (price retreats)', () => {
    expectPass(canTransitionWaitingStatus(WaitingStatus.AT_KPOI, WaitingStatus.WAITING_FOR_PRICE));
  });

  it('fails for WAITING_FOR_PRICE → REACTION_STARTED (skip steps)', () => {
    expectFail(canTransitionWaitingStatus(WaitingStatus.WAITING_FOR_PRICE, WaitingStatus.REACTION_STARTED));
  });
});

describe('canEnterWaiting', () => {
  it('passes when session is in PLANNING with top-down analysis complete', () => {
    const session = makeSession({
      currentPhase: SessionPhase.PLANNING,
      topDownAnalysis: {} as any,
    });
    expectPass(canEnterWaiting(session));
  });

  it('fails when top-down analysis is null', () => {
    const session = makeSession({ currentPhase: SessionPhase.PLANNING });
    expectFail(canEnterWaiting(session));
  });

  it('fails when not in PLANNING phase', () => {
    const session = makeSession({
      currentPhase: SessionPhase.EXECUTION,
      topDownAnalysis: {} as any,
    });
    expectFail(canEnterWaiting(session));
  });
});

describe('canEnterExecution', () => {
  it('passes when in WAITING with poiContact status CONTACTED', () => {
    const session = makeSession({
      currentPhase: SessionPhase.WAITING,
      poiContact: { contactStatus: ContactStatus.CONTACTED } as any,
    });
    expectPass(canEnterExecution(session));
  });

  it('fails when poiContact is null', () => {
    const session = makeSession({ currentPhase: SessionPhase.WAITING });
    expectFail(canEnterExecution(session));
  });

  it('fails when poiContact status is not CONTACTED', () => {
    const session = makeSession({
      currentPhase: SessionPhase.WAITING,
      poiContact: { contactStatus: ContactStatus.NOT_YET } as any,
    });
    expectFail(canEnterExecution(session));
  });

  it('fails when not in WAITING phase', () => {
    const session = makeSession({ currentPhase: SessionPhase.PLANNING });
    expectFail(canEnterExecution(session));
  });
});

// ============================================================
// 4. Entry Sequence Guards
// ============================================================

describe('canTransitionEntryStatus', () => {
  it('passes for AWAITING_BREAK → BREAK_CONFIRMED', () => {
    expectPass(canTransitionEntryStatus(
      EntrySequenceStatus.AWAITING_BREAK, EntrySequenceStatus.BREAK_CONFIRMED,
    ));
  });

  it('fails for AWAITING_BREAK → ENTERED (skip everything)', () => {
    expectFail(canTransitionEntryStatus(
      EntrySequenceStatus.AWAITING_BREAK, EntrySequenceStatus.ENTERED,
    ));
  });

  it('ENTERED is terminal — no transitions from it', () => {
    expectFail(canTransitionEntryStatus(
      EntrySequenceStatus.ENTERED, EntrySequenceStatus.AWAITING_BREAK,
    ));
  });
});

describe('canAdvanceEntrySequence', () => {
  it('passes for forward progression one step', () => {
    expectPass(canAdvanceEntrySequence(
      EntrySequenceStatus.AWAITING_BREAK, EntrySequenceStatus.BREAK_CONFIRMED,
    ));
    expectPass(canAdvanceEntrySequence(
      EntrySequenceStatus.BREAK_CONFIRMED, EntrySequenceStatus.AWAITING_RETEST,
    ));
    expectPass(canAdvanceEntrySequence(
      EntrySequenceStatus.RETEST_CONFIRMED, EntrySequenceStatus.AWAITING_REJECTION,
    ));
    expectPass(canAdvanceEntrySequence(
      EntrySequenceStatus.REJECTION_CONFIRMED, EntrySequenceStatus.ENTRY_READY,
    ));
    expectPass(canAdvanceEntrySequence(
      EntrySequenceStatus.ENTRY_READY, EntrySequenceStatus.ENTERED,
    ));
  });

  it('passes for regression (going back in sequence)', () => {
    expectPass(canAdvanceEntrySequence(
      EntrySequenceStatus.BREAK_CONFIRMED, EntrySequenceStatus.AWAITING_BREAK,
    ));
    expectPass(canAdvanceEntrySequence(
      EntrySequenceStatus.RETEST_CONFIRMED, EntrySequenceStatus.AWAITING_RETEST,
    ));
  });

  it('fails for skipping forward by more than one step', () => {
    expectFail(canAdvanceEntrySequence(
      EntrySequenceStatus.AWAITING_BREAK, EntrySequenceStatus.AWAITING_RETEST,
    ));
    expectFail(canAdvanceEntrySequence(
      EntrySequenceStatus.AWAITING_RETEST, EntrySequenceStatus.AWAITING_REJECTION,
    ));
  });

  it('fails for illegal transition that the base guard rejects', () => {
    expectFail(canAdvanceEntrySequence(
      EntrySequenceStatus.AWAITING_BREAK, EntrySequenceStatus.ENTERED,
    ));
  });
});

describe('checkEntryDirection', () => {
  it('passes for LONG with BULLISH bias', () => {
    const r = checkEntryDirection('LONG', 'BULLISH');
    expectPass(r);
  });

  it('passes for SHORT with BEARISH bias', () => {
    const r = checkEntryDirection('SHORT', 'BEARISH');
    expectPass(r);
  });

  it('returns warning for LONG with BEARISH bias (non-blocking)', () => {
    const r = checkEntryDirection('LONG', 'BEARISH');
    expect(r.allowed).toBe(true); // non-blocking
    expect(r.reason.length).toBeGreaterThan(0);
  });

  it('returns warning for SIDEWAYS bias', () => {
    const r = checkEntryDirection('LONG', 'SIDEWAYS');
    expect(r.allowed).toBe(true);
    expect(r.reason).toContain('Warning');
  });
});

// ============================================================
// 5. Edge Case Guards
// ============================================================

describe('canReturnToWaiting', () => {
  it('passes when entry has not reached ENTERED and KPOI is valid', () => {
    expectPass(canReturnToWaiting(EntrySequenceStatus.AWAITING_BREAK, false));
  });

  it('fails when entry status is ENTERED (cannot un-enter)', () => {
    expectFail(canReturnToWaiting(EntrySequenceStatus.ENTERED, false));
  });

  it('passes when entry is in a non-terminal state (SKIPPED gate removed per audit B8)', () => {
    expectPass(canReturnToWaiting(EntrySequenceStatus.AWAITING_BREAK, false));
  });

  it('fails when KPOI is invalidated', () => {
    expectFail(canReturnToWaiting(EntrySequenceStatus.AWAITING_BREAK, true));
  });
});

// ============================================================
// 6. Validation Rule Guards
// ============================================================

describe('validateWaitObservationTimestamp', () => {
  it('passes with a valid Date', () => {
    expectPass(validateWaitObservationTimestamp(new Date()));
  });

  it('fails with null', () => {
    expectFail(validateWaitObservationTimestamp(null));
  });

  it('fails with undefined', () => {
    expectFail(validateWaitObservationTimestamp(undefined));
  });
});

describe('validateWaitObservationNote', () => {
  it('passes with a note of 10+ characters', () => {
    expectPass(validateWaitObservationNote('Price rejected at KPOI.'));
  });

  it('fails with a short note', () => {
    expectFail(validateWaitObservationNote('Short'));
  });

  it('fails with empty string', () => {
    expectFail(validateWaitObservationNote(''));
  });

  it('fails with whitespace-only string', () => {
    expectFail(validateWaitObservationNote('   '));
  });
});

describe('validateWaitObservationPrice', () => {
  it('passes with a positive number', () => {
    expectPass(validateWaitObservationPrice(72.5));
  });

  it('fails with zero', () => {
    expectFail(validateWaitObservationPrice(0));
  });

  it('fails with NaN', () => {
    expectFail(validateWaitObservationPrice(NaN));
  });

  it('fails with negative price', () => {
    expectFail(validateWaitObservationPrice(-10));
  });
});

describe('validateBreakBeforeRetest', () => {
  it('passes when break has been observed', () => {
    expectPass(validateBreakBeforeRetest(new Date()));
  });

  it('fails when break has not been observed', () => {
    expectFail(validateBreakBeforeRetest(null));
  });
});

describe('validateRetestBeforeRejection', () => {
  it('passes when retest has been observed', () => {
    expectPass(validateRetestBeforeRejection(true));
  });

  it('fails when retest has not been observed', () => {
    expectFail(validateRetestBeforeRejection(false));
  });
});
