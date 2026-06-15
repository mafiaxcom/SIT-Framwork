// ============================================================
// test: ValidationFailureAnalytics.test.ts
//
// WR-1.2 Deliverable 3: ValidationFailureAnalytics unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { ValidationFailureAnalytics } from '../ValidationFailureAnalytics';
import { RealitySession, SessionPhase, SessionStatus } from '../../domain/reality-types';

function minimalSession(overrides?: Partial<RealitySession>): RealitySession {
  return {
    id: `sess-${Math.random().toString(36).slice(2)}` as any,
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

describe('ValidationFailureAnalytics', () => {
  it('constructor works', () => {
    const analytics = new ValidationFailureAnalytics();
    expect(analytics).toBeInstanceOf(ValidationFailureAnalytics);
  });

  it('computeReport with empty array returns zeros', () => {
    const analytics = new ValidationFailureAnalytics();
    const report = analytics.computeReport([]);
    expect(report.totalSessions).toBe(0);
    expect(report.totalFailures).toBe(0);
    expect(report.failuresByRule).toHaveLength(0);
    expect(report.bottlenecks).toHaveLength(0);
  });

  it('detects invalidation transitions as V-PHASE-2 failures', () => {
    const analytics = new ValidationFailureAnalytics();
    const session = minimalSession({
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Session created' },
        { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Setup invalidated — price moved away' },
      ],
    });
    const report = analytics.computeReport([session]);
    expect(report.totalFailures).toBe(1);
    const vPhase2 = report.failuresByRule.find((r) => r.ruleId === 'V-PHASE-2');
    expect(vPhase2).toBeDefined();
    expect(vPhase2!.failureCount).toBe(1);
  });

  it('detects reversion transitions as V-PHASE-1 failures', () => {
    const analytics = new ValidationFailureAnalytics();
    const session = minimalSession({
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Session created' },
        { fromPhase: SessionPhase.EXECUTION, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Round-trip — price moved away' },
      ],
    });
    const report = analytics.computeReport([session]);
    const vPhase1 = report.failuresByRule.find((r) => r.ruleId === 'V-PHASE-1');
    expect(vPhase1).toBeDefined();
    expect(vPhase1!.failureCount).toBe(1);
  });

  it('detects missing management after entry as V-MGMT-1 failure', () => {
    const analytics = new ValidationFailureAnalytics();
    const session = minimalSession({
      entrySequence: {
        levelsReference: {} as any,
        levelBroken: 0,
        breakObservedAt: null,
        retestObserved: false,
        retestObservedAt: null,
        retestDescription: '',
        rejectionObserved: false,
        rejectionQuality: null,
        rejectionObservedAt: null,
        entryConfirmed: true,
        entryPrice: null,
        direction: null,
        positionSize: null,
        stopLoss: null,
        stopLossLevelReference: null,
        entryRationale: '',
        enteredAt: null,
        status: 'ENTERED' as any,
      },
    });
    const report = analytics.computeReport([session]);
    const vMgmt1 = report.failuresByRule.find((r) => r.ruleId === 'V-MGMT-1');
    expect(vMgmt1).toBeDefined();
    expect(vMgmt1!.failureCount).toBe(1);
  });

  it('detects missing review on completed session as V-REVIEW-1 and V-REVIEW-2', () => {
    const analytics = new ValidationFailureAnalytics();
    const session = minimalSession({
      completedAt: new Date(),
    });
    const report = analytics.computeReport([session]);
    const vReview1 = report.failuresByRule.find((r) => r.ruleId === 'V-REVIEW-1');
    const vReview2 = report.failuresByRule.find((r) => r.ruleId === 'V-REVIEW-2');
    expect(vReview1).toBeDefined();
    expect(vReview2).toBeDefined();
  });

  it('identifies bottlenecks above threshold', () => {
    const analytics = new ValidationFailureAnalytics(10); // low threshold for testing
    const session = minimalSession({
      completedAt: new Date(),
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Created' },
        { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Invalidated: price moved' },
      ],
    });
    const report = analytics.computeReport([session]);
    // V-REVIEW-1 and V-REVIEW-2 and V-PHASE-2 and V-PHASE-1 should all have rates above 10
    expect(report.bottlenecks.length).toBeGreaterThan(0);
  });

  it('topFailures returns at most 5 entries', () => {
    const analytics = new ValidationFailureAnalytics();
    // Create multiple failure types
    const session = minimalSession({
      completedAt: new Date(),
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Invalidated: reason 1' },
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Invalidated: reason 2' },
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Invalidated: reason 3' },
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Invalidated: reason 4' },
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Invalidated: reason 5' },
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Invalidated: reason 6' },
      ],
    });
    const report = analytics.computeReport([session]);
    expect(report.topFailures.length).toBeLessThanOrEqual(5);
  });

  it('is read-only — no mutation', () => {
    const analytics = new ValidationFailureAnalytics();
    const session = minimalSession();
    const transitionsBefore = session.phaseTransitions.length;
    analytics.computeReport([session]);
    expect(session.phaseTransitions.length).toBe(transitionsBefore);
  });
});
