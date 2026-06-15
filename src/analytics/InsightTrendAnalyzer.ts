// ============================================================
// src/analytics/InsightTrendAnalyzer.ts
//
// WR-1.3 Deliverable 3: Insight Trend Detection.
//
// Detects improving, stable, or declining trends based on
// historical comparison of analytics metrics.
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles empty/missing data gracefully
//   3. Deterministic — same input always same trends
//   4. No forecasting — historical comparison only
//   5. No prediction — observes past behavior only
// ============================================================

import type { RealitySession } from '../domain/reality-types';
import { ProcessAdherenceAnalytics } from './ProcessAdherenceAnalytics';
import { ValidationFailureAnalytics } from './ValidationFailureAnalytics';
import { WaitingDisciplineAnalytics } from './WaitingDisciplineAnalytics';
import { EntryQualityAnalytics } from './EntryQualityAnalytics';

// ============================================================
// Types
// ============================================================

export type TrendDirection = 'improving' | 'stable' | 'declining';

export interface TrendResult {
  /** Metric name. One of: adherence, validation, waiting, entry. */
  metric: string;
  /** Direction of the trend. */
  direction: TrendDirection;
  /** Value from the first half of the session window. */
  previousValue: number;
  /** Value from the second half of the session window. */
  currentValue: number;
  /** Absolute percentage change (previousValue → currentValue). */
  changePercent: number;
}

// ============================================================
// Constants
// ============================================================

/**
 * Threshold below which change is considered "stable" rather
 * than improving or declining.
 */
const STABILITY_THRESHOLD = 0.05; // 5%

// ============================================================
// InsightTrendAnalyzer Class
// ============================================================

export class InsightTrendAnalyzer {
  /**
   * Analyze all supported metrics for trends.
   *
   * @param sessions  Array of RealitySession instances
   * @returns Array of TrendResult, one per analyzed metric
   */
  analyzeAll(sessions: RealitySession[]): TrendResult[] {
    if (sessions.length < 2) {
      return [];
    }

    const trends: TrendResult[] = [];

    const adherenceTrend = this.analyzeAdherenceTrend(sessions);
    if (adherenceTrend) trends.push(adherenceTrend);

    const validationTrend = this.analyzeValidationTrend(sessions);
    if (validationTrend) trends.push(validationTrend);

    const waitingTrend = this.analyzeWaitingTrend(sessions);
    if (waitingTrend) trends.push(waitingTrend);

    const entryTrend = this.analyzeEntryTrend(sessions);
    if (entryTrend) trends.push(entryTrend);

    return trends;
  }

  /**
   * Detect trend in overall adherence rate.
   */
  analyzeAdherenceTrend(sessions: RealitySession[]): TrendResult | null {
    const { firstHalf, secondHalf } = this.splitSessions(sessions);
    if (firstHalf.length === 0 || secondHalf.length === 0) return null;

    const analytics = new ProcessAdherenceAnalytics();
    const firstReport = analytics.computeReport(firstHalf);
    const secondReport = analytics.computeReport(secondHalf);

    const previousValue = firstReport.overallAdherenceRate;
    const currentValue = secondReport.overallAdherenceRate;

    return {
      metric: 'adherence',
      direction: this.classifyTrend(previousValue, currentValue, true),
      previousValue,
      currentValue,
      changePercent: this.percentChange(previousValue, currentValue),
    };
  }

  /**
   * Detect trend in validation failure rate.
   * A decreasing failure rate is "improving".
   */
  analyzeValidationTrend(sessions: RealitySession[]): TrendResult | null {
    const { firstHalf, secondHalf } = this.splitSessions(sessions);
    if (firstHalf.length === 0 || secondHalf.length === 0) return null;

    const analytics = new ValidationFailureAnalytics();
    const firstReport = analytics.computeReport(firstHalf);
    const secondReport = analytics.computeReport(secondHalf);

    const previousValue = firstReport.totalFailures;
    const currentValue = secondReport.totalFailures;

    // For validation, decreasing = improving
    return {
      metric: 'validation',
      direction: this.classifyTrend(previousValue, currentValue, false),
      previousValue,
      currentValue,
      changePercent: this.percentChange(previousValue, currentValue),
    };
  }

  /**
   * Detect trend in waiting discipline (KPOI arrival rate).
   */
  analyzeWaitingTrend(sessions: RealitySession[]): TrendResult | null {
    const { firstHalf, secondHalf } = this.splitSessions(sessions);
    if (firstHalf.length === 0 || secondHalf.length === 0) return null;

    const analytics = new WaitingDisciplineAnalytics();
    const firstReport = analytics.computeReport(firstHalf);
    const secondReport = analytics.computeReport(secondHalf);

    const previousValue = firstReport.kpoiArrivalRate;
    const currentValue = secondReport.kpoiArrivalRate;

    return {
      metric: 'waiting',
      direction: this.classifyTrend(previousValue, currentValue, true),
      previousValue,
      currentValue,
      changePercent: this.percentChange(previousValue, currentValue),
    };
  }

  /**
   * Detect trend in entry confirmation rate.
   */
  analyzeEntryTrend(sessions: RealitySession[]): TrendResult | null {
    const { firstHalf, secondHalf } = this.splitSessions(sessions);
    if (firstHalf.length === 0 || secondHalf.length === 0) return null;

    const analytics = new EntryQualityAnalytics();
    const firstReport = analytics.computeReport(firstHalf);
    const secondReport = analytics.computeReport(secondHalf);

    const previousValue = firstReport.confirmationRate;
    const currentValue = secondReport.confirmationRate;

    return {
      metric: 'entry',
      direction: this.classifyTrend(previousValue, currentValue, true),
      previousValue,
      currentValue,
      changePercent: this.percentChange(previousValue, currentValue),
    };
  }

  // ============================================================
  // Internal Helpers
  // ============================================================

  /**
   * Split sessions into two halves in chronological order.
   * Session ordering is stable (by array index if date unavailable).
   */
  private splitSessions(sessions: RealitySession[]): { firstHalf: RealitySession[]; secondHalf: RealitySession[] } {
    if (sessions.length < 2) {
      return { firstHalf: sessions, secondHalf: [] };
    }

    // Sort by createdAt for chronological order
    const sorted = [...sessions].sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
    );

    const mid = Math.ceil(sorted.length / 2);
    return {
      firstHalf: sorted.slice(0, mid),
      secondHalf: sorted.slice(mid),
    };
  }

  /**
   * Classify a trend based on value change.
   *
   * @param previous  Value from the earlier period
   * @param current   Value from the later period
   * @param positiveIsImproving  If true, higher current = improving.
   *                             If false, lower current = improving.
   * @returns The trend direction
   */
  private classifyTrend(
    previous: number,
    current: number,
    positiveIsImproving: boolean,
  ): TrendDirection {
    if (previous === 0 && current === 0) return 'stable';

    const change = previous === 0
      ? current / 100 // If previous was 0, use current as fraction of max
      : (current - previous) / previous;

    const absChange = Math.abs(change);

    if (absChange < STABILITY_THRESHOLD) return 'stable';

    if (positiveIsImproving) {
      return change > 0 ? 'improving' : 'declining';
    } else {
      return change < 0 ? 'improving' : 'declining';
    }
  }

  /**
   * Calculate percentage change between two values.
   */
  private percentChange(previous: number, current: number): number {
    if (previous === 0 && current === 0) return 0;
    if (previous === 0) return current > 0 ? 100 : 0;
    return Math.round(((current - previous) / previous) * 100);
  }
}
