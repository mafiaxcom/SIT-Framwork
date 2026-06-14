import { describe, it, expect } from 'vitest';
import { TrendAnalyzer } from '../TrendAnalyzer';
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

describe('TrendAnalyzer', () => {
  let analyzer: TrendAnalyzer;

  beforeEach(() => {
    analyzer = new TrendAnalyzer();
  });

  describe('computeSummary', () => {
    it('returns zeroed metrics for empty sessions', () => {
      const m = analyzer.computeSummary([]);
      expect(m.totalSessions).toBe(0);
      expect(m.completedSessions).toBe(0);
      expect(m.averageScore).toBeNull();
      expect(m.bestScore).toBeNull();
      expect(m.bestSessionId).toBeNull();
      expect(m.worstScore).toBeNull();
      expect(m.worstSessionId).toBeNull();
      expect(m.trendDirection).toBe('stable');
      expect(m.averageCompletionRate).toBe(0);
      expect(m.totalInvalidations).toBe(0);
    });

    it('computes summary for scored sessions', () => {
      const sessions = [
        makeSession({ sessionId: 's1', startedAt: '2025-06-10T00:00:00Z', totalScore: 80 }),
        makeSession({ sessionId: 's2', startedAt: '2025-06-11T00:00:00Z', totalScore: 90 }),
        makeSession({ sessionId: 's3', startedAt: '2025-06-12T00:00:00Z', totalScore: 70 }),
      ];
      const m = analyzer.computeSummary(sessions);
      expect(m.totalSessions).toBe(3);
      expect(m.completedSessions).toBe(3);
      expect(m.averageScore).toBe(80);
      expect(m.bestScore).toBe(90);
      expect(m.bestSessionId).toBe('s2');
      expect(m.worstScore).toBe(70);
      expect(m.worstSessionId).toBe('s3');
    });

    it('counts only sessions with scores for average', () => {
      const sessions = [
        makeSession({ sessionId: 's1', startedAt: '2025-06-10T00:00:00Z', totalScore: 80 }),
        makeSession({ sessionId: 's2', startedAt: '2025-06-11T00:00:00Z', totalScore: null }),
        makeSession({ sessionId: 's3', startedAt: '2025-06-12T00:00:00Z', totalScore: null }),
      ];
      const m = analyzer.computeSummary(sessions);
      expect(m.totalSessions).toBe(3);
      expect(m.completedSessions).toBe(1);
      expect(m.averageScore).toBe(80);
    });

    it('returns null average when no sessions have scores', () => {
      const sessions = [
        makeSession({ sessionId: 's1', startedAt: '2025-06-10T00:00:00Z', totalScore: null }),
      ];
      const m = analyzer.computeSummary(sessions);
      expect(m.averageScore).toBeNull();
      expect(m.bestScore).toBeNull();
      expect(m.worstScore).toBeNull();
    });

    it('detects improving trend', () => {
      const sessions = [
        makeSession({ sessionId: 's1', startedAt: '2025-06-10T00:00:00Z', totalScore: 70 }),
        makeSession({ sessionId: 's2', startedAt: '2025-06-11T00:00:00Z', totalScore: 80 }),
        makeSession({ sessionId: 's3', startedAt: '2025-06-12T00:00:00Z', totalScore: 90 }),
      ];
      const m = analyzer.computeSummary(sessions);
      expect(m.trendDirection).toBe('improving');
    });

    it('detects declining trend', () => {
      const sessions = [
        makeSession({ sessionId: 's1', startedAt: '2025-06-10T00:00:00Z', totalScore: 90 }),
        makeSession({ sessionId: 's2', startedAt: '2025-06-11T00:00:00Z', totalScore: 80 }),
        makeSession({ sessionId: 's3', startedAt: '2025-06-12T00:00:00Z', totalScore: 70 }),
      ];
      const m = analyzer.computeSummary(sessions);
      expect(m.trendDirection).toBe('declining');
    });

    it('detects stable trend when scores are flat', () => {
      const sessions = [
        makeSession({ sessionId: 's1', startedAt: '2025-06-10T00:00:00Z', totalScore: 80 }),
        makeSession({ sessionId: 's2', startedAt: '2025-06-11T00:00:00Z', totalScore: 80 }),
        makeSession({ sessionId: 's3', startedAt: '2025-06-12T00:00:00Z', totalScore: 80 }),
      ];
      const m = analyzer.computeSummary(sessions);
      expect(m.trendDirection).toBe('stable');
    });
  });

  describe('computeTrends', () => {
    it('returns empty trends for empty sessions', () => {
      const trends = analyzer.computeTrends([]);
      expect(trends).toHaveLength(3);
      for (const t of trends) {
        expect(t.points).toHaveLength(0);
      }
    });

    it('returns data in all three periods when enough sessions', () => {
      const sessions = Array.from({ length: 10 }, (_, i) =>
        makeSession({
          sessionId: `s${i}`,
          startedAt: new Date(2025, 5, 10 + i).toISOString(),
          totalScore: 70 + i * 2,
        }),
      );
      const trends = analyzer.computeTrends(sessions);
      expect(trends).toHaveLength(3);

      const allTime = trends.find((t) => t.period === 'allTime')!;
      expect(allTime.points.length).toBe(10);

      const last7 = trends.find((t) => t.period === 'last7')!;
      expect(last7.points.length).toBeLessThanOrEqual(7);
    });

    it('computes percent change correctly', () => {
      const sessions = [
        makeSession({ sessionId: 's1', startedAt: '2025-06-10T00:00:00Z', totalScore: 80 }),
        makeSession({ sessionId: 's2', startedAt: '2025-06-11T00:00:00Z', totalScore: 100 }),
      ];
      const trends = analyzer.computeTrends(sessions);
      const allTime = trends.find((t) => t.period === 'allTime')!;
      expect(allTime.percentChange).toBe(25);
    });

    it('returns null percent change for single session', () => {
      const sessions = [
        makeSession({ sessionId: 's1', startedAt: '2025-06-10T00:00:00Z', totalScore: 80 }),
      ];
      const trends = analyzer.computeTrends(sessions);
      const allTime = trends.find((t) => t.period === 'allTime')!;
      expect(allTime.percentChange).toBeNull();
      expect(allTime.direction).toBe('stable');
    });

    it('sorts points by startedAt', () => {
      const sessions = [
        makeSession({ sessionId: 's3', startedAt: '2025-06-12T00:00:00Z', totalScore: 90 }),
        makeSession({ sessionId: 's1', startedAt: '2025-06-10T00:00:00Z', totalScore: 70 }),
        makeSession({ sessionId: 's2', startedAt: '2025-06-11T00:00:00Z', totalScore: 80 }),
      ];
      const trends = analyzer.computeTrends(sessions);
      const allTime = trends.find((t) => t.period === 'allTime')!;
      expect(allTime.points[0].sessionId).toBe('s1');
      expect(allTime.points[1].sessionId).toBe('s2');
      expect(allTime.points[2].sessionId).toBe('s3');
    });
  });

  describe('computeCategoryPerformance', () => {
    it('returns empty array for no scores', () => {
      const result = analyzer.computeCategoryPerformance([]);
      expect(result).toHaveLength(0);
    });

    it('computes per-category averages', () => {
      const scores = [
        { sessionId: 's1', perStepScores: { htf_bias: 80, trade_entry: 70 }, totalScore: 75, workflowComplianceScore: 80, stepCompletionQualityScore: 70, processAdherenceScore: 75, invalidationPenalty: 0, bucketLabel: 'Good', isFinal: true, scoredAt: '2025-06-10T00:00:00Z' },
        { sessionId: 's2', perStepScores: { htf_bias: 90, trade_entry: 80 }, totalScore: 85, workflowComplianceScore: 90, stepCompletionQualityScore: 80, processAdherenceScore: 85, invalidationPenalty: 0, bucketLabel: 'Excellent', isFinal: true, scoredAt: '2025-06-11T00:00:00Z' },
      ];
      const result = analyzer.computeCategoryPerformance(scores as any);
      expect(result).toHaveLength(2);
      const htf = result.find((c) => c.category === 'htf_bias')!;
      expect(htf.average).toBe(85);
      expect(htf.min).toBe(80);
      expect(htf.max).toBe(90);
    });

    it('returns empty array when no perStepScores exist', () => {
      const scores = [
        { sessionId: 's1', perStepScores: {}, totalScore: 75, workflowComplianceScore: 80, stepCompletionQualityScore: 70, processAdherenceScore: 75, invalidationPenalty: 0, bucketLabel: 'Good', isFinal: true, scoredAt: '2025-06-10T00:00:00Z' },
      ];
      const result = analyzer.computeCategoryPerformance(scores as any);
      expect(result).toHaveLength(0);
    });
  });
});
