import { describe, it, expect } from 'vitest';
import { InsightsEngine } from '../InsightsEngine';
import type { SummaryMetrics, TrendData, CategoryPerformance, BenchmarkData, TrendDirection } from '../types';

function makeSummary(overrides: Partial<SummaryMetrics> = {}): SummaryMetrics {
  return {
    totalSessions: 5,
    completedSessions: 5,
    averageScore: 75,
    bestScore: 95,
    bestSessionId: 's1',
    worstScore: 55,
    worstSessionId: 's2',
    trendDirection: 'improving',
    averageCompletionRate: 100,
    totalInvalidations: 0,
    ...overrides,
  };
}

function makeTrend(overrides: Partial<TrendData> = {}): TrendData {
  return {
    period: 'allTime',
    points: [],
    movingAverage: [70, 80, 90],
    percentChange: 20,
    direction: 'improving',
    ...overrides,
  };
}

function makeCategory(overrides: Partial<CategoryPerformance> = {}): CategoryPerformance {
  return {
    category: 'htf_bias',
    average: 80,
    min: 70,
    max: 90,
    trend: 'improving',
    ...overrides,
  };
}

function makeBenchmark(overrides: Partial<BenchmarkData> = {}): BenchmarkData {
  return {
    label: 'vs Average',
    currentValue: 85,
    comparisonValue: 75,
    delta: 10,
    percentDifference: 13.33,
    isImprovement: true,
    ...overrides,
  };
}

describe('InsightsEngine', () => {
  let engine: InsightsEngine;

  beforeEach(() => {
    engine = new InsightsEngine();
  });

  it('returns empty array when no sessions', () => {
    const summary = makeSummary({ totalSessions: 0, completedSessions: 0, averageScore: null, bestScore: null, worstScore: null });
    const insights = engine.generate(summary, [], [], []);
    expect(insights).toHaveLength(0);
  });

  describe('trend insights', () => {
    it('generates positive insight for improving trend', () => {
      const insights = engine.generate(
        makeSummary({ trendDirection: 'improving', averageScore: 75 }),
        [makeTrend({ direction: 'improving' })],
        [],
        [],
      );
      const trendInsights = insights.filter((i) => i.category === 'trend');
      expect(trendInsights.length).toBeGreaterThanOrEqual(1);
      expect(trendInsights[0].type).toBe('positive');
    });

    it('generates negative insight for declining trend', () => {
      const insights = engine.generate(
        makeSummary({ trendDirection: 'declining', averageScore: 75 }),
        [makeTrend({ direction: 'declining' })],
        [],
        [],
      );
      const trendInsights = insights.filter((i) => i.category === 'trend');
      expect(trendInsights.length).toBeGreaterThanOrEqual(1);
      expect(trendInsights[0].type).toBe('negative');
    });

    it('generates neutral insight for stable trend', () => {
      const insights = engine.generate(
        makeSummary({ trendDirection: 'stable', averageScore: 75 }),
        [makeTrend({ direction: 'stable', percentChange: null })],
        [],
        [],
      );
      const trendInsights = insights.filter((i) => i.category === 'trend');
      expect(trendInsights.some((i) => i.type === 'neutral')).toBe(true);
    });
  });

  describe('category insights', () => {
    it('generates positive insight for high-scoring categories', () => {
      const insights = engine.generate(
        makeSummary(),
        [],
        [makeCategory({ average: 95, category: 'trade_entry' })],
        [],
      );
      const catInsights = insights.filter((i) => i.category === 'pattern');
      expect(catInsights.length).toBeGreaterThanOrEqual(1);
    });

    it('generates negative insight for low-scoring categories', () => {
      const insights = engine.generate(
        makeSummary(),
        [],
        [makeCategory({ average: 40, category: 'risk_management' })],
        [],
      );
      const catInsights = insights.filter((i) => i.category === 'pattern');
      expect(catInsights.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('benchmark insights', () => {
    it('generates positive insight when above average', () => {
      const insights = engine.generate(
        makeSummary(),
        [],
        [],
        [makeBenchmark({ isImprovement: true, label: 'vs Average', delta: 10 })],
      );
      const benchInsights = insights.filter((i) => i.category === 'benchmark');
      expect(benchInsights.length).toBeGreaterThanOrEqual(1);
      expect(benchInsights[0].type).toBe('positive');
    });

    it('generates negative insight when below average', () => {
      const insights = engine.generate(
        makeSummary(),
        [],
        [],
        [makeBenchmark({ isImprovement: false, label: 'vs Average', delta: -10 })],
      );
      const benchInsights = insights.filter((i) => i.category === 'benchmark');
      expect(benchInsights.length).toBeGreaterThanOrEqual(1);
      expect(benchInsights[0].type).toBe('negative');
    });
  });

  describe('volume insights', () => {
    it('generates recommendation when many sessions completed', () => {
      const insights = engine.generate(
        makeSummary({ totalSessions: 25 }),
        [],
        [],
        [],
      );
      const recs = insights.filter((i) => i.category === 'recommendation');
      expect(recs.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('all generated insights have required fields', () => {
    const insights = engine.generate(
      makeSummary({ totalSessions: 10, trendDirection: 'improving' }),
      [makeTrend({ direction: 'improving' })],
      [makeCategory({}), makeCategory({ category: 'risk', average: 40 })],
      [makeBenchmark({})],
    );
    for (const ins of insights) {
      expect(ins.id).toBeTruthy();
      expect(ins.message).toBeTruthy();
      expect(['positive', 'negative', 'neutral']).toContain(ins.type);
      expect(['trend', 'benchmark', 'pattern', 'recommendation']).toContain(ins.category);
    }
  });

  it('insight IDs are unique', () => {
    const insights = engine.generate(
      makeSummary({ totalSessions: 10, trendDirection: 'improving' }),
      [makeTrend({ direction: 'improving' })],
      [makeCategory({}), makeCategory({ category: 'risk', average: 40 })],
      [makeBenchmark({})],
    );
    const ids = insights.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('returns deterministic output for same inputs', () => {
    const summary = makeSummary({ totalSessions: 5, trendDirection: 'stable', averageScore: 75 });
    const trends = [makeTrend({ direction: 'stable', percentChange: null })];
    const cats: CategoryPerformance[] = [];
    const ben: BenchmarkData[] = [];

    const r1 = engine.generate(summary, trends, cats, ben);
    const r2 = engine.generate(summary, trends, cats, ben);
    expect(r1).toEqual(r2);
  });
});
