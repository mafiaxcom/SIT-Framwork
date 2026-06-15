// ============================================================
// src/__tests__/domain/reality/reality-transitions.test.ts
//
// Tests all transition functions for the Reality Workflow.
//
// Verifies:
//   - Session factory creates valid initial state
//   - Phase transitions are guarded and applied correctly
//   - Session completion works from any legal terminal state
//   - Edge cases (invalid transitions) return errors, never throw
//   - Immutability — original session is never mutated
//   - Convenience transitions (startWaiting, startExecution) work
// ============================================================

import { describe, it, expect } from 'vitest';
import {
  SessionStatus,
  SessionPhase,
  ContactStatus,
  RealitySession,
  RealitySessionId,
  EntrySequenceStatus,
  EntrySequence,
} from '../../../domain/reality-types';

import {
  WaitingStatus,
} from '../../../domain/reality-types';

import {
  createSession,
  transitionPhase,
  completeSession,
  startWaiting,
  startExecution,
  enterTrade,
  skipEntry,
  exitTrade,
  returnToWaiting,
  setWaitingStatus,
  addWaitingObservation,
  TransitionResult,
} from '../../../domain/reality-transitions';

// ============================================================
// Helpers
// ============================================================

function makeSession(overrides: Partial<RealitySession> = {}): RealitySession {
  return {
    id: 'ses-trn-1' as RealitySessionId,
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
    createdAt: new Date('2026-06-14T10:00:00Z'),
    updatedAt: new Date('2026-06-14T10:00:00Z'),
    completedAt: null,
    phaseTransitions: [],
    ...overrides,
  };
}

function expectSuccess<T>(r: TransitionResult<T>): asserts r is { ok: true; session: T } {
  expect(r.ok).toBe(true);
}

function expectError(r: TransitionResult): asserts r is { ok: false; error: string } {
  expect(r.ok).toBe(false);
  expect(r.error.length).toBeGreaterThan(0);
}

// ============================================================
// 1. Session Factory
// ============================================================

describe('createSession', () => {
  it('creates a session in PLANNING phase with IN_PLANNING status', () => {
    const session = createSession('ses-new' as RealitySessionId);
    expect(session.currentPhase).toBe(SessionPhase.PLANNING);
    expect(session.status).toBe(SessionStatus.IN_PLANNING);
    expect(session.completedAt).toBeNull();
    expect(session.phaseTransitions).toHaveLength(1);
    expect(session.phaseTransitions[0].toPhase).toBe(SessionPhase.PLANNING);
    expect(session.phaseTransitions[0].fromPhase).toBeNull();
  });

  it('accepts a custom creation timestamp', () => {
    const t = new Date('2026-01-01T00:00:00Z');
    const session = createSession('ses-ts' as RealitySessionId, t);
    expect(session.createdAt).toEqual(t);
    expect(session.updatedAt).toEqual(t);
  });

  it('all phase-specific fields start as null', () => {
    const session = createSession('ses-null' as RealitySessionId);
    expect(session.topDownAnalysis).toBeNull();
    expect(session.waitingState).toBeNull();
    expect(session.poiContact).toBeNull();
    expect(session.entrySequence).toBeNull();
    expect(session.sessionReview).toBeNull();
  });
});

// ============================================================
// 2. Phase Transitions
// ============================================================

