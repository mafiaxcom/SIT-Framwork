import type { SummaryMetrics, TrendData, Insight, CategoryPerformance, BenchmarkData } from './types';

/**
 * Rule-based insight generator (no AI dependency).
 * All rules are deterministic and testable.
 */
export class InsightsEngine {
  generate(
    summary: SummaryMetrics,
    trends: TrendData[],
    categoryPerformance: CategoryPerformance[],
    benchmarks: BenchmarkData[],
  ): Insight[] {
    const insights: Insight[] = [];

    // 1. Trend-based insights
    insights.push(...this.trendInsights(summary, trends));

    // 2. Category performance insights
    insights.push(...this.categoryInsights(categoryPerformance));

    // 3. Benchmark insights
    insights.push(...this.benchmarkInsights(benchmarks));

    // 4. Milestone / volume insights
    insights.push(...this.volumeInsights(summary));

    return insights;
  }

  private trendInsights(summary: SummaryMetrics, trends: TrendData[]): Insight[] {
    const insights: Insight[] = [];
    let id = 0;

    // Overall trend direction
    if (summary.completedSessions >= 3) {
      if (summary.trendDirection === 'improving') {
        insights.push({
          id: `ti-${++id}`,
          message: `Scores are improving over the last ${summary.completedSessions} sessions.`,
          type: 'positive',
          category: 'trend',
        });
      } else if (summary.trendDirection === 'declining') {
        insights.push({
          id: `ti-${++id}`,
          message: `Scores have been declining. Review recent sessions for patterns.`,
          type: 'negative',
          category: 'trend',
        });
      }
    }

    // Percent change from all-time trend
    const allTimeTrend = trends.find((t) => t.period === 'allTime');
    if (allTimeTrend?.percentChange !== null && allTimeTrend !== undefined) {
      const change = allTimeTrend.percentChange!;
      insights.push({
        id: `ti-${++id}`,
        message:
          change > 0
            ? `Overall scores improved ${change}% across all sessions.`
            : `Overall scores declined ${Math.abs(change)}% across all sessions.`,
        type: change > 0 ? 'positive' : 'negative',
        category: 'trend',
      });
    }

    // 7-day trend
    const last7 = trends.find((t) => t.period === 'last7');
    if (last7 && last7.points.length >= 2 && last7.percentChange !== null) {
      insights.push({
        id: `ti-${++id}`,
        message:
          last7.percentChange! > 0
            ? `Scores improved ${last7.percentChange}% in the last 7 sessions.`
            : `Scores declined ${Math.abs(last7.percentChange!)}% in the last 7 sessions.`,
        type: last7.percentChange! > 0 ? 'positive' : 'negative',
        category: 'trend',
      });
    }

    return insights;
  }

  private categoryInsights(categoryPerformance: CategoryPerformance[]): Insight[] {
    const insights: Insight[] = [];
    let id = 0;

    const sorted = [...categoryPerformance].sort((a, b) => a.average - b.average);

    // Bottom 2 categories (underperformers)
    for (const cat of sorted.slice(0, 2)) {
      if (cat.average < 70) {
        insights.push({
          id: `ci-${++id}`,
          message: `${cat.category} consistently underperforms (avg: ${Math.round(cat.average)}). Consider allocating more attention to this area.`,
          type: 'negative',
          category: 'pattern',
        });
      }
    }

    // Top 2 categories (strengths)
    const top = sorted.slice(-2).reverse();
    for (const cat of top) {
      if (cat.average >= 85) {
        insights.push({
          id: `ci-${++id}`,
          message: `${cat.category} is a consistent strength (avg: ${Math.round(cat.average)}).`,
          type: 'positive',
          category: 'pattern',
        });
      }
    }

    // Category trending down
    for (const cat of categoryPerformance) {
      if (cat.trend === 'declining' && cat.average < 70) {
        insights.push({
          id: `ci-${++id}`,
          message: `${cat.category} performance is declining. This area may need attention.`,
          type: 'negative',
          category: 'trend',
        });
      }
    }

    return insights;
  }

  private benchmarkInsights(benchmarks: BenchmarkData[]): Insight[] {
    const insights: Insight[] = [];
    let id = 0;

    for (const b of benchmarks) {
      if (b.delta === null || b.isImprovement === null) continue;

      if (b.isImprovement) {
        insights.push({
          id: `bi-${++id}`,
          message: `Current score ${b.delta > 0 ? 'exceeds' : 'improved vs'} ${b.label} by ${Math.abs(b.delta!)} points.`,
          type: 'positive',
          category: 'benchmark',
        });
      } else if (b.delta < 0) {
        insights.push({
          id: `bi-${++id}`,
          message: `Current score is ${Math.abs(b.delta)} points below ${b.label}.`,
          type: 'negative',
          category: 'benchmark',
        });
      }
    }

    return insights;
  }

  private volumeInsights(summary: SummaryMetrics): Insight[] {
    const insights: Insight[] = [];
    let id = 0;

    if (summary.totalSessions === 0) {
      insights.push({
        id: `vi-${++id}`,
        message: 'No sessions completed yet. Start a session to begin tracking.',
        type: 'neutral',
        category: 'recommendation',
      });
    } else if (summary.totalSessions < 3) {
      insights.push({
        id: `vi-${++id}`,
        message: 'Complete at least 3 sessions to see meaningful trend data.',
        type: 'neutral',
        category: 'recommendation',
      });
    } else if (summary.completedSessions >= 10) {
      insights.push({
        id: `vi-${++id}`,
        message: `Strong dataset: ${summary.completedSessions} completed sessions available for analysis.`,
        type: 'positive',
        category: 'pattern',
      });
    }

    if (summary.completedSessions > 0 && summary.completedSessions < summary.totalSessions) {
      const abandoned = summary.totalSessions - summary.completedSessions;
      insights.push({
        id: `vi-${++id}`,
        message: `${abandoned} session${abandoned > 1 ? 's' : ''} ${abandoned > 1 ? 'were' : 'was'} not completed. Consider reviewing what caused early exits.`,
        type: 'neutral',
        category: 'recommendation',
      });
    }

    return insights;
  }
}
