import type { SessionSummaryDTO, ScoreDTO } from '../application';

export type TrendDirection = 'improving' | 'declining' | 'stable';

export interface SummaryMetrics {
  totalSessions: number;
  completedSessions: number;
  averageScore: number | null;
  bestScore: number | null;
  bestSessionId: string | null;
  worstScore: number | null;
  worstSessionId: string | null;
  trendDirection: TrendDirection;
  averageCompletionRate: number;
  totalInvalidations: number;
}

export interface TrendDataPoint {
  sessionId: string;
  instrument: string;
  startedAt: string;
  score: number;
}

export interface TrendData {
  period: 'last7' | 'last30' | 'allTime';
  points: TrendDataPoint[];
  movingAverage: (number | null)[];
  percentChange: number | null;
  direction: TrendDirection;
}

export interface CategoryPerformance {
  category: string;
  average: number;
  min: number;
  max: number;
  trend: TrendDirection;
}

export interface BenchmarkData {
  label: string;
  currentValue: number | null;
  comparisonValue: number | null;
  delta: number | null;
  percentDifference: number | null;
  isImprovement: boolean | null;
}

export interface Insight {
  id: string;
  message: string;
  type: 'positive' | 'negative' | 'neutral';
  category: 'trend' | 'benchmark' | 'pattern' | 'recommendation';
}

export interface SessionBenchmarkInput {
  sessionId: string;
  score: ScoreDTO | null;
  startedAt: string;
  status: string;
  instrument: string;
  timeframe: string;
}

export interface AnalyticsReport {
  generatedAt: string;
  summary: SummaryMetrics;
  trends: TrendData[];
  benchmarks: BenchmarkData[];
  insights: Insight[];
  categoryPerformance: CategoryPerformance[];
}
