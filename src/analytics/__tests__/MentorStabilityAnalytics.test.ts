// ============================================================
// test: MentorStabilityAnalytics.test.ts
//
// WR-2.0 Objective 4: MentorStabilityAnalytics unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { MentorStabilityAnalytics } from '../MentorStabilityAnalytics';
import type { RealitySession } from '../../domain/reality-types';
import { SessionPhase, SessionStatus } from '../../domain/reality-types';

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

function fullSession(overrides?: Partial<RealitySession>): RealitySession {
  return minimalSession({
    status: SessionStatus.COMPLETED,
    currentPhase: SessionPhase.REVIEW,
    topDownAnalysis: {
      instrumentSelection: { instrument: 'EURUSD', selectedAt: new Date() },
      monthlyAnalysis: { instrument: 'EURUSD', bias: 'BULLISH' as any, channel: { upper: 1.15, lower: 1.10 }, channelPosition: 'bottom', evidence: 'Uptrend', completedAt: new Date() },
      weeklyAnalysis: { biasConfirmation: 'BULLISH' as any, divergence: 'NONE' as any, structure: 'UPTREND' as any, channel: null, macroOpposingMove: { direction: 'BULLISH' as any, boundaries: { upper: 1.14, lower: 1.11 }, rationale: 'test' }, pastFloors: [], evidence: 'test', completedAt: new Date() },
      dailyAnalysis: { structure: 'Range', pastFloorsWithinOpposingMove: [], observations: 'Price approaching KPOI', completedAt: new Date() },
      keyPointOfInterest: { zoneType: 'DEMAND' as any, zonePriceRange: { upper: 1.1050, lower: 1.1000 }, identificationTimeframe: 'H4' as any, orderBlock: null, responsibleForBreakingPastFloor: 'N/A', zoneRole: 'REVERSAL' as any, rationale: 'Key demand zone', confidence: 'HIGH' as any, completedAt: new Date() },
      finalBias: 'BULLISH' as any,
      cascadeAgreement: 'FULL' as any,
      overallConfidence: 'HIGH' as any,
      completedAt: new Date(),
    },
    waitingState: {
      kpoiReference: { zoneType: 'DEMAND' as any, zonePriceRange: { upper: 1.1050, lower: 1.1000 }, identificationTimeframe: 'H4' as any, orderBlock: null, responsibleForBreakingPastFloor: 'N/A', zoneRole: 'REVERSAL' as any, rationale: 'Key demand zone', confidence: 'HIGH' as any, completedAt: new Date() },
      enteredAt: new Date(),
      durationMs: 3600000,
      observations: [],
      priceRelativeToKpoi: 'above',
      relatedInstruments: ['EURUSD'],
    },
    poiContact: {
      kpoiReference: { zoneType: 'DEMAND' as any, zonePriceRange: { upper: 1.1050, lower: 1.1000 }, identificationTimeframe: 'H4' as any, orderBlock: null, responsibleForBreakingPastFloor: 'N/A', zoneRole: 'REVERSAL' as any, rationale: 'Key demand zone', confidence: 'HIGH' as any, completedAt: new Date() },
      contactStatus: 'CONTACTED' as any,
      contactPrice: 1.1020,
      initialReaction: 'REJECTION' as any,
      priceActionDescription: 'Price rejected',
      contactObservedAt: new Date(),
    },
    entrySequence: {
      levelsReference: null as any,
      levelBroken: 1.1050,
      breakObservedAt: null,
      retestObserved: true,
      retestObservedAt: null,
      retestDescription: 'Retest observed',
      rejectionObserved: true,
      rejectionQuality: 'CLEAR' as any,
      rejectionObservedAt: null,
      entryConfirmed: true,
      entryPrice: 1.1040,
      direction: 'LONG' as any,
      positionSize: 1,
      stopLoss: 1.0990,
      stopLossLevelReference: null,
      entryRationale: 'Break and retest',
      enteredAt: null,
      status: 'ENTERED' as any,
    },
    tradeManagement: {
      entryReference: null as any,
      decision: 'HOLD' as any,
      rationale: 'Trend intact',
      exitCriteria: 'Target hit',
      targetPrice: 1.1200,
      targetLevel: 1.1200,
      decidedAt: new Date(),
    },
    exitRecord: {
      managementReference: null as any,
      exitPrice: 1.1200,
      exitReason: 'TARGET_HIT' as any,
      exitDescription: 'Target reached',
      riskReward: 2.5,
      exitedAt: new Date(),
    },
    sessionReview: {
      outcome: 'SETUP_PLAYED_OUT_AS_PLANNED' as any,
      processReflection: 'Good.',
      emotionalState: 'Calm',
      whatWentWell: 'Well',
      whatToImprove: 'Timing',
      keyLesson: 'Patience',
      processAdherenceScore: 90,
      completedAt: new Date(),
    },
    completedAt: new Date(),
    phaseTransitions: [
      { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Complete' },
      { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.EXECUTION, transitionedAt: new Date(), reason: 'Price arrived' },
      { fromPhase: SessionPhase.EXECUTION, toPhase: SessionPhase.MANAGEMENT, transitionedAt: new Date(), reason: 'Entry filled' },
      { fromPhase: SessionPhase.MANAGEMENT, toPhase: SessionPhase.REVIEW, transitionedAt: new Date(), reason: 'Complete' },
    ],
    ...overrides,
  });
}

describe('MentorStabilityAnalytics', () => {
  it('constructor works', () => {
    const engine = new MentorStabilityAnalytics();
    expect(engine).toBeInstanceOf(MentorStabilityAnalytics);
  });

  it('returns empty for empty sessions', () => {
    const engine = new MentorStabilityAnalytics();
    const report = engine.computeReport([]);
    expect(report.totalSessions).toBe(0);
    expect(report.variance.stageStability).toEqual([]);
    expect(report.validatorImpact).toEqual([]);
    expect(report.strugglePoints).toEqual([]);
  });

  it('computes stage stability for full sessions', () => {
    const engine = new MentorStabilityAnalytics();
    const sessions = [fullSession()];
    const report = engine.computeReport(sessions);
    expect(report.totalSessions).toBe(1);
    expect(report.variance.stageStability.length).toBe(5); // 5 phases
    // All phases should be reached by a full session
    for (const stage of report.variance.stageStability) {
      expect(stage.reachRate).toBe(100);
    }
  });

  it('computes stage stability for mixed sessions', () => {
    const engine = new MentorStabilityAnalytics();
    const sessions = [
      fullSession(),       // all phases
      minimalSession(),    // PLANNING only
      minimalSession({ currentPhase: SessionPhase.WAITING, phaseTransitions: [{ fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'done' }] }),
    ];
    const report = engine.computeReport(sessions);
    expect(report.variance.stageStability.length).toBe(5);
    const planning = report.variance.stageStability.find((s) => s.phase === 'PLANNING');
    const review = report.variance.stageStability.find((s) => s.phase === 'REVIEW');
    expect(planning?.reachRate).toBe(100);
    expect(review?.reachRate).toBeLessThan(100);
  });

  it('provides most stable and most variable stages', () => {
    const engine = new MentorStabilityAnalytics();
    const sessions = [fullSession(), minimalSession(), minimalSession({ currentPhase: SessionPhase.WAITING })];
    const report = engine.computeReport(sessions);
    expect(report.variance.mostStableStages.length).toBeGreaterThan(0);
    expect(report.variance.mostVariableStages.length).toBeGreaterThan(0);
  });

  it('computes validator impact analysis', () => {
    const engine = new MentorStabilityAnalytics();
    const sessions = [fullSession()];
    const report = engine.computeReport(sessions);
    expect(report.validatorImpact.length).toBeGreaterThan(0);
    for (const v of report.validatorImpact) {
      expect(v).toHaveProperty('validatorGroup');
      expect(v).toHaveProperty('sessionsAffected');
      expect(v).toHaveProperty('averageAdherenceWhenPresent');
      expect(v).toHaveProperty('impactDelta');
    }
  });

  it('detects struggle points', () => {
    const engine = new MentorStabilityAnalytics();

    // Session with KPOI but no waiting state
    const struggleSession = minimalSession({
      topDownAnalysis: {
        instrumentSelection: null as any,
        monthlyAnalysis: null as any,
        weeklyAnalysis: null as any,
        dailyAnalysis: null as any,
        keyPointOfInterest: { zoneType: 'DEMAND' as any, zonePriceRange: { upper: 1.10, lower: 1.09 }, identificationTimeframe: 'H4' as any, orderBlock: null, responsibleForBreakingPastFloor: 'N/A', zoneRole: 'REVERSAL' as any, rationale: 'test', confidence: 'HIGH' as any, completedAt: new Date() },
        finalBias: 'BULLISH' as any,
        cascadeAgreement: 'FULL' as any,
        overallConfidence: 'HIGH' as any,
        completedAt: new Date(),
      },
      waitingState: null,
    });

    const sessions = [fullSession(), struggleSession];
    const report = engine.computeReport(sessions);
    expect(report.strugglePoints.length).toBeGreaterThan(0);
  });

  it('is deterministic — same input produces same report', () => {
    const engine = new MentorStabilityAnalytics();
    const sessions = [fullSession(), minimalSession()];
    const report1 = engine.computeReport(sessions);
    const report2 = engine.computeReport(sessions);
    expect(report1.variance.stageStability).toEqual(report2.variance.stageStability);
    expect(report1.strugglePoints).toEqual(report2.strugglePoints);
  });

  it('is read-only — no mutation', () => {
    const engine = new MentorStabilityAnalytics();
    const session = fullSession();
    const phaseBefore = session.currentPhase;
    engine.computeReport([session]);
    expect(session.currentPhase).toBe(phaseBefore);
  });

  it('all required fields present in report', () => {
    const engine = new MentorStabilityAnalytics();
    const report = engine.computeReport([fullSession()]);
    expect(report).toHaveProperty('totalSessions');
    expect(report).toHaveProperty('variance');
    expect(report.variance).toHaveProperty('overallVarianceScore');
    expect(report.variance).toHaveProperty('stageStability');
    expect(report.variance).toHaveProperty('mostStableStages');
    expect(report.variance).toHaveProperty('mostVariableStages');
    expect(report).toHaveProperty('validatorImpact');
    expect(report).toHaveProperty('strugglePoints');
  });
});
