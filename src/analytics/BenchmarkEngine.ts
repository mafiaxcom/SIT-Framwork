import type { BenchmarkData, SessionBenchmarkInput } from './types';

export class BenchmarkEngine {
  /**
   * Compare a session against the average of all completed sessions.
   */
  vsAverage(current: SessionBenchmarkInput, allSessions: SessionBenchmarkInput[]): BenchmarkData[] {
    const scored = allSessions.filter((s) => s.score !== null);
    if (scored.length === 0) return [];

    const avgScore =
      scored.reduce((sum, s) => sum + s.score!.totalScore, 0) / scored.length;

    return this.buildComparison(current, avgScore, 'vs Average');
  }

  /**
   * Compare a session against the best completed session.
   */
  vsBest(current: SessionBenchmarkInput, allSessions: SessionBenchmarkInput[]): BenchmarkData[] {
    const scored = allSessions.filter((s) => s.score !== null && s.sessionId !== current.sessionId);
    if (scored.length === 0) return [];

    const bestSession = scored.reduce((best, s) =>
      s.score!.totalScore > best.score!.totalScore ? s : best,
    );

    return this.buildComparison(current, bestSession.score!.totalScore, 'vs Best');
  }

  /**
   * Compare a session against the immediately previous session.
   */
  vsPrevious(current: SessionBenchmarkInput, allSessions: SessionBenchmarkInput[]): BenchmarkData[] {
    const previous = this.findPrevious(current, allSessions);
    if (!previous || previous.score === null) return [];

    return this.buildComparison(current, previous.score.totalScore, 'vs Previous');
  }

  /** Compute component-level comparisons. */
  private buildComparison(
    current: SessionBenchmarkInput,
    comparisonScore: number,
    label: string,
  ): BenchmarkData[] {
    const currentScore = current.score?.totalScore ?? null;
    const delta = currentScore !== null ? Math.round((currentScore - comparisonScore) * 100) / 100 : null;
    const percentDiff =
      currentScore !== null && comparisonScore !== 0
        ? Math.round(((currentScore - comparisonScore) / Math.abs(comparisonScore)) * 10000) / 100
        : null;
    const isImprovement = delta !== null ? delta > 0 : null;

    return [
      {
        label,
        currentValue: currentScore,
        comparisonValue: comparisonScore,
        delta,
        percentDifference: percentDiff,
        isImprovement,
      },
    ];
  }

  private findPrevious(
    current: SessionBenchmarkInput,
    allSessions: SessionBenchmarkInput[],
  ): SessionBenchmarkInput | null {
    const sorted = [...allSessions]
      .filter((s) => s.sessionId !== current.sessionId)
      .sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());

    return sorted[0] ?? null;
  }
}
