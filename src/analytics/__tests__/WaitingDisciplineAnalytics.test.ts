// ============================================================
// test: WaitingDisciplineAnalytics.test.ts
//
// WR-1.2 Deliverable 4: WaitingDisciplineAnalytics unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { WaitingDisciplineAnalytics } from '../WaitingDisciplineAnalytics';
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

describe('WaitingDisciplineAnalytics', () => {
  it('constructor works', () => {
    const analytics = new WaitingDisciplineAnalytics();
    expect(analytics).toBeInstanceOf(WaitingDisciplineAnalytics);
  });

  it('computeReport with empty array returns zeros', () => {
    const analytics = new WaitingDisciplineAnalytics();
    const report = analytics.computeReport([]);
    expect(report.sessionsWithWaiting).toBe(0);
    expect(report.averageWaitingDurationMs).toBe(0);
    expect(report.medianWaitingDurationMs).toBe(0);
    expect(report.prematureExits).toBe(0);
    expect(report.kpoiArrivalRate).toBe(0);
  });

  it('detects sessions that entered waiting phase', () => {
    const analytics = new WaitingDisciplineAnalytics();
    const session = minimalSession({
      currentPhase: SessionPhase.WAITING,
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Created' },
        { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Planning complete' },
      ],
    });
    const report = analytics.computeReport([session]);
    expect(report.sessionsWithWaiting).toBe(1);
  });

  it('computes waiting duration from createdAt to POI contact', () => {
    const analytics = new WaitingDisciplineAnalytics();
    const poiContactTime = new Date('2026-06-15T12:00:00Z');
    const createdAtTime = new Date('2026-06-15T08:00:00Z'); // 4 hours = 14,400,000ms
    const session = minimalSession({
      currentPhase: SessionPhase.EXECUTION,
      createdAt: createdAtTime,
      poiContact: {
        kpoiReference: {} as any,
        contactStatus: 'CONTACTED' as any,
        contactPrice: 1.1050,
        initialReaction: 'REJECTION' as any,
        priceActionDescription: 'Price rejected at zone',
        contactObservedAt: poiContactTime,
      },
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Created' },
        { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Planning complete' },
      ],
    });
    const report = analytics.computeReport([session]);
    expect(report.averageWaitingDurationMs).toBeGreaterThan(0);
    expect(report.averageWaitingDurationMs).toBe(14400000); // 4 hours
    expect(report.medianWaitingDurationMs).toBeGreaterThan(0);
    expect(report.sessionsThatWaitedUntilKpoi).toBe(1);
    expect(report.kpoiArrivalRate).toBe(100);
  });

  it('detects premature exit from waiting without POI contact', () => {
    const analytics = new WaitingDisciplineAnalytics();
    const session = minimalSession({
      currentPhase: SessionPhase.PLANNING,
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Created' },
        { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Planning complete' },
        { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Invalidated' },
      ],
    });
    const report = analytics.computeReport([session]);
    expect(report.prematureExits).toBe(1);
    expect(report.prematureExitBreakdown).toHaveLength(1);
    expect(report.prematureExitBreakdown[0].departedTo).toBe(SessionPhase.PLANNING);
  });

  it('handles sessions with waitingState but no phase transition history', () => {
    const analytics = new WaitingDisciplineAnalytics();
    const session = minimalSession({
      currentPhase: SessionPhase.EXECUTION,
      waitingState: {
        kpoiReference: {} as any,
        enteredAt: new Date(),
        durationMs: 7200000,
        observations: [],
        priceRelativeToKpoi: 'within',
        relatedInstruments: [],
      },
    });
    const report = analytics.computeReport([session]);
    expect(report.sessionsWithWaiting).toBe(1);
    expect(report.sessionsWithWaitingState).toBe(1);
  });

  it('computes percentiles for multiple sessions', () => {
    const analytics = new WaitingDisciplineAnalytics();
    const sessions = [1, 2, 3, 4, 5].map((i) =>
      minimalSession({
        createdAt: new Date(0),
        currentPhase: SessionPhase.EXECUTION,
        poiContact: {
          kpoiReference: {} as any,
          contactStatus: 'CONTACTED' as any,
          contactPrice: 1.10,
          initialReaction: 'REJECTION' as any,
          priceActionDescription: 'test',
          contactObservedAt: new Date(i * 3600000), // 1, 2, 3, 4, 5 hours
        },
        phaseTransitions: [
          { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Created' },
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Planning complete' },
        ],
      }),
    );
    const report = analytics.computeReport(sessions);
    expect(report.sessionsWithWaiting).toBe(5);
    expect(report.minWaitingDurationMs).toBe(3600000);
    expect(report.maxWaitingDurationMs).toBe(18000000);
    expect(report.percentiles.p50).toBeGreaterThan(0);
    expect(report.percentiles.p90).toBeGreaterThanOrEqual(report.percentiles.p50);
  });

  it('is read-only — no mutation', () => {
    const analytics = new WaitingDisciplineAnalytics();
    const session = minimalSession();
    const createdAtBefore = session.createdAt.getTime();
    analytics.computeReport([session]);
    expect(session.createdAt.getTime()).toBe(createdAtBefore);
  });
});
