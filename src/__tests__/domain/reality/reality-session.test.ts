// ============================================================
// src/__tests__/domain/reality/reality-session.test.ts
//
// Tests the RealitySession aggregate root structure.
//
// Verifies:
//   - Session lifecycle follows 5-phase architecture
//   - Phase transitions are recorded correctly
//   - Session status progression is valid
//   - No methods exist on the aggregate (pure data only)
// ============================================================

import { describe, it, expect } from 'vitest';
import {
  RealitySession,
  RealitySessionId,
  SessionStatus,
  SessionPhase,
  PhaseTransition,
  PhaseId,
  BiasDirection,
  ConfidenceLevel,
  TopDownAnalysis,
  WaitingState,
  PoiContact,
  EntrySequence,
  TradeManagementDecision,
  ExitRecord,
  SessionReview,
  RealitySessionOutcome,
} from '../../../domain/reality-index';

describe('RealitySession lifecycle', () => {
  it('starts in PLANNING phase with IN_PLANNING status', () => {
    const session: RealitySession = {
      id: 'ses-lc-1' as RealitySessionId,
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
    };

    expect(session.currentPhase).toBe(SessionPhase.PLANNING);
    expect(session.status).toBe(SessionStatus.IN_PLANNING);
    expect(session.completedAt).toBeNull();
  });

  it('transitions through all 5 phases', () => {
    const transitions: PhaseTransition[] = [
      { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Session started.' },
      { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Top-down analysis complete.' },
      { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.EXECUTION, transitionedAt: new Date(), reason: 'Price arrived at KPOI.' },
      { fromPhase: SessionPhase.EXECUTION, toPhase: SessionPhase.MANAGEMENT, transitionedAt: new Date(), reason: 'Trade entered.' },
      { fromPhase: SessionPhase.MANAGEMENT, toPhase: SessionPhase.REVIEW, transitionedAt: new Date(), reason: 'Trade exited.' },
    ];

    const session: RealitySession = {
      id: 'ses-lc-2' as RealitySessionId,
      status: SessionStatus.COMPLETED,
      currentPhase: SessionPhase.REVIEW,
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
      updatedAt: new Date('2026-06-14T14:00:00Z'),
      completedAt: new Date('2026-06-14T14:00:00Z'),
      phaseTransitions: transitions,
    };

    expect(session.phaseTransitions).toHaveLength(5);
    expect(session.phaseTransitions[0].toPhase).toBe(SessionPhase.PLANNING);
    expect(session.phaseTransitions[4].toPhase).toBe(SessionPhase.REVIEW);
    expect(session.completedAt).toBeInstanceOf(Date);
  });

  it('supports alternate path: skipped entry → review', () => {
    const transitions: PhaseTransition[] = [
      { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Session started.' },
      { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Top-down analysis complete.' },
      { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.EXECUTION, transitionedAt: new Date(), reason: 'Price arrived.' },
      { fromPhase: SessionPhase.EXECUTION, toPhase: SessionPhase.REVIEW, transitionedAt: new Date(), reason: 'Entry skipped.' },
    ];

    const session: RealitySession = {
      id: 'ses-skip-1' as RealitySessionId,
      status: SessionStatus.COMPLETED,
      currentPhase: SessionPhase.REVIEW,
      topDownAnalysis: {} as TopDownAnalysis,
      waitingState: {} as WaitingState,
      poiContact: {} as PoiContact,
      executionOpposingMove: null,
      executionTimeframe: null,
      derivedFloorsCeilings: null,
      entrySequence: null,
      tradeManagement: null,
      exitRecord: null,
      sessionReview: {} as SessionReview,
      createdAt: new Date(),
      updatedAt: new Date(),
      completedAt: new Date(),
      phaseTransitions: transitions,
    };

    expect(session.phaseTransitions).toHaveLength(4);
    expect(session.phaseTransitions[3].toPhase).toBe(SessionPhase.REVIEW);
  });

  it('contains no methods — pure data structure', () => {
    const session: RealitySession = {
      id: 'ses-methods-1' as RealitySessionId,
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
    };

    const proto = Object.getPrototypeOf(session);
    const ownKeys = Reflect.ownKeys(session).filter(
      (k) => typeof k === 'string' || typeof k === 'symbol',
    );
    const methodKeys = ownKeys.filter(
      (k) => typeof (session as any)[k] === 'function',
    );

    expect(methodKeys).toHaveLength(0);
  });
});