describe('transitionPhase', () => {
  it('transitions PLANNING → WAITING', () => {
    const session = makeSession();
    const result = transitionPhase(session, SessionPhase.WAITING, 'Phase A complete.');
    expectSuccess(result);
    expect(result.session.currentPhase).toBe(SessionPhase.WAITING);
    expect(result.session.status).toBe(SessionStatus.WAITING);
    expect(result.session.phaseTransitions).toHaveLength(1);
    expect(result.session.updatedAt).toBeInstanceOf(Date);
  });

  it('transitions WAITING → EXECUTION', () => {
    const session = makeSession({
      currentPhase: SessionPhase.WAITING,
      status: SessionStatus.WAITING,
      poiContact: { contactStatus: ContactStatus.CONTACTED } as any,
      phaseTransitions: [{ fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: '' }],
    });
    const result = transitionPhase(session, SessionPhase.EXECUTION, 'Price arrived.');
    expectSuccess(result);
    expect(result.session.currentPhase).toBe(SessionPhase.EXECUTION);
    expect(result.session.status).toBe(SessionStatus.EXECUTING);
  });

  it('transitions EXECUTION → MANAGEMENT', () => {
    const session = makeSession({
      currentPhase: SessionPhase.EXECUTION,
      status: SessionStatus.EXECUTING,
    });
    const result = transitionPhase(session, SessionPhase.MANAGEMENT, 'Trade entered.');
    expectSuccess(result);
    expect(result.session.currentPhase).toBe(SessionPhase.MANAGEMENT);
    expect(result.session.status).toBe(SessionStatus.IN_TRADE);
  });

  it('transitions MANAGEMENT → REVIEW', () => {
    const session = makeSession({
      currentPhase: SessionPhase.MANAGEMENT,
      status: SessionStatus.IN_TRADE,
    });
    const result = transitionPhase(session, SessionPhase.REVIEW, 'Trade exited.');
    expectSuccess(result);
    expect(result.session.currentPhase).toBe(SessionPhase.REVIEW);
    expect(result.session.status).toBe(SessionStatus.REVIEWING);
  });

  it('transitions WAITING → PLANNING (invalidation)', () => {
    const session = makeSession({
      currentPhase: SessionPhase.WAITING,
      status: SessionStatus.WAITING,
    });
    const result = transitionPhase(session, SessionPhase.PLANNING, 'Setup invalidated.');
    expectSuccess(result);
    expect(result.session.currentPhase).toBe(SessionPhase.PLANNING);
    expect(result.session.status).toBe(SessionStatus.IN_PLANNING);
  });

  it('transitions EXECUTION → WAITING (round-trip)', () => {
    const session = makeSession({
      currentPhase: SessionPhase.EXECUTION,
      status: SessionStatus.EXECUTING,
    });
    const result = transitionPhase(session, SessionPhase.WAITING, 'Price retreated.');
    expectSuccess(result);
    expect(result.session.currentPhase).toBe(SessionPhase.WAITING);
    expect(result.session.status).toBe(SessionStatus.WAITING);
  });

  it('transitions EXECUTION → REVIEW (skip)', () => {
    const session = makeSession({
      currentPhase: SessionPhase.EXECUTION,
      status: SessionStatus.EXECUTING,
    });
    const result = transitionPhase(session, SessionPhase.REVIEW, 'Entry skipped.');
    expectSuccess(result);
    expect(result.session.currentPhase).toBe(SessionPhase.REVIEW);
    expect(result.session.status).toBe(SessionStatus.REVIEWING);
  });

  it('returns error for illegal phase transition', () => {
    const session = makeSession();
    const result = transitionPhase(session, SessionPhase.REVIEW, 'Skip everything.');
    expectError(result);
    expect(result.error).toContain('Cannot transition');
  });

  it('appends phaseTransition record without duplicating existing ones', () => {
    const session = makeSession({
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Start.' },
      ],
    });
    const result = transitionPhase(session, SessionPhase.WAITING, 'Planning complete.');
    expectSuccess(result);
    expect(result.session.phaseTransitions).toHaveLength(2);
  });

  it('does not mutate the original session', () => {
    const original = makeSession();
    const originalPhase = original.currentPhase;
    transitionPhase(original, SessionPhase.WAITING, 'Test.');
    expect(original.currentPhase).toBe(originalPhase);
  });
});

// ============================================================
// 3. Phase Transition Convenience Functions
// ============================================================

describe('startWaiting (PLANNING → WAITING)', () => {
  it('succeeds when top-down analysis is complete', () => {
    const session = makeSession({
      topDownAnalysis: {
        instrumentSelection: {} as any,
        monthlyAnalysis: { bias: 'BULLISH' },
        weeklyAnalysis: { biasConfirmation: 'BULLISH' },
        dailyAnalysis: {
          structure: 'Orderly',
          pastFloorsWithinOpposingMove: [
            { price: 1.1000, evidence: 'H4 resistance', identifiedOnTimeframe: 'daily', strength: 'STRONG' },
          ],
        },
        keyPointOfInterest: {
          identificationTimeframe: 'H4',
          zoneType: 'DEMAND',
          zonePriceRange: {} as any,
        } as any,
        finalBias: 'BULLISH',
        cascadeAgreement: 'FULL',
        overallConfidence: 'HIGH',
        completedAt: new Date(),
      } as any,
    });
    const result = startWaiting(session);
    expectSuccess(result);
    expect(result.session.currentPhase).toBe(SessionPhase.WAITING);
  });

  it('fails when top-down analysis is missing', () => {
    const result = startWaiting(makeSession());
    expectError(result);
  });
});

