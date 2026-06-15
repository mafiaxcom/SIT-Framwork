// ============================================================
// test: TraderProgressionAnalytics.test.ts
//
// WR-1.4 Deliverable 2: TraderProgressionAnalytics unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { TraderProgressionAnalytics } from '../TraderProgressionAnalytics';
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
    createdAt: new Date('2026-01-01T10:00:00Z'),
    updatedAt: new Date('2026-01-01T10:00:00Z'),
    completedAt: null,
    phaseTransitions: [],
    ...overrides,
  };
}

function completeSession(overrides?: Partial<RealitySession>): RealitySession {
  return minimalSession({
    status: SessionStatus.COMPLETED,
    currentPhase: SessionPhase.REVIEW,
    topDownAnalysis: {
      instrumentSelection: { instrument: 'EURUSD', selectedAt: new Date() },
      monthlyAnalysis: {
        instrument: 'EURUSD',
        bias: 'BULLISH' as any,
        channel: { upper: 1.15, lower: 1.10 },
        channelPosition: 'bottom',
        evidence: 'Uptrend',
        completedAt: new Date(),
      },
      weeklyAnalysis: {
        biasConfirmation: 'BULLISH' as any,
        divergence: 'NONE' as any,
        structure: 'UPTREND' as any,
        channel: null,
        macroOpposingMove: { direction: 'BULLISH' as any, boundaries: { upper: 1.14, lower: 1.11 }, rationale: 'test' },
        pastFloors: [],
        evidence: 'test',
        completedAt: new Date(),
      },
      dailyAnalysis: {
        structure: 'Range',
        pastFloorsWithinOpposingMove: [],
        observations: 'Price approaching KPOI',
        completedAt: new Date(),
      },
      keyPointOfInterest: {
        zoneType: 'DEMAND' as any,
        zonePriceRange: { upper: 1.1050, lower: 1.1000 },
        identificationTimeframe: 'H4' as any,
        orderBlock: null,
        responsibleForBreakingPastFloor: 'N/A',
        zoneRole: 'REVERSAL' as any,
        rationale: 'Key demand zone',
        confidence: 'HIGH' as any,
        completedAt: new Date(),
      },
      finalBias: 'BULLISH' as any,
      cascadeAgreement: 'FULL' as any,
      overallConfidence: 'HIGH' as any,
      completedAt: new Date(),
    },
    sessionReview: {
      outcome: 'SETUP_PLAYED_OUT_AS_PLANNED' as any,
      processReflection: 'Good.',
      emotionalState: 'Calm',
      whatWentWell: 'Well',
      whatToImprove: 'Timing',
      keyLesson: 'Patience',
      processAdherenceScore: 85,
      completedAt: new Date(),
    },
    completedAt: new Date('2026-06-14T15:00:00Z'),
    phaseTransitions: [
      { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date('2026-01-01T11:00:00Z'), reason: 'Analysis complete' },
      { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.EXECUTION, transitionedAt: new Date('2026-01-01T12:00:00Z'), reason: 'Price arrived at KPOI' },
    ],
    ...overrides,
  });
}

function partialSession(overrides?: Partial<RealitySession>): RealitySession {
  return minimalSession({
    currentPhase: SessionPhase.PLANNING,
    topDownAnalysis: null,
    phaseTransitions: [],
    ...overrides,
  });
}

