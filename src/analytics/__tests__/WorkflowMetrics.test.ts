// ============================================================
// test: WorkflowMetrics.test.ts
//
// WR-1.1 Track 4.1: WorkflowMetrics unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { WorkflowMetrics } from '../WorkflowMetrics';
import { RealitySession, SessionPhase, SessionStatus } from '../../domain/reality-types';
import { BiasDirection, DivergenceType, TrendStructure, ZoneType, KpoiIdentificationTimeframe, ZoneRole, ConfidenceLevel, CascadeAgreement } from '../../domain/reality-types';
import type { TopDownAnalysis, TradeManagementDecision } from '../../domain/reality-types';

function minimalSession(overrides?: Partial<RealitySession>): RealitySession {
  return {
    id: `sess-${Math.random().toString(36).slice(2)}` as any,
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
    updatedAt: new Date('2026-06-14T10:00:00Z'),
    completedAt: null,
    phaseTransitions: [],
    ...overrides,
  };
}

function completeTopDown(): TopDownAnalysis {
  return {
    instrumentSelection: { instrument: 'EURUSD', selectedAt: new Date() },
    monthlyAnalysis: {
      instrument: 'EURUSD',
      bias: BiasDirection.BULLISH,
      channel: { upper: 1.15, lower: 1.10 },
      channelPosition: 'bottom',
      evidence: 'Uptrend',
      completedAt: new Date(),
    },
    weeklyAnalysis: {
      biasConfirmation: BiasDirection.BULLISH,
      divergence: DivergenceType.NONE,
      structure: TrendStructure.UPTREND,
      channel: null,
      macroOpposingMove: { direction: 'BULLISH' as any, boundaries: { upper: 1.14, lower: 1.11 }, rationale: 'test' },
      pastFloors: [],
      evidence: 'test',
      completedAt: new Date(),
    },
    dailyAnalysis: {
      structure: 'Range structure within opposing move',
      pastFloorsWithinOpposingMove: [],
      observations: 'Price approaching KPOI',
      completedAt: new Date(),
    },
    keyPointOfInterest: {
      zoneType: ZoneType.DEMAND,
      zonePriceRange: { upper: 1.1050, lower: 1.1000 },
      identificationTimeframe: KpoiIdentificationTimeframe.H4,
      orderBlock: null,
      responsibleForBreakingPastFloor: 'N/A',
      zoneRole: ZoneRole.REVERSAL,
      rationale: 'Key demand zone identified from higher timeframe analysis.',
      confidence: ConfidenceLevel.HIGH,
      completedAt: new Date(),
    },
    finalBias: BiasDirection.BULLISH,
    cascadeAgreement: CascadeAgreement.FULL,
    overallConfidence: ConfidenceLevel.HIGH,
    completedAt: new Date(),
  };
}

describe('WorkflowMetrics', () => {
  it('constructor works', () => {
    const metrics = new WorkflowMetrics();
    expect(metrics).toBeInstanceOf(WorkflowMetrics);
  });

  it('computeMetrics with empty array returns zeros', () => {
    const metrics = new WorkflowMetrics();
    const report = metrics.computeMetrics([]);
    expect(report.totalSessions).toBe(0);
    expect(report.planningCompletionRate).toBe(0);
    expect(report.waitingPhaseDuration).toBe(0);
    expect(report.executionDuration).toBe(0);
    expect(report.managementCompletionRate).toBe(0);
    expect(report.reviewCompletionRate).toBe(0);
    expect(report.averageAdherenceScore).toBe(0);
    expect(report.completedSessions).toBe(0);
  });

  it('computeMetrics with fully complete session returns expected values', () => {
    const session = minimalSession({
      topDownAnalysis: completeTopDown(),
      sessionReview: {
        outcome: 'SETUP_PLAYED_OUT_AS_PLANNED' as any,
        processReflection: 'Followed process well.',
        emotionalState: 'Calm',
        whatWentWell: 'Good discipline',
        whatToImprove: 'Entry timing',
        keyLesson: 'Patience pays off',
        processAdherenceScore: 85,
        completedAt: new Date(),
      },
    completedAt: new Date('2026-06-14T15:00:00Z'),
    });

    const metrics = new WorkflowMetrics();
    const report = metrics.computeMetrics([session]);

    expect(report.totalSessions).toBe(1);
    expect(report.planningCompletionRate).toBe(100);
    expect(report.managementCompletionRate).toBe(0); // no tradeManagement
    expect(report.reviewCompletionRate).toBe(100);
    expect(report.averageAdherenceScore).toBe(85);
    expect(report.completedSessions).toBe(1);
  });

  it('handles null fields gracefully', () => {
    const session = minimalSession(); // all null except basics
    const metrics = new WorkflowMetrics();
    const report = metrics.computeMetrics([session]);

    expect(report.totalSessions).toBe(1);
    expect(report.planningCompletionRate).toBe(0);
    expect(report.reviewCompletionRate).toBe(0);
    expect(report.averageAdherenceScore).toBe(0);
    expect(() => report).not.toThrow();
  });

  it('is read-only — no mutation', () => {
    const session = minimalSession();
    const createdAtBefore = session.createdAt.getTime();
    const metrics = new WorkflowMetrics();
    metrics.computeMetrics([session]);
    expect(session.createdAt.getTime()).toBe(createdAtBefore);
  });

  it('handles mixed sessions (some complete, some partial)', () => {
    const complete = minimalSession({
      topDownAnalysis: completeTopDown(),
      sessionReview: {
        outcome: 'SETUP_PLAYED_OUT_AS_PLANNED' as any,
        processReflection: 'Good',
        emotionalState: 'Calm',
        whatWentWell: 'Well',
        whatToImprove: 'Timing',
        keyLesson: 'Patience',
        processAdherenceScore: 90,
        completedAt: new Date(),
      },
    });
    const partial = minimalSession(); // no topDown, no review
    const partial2 = minimalSession({
      topDownAnalysis: completeTopDown(),
      entrySequence: { status: 'ENTERED' as any } as any,
      tradeManagement: {} as TradeManagementDecision,
    });

    const metrics = new WorkflowMetrics();
    const report = metrics.computeMetrics([complete, partial, partial2]);

    expect(report.totalSessions).toBe(3);
    expect(report.planningCompletionRate).toBe(67); // 2/3
    expect(report.reviewCompletionRate).toBe(33); // 1/3
    expect(report.averageAdherenceScore).toBe(90);
    expect(report.completedSessions).toBe(0); // no completedAt
  });
});