describe('startExecution (WAITING → EXECUTION)', () => {
  it('succeeds when POI is contacted', () => {
    const session = makeSession({
      currentPhase: SessionPhase.WAITING,
      status: SessionStatus.WAITING,
      poiContact: { contactStatus: ContactStatus.CONTACTED } as any,
    });
    const result = startExecution(session);
    expectSuccess(result);
    expect(result.session.currentPhase).toBe(SessionPhase.EXECUTION);
  });

  it('initializes entry sequence when provided', () => {
    const entrySeq: EntrySequence = {
      levelsReference: {} as any,
      levelBroken: 0,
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
      status: EntrySequenceStatus.AWAITING_BREAK,
    };
    const session = makeSession({
      currentPhase: SessionPhase.WAITING,
      status: SessionStatus.WAITING,
      poiContact: { contactStatus: ContactStatus.CONTACTED } as any,
    });
    const result = startExecution(session, entrySeq);
    expectSuccess(result);
    expect(result.session.entrySequence).toBeDefined();
    expect(result.session.entrySequence!.status).toBe(EntrySequenceStatus.AWAITING_BREAK);
  });

  it('fails when POI is not contacted', () => {
    const session = makeSession({
      currentPhase: SessionPhase.WAITING,
      status: SessionStatus.WAITING,
    });
    const result = startExecution(session);
    expectError(result);
  });
});

describe('enterTrade (EXECUTION → MANAGEMENT)', () => {
  it('succeeds', () => {
    const session = makeSession({
      currentPhase: SessionPhase.EXECUTION,
      status: SessionStatus.EXECUTING,
    });
    const result = enterTrade(session);
    expectSuccess(result);
    expect(result.session.currentPhase).toBe(SessionPhase.MANAGEMENT);
  });

  it('fails from wrong phase', () => {
    expectError(enterTrade(makeSession()));
  });
});

describe('skipEntry (EXECUTION → REVIEW)', () => {
  it('succeeds', () => {
    const session = makeSession({
      currentPhase: SessionPhase.EXECUTION,
      status: SessionStatus.EXECUTING,
    });
    const result = skipEntry(session);
    expectSuccess(result);
    expect(result.session.currentPhase).toBe(SessionPhase.REVIEW);
  });
});

describe('exitTrade (MANAGEMENT → REVIEW)', () => {
  it('succeeds', () => {
    const session = makeSession({
      currentPhase: SessionPhase.MANAGEMENT,
      status: SessionStatus.IN_TRADE,
    });
    const result = exitTrade(session);
    expectSuccess(result);
    expect(result.session.currentPhase).toBe(SessionPhase.REVIEW);
  });
});

describe('returnToWaiting (EXECUTION → WAITING round-trip)', () => {
  it('succeeds when entry sequence is at AWAITING_BREAK', () => {
    const session = makeSession({
      currentPhase: SessionPhase.EXECUTION,
      status: SessionStatus.EXECUTING,
      poiContact: { contactStatus: ContactStatus.CONTACTED } as any,
      executionOpposingMove: { direction: 'UP' } as any,
      executionTimeframe: 'M15' as any,
      derivedFloorsCeilings: { floor: 45000 } as any,
      entrySequence: { status: EntrySequenceStatus.AWAITING_BREAK, breakObservedAt: null } as any,
    });
    const result = returnToWaiting(session);
    expectSuccess(result);
    expect(result.session.currentPhase).toBe(SessionPhase.WAITING);
    // Execution context is preserved per audit B8
    expect(result.session.poiContact).toBeDefined();
    expect(result.session.executionOpposingMove).toBeDefined();
    expect(result.session.executionTimeframe).toBeDefined();
    expect(result.session.derivedFloorsCeilings).toBeDefined();
    // Entry sequence is reset to AWAITING_BREAK (not nulled)
    expect(result.session.entrySequence).toBeDefined();
    expect(result.session.entrySequence!.status).toBe(EntrySequenceStatus.AWAITING_BREAK);
  });

  it('fails when entry is ENTERED (cannot undo a trade)', () => {
    const session = makeSession({
      currentPhase: SessionPhase.EXECUTION,
      status: SessionStatus.EXECUTING,
      entrySequence: { status: EntrySequenceStatus.ENTERED } as any,
    });
    const result = returnToWaiting(session);
    expectError(result);
  });

  it('fails when KPOI is invalidated', () => {
    const session = makeSession({
      currentPhase: SessionPhase.EXECUTION,
      status: SessionStatus.EXECUTING,
      entrySequence: { status: EntrySequenceStatus.AWAITING_BREAK } as any,
    });
    const result = returnToWaiting(session, true);
    expectError(result);
  });

  it('fails from wrong phase', () => {
    expectError(returnToWaiting(makeSession()));
  });
});

