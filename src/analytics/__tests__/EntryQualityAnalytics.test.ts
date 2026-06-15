// ============================================================
// test: EntryQualityAnalytics.test.ts
//
// WR-1.2 Deliverable 5: EntryQualityAnalytics unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { EntryQualityAnalytics } from '../EntryQualityAnalytics';
import { RealitySession, SessionPhase, SessionStatus, EntrySequenceStatus, TradeDirection } from '../../domain/reality-types';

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

describe('EntryQualityAnalytics', () => {
  it('constructor works', () => {
    const analytics = new EntryQualityAnalytics();
    expect(analytics).toBeInstanceOf(EntryQualityAnalytics);
  });

  it('computeReport with empty array returns zeros', () => {
    const analytics = new EntryQualityAnalytics();
    const report = analytics.computeReport([]);
    expect(report.sessionsReachedExecution).toBe(0);
    expect(report.sessionsWithEntry).toBe(0);
    expect(report.entryRate).toBe(0);
    expect(report.confirmedEntries).toBe(0);
  });

  it('detects sessions that reached execution phase', () => {
    const analytics = new EntryQualityAnalytics();
    const session = minimalSession({
      currentPhase: SessionPhase.EXECUTION,
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Created' },
        { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Planning complete' },
        { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.EXECUTION, transitionedAt: new Date(), reason: 'Price arrived' },
      ],
    });
    const report = analytics.computeReport([session]);
    expect(report.sessionsReachedExecution).toBe(1);
    expect(report.sessionsWithEntry).toBe(0);
    expect(report.entryRate).toBe(0);
  });

  it('counts sessions with entry sequence and confirmed entries', () => {
    const analytics = new EntryQualityAnalytics();
    const session = minimalSession({
      currentPhase: SessionPhase.EXECUTION,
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
        entryPrice: 1.1050,
        direction: TradeDirection.LONG,
        positionSize: 1.0,
        stopLoss: 1.1000,
        stopLossLevelReference: null,
        entryRationale: 'Break and retest',
        enteredAt: new Date(),
        status: EntrySequenceStatus.ENTERED,
      },
    });
    const report = analytics.computeReport([session]);
    expect(report.sessionsWithEntry).toBe(1);
    expect(report.confirmedEntries).toBe(1);
    expect(report.confirmationRate).toBe(100);
  });

  it('computes rejection quality distribution', () => {
    const analytics = new EntryQualityAnalytics();
    const sessions = [
      minimalSession({
        entrySequence: {
          levelsReference: {} as any,
          levelBroken: 0,
          breakObservedAt: null,
          retestObserved: false,
          retestObservedAt: null,
          retestDescription: '',
          rejectionObserved: true,
          rejectionQuality: 'CLEAR' as any,
          rejectionObservedAt: null,
          entryConfirmed: false,
          entryPrice: null,
          direction: null,
          positionSize: null,
          stopLoss: null,
          stopLossLevelReference: null,
          entryRationale: '',
          enteredAt: null,
          status: EntrySequenceStatus.AWAITING_REJECTION,
        },
      }),
      minimalSession({
        entrySequence: {
          levelsReference: {} as any,
          levelBroken: 0,
          breakObservedAt: null,
          retestObserved: false,
          retestObservedAt: null,
          retestDescription: '',
          rejectionObserved: true,
          rejectionQuality: 'CLEAR' as any,
          rejectionObservedAt: null,
          entryConfirmed: false,
          entryPrice: null,
          direction: null,
          positionSize: null,
          stopLoss: null,
          stopLossLevelReference: null,
          entryRationale: '',
          enteredAt: null,
          status: EntrySequenceStatus.AWAITING_REJECTION,
        },
      }),
      minimalSession({
        entrySequence: {
          levelsReference: {} as any,
          levelBroken: 0,
          breakObservedAt: null,
          retestObserved: false,
          retestObservedAt: null,
          retestDescription: '',
          rejectionObserved: true,
          rejectionQuality: 'MODERATE' as any,
          rejectionObservedAt: null,
          entryConfirmed: false,
          entryPrice: null,
          direction: null,
          positionSize: null,
          stopLoss: null,
          stopLossLevelReference: null,
          entryRationale: '',
          enteredAt: null,
          status: EntrySequenceStatus.AWAITING_REJECTION,
        },
      }),
    ];
    const report = analytics.computeReport(sessions);
    expect(report.rejectionQualityDistribution).toHaveLength(2);
    const clear = report.rejectionQualityDistribution.find((r) => r.quality === 'CLEAR');
    const moderate = report.rejectionQualityDistribution.find((r) => r.quality === 'MODERATE');
    expect(clear).toBeDefined();
    expect(moderate).toBeDefined();
    expect(clear!.count).toBe(2);
    expect(moderate!.count).toBe(1);
  });

  it('computes entry sequence status breakdown', () => {
    const analytics = new EntryQualityAnalytics();
    const sessions = [
      minimalSession({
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
          entryConfirmed: false,
          entryPrice: null,
          direction: null,
          positionSize: null,
          stopLoss: null,
          stopLossLevelReference: null,
          entryRationale: '',
          enteredAt: null,
          status: EntrySequenceStatus.ENTERED,
        },
      }),
      minimalSession({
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
          entryConfirmed: false,
          entryPrice: null,
          direction: null,
          positionSize: null,
          stopLoss: null,
          stopLossLevelReference: null,
          entryRationale: '',
          enteredAt: null,
          status: EntrySequenceStatus.AWAITING_BREAK,
        },
      }),
    ];
    const report = analytics.computeReport(sessions);
    const enteredStatus = report.entrySequenceBreakdown.find((s) => s.status === 'ENTERED');
    const awaitingBreak = report.entrySequenceBreakdown.find((s) => s.status === 'AWAITING_BREAK');
    expect(enteredStatus).toBeDefined();
    expect(awaitingBreak).toBeDefined();
    expect(enteredStatus!.count).toBe(1);
    expect(awaitingBreak!.count).toBe(1);
  });

  it('computes entry by direction', () => {
    const analytics = new EntryQualityAnalytics();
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
        entryPrice: 1.1050,
        direction: TradeDirection.LONG,
        positionSize: 1.0,
        stopLoss: 1.1000,
        stopLossLevelReference: null,
        entryRationale: 'test',
        enteredAt: new Date(),
        status: EntrySequenceStatus.ENTERED,
      },
    });
    const report = analytics.computeReport([session]);
    expect(report.entryRateByDirection).toHaveLength(1);
    expect(report.entryRateByDirection[0].direction).toBe(TradeDirection.LONG);
  });

  it('computes average break-to-retest and retest-to-entry durations', () => {
    const analytics = new EntryQualityAnalytics();
    const breakTime = new Date('2026-06-15T10:00:00Z');
    const retestTime = new Date('2026-06-15T11:00:00Z'); // 1hr later
    const entryTime = new Date('2026-06-15T12:30:00Z'); // 1.5hr later
    const session = minimalSession({
      entrySequence: {
        levelsReference: {} as any,
        levelBroken: 1.1050,
        breakObservedAt: breakTime,
        retestObserved: true,
        retestObservedAt: retestTime,
        retestDescription: 'Retest confirmed',
        rejectionObserved: true,
        rejectionQuality: 'CLEAR' as any,
        rejectionObservedAt: null,
        entryConfirmed: true,
        entryPrice: 1.1050,
        direction: TradeDirection.LONG,
        positionSize: 1.0,
        stopLoss: 1.1000,
        stopLossLevelReference: null,
        entryRationale: 'test',
        enteredAt: entryTime,
        status: EntrySequenceStatus.ENTERED,
      },
    });
    const report = analytics.computeReport([session]);
    expect(report.averageBreakToRetestTimeMs).toBe(3600000);   // 1 hour
    expect(report.averageRetestToEntryTimeMs).toBe(5400000);   // 1.5 hours
  });

  it('is read-only — no mutation', () => {
    const analytics = new EntryQualityAnalytics();
    const session = minimalSession();
    const phaseBefore = session.currentPhase;
    analytics.computeReport([session]);
    expect(session.currentPhase).toBe(phaseBefore);
  });
});
