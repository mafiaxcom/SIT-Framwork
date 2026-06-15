// ============================================================
// src/analytics/TraderProgressionAnalytics.ts
//
// WR-1.4 Deliverable 2: TraderProgressionAnalytics.
//
// Measures process improvement over time using rolling-window
// calculations. Compares first-half vs second-half session
// metrics to determine improving, stable, or declining trends.
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles empty/missing data gracefully
//   3. Deterministic — same input always same output
//   4. No forecasting — historical comparison only
//   5. No prediction — past measurements only
// ============================================================

import type { RealitySession } from '../domain/reality-types';
import { ProcessAdherenceAnalytics } from './ProcessAdherenceAnalytics';
import { WaitingDisciplineAnalytics } from './WaitingDisciplineAnalytics';
import { ValidationFailureAnalytics } from './ValidationFailureAnalytics';
import { InsightTrendAnalyzer } from './InsightTrendAnalyzer';

// ============================================================
// Types
// ============================================================

export interface TraderProgressionReport {
  adherenceTrend:
    | 'IMPROVING'
    | 'STABLE'
    | 'DECLINING';

  waitingTrend:
    | 'IMPROVING'
    | 'STABLE'
    | 'DECLINING';

  validationTrend:
    | 'IMPROVING'
    | 'STABLE'
    | 'DECLINING';

  /**
   * Composite improvement score (0–100) based on trend directions:
   *   IMPROVING → +33.3 per metric
   *   STABLE → +16.7 per metric
   *   DECLINING → 0 per metric
   */
  improvementScore: number;
}

// ============================================================
// TraderProgressionAnalytics Class
// ============================================================

export class TraderProgressionAnalytics {
  private readonly trendAnalyzer: InsightTrendAnalyzer;

  constructor() {
    this.trendAnalyzer = new InsightTrendAnalyzer();
  }

  /**
   * Compute trader progression from a collection of sessions.
   *
   * Uses a split-half rolling window: sessions are sorted by
   * creation date, split into first half and second half,
   * and metrics are compared between the two periods.
   *
   * @param sessions  Array of RealitySession instances
   * @returns TraderProgressionReport
   */
  compute(sessions: RealitySession[]): TraderProgressionReport {
    if (sessions.length < 2) {
      return {
        adherenceTrend: 'STABLE',
        waitingTrend: 'STABLE',
        validationTrend: 'STABLE',
        improvementScore: 50, // Neutral score with insufficient data
      };
    }

    // Sort chronologically
    const sorted = [...sessions].sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
    );

    const mid = Math.ceil(sorted.length / 2);
    const firstHalf = sorted.slice(0, mid);
    const secondHalf = sorted.slice(mid);

    // ── Adherence Trend ──
    const adherenceAnalytics = new ProcessAdherenceAnalytics();
    const firstAdherence = adherenceAnalytics.computeReport(firstHalf);
    const secondAdherence = adherenceAnalytics.computeReport(secondHalf);

    const adherenceTrend = this.classifyTrend(
      firstAdherence.overallAdherenceRate,
      secondAdherence.overallAdherenceRate,
      true, // higher is better
    );

    // ── Waiting Trend ──
    const waitingAnalytics = new WaitingDisciplineAnalytics();
    const firstWaiting = waitingAnalytics.computeReport(firstHalf);
    const secondWaiting = waitingAnalytics.computeReport(secondHalf);

    const waitingTrend = this.classifyTrend(
      firstWaiting.kpoiArrivalRate,
      secondWaiting.kpoiArrivalRate,
      true, // higher is better
    );

    // ── Validation Trend ──
    const validationAnalytics = new ValidationFailureAnalytics();
    const firstValidation = validationAnalytics.computeReport(firstHalf);
    const secondValidation = validationAnalytics.computeReport(secondHalf);

    const validationTrend = this.classifyTrend(
      firstValidation.totalFailures,
      secondValidation.totalFailures,
      false, // lower is better
    );

    // ── Improvement Score (0–100) ──
    const improvementScore = this.computeImprovementScore(
      adherenceTrend,
      waitingTrend,
      validationTrend,
    );

    return {
      adherenceTrend,
      waitingTrend,
      validationTrend,
      improvementScore,
    };
  }

  // ============================================================
  // Internal Helpers
  // ============================================================

  /**
   * Classify a trend based on change between two periods.
   *
   * @param previous  Value from the earlier period
   * @param current   Value from the later period
   * @param positiveIsImproving  If true, higher current = improving.
   *                             If false, lower current = improving.
   */
  private classifyTrend(
    previous: number,
    current: number,
    positiveIsImproving: boolean,
  ): 'IMPROVING' | 'STABLE' | 'DECLINING' {
    if (previous === 0 && current === 0) return 'STABLE';

    const change = previous === 0
      ? current / 100
      : (current - previous) / previous;

    const absChange = Math.abs(change);
    const threshold = 0.05; // 5% threshold for stability

    if (absChange < threshold) return 'STABLE';

    if (positiveIsImproving) {
      return change > 0 ? 'IMPROVING' : 'DECLINING';
    } else {
      return change < 0 ? 'IMPROVING' : 'DECLINING';
    }
  }

  /**
   * Compute composite improvement score.
   *   IMPROVING → +33.3
   *   STABLE   → +16.7
   *   DECLINING → 0
   */
  private computeImprovementScore(
    adherenceTrend: string,
    waitingTrend: string,
    validationTrend: string,
  ): number {
    const scoreMap: Record<string, number> = {
      IMPROVING: 33.3,
      STABLE: 16.7,
      DECLINING: 0,
    };

    const total =
      (scoreMap[adherenceTrend] ?? 0) +
      (scoreMap[waitingTrend] ?? 0) +
      (scoreMap[validationTrend] ?? 0);

    return Math.round(total);
  }
}
