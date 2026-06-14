import type { SessionSummaryDTO, ScoreDTO } from '../application';
import type {
  SummaryMetrics,
  TrendData,
  BenchmarkData,
  SessionBenchmarkInput,
  Insight,
  CategoryPerformance,
} from './types';
import { TrendAnalyzer } from './TrendAnalyzer';
import { BenchmarkEngine } from './BenchmarkEngine';
import { InsightsEngine } from './InsightsEngine';

export class AnalyticsEngine {
  private trendAnalyzer: TrendAnalyzer;
  private benchmarkEngine: BenchmarkEngine;
  private insightsEngine: InsightsEngine;

  constructor() {
    this.trendAnalyzer = new TrendAnalyzer();
    this.benchmarkEngine = new BenchmarkEngine();
    this.insightsEngine = new InsightsEngine();
  }

  computeSummary(sessions: SessionSummaryDTO[]): SummaryMetrics {
    const scored = sessions.filter(
      (s) => s.totalScore !== null && s.status === 'COMPLETED',
    );
    const totalSessions = sessions.length;
    const completedSessions = scored.length;

    if (completedSessions === 0) {
      return {
        totalSessions,
        completedSessions,
        averageScore: null,
        bestScore: null,
        bestSessionId: null,
        worstScore: null,
        worstSessionId: null,
        trendDirection: 'stable',
        averageCompletionRate: 0,
        totalInvalidations: 0,
      };
    }

    let scoreSum = 0;
    let bestScore = -Infinity;
    let bestSessionId = '';
    let worstScore = Infinity;
    let worstSessionId = '';
    let totalInvalidations = 0;

    for (const s of scored) {
      scoreSum += s.totalScore!;
      if (s.totalScore! > bestScore) {
        bestScore = s.totalScore!;
        bestSessionId = s.sessionId;
      }
      if (s.totalScore! < worstScore) {
        worstScore = s.totalScore!;
        worstSessionId = s.sessionId;
      }
    }

    const averageScore = Math.round((scoreSum / completedSessions) * 100) / 100;
    const trendDirection = this.trendAnalyzer.compute(sessions, 'allTime').direction;
    const averageCompletionRate = this.trendAnalyzer.completionRate(sessions);

    return {
      totalSessions,
      completedSessions,
      averageScore,
      bestScore,
      bestSessionId,
      worstScore,
      worstSessionId,
      trendDirection,
      averageCompletionRate: Math.round(averageCompletionRate * 10000) / 100,
      totalInvalidations,
    };
  }

  computeTrends(sessions: SessionSummaryDTO[]): TrendData[] {
    return this.trendAnalyzer.computeAll(sessions);
  }

  computeCategoryPerformance(sessionsWithScores: ScoreDTO[]): CategoryPerformance[] {
    const categoryMap = new Map<string, number[]>();

    for (const score of sessionsWithScores) {
      for (const [stepId, stepScore] of Object.entries(score.perStepScores)) {
        const arr = categoryMap.get(stepId) ?? [];
        arr.push(stepScore);
        categoryMap.set(stepId, arr);
      }
    }

    const now = Date.now();
    const result: CategoryPerformance[] = [];

    for (const [category, values] of categoryMap) {
      const average = Math.round(
        (values.reduce((sum, v) => sum + v, 0) / values.length) * 100,
      ) / 100;
      const min = Math.min(...values);
      const max = Math.max(...values);

      // Estimate trend: compare first half vs second half
      const mid = Math.floor(values.length / 2);
      const firstHalf = values.slice(0, mid);
      const secondHalf = values.slice(mid);
      const firstAvg =
        firstHalf.length > 0
          ? firstHalf.reduce((s, v) => s + v, 0) / firstHalf.length
          : average;
      const secondAvg =
        secondHalf.length > 0
          ? secondHalf.reduce((s, v) => s + v, 0) / secondHalf.length
          : average;
      const trend =
        secondAvg > firstAvg + 3 ? 'improving' as const
          : secondAvg < firstAvg - 3 ? 'declining' as const
          : 'stable' as const;

      result.push({ category, average, min, max, trend });
    }

    return result.sort((a, b) => b.average - a.average);
  }

  computeBenchmarks(
    current: SessionBenchmarkInput,
    allSessions: SessionBenchmarkInput[],
  ): BenchmarkData[] {
    const results: BenchmarkData[] = [];

    results.push(...this.benchmarkEngine.vsAverage(current, allSessions));
    results.push(...this.benchmarkEngine.vsBest(current, allSessions));
    results.push(...this.benchmarkEngine.vsPrevious(current, allSessions));

    return results;
  }

  generateInsights(
    summary: SummaryMetrics,
    trends: TrendData[],
    categoryPerformance: CategoryPerformance[],
    benchmarks: BenchmarkData[],
  ): Insight[] {
    return this.insightsEngine.generate(summary, trends, categoryPerformance, benchmarks);
  }
}
