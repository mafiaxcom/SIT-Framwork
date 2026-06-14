import type { AnalyticsReport } from './types';
import { AnalyticsEngine } from './AnalyticsEngine';
import type { SessionSummaryDTO, ScoreDTO } from '../application';
import type { SessionBenchmarkInput } from './types';

export class ReportBuilder {
  private engine: AnalyticsEngine;

  constructor() {
    this.engine = new AnalyticsEngine();
  }

  /**
   * Build a full AnalyticsReport from session data.
   */
  build(
    sessions: SessionSummaryDTO[],
    scores: ScoreDTO[],
    currentSession: SessionBenchmarkInput | null,
  ): AnalyticsReport {
    const summary = this.engine.computeSummary(sessions);
    const trends = this.engine.computeTrends(sessions);
    const categoryPerformance = this.engine.computeCategoryPerformance(scores);

    const benchmarks: SessionBenchmarkInput[] = scores.map((s) => ({
      sessionId: s.sessionId,
      score: s,
      startedAt: s.scoredAt,
      status: 'COMPLETED',
      instrument: '',
      timeframe: '',
    }));

    const sessionBenchmarks =
      currentSession
        ? this.engine.computeBenchmarks(currentSession, benchmarks)
        : [];

    const insights = this.engine.generateInsights(summary, trends, categoryPerformance, sessionBenchmarks);

    return {
      generatedAt: new Date().toISOString(),
      summary,
      trends,
      benchmarks: sessionBenchmarks,
      insights,
      categoryPerformance,
    };
  }

  /**
   * Serialize report to JSON string.
   */
  toJson(report: AnalyticsReport): string {
    return JSON.stringify(report, null, 2);
  }

  /**
   * Generate a printable/simple text summary of the report.
   */
  toText(report: AnalyticsReport): string {
    const lines: string[] = [];
    lines.push('=== Analytics Report ===');
    lines.push(`Generated: ${report.generatedAt}`);
    lines.push('');

    lines.push('--- Summary ---');
    lines.push(`Total Sessions: ${report.summary.totalSessions}`);
    lines.push(`Completed: ${report.summary.completedSessions}`);
    lines.push(`Average Score: ${report.summary.averageScore ?? 'N/A'}`);
    lines.push(`Best Score: ${report.summary.bestScore ?? 'N/A'}`);
    lines.push(`Trend: ${report.summary.trendDirection}`);
    lines.push('');

    lines.push('--- Insights ---');
    for (const insight of report.insights) {
      lines.push(`  [${insight.type}] ${insight.message}`);
    }
    lines.push('');

    lines.push('--- Benchmarks ---');
    for (const b of report.benchmarks) {
      lines.push(
        `  ${b.label}: ${b.currentValue ?? 'N/A'} vs ${b.comparisonValue ?? 'N/A'} (${b.percentDifference ?? 'N/A'}%)`,
      );
    }

    return lines.join('\n');
  }
}
