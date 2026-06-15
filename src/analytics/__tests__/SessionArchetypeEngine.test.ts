// ============================================================
// test: SessionArchetypeEngine.test.ts
//
// WR-2.0 Objective 1: SessionArchetypeEngine unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { SessionArchetypeEngine, ARCHETYPE_LABELS } from '../SessionArchetypeEngine';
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

function completeSession(overrides?: Partial<RealitySession>): RealitySession {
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
      enteredAt: new Date('2026-01-01T11:00:00Z'),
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
      priceActionDescription: 'Price rejected at KPOI',
      contactObservedAt: new Date('2026-01-01T12:00:00Z'),
    },
    entrySequence: {
      levelsReference: null as any,
      levelBroken: 1.1050,
      breakObservedAt: new Date('2026-01-01T12:30:00Z'),
      retestObserved: true,
      retestObservedAt: new Date('2026-01-01T13:00:00Z'),
      retestDescription: 'Retest observed',
      rejectionObserved: true,
      rejectionQuality: 'CLEAR' as any,
      rejectionObservedAt: new Date('2026-01-01T13:30:00Z'),
      entryConfirmed: true,
      entryPrice: 1.1040,
      direction: 'LONG' as any,
      positionSize: 1,
      stopLoss: 1.0990,
      stopLossLevelReference: null,
      entryRationale: 'Break and retest confirmed',
      enteredAt: new Date('2026-01-01T14:00:00Z'),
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
      processAdherenceScore: 92,
      completedAt: new Date(),
    },
    completedAt: new Date('2026-01-01T15:00:00Z'),
    phaseTransitions: [
      { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date('2026-01-01T11:00:00Z'), reason: 'Analysis complete' },
      { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.EXECUTION, transitionedAt: new Date('2026-01-01T12:00:00Z'), reason: 'Price arrived at KPOI' },
      { fromPhase: SessionPhase.EXECUTION, toPhase: SessionPhase.MANAGEMENT, transitionedAt: new Date('2026-01-01T14:00:00Z'), reason: 'Entry filled' },
      { fromPhase: SessionPhase.MANAGEMENT, toPhase: SessionPhase.REVIEW, transitionedAt: new Date('2026-01-01T15:00:00Z'), reason: 'Trade complete' },
    ],
    ...overrides,
  });
}

