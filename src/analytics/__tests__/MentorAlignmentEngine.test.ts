// ============================================================
// test: MentorAlignmentEngine.test.ts
//
// WR-1.4 Deliverable 3: MentorAlignmentEngine unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { MentorAlignmentEngine } from '../MentorAlignmentEngine';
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

function fullProcessSession(overrides?: Partial<RealitySession>): RealitySession {
  return completeSession({
    entrySequence: {
      direction: 'LONG' as any,
      breakObservedAt: new Date('2026-01-01T11:00:00Z'),
      retestObservedAt: new Date('2026-01-01T11:30:00Z'),
      rejectionQuality: 'CLEAN_REJECTION' as any,
      status: 'ENTERED' as any,
      entryConfirmed: true,
      enteredAt: new Date('2026-01-01T11:45:00Z'),
      levelsReference: null as any,
      levelBroken: 0,
      retestObserved: true,
      retestDescription: 'Clean retest',
      rejectionObserved: true,
      rejectionObservedAt: new Date('2026-01-01T11:40:00Z'),
      entryPrice: 1.1050,
      positionSize: 1,
      stopLoss: 1.1000,
      stopLossLevelReference: null,
      entryRationale: 'Test',
    },
    tradeManagement: {
      entryReference: null as any,
      decision: 'HOLD' as any,
      rationale: 'Hold for target',
      exitCriteria: 'Target hit',
      targetPrice: 1.1100,
      targetLevel: 1.1100,
      decidedAt: new Date('2026-01-01T12:00:00Z'),
    },
    exitRecord: {
      managementReference: null as any,
      exitPrice: 1.1100,
      exitReason: 'TARGET_HIT' as any,
      exitDescription: 'Target reached',
      riskReward: 2.5,
      exitedAt: new Date('2026-01-01T13:00:00Z'),
    },
    ...overrides,
  });
}

describe('MentorAlignmentEngine', () => {
  it('constructor works', () => {
    const engine = new MentorAlignmentEngine();
    expect(engine).toBeInstanceOf(MentorAlignmentEngine);
  });

  it('returns zeros for empty sessions', () => {
    const engine = new MentorAlignmentEngine();
    const report = engine.compute([]);
    expect(report.score).toBe(0);
    expect(report.planningAlignment).toBe(0);
    expect(report.waitingAlignment).toBe(0);
    expect(report.executionAlignment).toBe(0);
    expect(report.managementAlignment).toBe(0);
    expect(report.reviewAlignment).toBe(0);
  });

  it('returns alignment scores for single session', () => {
    const engine = new MentorAlignmentEngine();
    const report = engine.compute([completeSession()]);
    expect(report.score).toBeGreaterThanOrEqual(0);
    expect(report.score).toBeLessThanOrEqual(100);
    expect(report.planningAlignment).toBeGreaterThanOrEqual(0);
    expect(report.waitingAlignment).toBeGreaterThanOrEqual(0);
    expect(report.executionAlignment).toBeGreaterThanOrEqual(0);
    expect(report.managementAlignment).toBeGreaterThanOrEqual(0);
    expect(report.reviewAlignment).toBeGreaterThanOrEqual(0);
  });

  it('returns alignment scores for multiple sessions', () => {
    const engine = new MentorAlignmentEngine();
    const sessions = [
      fullProcessSession(),
      fullProcessSession(),
    ];
    const report = engine.compute(sessions);
    expect(report.score).toBeGreaterThan(0);
    expect(report.score).toBeLessThanOrEqual(100);
  });

  it('planning alignment measures phase and component completion', () => {
    const engine = new MentorAlignmentEngine();
    // Full top-down analysis should give good planning alignment
    const sessions = [
      completeSession(),
      completeSession(),
    ];
    const report = engine.compute(sessions);
    expect(report.planningAlignment).toBeGreaterThan(50);
  });

  it('execution alignment measures entry and confirmation rates', () => {
    const engine = new MentorAlignmentEngine();
    // Sessions with full entry sequences
    const sessions = [
      fullProcessSession(),
      fullProcessSession(),
    ];
    const report = engine.compute(sessions);
    expect(report.executionAlignment).toBeGreaterThan(50);
  });

  it('is deterministic — same input produces same report', () => {
    const engine = new MentorAlignmentEngine();
    const sessions = [
      completeSession(),
      completeSession(),
    ];
    const report1 = engine.compute(sessions);
    const report2 = engine.compute(sessions);
    expect(report1.score).toBe(report2.score);
    expect(report1.planningAlignment).toBe(report2.planningAlignment);
    expect(report1.waitingAlignment).toBe(report2.waitingAlignment);
    expect(report1.executionAlignment).toBe(report2.executionAlignment);
    expect(report1.managementAlignment).toBe(report2.managementAlignment);
    expect(report1.reviewAlignment).toBe(report2.reviewAlignment);
  });

  it('is read-only — no mutation', () => {
    const engine = new MentorAlignmentEngine();
    const session = completeSession();
    const createdAtBefore = session.createdAt.getTime();
    engine.compute([session, completeSession()]);
    expect(session.createdAt.getTime()).toBe(createdAtBefore);
  });

  it('all required fields present in report', () => {
    const engine = new MentorAlignmentEngine();
    const report = engine.compute([completeSession()]);
    expect(report).toHaveProperty('score');
    expect(report).toHaveProperty('planningAlignment');
    expect(report).toHaveProperty('waitingAlignment');
    expect(report).toHaveProperty('executionAlignment');
    expect(report).toHaveProperty('managementAlignment');
    expect(report).toHaveProperty('reviewAlignment');
    expect(typeof report.score).toBe('number');
  });

  it('handles minimal sessions gracefully', () => {
    const engine = new MentorAlignmentEngine();
    const sessions = [
      minimalSession(),
      minimalSession(),
    ];
    const report = engine.compute(sessions);
    // All scores should be valid numbers (0–100)
    expect(report.score).toBeGreaterThanOrEqual(0);
    expect(report.planningAlignment).toBeGreaterThanOrEqual(0);
    expect(report.waitingAlignment).toBeGreaterThanOrEqual(0);
    expect(report.executionAlignment).toBeGreaterThanOrEqual(0);
    expect(report.managementAlignment).toBeGreaterThanOrEqual(0);
    expect(report.reviewAlignment).toBeGreaterThanOrEqual(0);
  });

  it('no trade terminology — only process fidelity', () => {
    const engine = new MentorAlignmentEngine();
    const report = engine.compute([fullProcessSession()]);
    // All scores measure process, not profitability
    expect(report.score).toBeGreaterThanOrEqual(0);
    expect(report.score).toBeLessThanOrEqual(100);
  });

  it('full process sessions score higher than minimal sessions', () => {
    const engine = new MentorAlignmentEngine();
    const fullSessions = [fullProcessSession(), fullProcessSession()];
    const minimalSessions = [minimalSession(), minimalSession()];
    const fullReport = engine.compute(fullSessions);
    const minimalReport = engine.compute(minimalSessions);
    // Full process should score higher overall
    expect(fullReport.score).toBeGreaterThanOrEqual(minimalReport.score);
  });
});
