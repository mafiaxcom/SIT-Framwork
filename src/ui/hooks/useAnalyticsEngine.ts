import { useMemo } from 'react';
import { AnalyticsEngine } from '../../analytics/AnalyticsEngine';
import { ReportBuilder } from '../../analytics/ReportBuilder';
import type { SessionSummaryDTO, ScoreDTO } from '../../application';
import type {
  SummaryMetrics,
  TrendData,
  BenchmarkData,
  Insight,
  CategoryPerformance,
  AnalyticsReport,
  SessionBenchmarkInput,
} from '../../analytics';

const engine = new AnalyticsEngine();
const reportBuilder = new ReportBuilder();

export interface UseAnalyticsEngineResult {
  summary: SummaryMetrics;
  trends: TrendData[];
  categoryPerformance: CategoryPerformance[];
  benchmarks: BenchmarkData[];
  insights: Insight[];
  buildReport: (currentSession: SessionBenchmarkInput | null) => AnalyticsReport;
}

export function useAnalyticsEngine(
  sessions: SessionSummaryDTO[],
  scores: ScoreDTO[],
  currentSessionInput: SessionBenchmarkInput | null,
  deps?: unknown[],
): UseAnalyticsEngineResult {
  const depArray = deps ?? [sessions, scores, currentSessionInput];

  const summary = useMemo(() => engine.computeSummary(sessions), depArray);

  const trends = useMemo(() => engine.computeTrends(sessions), depArray);

  const categoryPerformance = useMemo(
    () => engine.computeCategoryPerformance(scores),
    depArray,
  );

  const benchmarks = useMemo(() => {
    const allBenchmarkInputs: SessionBenchmarkInput[] = scores.map((s) => ({
      sessionId: s.sessionId,
      score: s,
      startedAt: s.scoredAt,
      status: 'COMPLETED' as const,
      instrument: '',
      timeframe: '',
    }));

    return currentSessionInput
      ? engine.computeBenchmarks(currentSessionInput, allBenchmarkInputs)
      : [];
  }, depArray);

  const insights = useMemo(
    () => engine.generateInsights(summary, trends, categoryPerformance, benchmarks),
    [summary, trends, categoryPerformance, benchmarks],
  );

  const buildReport = useMemo(
    () => (currentSession: SessionBenchmarkInput | null) =>
      reportBuilder.build(sessions, scores, currentSession),
    depArray,
  );

  return { summary, trends, categoryPerformance, benchmarks, insights, buildReport };
}
