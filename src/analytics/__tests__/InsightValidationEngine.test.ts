// ============================================================
// test: InsightValidationEngine.test.ts
//
// WR-1.4 Deliverable 4: InsightValidationEngine unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { InsightValidationEngine } from '../InsightValidationEngine';
import type { WorkflowInsight } from '../WorkflowInsightEngine';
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

function makeInsight(
  category: WorkflowInsight['category'],
  severity: WorkflowInsight['severity'],
  title: string,
): WorkflowInsight {
  return {
    id: `insight-${Math.random().toString(36).slice(2)}`,
    category,
    severity,
    title,
    description: `Description for ${title}`,
  };
}

describe('InsightValidationEngine', () => {
  it('constructor works', () => {
    const engine = new InsightValidationEngine();
    expect(engine).toBeInstanceOf(InsightValidationEngine);
  });

  it('returns zeros for empty insights', () => {
    const engine = new InsightValidationEngine();
    const report = engine.validate([], [completeSession()]);
    expect(report.totalInsights).toBe(0);
    expect(report.validatedInsights).toBe(0);
    expect(report.unsupportedInsights).toBe(0);
    expect(report.validationRate).toBe(0);
  });

  it('returns zero validation for empty sessions', () => {
    const engine = new InsightValidationEngine();
    const insights = [makeInsight('ADHERENCE', 'INFO', 'Overall Process Adherence')];
    const report = engine.validate(insights, []);
    expect(report.totalInsights).toBe(1);
    expect(report.validatedInsights).toBe(0);
    expect(report.unsupportedInsights).toBe(1);
    expect(report.validationRate).toBe(0);
  });

  it('validates adherence insights with session data', () => {
    const engine = new InsightValidationEngine();
    const sessions = [completeSession(), completeSession()];
    const insights = [
      makeInsight('ADHERENCE', 'INFO', 'Overall Process Adherence'),
    ];
    const report = engine.validate(insights, sessions);
    expect(report.totalInsights).toBe(1);
    expect(report.validatedInsights).toBe(1);
    expect(report.validationRate).toBe(100);
  });

  it('validates validation category insights', () => {
    const engine = new InsightValidationEngine();
    // Sessions with invalidation transitions
    const sessions = [
      completeSession({
        phaseTransitions: [
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date('2026-01-01T11:00:00Z'), reason: 'Analysis complete' },
          { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.PLANNING, transitionedAt: new Date('2026-01-01T12:00:00Z'), reason: 'Invalidation triggered revert' },
        ],
      }),
      completeSession(),
    ];
    const insights = [
      makeInsight('VALIDATION', 'WARNING', 'Validation Failure Summary'),
    ];
    const report = engine.validate(insights, sessions);
    expect(report.totalInsights).toBe(1);
    expect(report.validatedInsights).toBe(1);
    expect(report.validationRate).toBe(100);
  });

  it('validates waiting category insights', () => {
    const engine = new InsightValidationEngine();
    const sessions = [
      completeSession(),
      completeSession(),
    ];
    const insights = [
      makeInsight('WAITING', 'INFO', 'KPOI Arrival Rate'),
    ];
    const report = engine.validate(insights, sessions);
    expect(report.totalInsights).toBe(1);
    expect(report.validatedInsights).toBe(1);
  });

  it('validates entry category insights', () => {
    const engine = new InsightValidationEngine();
    const sessions = [
      completeSession({
        entrySequence: {
          status: 'ENTERED' as any,
          direction: 'LONG' as any,
          rejectionQuality: null,
          breakObservedAt: null,
          retestObservedAt: null,
          enteredAt: new Date('2026-01-01T13:00:00Z'),
          actualEntryPrice: 1.1050,
        },
      }),
      completeSession(),
    ];
    const insights = [
      makeInsight('ENTRY', 'INFO', 'Entry Confirmation Rate'),
    ];
    const report = engine.validate(insights, sessions);
    expect(report.totalInsights).toBe(1);
    expect(report.validatedInsights).toBe(1);
  });

  it('validates outcome category insights', () => {
    const engine = new InsightValidationEngine();
    const sessions = [completeSession(), completeSession()];
    const insights = [
      makeInsight('OUTCOME', 'INFO', 'Most Common Outcome'),
    ];
    const report = engine.validate(insights, sessions);
    expect(report.totalInsights).toBe(1);
    expect(report.validatedInsights).toBe(1);
  });

  it('validates trend category insights', () => {
    const engine = new InsightValidationEngine();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
    ];
    const insights = [
      makeInsight('TREND', 'NOTICE', 'Adherence Trend'),
    ];
    const report = engine.validate(insights, sessions);
    expect(report.totalInsights).toBe(1);
    expect(report.validatedInsights).toBe(1);
  });

  it('detects unsupported insights', () => {
    const engine = new InsightValidationEngine();
    const sessions = [completeSession()];
    // An OUTCOME insight about abandonment with no abandoned sessions should be unsupported
    const insights = [
      makeInsight('OUTCOME', 'WARNING', 'Abandoned Sessions'),
    ];
    const report = engine.validate(insights, sessions);
    expect(report.totalInsights).toBe(1);
    // The insight mentions "abandon" but there are no abandoned sessions
    expect(report.validatedInsights).toBe(0);
    expect(report.unsupportedInsights).toBe(1);
  });

  it('is deterministic — same input produces same report', () => {
    const engine = new InsightValidationEngine();
    const sessions = [completeSession(), completeSession()];
    const insights = [
      makeInsight('ADHERENCE', 'INFO', 'Overall Process Adherence'),
      makeInsight('WAITING', 'INFO', 'KPOI Arrival Rate'),
    ];
    const report1 = engine.validate(insights, sessions);
    const report2 = engine.validate(insights, sessions);
    expect(report1.totalInsights).toBe(report2.totalInsights);
    expect(report1.validatedInsights).toBe(report2.validatedInsights);
    expect(report1.validationRate).toBe(report2.validationRate);
  });

  it('is read-only — no mutation', () => {
    const engine = new InsightValidationEngine();
    const session = completeSession();
    const insight = makeInsight('ADHERENCE', 'INFO', 'Overall Process Adherence');
    const titleBefore = insight.title;
    engine.validate([insight], [session, completeSession()]);
    expect(insight.title).toBe(titleBefore);
  });

  it('all required fields present in report', () => {
    const engine = new InsightValidationEngine();
    const report = engine.validate(
      [makeInsight('ADHERENCE', 'INFO', 'Overall Process Adherence')],
      [completeSession()],
    );
    expect(report).toHaveProperty('totalInsights');
    expect(report).toHaveProperty('validatedInsights');
    expect(report).toHaveProperty('unsupportedInsights');
    expect(report).toHaveProperty('validationRate');
    expect(typeof report.validationRate).toBe('number');
    expect(report.validationRate).toBeGreaterThanOrEqual(0);
    expect(report.validationRate).toBeLessThanOrEqual(100);
  });

  it('handles validation rate correctly with mixed results', () => {
    const engine = new InsightValidationEngine();
    const sessions = [completeSession()];
    const insights = [
      makeInsight('ADHERENCE', 'INFO', 'Overall Process Adherence'), // supported
      makeInsight('OUTCOME', 'WARNING', 'Abandoned Sessions'), // unsupported
    ];
    const report = engine.validate(insights, sessions);
    expect(report.totalInsights).toBe(2);
    expect(report.validatedInsights).toBe(1);
    expect(report.unsupportedInsights).toBe(1);
    expect(report.validationRate).toBe(50);
  });
});