describe('SessionArchetypeEngine', () => {
  it('constructor works', () => {
    const engine = new SessionArchetypeEngine();
    expect(engine).toBeInstanceOf(SessionArchetypeEngine);
  });

  it('returns empty for empty sessions', () => {
    const engine = new SessionArchetypeEngine();
    const report = engine.computeReport([]);
    expect(report.totalSessions).toBe(0);
    expect(report.sessionArchetypes).toEqual([]);
    expect(report.archetypeCounts).toEqual([]);
    expect(report.evidence).toEqual([]);
  });

  it('classifies a complete session with multiple archetypes', () => {
    const engine = new SessionArchetypeEngine();
    const sessions = [completeSession()];
    const report = engine.computeReport(sessions);

    expect(report.totalSessions).toBe(1);
    const archetypeIds = report.sessionArchetypes
      .filter((a) => a.applies)
      .map((a) => a.archetypeId);

    // Full session should match: DisciplinedWaiter, StrongPlanner,
    // HighAdherence, ConsistentExecutor
    expect(archetypeIds).toContain('DISCIPLINED_WAITER');
    expect(archetypeIds).toContain('STRONG_PLANNER');
    expect(archetypeIds).toContain('HIGH_ADHERENCE_PRACTITIONER');
    expect(archetypeIds).toContain('CONSISTENT_EXECUTOR');
    // Should NOT match PrematureExecutor, WeakManager, ReviewAvoidant, ValidationHeavy
    expect(archetypeIds).not.toContain('PREMATURE_EXECUTOR');
    expect(archetypeIds).not.toContain('WEAK_MANAGER');
    expect(archetypeIds).not.toContain('REVIEW_AVOIDANT_PRACTITIONER');
    expect(archetypeIds).not.toContain('VALIDATION_HEAVY_PRACTITIONER');
  });

  it('classifies premature executor', () => {
    const engine = new SessionArchetypeEngine();
    const sessions = [
      minimalSession({
        phaseTransitions: [
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Analysis complete' },
          { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Lost patience' },
        ],
        currentPhase: SessionPhase.PLANNING,
      }),
    ];
    const report = engine.computeReport(sessions);

    const pe = report.sessionArchetypes.find(
      (a) => a.archetypeId === 'PREMATURE_EXECUTOR',
    );
    expect(pe?.applies).toBe(true);
    expect(pe?.evidence.length).toBeGreaterThan(0);
  });

  it('classifies weak manager', () => {
    const engine = new SessionArchetypeEngine();
    const sessions = [
      minimalSession({
        currentPhase: SessionPhase.MANAGEMENT,
        tradeManagement: null,
        phaseTransitions: [
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Analysis complete' },
          { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.EXECUTION, transitionedAt: new Date(), reason: 'Price arrived' },
          { fromPhase: SessionPhase.EXECUTION, toPhase: SessionPhase.MANAGEMENT, transitionedAt: new Date(), reason: 'Entry filled' },
        ],
      }),
    ];
    const report = engine.computeReport(sessions);

    const wm = report.sessionArchetypes.find(
      (a) => a.archetypeId === 'WEAK_MANAGER',
    );
    expect(wm?.applies).toBe(true);
  });

  it('classifies review-avoidant practitioner', () => {
    const engine = new SessionArchetypeEngine();
    const sessions = [
      minimalSession({
        completedAt: new Date(),
        sessionReview: null,
        currentPhase: SessionPhase.REVIEW,
      }),
    ];
    const report = engine.computeReport(sessions);

    const ra = report.sessionArchetypes.find(
      (a) => a.archetypeId === 'REVIEW_AVOIDANT_PRACTITIONER',
    );
    expect(ra?.applies).toBe(true);
  });

  it('classifies validation-heavy practitioner', () => {
    const engine = new SessionArchetypeEngine();
    const sessions = [
      minimalSession({
        phaseTransitions: [
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Analysis complete' },
          { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Invalidation: missed KPOI' },
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Re-analysis complete' },
          { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Invalidation: wrong zone' },
        ],
      }),
    ];
    const report = engine.computeReport(sessions);

    const vh = report.sessionArchetypes.find(
      (a) => a.archetypeId === 'VALIDATION_HEAVY_PRACTITIONER',
    );
    expect(vh?.applies).toBe(true);
  });

  it('archetype counts are correct', () => {
    const engine = new SessionArchetypeEngine();
    const sessions = [
      completeSession(),                            // disciplined, planner, high adherence, executor
      minimalSession(),                             // none
      minimalSession({
        phaseTransitions: [
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Go' },
          { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Invalidation: wrong zone' },
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Re-enter waiting' },
          { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Invalidation: missed entry' },
        ],
        waitingState: null,
        poiContact: null,
      }),                                          // premature executor, validation heavy
    ];
    const report = engine.computeReport(sessions);

    const counts = new Map(report.archetypeCounts.map((c) => [c.archetypeId, c.count]));
    expect(counts.get('DISCIPLINED_WAITER')).toBe(1);
    expect(counts.get('PREMATURE_EXECUTOR')).toBe(1);
    expect(counts.get('VALIDATION_HEAVY_PRACTITIONER')).toBe(1);
    expect(counts.get('HIGH_ADHERENCE_PRACTITIONER')).toBe(1);
  });

  it('is deterministic — same input produces same report', () => {
    const engine = new SessionArchetypeEngine();
    const sessions = [completeSession(), minimalSession()];
    const report1 = engine.computeReport(sessions);
    const report2 = engine.computeReport(sessions);
    expect(report1.archetypeCounts).toEqual(report2.archetypeCounts);
    expect(report1.evidence.length).toBe(report2.evidence.length);
  });

  it('is read-only — no mutation', () => {
    const engine = new SessionArchetypeEngine();
    const session = minimalSession();
    const titleBefore = session.currentPhase;
    engine.computeReport([session]);
    expect(session.currentPhase).toBe(titleBefore);
  });

  it('all required fields present in report', () => {
    const engine = new SessionArchetypeEngine();
    const report = engine.computeReport([completeSession()]);
    expect(report).toHaveProperty('totalSessions');
    expect(report).toHaveProperty('sessionArchetypes');
    expect(report).toHaveProperty('archetypeCounts');
    expect(report).toHaveProperty('evidence');
    expect(Array.isArray(report.sessionArchetypes)).toBe(true);
    expect(Array.isArray(report.archetypeCounts)).toBe(true);
    expect(Array.isArray(report.evidence)).toBe(true);
  });

  it('archetype labels are defined for all archetypes', () => {
    expect(ARCHETYPE_LABELS.DISCIPLINED_WAITER).toBe('Disciplined Waiter');
    expect(ARCHETYPE_LABELS.PREMATURE_EXECUTOR).toBe('Premature Executor');
    expect(ARCHETYPE_LABELS.STRONG_PLANNER).toBe('Strong Planner');
    expect(ARCHETYPE_LABELS.WEAK_MANAGER).toBe('Weak Manager');
    expect(ARCHETYPE_LABELS.HIGH_ADHERENCE_PRACTITIONER).toBe('High Adherence Practitioner');
    expect(ARCHETYPE_LABELS.REVIEW_AVOIDANT_PRACTITIONER).toBe('Review-Avoidant Practitioner');
    expect(ARCHETYPE_LABELS.VALIDATION_HEAVY_PRACTITIONER).toBe('Validation-Heavy Practitioner');
    expect(ARCHETYPE_LABELS.CONSISTENT_EXECUTOR).toBe('Consistent Executor');
  });

  it('each session archetype has label matching ARCHETYPE_LABELS', () => {
    const engine = new SessionArchetypeEngine();
    const report = engine.computeReport([completeSession()]);
    for (const sa of report.sessionArchetypes) {
      expect(sa.label).toBe(ARCHETYPE_LABELS[sa.archetypeId]);
    }
  });
});
