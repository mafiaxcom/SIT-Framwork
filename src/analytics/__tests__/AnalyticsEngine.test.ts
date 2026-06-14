import { describe, it, expect } from 'vitest';
import { AnalyticsEngine } from '../AnalyticsEngine';
import type { SessionSummaryDTO } from '../../application';

function makeSession(overrides: Partial<SessionSummaryDTO> & { sessionId: string; startedAt: string; totalScore: number | null }): SessionSummaryDTO {
  return {
    instrument: 'EUR/USD',
    timeframe: 'H1',
    status: 'COMPLETED',
    completedSteps: 13,
    totalSteps: 13,
    progressPercent: 100,
    currentStepId: null,
    scoreBucketLabel: overrides.totalScore !== null ? 'Good' : null,
    ...overrides,
  };
}

function makeScore(sessionId: string, totalScore: number, overrides: Record<string, unknown> = {}) {
  return {
    sessionId,
    totalScore,
    workflowComplianceScore: totalScore,
    stepCompletionQualityScore: totalScore - 5,
    processAdherenceScore: totalScore - 2,
    invalidationPenalty: 0,
    perStepScores: { htf_bias: totalScore },
    bucketLabel: totalScore >= 80 ? 'Good' : 'Satisfactory',
    isFinal: true,
    scoredAt: '2025-06-10T00:00:00Z',
    ...overrides,
  };
}

describe('AnalyticsEngine', () => {
  let engine: AnalyticsEngine;

  beforeEach(() => {
    engine = new AnalyticsEngine();
  });

  describe('computeSummary', () => {
    it('returns summary metrics for sessions', () => {
      const sessions = [
        makeSession({ sessionId: 's1', startedAt: '2025-06-10T00:00:00Z', totalScore: 80 }),
        makeSession({ sessionId: 's2', startedAt: '2025-06-11T00:00:00Z', totalScore: 90 }),
      ];
      const m = engine.computeSummary(sessions);
      expect(m.totalSessions).toBe(2);
      expect(m.averageScore).toBe(85);
      expect(m.bestScore).toBe(90);
    });

    it('handles empty input', () => {
      const m = engine.computeSummary([]);
      expect(m.totalSessions).toBe(0);
      expect(m.averageScore).toBeNull();
    });
  });

  describe('computeTrends', () => {
    it('returns three trend periods', () => {
      const sessions = Array.from({ length: 10 }, (_, i) =>
        makeSession({
          sessionId: `s${i}`,
          startedAt: new Date(2025, 5, 10 + i).toISOString(),
          totalScore: 70 + i,
        }),
      );
      const trends = engine.computeTrends(sessions);
      expect(trends).toHaveLength(3);
      expect(trends.every((t) => Array.isArray(t.points))).toBe(true);
    });

    it('handles empty sessions', () => {
      const trends = engine.computeTrends([]);
      expect(trends).toHaveLength(3);
      for (const t of trends) {
        expect(t.points).toHaveLength(0);
      }
    });
  });

  describe('computeCategoryPerformance', () => {
    it('computes per-category stats', () => {
      const scores = [
        makeScore('s1', 80, { perStepScores: { htf_bias: 80, trade_entry: 70 } }),
        makeScore('s2', 90, { perStepScores: { htf_bias: 90, trade_entry: 80 } }),
      ];
      const result = engine.computeCategoryPerformance(scores as any);
      expect(result.length).toBeGreaterThan(0);
      const htf = result.find((c) => c.category === 'htf_bias');
      expect(htf).toBeDefined();
      expect(htf!.average).toBe(85);
    });

    it('returns empty for empty input', () => {
      expect(engine.computeCategoryPerformance([])).toHaveLength(0);
    });
  });

  describe('computeBenchmarks', () => {
    it('returns benchmarks for a current session', () => {
      const current = {
        sessionId: 'current',
        score: makeScore('current', 85),
        startedAt: '2025-06-15T00:00:00Z',
        status: 'COMPLETED' as const,
        instrument: 'EUR/USD',
        timeframe: 'H1',
      };
      const history = [
        { ...current, sessionId: 'h1', score: makeScore('h1', 70), startedAt: '2025-06-10T00:00:00Z' },
        { ...current, sessionId: 'h2', score: makeScore('h2', 80), startedAt: '2025-06-12T00:00:00Z' },
      ];
      const benchmarks = engine.computeBenchmarks(current, history);
      expect(benchmarks.length).toBeGreaterThan(0);
      expect(benchmarks.some((b) => b.label === 'vs Average')).toBe(true);
      expect(benchmarks.some((b) => b.label === 'vs Best')).toBe(true);
      expect(benchmarks.some((b) => b.label === 'vs Previous')).toBe(true);
    });

    it('returns empty with empty history', () => {
      const current = {
        sessionId: 'current',
        score: makeScore('current', 85),
        startedAt: '2025-06-15T00:00:00Z',
        status: 'COMPLETED' as const,
        instrument: 'EUR/USD',
        timeframe: 'H1',
      };
      expect(engine.computeBenchmarks(current, [])).toHaveLength(0);
    });
  });

  describe('generateInsights', () => {
    it('generates insights from analytics data', () => {
      const summary = engine.computeSummary([
        makeSession({ sessionId: 's1', startedAt: '2025-06-10T00:00:00Z', totalScore: 80 }),
        makeSession({ sessionId: 's2', startedAt: '2025-06-11T00:00:00Z', totalScore: 85 }),
      ]);
      const trends = engine.computeTrends([
        makeSession({ sessionId: 's1', startedAt: '2025-06-10T00:00:00Z', totalScore: 80 }),
        makeSession({ sessionId: 's2', startedAt: '2025-06-11T00:00:00Z', totalScore: 85 }),
      ]);
      const catPerf = engine.computeCategoryPerformance([]);
      const benchmarks = engine.computeBenchmarks(
        { sessionId: 'current', score: makeScore('current', 85), startedAt: '2025-06-15T00:00:00Z', status: 'COMPLETED' as const, instrument: 'EUR/USD', timeframe: 'H1' },
        [{ sessionId: 'h1', score: makeScore('h1', 70), startedAt: '2025-06-10T00:00:00Z', status: 'COMPLETED' as const, instrument: 'EUR/USD', timeframe: 'H1' }],
      );
      const insights = engine.generateInsights(summary, trends, catPerf, benchmarks);
      expect(Array.isArray(insights)).toBe(true);
    });

    it('returns empty insights for empty data', () => {
      const summary = engine.computeSummary([]);
      const trends = engine.computeTrends([]);
      const catPerf = engine.computeCategoryPerformance([]);
      const insights = engine.generateInsights(summary, trends, catPerf, []);
      expect(insights).toHaveLength(0);
    });
  });
});
