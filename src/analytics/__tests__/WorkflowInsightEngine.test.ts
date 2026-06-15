// ============================================================
// test: WorkflowInsightEngine.test.ts
//
// WR-1.3 Deliverable 1: WorkflowInsightEngine unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { WorkflowInsightEngine } from '../WorkflowInsightEngine';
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
        structure: 'Range structure',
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
      processReflection: 'Followed process well.',
      emotionalState: 'Calm',
      whatWentWell: 'Discipline',
      whatToImprove: 'Timing',
      keyLesson: 'Patience pays off',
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

describe('WorkflowInsightEngine', () => {
  it('constructor works', () => {
    const engine = new WorkflowInsightEngine();
    expect(engine).toBeInstanceOf(WorkflowInsightEngine);
  });

  it('generateInsights with empty array returns empty array', () => {
    const engine = new WorkflowInsightEngine();
    const insights = engine.generateInsights([]);
    expect(insights).toHaveLength(0);
  });

  it('generateInsights with single session returns insights', () => {
    const engine = new WorkflowInsightEngine();
    const session = completeSession();
    const insights = engine.generateInsights([session]);
    expect(insights.length).toBeGreaterThan(0);
  });

  it('generates ADHERENCE category insights', () => {
    const engine = new WorkflowInsightEngine();
    const session = completeSession();
    const insights = engine.generateInsights([session]);
    const adherenceInsights = insights.filter((i) => i.category === 'ADHERENCE');
    expect(adherenceInsights.length).toBeGreaterThan(0);
  });

  it('generates VALIDATION category insights', () => {
    const engine = new WorkflowInsightEngine();
    const session = completeSession();
    const insights = engine.generateInsights([session]);
    const validationInsights = insights.filter((i) => i.category === 'VALIDATION');
    expect(validationInsights.length).toBeGreaterThan(0);
  });

  it('generates ENTRY category insights', () => {
    const engine = new WorkflowInsightEngine();
    const session = completeSession();
    const insights = engine.generateInsights([session]);
    const entryInsights = insights.filter((i) => i.category === 'ENTRY');
    expect(entryInsights.length).toBeGreaterThan(0);
  });

  it('generates OUTCOME category insights', () => {
    const engine = new WorkflowInsightEngine();
    const session = completeSession();
    const insights = engine.generateInsights([session]);
    const outcomeInsights = insights.filter((i) => i.category === 'OUTCOME');
    expect(outcomeInsights.length).toBeGreaterThan(0);
  });

  it('all insights have required fields', () => {
    const engine = new WorkflowInsightEngine();
    const session = completeSession();
    const insights = engine.generateInsights([session]);

    for (const insight of insights) {
      expect(insight.id).toBeTruthy();
      expect(insight.category).toMatch(/^(ADHERENCE|VALIDATION|WAITING|ENTRY|OUTCOME|TREND)$/);
      expect(insight.severity).toMatch(/^(INFO|NOTICE|WARNING)$/);
      expect(insight.title).toBeTruthy();
      expect(insight.description).toBeTruthy();
    }
  });

  it('prioritizes WARNING insights first', () => {
    const engine = new WorkflowInsightEngine();
    // Multiple sessions to generate enough data
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
    ];
    const insights = engine.generateInsights(sessions);

    // Find first non-INFO severity
    const firstWarningIndex = insights.findIndex((i) => i.severity === 'WARNING');
    const firstNoticeIndex = insights.findIndex((i) => i.severity === 'NOTICE');
    const firstInfoIndex = insights.findIndex((i) => i.severity === 'INFO');

    if (firstWarningIndex >= 0) {
      expect(firstWarningIndex).toBeLessThan(firstNoticeIndex >= 0 ? firstNoticeIndex : Infinity);
    }
    if (firstNoticeIndex >= 0) {
      expect(firstNoticeIndex).toBeLessThan(firstInfoIndex >= 0 ? firstInfoIndex : Infinity);
    }
  });

  it('is deterministic — same input produces same insights', () => {
    const engine = new WorkflowInsightEngine();
    const session = completeSession();

    const insights1 = engine.generateInsights([session]);
    const insights2 = engine.generateInsights([session]);

    expect(insights1.length).toBe(insights2.length);
    for (let i = 0; i < insights1.length; i++) {
      expect(insights1[i].id).toBe(insights2[i].id);
      expect(insights1[i].category).toBe(insights2[i].category);
      expect(insights1[i].severity).toBe(insights2[i].severity);
      expect(insights1[i].title).toBe(insights2[i].title);
      expect(insights1[i].description).toBe(insights2[i].description);
    }
  });

  it('is read-only — no mutation', () => {
    const engine = new WorkflowInsightEngine();
    const session = completeSession();
    const createdAtBefore = session.createdAt.getTime();
    engine.generateInsights([session]);
    expect(session.createdAt.getTime()).toBe(createdAtBefore);
  });

  it('generates insights for mixed sessions (some complete, some partial)', () => {
    const engine = new WorkflowInsightEngine();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      minimalSession(), // partial
      minimalSession({
        currentPhase: SessionPhase.EXECUTION,
        entrySequence: { status: 'ENTERED' as any } as any,
      }),
    ];
    const insights = engine.generateInsights(sessions);
    expect(insights.length).toBeGreaterThan(0);
  });

  it('all insight descriptions are non-empty', () => {
    const engine = new WorkflowInsightEngine();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
    ];
    const insights = engine.generateInsights(sessions);
    for (const insight of insights) {
      expect(insight.description.length).toBeGreaterThan(0);
    }
  });

  it('generates TREND category insights with sufficient sessions', () => {
    const engine = new WorkflowInsightEngine();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
    ];
    const insights = engine.generateInsights(sessions);
    const trendInsights = insights.filter((i) => i.category === 'TREND');
    expect(trendInsights.length).toBeGreaterThan(0);
  });

  it('no insights contain trade recommendations', () => {
    const engine = new WorkflowInsightEngine();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
    ];
    const insights = engine.generateInsights(sessions);
    const forbidden = ['buy', 'sell', 'enter', 'trade', 'recommend', 'signal', 'profit', 'pnl'];
    for (const insight of insights) {
      const lower = insight.description.toLowerCase();
      for (const word of forbidden) {
        expect(lower).not.toContain(word);
      }
    }
  });
});
