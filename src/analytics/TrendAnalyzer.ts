import type { TrendData, TrendDataPoint, TrendDirection } from './types';
import type { SessionSummaryDTO, ScoreDTO } from '../application';

export class TrendAnalyzer {
  compute(sessions: SessionSummaryDTO[], period: 'last7' | 'last30' | 'allTime'): TrendData {
    const scored = this.filterScored(sessions);
    const windowed = this.window(scored, period);
    const points = this.toPoints(windowed);
    const movingAverage = this.movingAverage(points, 3);
    const percentChange = this.percentChange(points);
    const direction = this.direction(points);

    return { period, points, movingAverage, percentChange, direction };
  }

  computeAll(sessions: SessionSummaryDTO[]): TrendData[] {
    return [
      this.compute(sessions, 'last7'),
      this.compute(sessions, 'last30'),
      this.compute(sessions, 'allTime'),
    ];
  }

  /** Improvement rate across completed session pairs. */
  improvementRate(sessions: SessionSummaryDTO[]): number {
    const scored = this.filterScored(sessions);
    if (scored.length < 2) return 0;
    let improvements = 0;
    for (let i = 1; i < scored.length; i++) {
      const prev = scored[i - 1].totalScore!;
      const curr = scored[i].totalScore!;
      if (curr > prev) improvements++;
    }
    return improvements / (scored.length - 1);
  }

  /** Average score across sessions. */
  averageScore(sessions: SessionSummaryDTO[]): number | null {
    const scored = this.filterScored(sessions);
    if (scored.length === 0) return null;
    return scored.reduce((sum, s) => sum + s.totalScore!, 0) / scored.length;
  }

  /** Category-level average from perStepScores across sessions with ScoreDTO data. */
  categoryAverages(sessionsWithScores: ScoreDTO[]): Array<{ category: string; average: number }> {
    if (sessionsWithScores.length === 0) return [];

    const categoryMap = new Map<string, number[]>();

    for (const score of sessionsWithScores) {
      for (const [stepId, stepScore] of Object.entries(score.perStepScores) as [string, number][]) {
        const arr = categoryMap.get(stepId) ?? [];
        arr.push(stepScore);
        categoryMap.set(stepId, arr);
      }
    }

    const result: Array<{ category: string; average: number }> = [];
    for (const [category, values] of categoryMap) {
      const avg = values.reduce((sum, v) => sum + v, 0) / values.length;
      result.push({ category, average: Math.round(avg * 100) / 100 });
    }

    return result.sort((a, b) => b.average - a.average);
  }

  /** Completion rate across sessions. */
  completionRate(sessions: SessionSummaryDTO[]): number {
    if (sessions.length === 0) return 0;
    const completed = sessions.filter((s) => s.status === 'COMPLETED').length;
    return completed / sessions.length;
  }

  private filterScored(sessions: SessionSummaryDTO[]): SessionSummaryDTO[] {
    return sessions
      .filter((s) => s.totalScore !== null && s.status === 'COMPLETED')
      .sort(
        (a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime(),
      );
  }

  private window(
    sessions: SessionSummaryDTO[],
    period: 'last7' | 'last30' | 'allTime',
  ): SessionSummaryDTO[] {
    if (period === 'allTime') return sessions;

    const now = Date.now();
    const msPerDay = 86_400_000;
    const cutoff = period === 'last7' ? now - 7 * msPerDay : now - 30 * msPerDay;

    return sessions.filter((s) => new Date(s.startedAt).getTime() >= cutoff);
  }

  private toPoints(sessions: SessionSummaryDTO[]): TrendDataPoint[] {
    return sessions.map((s) => ({
      sessionId: s.sessionId,
      instrument: s.instrument,
      startedAt: s.startedAt,
      score: s.totalScore!,
    }));
  }

  private movingAverage(points: TrendDataPoint[], windowSize: number): (number | null)[] {
    return points.map((_, i) => {
      if (i < windowSize - 1) return null;
      const slice = points.slice(i - windowSize + 1, i + 1);
      return slice.reduce((sum, p) => sum + p.score, 0) / windowSize;
    });
  }

  private percentChange(points: TrendDataPoint[]): number | null {
    if (points.length < 2) return null;
    const first = points[0].score;
    const last = points[points.length - 1].score;
    if (first === 0) return null;
    return Math.round(((last - first) / first) * 10000) / 100;
  }

  private direction(points: TrendDataPoint[]): TrendDirection {
    if (points.length < 2) return 'stable';
    const change = this.percentChange(points);
    if (change === null) return 'stable';
    if (change > 5) return 'improving';
    if (change < -5) return 'declining';
    return 'stable';
  }
}
