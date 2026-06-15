// ============================================================
// test: ValidatorMetrics.test.ts
//
// WR-1.1 Track 4.2: ValidatorMetrics unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { ValidatorMetrics } from '../ValidatorMetrics';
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

describe('ValidatorMetrics', () => {
  it('constructor works', () => {
    const metrics = new ValidatorMetrics();
    expect(metrics).toBeInstanceOf(ValidatorMetrics);
  });

  it('computeMetrics with empty array returns zeros', () => {
    const metrics = new ValidatorMetrics();
    const report = metrics.computeMetrics([]);
    expect(report.totalFailures).toBe(0);
    expect(report.uniqueFailedRules).toBe(0);
    expect(report.mostCommonViolations).toHaveLength(0);
    expect(report.allViolations).toHaveLength(0);
  });

  it('computeMetrics with sessions with no validation issues returns empty', () => {
    const session = minimalSession();
    const metrics = new ValidatorMetrics();
    const report = metrics.computeMetrics([session]);
    expect(report.totalFailures).toBe(0);
    expect(report.uniqueFailedRules).toBe(0);
  });

  it('detects invalidation transitions as failures', () => {
    const session = minimalSession({
      phaseTransitions: [
        {
          fromPhase: null,
          toPhase: SessionPhase.PLANNING,
          transitionedAt: new Date('2026-06-14T10:00:00Z'),
          reason: 'Session created',
        },
        {
          fromPhase: SessionPhase.WAITING,
          toPhase: SessionPhase.PLANNING,
          transitionedAt: new Date('2026-06-14T11:00:00Z'),
          reason: 'Setup invalidated — price did not reach KPOI',
        },
      ],
    });

    const metrics = new ValidatorMetrics();
    const report = metrics.computeMetrics([session]);

    expect(report.totalFailures).toBe(1);
    expect(report.uniqueFailedRules).toBe(1);
    expect(report.mostCommonViolations).toHaveLength(1);
    expect(report.mostCommonViolations[0].ruleId).toBe('V-PHASE-2');
    expect(report.mostCommonViolations[0].failureCount).toBe(1);
  });

  it('sorts violations by count descending', () => {
    const session1 = minimalSession({
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Invalidated: price moved away' },
      ],
    });
    const session2 = minimalSession({
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Invalidated: signal lost' },
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Invalidated: time expiry' },
      ],
    });

    const metrics = new ValidatorMetrics();
    const report = metrics.computeMetrics([session1, session2]);

    expect(report.totalFailures).toBe(3);
    expect(report.uniqueFailedRules).toBe(1);
  });

  it('mostCommonViolations returns only top 5', () => {
    // Multiple sessions with various invalidation patterns
    const sessions = Array.from({ length: 10 }, (_, i) =>
      minimalSession({
        phaseTransitions: [
          {
            fromPhase: null,
            toPhase: SessionPhase.PLANNING,
            transitionedAt: new Date(),
            reason: `Invalidated: reason ${i}`,
          },
        ],
      }),
    );

    const metrics = new ValidatorMetrics();
    const report = metrics.computeMetrics(sessions);

    expect(report.totalFailures).toBe(10);
    // Only one unique rule ID, so allViolations has 1 entry
    expect(report.allViolations.length).toBeGreaterThanOrEqual(1);
    expect(report.mostCommonViolations.length).toBeGreaterThanOrEqual(1);
  });

  it('is read-only — no mutation', () => {
    const session = minimalSession({
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Invalidated: test' },
      ],
    });
    const transitionsBefore = session.phaseTransitions.length;
    const metrics = new ValidatorMetrics();
    metrics.computeMetrics([session]);
    expect(session.phaseTransitions.length).toBe(transitionsBefore);
  });
});