// ============================================================
// 4. Session Completion
// ============================================================

describe('completeSession', () => {
  it('completes from EXECUTING status', () => {
    const session = makeSession({
      status: SessionStatus.EXECUTING,
      currentPhase: SessionPhase.EXECUTION,
    });
    const result = completeSession(session);
    expectSuccess(result);
    expect(result.session.status).toBe(SessionStatus.COMPLETED);
    expect(result.session.completedAt).toBeInstanceOf(Date);
  });

  it('fails for already completed session', () => {
    const session = makeSession({ status: SessionStatus.COMPLETED });
    const result = completeSession(session);
    expectError(result);
  });

  it('does not mutate completedAt on original session', () => {
    // Use REVIEWING (pre-COMPLETED) status — IN_TRADE → COMPLETED is no longer valid (audit M3)
    const session = makeSession({ status: SessionStatus.REVIEWING, currentPhase: SessionPhase.REVIEW });
    expect(session.completedAt).toBeNull();
    completeSession(session);
    expect(session.completedAt).toBeNull();
  });
});

// ============================================================
// 5. Waiting Phase Operations
// ============================================================

describe('setWaitingStatus', () => {
  it('succeeds when in WAITING phase', () => {
    const session = makeSession({
      currentPhase: SessionPhase.WAITING,
      status: SessionStatus.WAITING,
    });
    const result = setWaitingStatus(session, WaitingStatus.PRICE_APPROACHING);
    expectSuccess(result);
  });

  it('fails when not in WAITING phase', () => {
    const result = setWaitingStatus(makeSession(), WaitingStatus.AT_KPOI);
    expectError(result);
  });
});

describe('addWaitingObservation', () => {
  it('adds a valid observation to the waiting state', () => {
    const session = makeSession({
      currentPhase: SessionPhase.WAITING,
      status: SessionStatus.WAITING,
      waitingState: {
        kpoiReference: {} as any,
        enteredAt: new Date(),
        durationMs: 0,
        observations: [],
        priceRelativeToKpoi: 'above',
        relatedInstruments: [],
      },
    });
    const result = addWaitingObservation(session, {
      timestamp: new Date(),
      note: 'Price rejected at KPOI with good momentum.',
      price: 72.5,
    });
    expectSuccess(result);
    expect(result.session.waitingState!.observations).toHaveLength(1);
  });

  it('appends observations without losing existing ones', () => {
    const existing = { timestamp: new Date(), note: 'Price approaching KPOI zone.', price: 75.0 };
    const session = makeSession({
      currentPhase: SessionPhase.WAITING,
      status: SessionStatus.WAITING,
      waitingState: {
        kpoiReference: {} as any,
        enteredAt: new Date(),
        durationMs: 0,
        observations: [existing],
        priceRelativeToKpoi: 'above',
        relatedInstruments: [],
      },
    });
    const result = addWaitingObservation(session, {
      timestamp: new Date(),
      note: 'Price entered the KPOI zone.',
      price: 73.0,
    });
    expectSuccess(result);
    expect(result.session.waitingState!.observations).toHaveLength(2);
    expect(result.session.waitingState!.observations[0].price).toBe(75.0);
  });

  it('fails when waiting state is null', () => {
    const result = addWaitingObservation(makeSession({
      currentPhase: SessionPhase.WAITING,
    }), { timestamp: new Date(), note: 'Test observation text for validation.', price: 72.5 });
    expectError(result);
  });

  it('fails when not in WAITING phase', () => {
    const result = addWaitingObservation(makeSession(), {
      timestamp: new Date(), note: 'Should fail.', price: 10,
    });
    expectError(result);
  });

  it('fails with empty note', () => {
    const session = makeSession({
      currentPhase: SessionPhase.WAITING,
      waitingState: { observations: [] } as any,
    });
    const result = addWaitingObservation(session, {
      timestamp: new Date(), note: '', price: 72.5,
    });
    expectError(result);
  });
});
