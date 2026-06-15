// ============================================================
// src/analytics/ProgressionReliabilityEngine.ts
//
// WR-3.0 Workstream D: Progression Reliability Audit.
//
// Validates that progression metrics reflect genuine process
// improvement. Measures adherence trend consistency, validator
// improvement consistency, session quality progression, and
// false progression detection.
//
// DESIGN RULES:
//   1. Read-only — never modifies inputs
//   2. Null-safe — handles empty data gracefully
//   3. Deterministic — same input always same output
//   4. Evidence-backed — every finding references underlying data
//   5. Replay-verifiable
// ============================================================

import type { ProgressionReport, ProgressionCurve } from './ProgressionCurveEngine';

// ============================================================
// Types
// ============================================================

/** Single piece of evidence supporting or questioning a progression finding. */
export interface ProgressionEvidenceRecord {
  metric: string;
  finding: string;
  evidenceType: 'supporting' | 'questioning';
  detail: string;
}

export interface ProgressionReliabilityReport {
  /** Total sessions in the progression data. */
  totalSessions: number;

  /** Number of metrics showing genuine improvement. */
  reliableProgressCount: number;

  /** Number of metrics with questionable progress (small magnitude, noisy data). */
  questionableProgressCount: number;

  /** Number of metrics showing false progression (spurious trends). */
  falseProgressionCount: number;

  /** Adherence reliability result. */
  adherenceReliability: MetricReliability;

  /** Invalidation reliability result. */
  invalidationReliability: MetricReliability;

  /** Review quality reliability result. */
  reviewReliability: MetricReliability;

  /** Waiting discipline reliability result. */
  waitingReliability: MetricReliability;

  /** Overall verdict. */
  overallReliable: boolean;

  /** All evidence records. */
  evidence: ProgressionEvidenceRecord[];
}

export type ReliabilityVerdict = 'reliable' | 'questionable' | 'false_progression';

export interface MetricReliability {
  metric: string;
  direction: string;
  verdict: ReliabilityVerdict;
  changeMagnitude: number;
  consistencyScore: number;
  evidenceCount: number;
}

// ============================================================
// ProgressionReliabilityEngine Class
// ============================================================

export class ProgressionReliabilityEngine {
  /**
   * Validate progression reliability from a ProgressionReport.
   *
   * @param report  ProgressionReport from ProgressionCurveEngine
   * @returns ProgressionReliabilityReport
   */
  computeReport(report: ProgressionReport): ProgressionReliabilityReport {
    const evidence: ProgressionEvidenceRecord[] = [];

    const adherenceReliability = this.assessMetric(report.adherenceCurve, 'adherence', evidence);
    const invalidationReliability = this.assessMetric(
      report.invalidationCurve, 'invalidation', evidence,
    );
    const reviewReliability = this.assessMetric(report.reviewCurve, 'review', evidence);
    const waitingReliability = this.assessMetric(report.waitingCurve, 'waiting', evidence);

    const reliabilities = [
      adherenceReliability,
      invalidationReliability,
      reviewReliability,
      waitingReliability,
    ];

    const reliableProgressCount = reliabilities.filter((r) => r.verdict === 'reliable').length;
    const questionableProgressCount = reliabilities.filter((r) => r.verdict === 'questionable').length;
    const falseProgressionCount = reliabilities.filter((r) => r.verdict === 'false_progression').length;

    // Overall: reliable only if 3+ of 4 metrics are reliable
    const overallReliable = reliableProgressCount >= 3;

    return {
      totalSessions: report.totalSessions,
      reliableProgressCount,
      questionableProgressCount,
      falseProgressionCount,
      adherenceReliability,
      invalidationReliability,
      reviewReliability,
      waitingReliability,
      overallReliable,
      evidence,
    };
  }

  private assessMetric(
    curve: ProgressionCurve,
    metric: string,
    evidence: ProgressionEvidenceRecord[],
  ): MetricReliability {
    const direction = curve.direction;
    const magnitude = curve.changeMagnitude;
    const values = curve.snapshots.map((s) => s.value);
    const n = values.length;

    // Compute consistency score — correlation-like measure of how consistently
    // the metric moves in the trend direction
    const consistencyScore = n >= 3 ? this.computeConsistencyScore(values, direction) : 0;

    let verdict: ReliabilityVerdict;
    const metricEvidence: string[] = [];

    if (n < 3) {
      // Too few data points — any progression claim is unreliable
      verdict = 'questionable';
      metricEvidence.push(`Only ${n} data points; trend direction '${direction}' may not be reliable`);
    } else if (direction === 'stable') {
      // "Stable" always passes — no claim of progression
      verdict = 'reliable';
      metricEvidence.push('No progression claim — metric is stable');
    } else if (magnitude < 5) {
      // Small magnitude change despite claiming improvement — questionable
      verdict = 'questionable';
      metricEvidence.push(
        `Direction is '${direction}' but change magnitude (${magnitude}) is below 5-point threshold`,
      );
    } else if (consistencyScore < 0.4) {
      // Low consistency — the trend is noisy
      verdict = 'false_progression';
      metricEvidence.push(
        `Direction is '${direction}' but consistency score (${(consistencyScore * 100).toFixed(0)}%) is low, indicating a noisy trend`,
      );
    } else {
      verdict = 'reliable';
      metricEvidence.push(
        `Consistent ${direction} trend with magnitude ${magnitude} (consistency ${(consistencyScore * 100).toFixed(0)}%)`,
      );
    }

    // Add evidence records
    for (const detail of metricEvidence) {
      evidence.push({
        metric,
        finding: verdict === 'reliable'
          ? `Genuine ${direction} detected in ${metric}`
          : verdict === 'questionable'
            ? `Questionable ${direction} in ${metric}`
            : `False progression detected in ${metric}`,
        evidenceType: verdict === 'reliable' ? 'supporting' : 'questioning',
        detail,
      });
    }

    return {
      metric: curve.metric,
      direction,
      verdict,
      changeMagnitude: magnitude,
      consistencyScore: Math.round(consistencyScore * 100) / 100,
      evidenceCount: metricEvidence.length,
    };
  }

  /**
   * Compute a 0-1 consistency score.
   * For "improving": measures what fraction of consecutive pairs move in the right direction.
   * For "declining": same but inverted.
   * For "stable": measures what fraction of pairs are within 5% of each other.
   */
  private computeConsistencyScore(values: number[], direction: string): number {
    if (values.length < 2) return 1;

    let consistentPairs = 0;
    const totalPairs = values.length - 1;

    for (let i = 1; i < values.length; i++) {
      const diff = values[i] - values[i - 1];
      const absDiff = Math.abs(diff);

      if (direction === 'improving') {
        if (diff > 0) consistentPairs++;
      } else if (direction === 'declining') {
        if (diff < 0) consistentPairs++;
      } else {
        // stable: pairs should be close
        const maxVal = Math.max(Math.abs(values[i]), Math.abs(values[i - 1]), 1);
        if (absDiff / maxVal < 0.05) consistentPairs++;
      }
    }

    return consistentPairs / totalPairs;
  }
}