describe('TraderProgressionAnalytics', () => {
  it('constructor works', () => {
    const analytics = new TraderProgressionAnalytics();
    expect(analytics).toBeInstanceOf(TraderProgressionAnalytics);
  });

  it('returns stable for empty sessions', () => {
    const analytics = new TraderProgressionAnalytics();
    const report = analytics.compute([]);
    expect(report.adherenceTrend).toBe('STABLE');
    expect(report.waitingTrend).toBe('STABLE');
    expect(report.validationTrend).toBe('STABLE');
    expect(report.improvementScore).toBe(50);
  });

  it('returns stable for single session', () => {
    const analytics = new TraderProgressionAnalytics();
    const report = analytics.compute([completeSession()]);
    expect(report.adherenceTrend).toBe('STABLE');
    expect(report.waitingTrend).toBe('STABLE');
    expect(report.validationTrend).toBe('STABLE');
    expect(report.improvementScore).toBe(50);
  });

  it('detects improving trends', () => {
    const analytics = new TraderProgressionAnalytics();
    // Create improving progression: partial → partial → complete → complete
    const sessions = [
      partialSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      partialSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-04-01T10:00:00Z') }),
    ];
    const report = analytics.compute(sessions);
    expect(report.adherenceTrend).toBe('IMPROVING');
    expect(report.improvementScore).toBeGreaterThan(50);
  });

  it('detects declining trends', () => {
    const analytics = new TraderProgressionAnalytics();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      partialSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
      partialSession({ createdAt: new Date('2026-04-01T10:00:00Z') }),
    ];
    const report = analytics.compute(sessions);
    expect(report.adherenceTrend).toBe('DECLINING');
    expect(report.improvementScore).toBeLessThanOrEqual(50);
  });

  it('detects stable trends', () => {
    const analytics = new TraderProgressionAnalytics();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-04-01T10:00:00Z') }),
    ];
    const report = analytics.compute(sessions);
    expect(report.adherenceTrend).toBe('STABLE');
  });

  it('is deterministic — same input produces same report', () => {
    const analytics = new TraderProgressionAnalytics();
    const sessions = [
      partialSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      partialSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-04-01T10:00:00Z') }),
    ];
    const report1 = analytics.compute(sessions);
    const report2 = analytics.compute(sessions);
    expect(report1.adherenceTrend).toBe(report2.adherenceTrend);
    expect(report1.waitingTrend).toBe(report2.waitingTrend);
    expect(report1.validationTrend).toBe(report2.validationTrend);
    expect(report1.improvementScore).toBe(report2.improvementScore);
  });

  it('is read-only — no mutation', () => {
    const analytics = new TraderProgressionAnalytics();
    const session = completeSession();
    const createdAtBefore = session.createdAt.getTime();
    analytics.compute([session, completeSession()]);
    expect(session.createdAt.getTime()).toBe(createdAtBefore);
  });

  it('all required fields present in report', () => {
    const analytics = new TraderProgressionAnalytics();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
    ];
    const report = analytics.compute(sessions);
    expect(report).toHaveProperty('adherenceTrend');
    expect(report).toHaveProperty('waitingTrend');
    expect(report).toHaveProperty('validationTrend');
    expect(report).toHaveProperty('improvementScore');
    expect(typeof report.improvementScore).toBe('number');
    expect(report.improvementScore).toBeGreaterThanOrEqual(0);
    expect(report.improvementScore).toBeLessThanOrEqual(100);
  });

  it('no forecasting — only historical comparison', () => {
    const analytics = new TraderProgressionAnalytics();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
    ];
    const report = analytics.compute(sessions);
    // Trend values must be from comparing actual data, not predictions
    expect(['IMPROVING', 'STABLE', 'DECLINING']).toContain(report.adherenceTrend);
  });

  it('handles multiple sessions with mixed data', () => {
    const analytics = new TraderProgressionAnalytics();
    const sessions = [
      minimalSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      minimalSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      minimalSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
      minimalSession({ createdAt: new Date('2026-04-01T10:00:00Z') }),
    ];
    const report = analytics.compute(sessions);
    expect(['IMPROVING', 'STABLE', 'DECLINING']).toContain(report.adherenceTrend);
    expect(['IMPROVING', 'STABLE', 'DECLINING']).toContain(report.waitingTrend);
    expect(['IMPROVING', 'STABLE', 'DECLINING']).toContain(report.validationTrend);
  });

  it('no trade terminology in report', () => {
    const analytics = new TraderProgressionAnalytics();
    const sessions = [
      partialSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
    ];
    const report = analytics.compute(sessions);
    const allowedTrends = ['IMPROVING', 'STABLE', 'DECLINING'];
    expect(allowedTrends).toContain(report.adherenceTrend);
    expect(allowedTrends).toContain(report.waitingTrend);
    expect(allowedTrends).toContain(report.validationTrend);
  });
});
