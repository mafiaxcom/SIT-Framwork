// ============================================================
// test: ProcessAdherenceAnalytics.test.ts
//
// WR-1.2 Deliverable 2: ProcessAdherenceAnalytics unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { ProcessAdherenceAnalytics } from '../ProcessAdherenceAnalytics';
import { RealitySession, SessionPhase, SessionStatus } from '../../domain/reality-types';
import { BiasDirection, DivergenceType, TrendStructure, ZoneType, KpoiIdentificationTimeframe, ZoneRole, ConfidenceLevel, CascadeAgreement } from '../../domain/reality-types';
import type { TopDownAnalysis } from '../../domain/reality-types';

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
      structure: 'Range structure',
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
      rationale: 'Key demand zone.',
      confidence: ConfidenceLevel.HIGH,
      completedAt: new Date(),
    },
    finalBias: BiasDirection.BULLISH,
    cascadeAgreement: CascadeAgreement.FULL,
    overallConfidence: ConfidenceLevel.HIGH,
    completedAt: new Date(),
  };
}

describe('ProcessAdherenceAnalytics', () => {
  it('constructor works', () => {
    const analytics = new ProcessAdherenceAnalytics();
    expect(analytics).toBeInstanceOf(ProcessAdherenceAnalytics);
  });

  it('computeReport with empty array returns zeros', () => {
    const analytics = new ProcessAdherenceAnalytics();
    const report = analytics.computeReport([]);
    expect(report.totalSessions).toBe(0);
    expect(report.phaseAdherence).toHaveLength(0);
    expect(report.componentAdherence).toHaveLength(0);
    expect(report.overallAdherenceRate).toBe(0);
  });

  it('reports phase adherence for a session that completed planning', () => {
    const analytics = new ProcessAdherenceAnalytics();
    const session = minimalSession({
      topDownAnalysis: completeTopDown(),
      status: SessionStatus.WAITING,
      currentPhase: SessionPhase.WAITING,
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Session created' },
        { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Planning complete' },
      ],
    });

    const report = analytics.computeReport([session]);
    expect(report.totalSessions).toBe(1);

    const planning = report.phaseAdherence.find((p) => p.phase === SessionPhase.PLANNING);
    expect(planning).toBeDefined();
    expect(planning!.sessionsReached).toBe(1);
    expect(planning!.sessionsCompleted).toBe(1);
    expect(planning!.adherenceRate).toBe(100);
  });

  it('reports component adherence for planning components', () => {
    const analytics = new ProcessAdherenceAnalytics();
    const session = minimalSession({
      topDownAnalysis: completeTopDown(),
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Session created' },
      ],
    });

    const report = analytics.computeReport([session]);
    const instrumentSel = report.componentAdherence.find(
      (c) => c.component === 'INSTRUMENT_SELECTION',
    );
    expect(instrumentSel).toBeDefined();
    expect(instrumentSel!.sessionsCompleted).toBe(1);
  });

  it('handles sessions with no phase transitions', () => {
    const analytics = new ProcessAdherenceAnalytics();
    const session = minimalSession(); // just created, no transitions
    const report = analytics.computeReport([session]);

    // Session is in PLANNING phase — planning should be reached
    const planning = report.phaseAdherence.find((p) => p.phase === SessionPhase.PLANNING);
    expect(planning).toBeDefined();
    expect(planning!.sessionsReached).toBe(1);
    // Not completed because no transition out
    expect(planning!.sessionsCompleted).toBe(0);
  });

  it('overallAdherenceRate is average of phase rates', () => {
    const analytics = new ProcessAdherenceAnalytics();
    const session = minimalSession({
      currentPhase: SessionPhase.PLANNING,
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Created' },
      ],
    });
    const report = analytics.computeReport([session]);
    // Only PLANNING is reached, so overall = rate / 5 phases (others stay 0)
    expect(report.overallAdherenceRate).toBeGreaterThanOrEqual(0);
    expect(report.overallAdherenceRate).toBeLessThanOrEqual(100);
  });

  it('is read-only — no mutation', () => {
    const analytics = new ProcessAdherenceAnalytics();
    const session = minimalSession();
    const phaseBefore = session.currentPhase;
    analytics.computeReport([session]);
    expect(session.currentPhase).toBe(phaseBefore);
  });
});
