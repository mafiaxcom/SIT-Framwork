// ============================================================
// test: InsightTrendAnalyzer.test.ts
//
// WR-1.3 Deliverable 3: InsightTrendAnalyzer unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { InsightTrendAnalyzer } from '../InsightTrendAnalyzer';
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
      processReflection: 'Good',
      emotionalState: 'Calm',
      whatWentWell: 'Well',
      whatToImprove: 'Timing',
      keyLesson: 'Patience',
      processAdherenceScore: 85,
      completedAt: new Date(),
    },
    completedAt: new Date('2026-06-14T15:00:00Z'),
    ...overrides,
  });
}

function lowAdherenceSession(overrides?: Partial<RealitySession>): RealitySession {
  return completeSession({
    sessionReview: {
      outcome: 'SESSION_ABANDONED' as any,
      processReflection: 'Struggled',
      emotionalState: 'Frustrated',
      whatWentWell: 'Nothing',
      whatToImprove: 'Everything',
      keyLesson: 'Need better preparation',
      processAdherenceScore: 30,
      completedAt: new Date(),
    },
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

describe('InsightTrendAnalyzer', () => {
  it('constructor works', () => {
    const analyzer = new InsightTrendAnalyzer();
    expect(analyzer).toBeInstanceOf(InsightTrendAnalyzer);
  });

  it('analyzeAll returns empty for empty sessions', () => {
    const analyzer = new InsightTrendAnalyzer();
    expect(analyzer.analyzeAll([])).toHaveLength(0);
  });

  it('analyzeAll returns empty for single session', () => {
    const analyzer = new InsightTrendAnalyzer();
    const session = completeSession();
    expect(analyzer.analyzeAll([session])).toHaveLength(0);
  });

  it('detects improving adherence trend', () => {
    const analyzer = new InsightTrendAnalyzer();
    const sessions = [
      partialSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      partialSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-04-01T10:00:00Z') }),
    ];
    const trends = analyzer.analyzeAll(sessions);
    const adherenceTrend = trends.find((t) => t.metric === 'adherence');
    expect(adherenceTrend).toBeDefined();
    expect(adherenceTrend!.direction).toBe('improving');
    expect(adherenceTrend!.currentValue).toBeGreaterThan(adherenceTrend!.previousValue);
  });

  it('detects declining adherence trend', () => {
    const analyzer = new InsightTrendAnalyzer();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      partialSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
      partialSession({ createdAt: new Date('2026-04-01T10:00:00Z') }),
    ];
    const trends = analyzer.analyzeAll(sessions);
    const adherenceTrend = trends.find((t) => t.metric === 'adherence');
    expect(adherenceTrend).toBeDefined();
    expect(adherenceTrend!.direction).toBe('declining');
    expect(adherenceTrend!.currentValue).toBeLessThan(adherenceTrend!.previousValue);
  });

  it('detects stable adherence trend', () => {
    const analyzer = new InsightTrendAnalyzer();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-04-01T10:00:00Z') }),
    ];
    const trends = analyzer.analyzeAll(sessions);
    const adherenceTrend = trends.find((t) => t.metric === 'adherence');
    expect(adherenceTrend).toBeDefined();
    expect(adherenceTrend!.direction).toBe('stable');
  });

  it('analyzes validation trend', () => {
    const analyzer = new InsightTrendAnalyzer();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
    ];
    const trends = analyzer.analyzeAll(sessions);
    const validationTrend = trends.find((t) => t.metric === 'validation');
    expect(validationTrend).toBeDefined();
    expect(['improving', 'stable', 'declining']).toContain(validationTrend!.direction);
  });

  it('analyzes waiting trend', () => {
    const analyzer = new InsightTrendAnalyzer();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
    ];
    const trends = analyzer.analyzeAll(sessions);
    const waitingTrend = trends.find((t) => t.metric === 'waiting');
    expect(waitingTrend).toBeDefined();
  });

  it('analyzes entry trend', () => {
    const analyzer = new InsightTrendAnalyzer();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
    ];
    const trends = analyzer.analyzeAll(sessions);
    const entryTrend = trends.find((t) => t.metric === 'entry');
    expect(entryTrend).toBeDefined();
  });

  it('is deterministic — same input produces same trends', () => {
    const analyzer = new InsightTrendAnalyzer();
    const sessions = [
      lowAdherenceSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-04-01T10:00:00Z') }),
    ];
    const trends1 = analyzer.analyzeAll(sessions);
    const trends2 = analyzer.analyzeAll(sessions);
    expect(trends1.length).toBe(trends2.length);
    for (let i = 0; i < trends1.length; i++) {
      expect(trends1[i].metric).toBe(trends2[i].metric);
      expect(trends1[i].direction).toBe(trends2[i].direction);
      expect(trends1[i].previousValue).toBe(trends2[i].previousValue);
      expect(trends1[i].currentValue).toBe(trends2[i].currentValue);
    }
  });

  it('is read-only — no mutation', () => {
    const analyzer = new InsightTrendAnalyzer();
    const session = completeSession();
    const createdAtBefore = session.createdAt.getTime();
    analyzer.analyzeAll([session, completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') })]);
    expect(session.createdAt.getTime()).toBe(createdAtBefore);
  });

  it('returns TrendResult with all required fields', () => {
    const analyzer = new InsightTrendAnalyzer();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
    ];
    const trends = analyzer.analyzeAll(sessions);
    for (const trend of trends) {
      expect(trend).toHaveProperty('metric');
      expect(trend).toHaveProperty('direction');
      expect(trend).toHaveProperty('previousValue');
      expect(trend).toHaveProperty('currentValue');
      expect(trend).toHaveProperty('changePercent');
      expect(typeof trend.metric).toBe('string');
      expect(['improving', 'stable', 'declining']).toContain(trend.direction);
      expect(typeof trend.previousValue).toBe('number');
      expect(typeof trend.currentValue).toBe('number');
      expect(typeof trend.changePercent).toBe('number');
    }
  });

  it('no forecasting — all values represent actual past measurements', () => {
    const analyzer = new InsightTrendAnalyzer();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
    ];
    const trends = analyzer.analyzeAll(sessions);
    for (const trend of trends) {
      expect(trend.previousValue).toBeGreaterThanOrEqual(0);
      expect(trend.currentValue).toBeGreaterThanOrEqual(0);
    }
  });
});
