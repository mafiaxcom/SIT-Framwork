// ============================================================
// src/analytics/InterventionMeasurementEngine.ts
//
// WR-4.0 Workstream C: Intervention Measurement Engine.
//
// Measures correlation between platform exposure and process
// outcomes. Does NOT prescribe interventions — only measures
// observed relationships.
//
// DESIGN RULES:
//   1. Read-only — never modifies inputs
//   2. Null-safe — handles empty data gracefully
//   3. Deterministic — same input always same output
//   4. No causal claims
// ============================================================

import type { RealitySession } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

export interface InterventionExposure {
  /** Number of times the practitioner viewed dashboards. */
  dashboardViews: number;
  /** Number of insights generated for the practitioner. */
  insightExposureCount: number;
  /** Number of reports generated for the practitioner. */
  reportUsageCount: number;
  /** Number of times they used the research dashboard. */
  researchDashboardUsage: number;
}

export type CorrelationDirection = 'positive' | 'negative' | 'none';

export type ConfidenceLevel = 'high' | 'medium' | 'low';

export interface CorrelationIndicator {
  /** Human-readable label for the measured relationship. */
  label: string;
  /** Correlation coefficient between -1 and 1. */
  correlation: number;
  /** Direction of the observed relationship. */
  direction: CorrelationDirection;
  /** Confidence in the measurement. */
  confidence: ConfidenceLevel;
  /** Number of data points supporting this measurement. */
  evidenceCount: number;
}

export interface InterventionMeasurementReport {
  dashboardExposureVsAdherence: CorrelationIndicator;
  insightExposureVsValidatorFailures: CorrelationIndicator;
  reportUsageVsProgressionReliability: CorrelationIndicator;
  researchDashboardUsageVsCompletionRates: CorrelationIndicator;
  totalPractitionersMeasured: number;
}

// ============================================================
// InterventionMeasurementEngine
// ============================================================

export class InterventionMeasurementEngine {
  /**
   * Measure correlations between platform exposure and outcomes.
   *
   * @param sessions    All sessions
   * @param exposures   Per-practitioner exposure data (keyed by traderId)
   * @returns InterventionMeasurementReport
   */
  computeReport(
    sessions: RealitySession[],
    exposures: Record<string, InterventionExposure>,
  ): InterventionMeasurementReport {
    const practitionerIds = [...new Set(sessions.map((s) => s.traderId ?? s.sessionId))];

    return {
      dashboardExposureVsAdherence: this.measureCorrelation(
        sessions,
        exposures,
        practitionerIds,
        'dashboard',
      ),
      insightExposureVsValidatorFailures: this.measureCorrelation(
        sessions,
        exposures,
        practitionerIds,
        'insight',
      ),
      reportUsageVsProgressionReliability: this.measureCorrelation(
        sessions,
        exposures,
        practitionerIds,
        'report',
      ),
      researchDashboardUsageVsCompletionRates: this.measureCorrelation(
        sessions,
        exposures,
        practitionerIds,
        'research',
      ),
      totalPractitionersMeasured: practitionerIds.length,
    };
  }

  // ---- Internal helpers ----

  private measureCorrelation(
    sessions: RealitySession[],
    exposures: Record<string, InterventionExposure>,
    practitionerIds: string[],
    type: 'dashboard' | 'insight' | 'report' | 'research',
  ): CorrelationIndicator {
    // Build pairs of (exposure, outcome) per practitioner
    const pairs: Array<{ exposure: number; outcome: number }> = [];

    for (const pid of practitionerIds) {
      const expo = exposures[pid];
      if (!expo) continue;

      const practitionerSessions = sessions.filter((s) => (s.traderId ?? s.sessionId) === pid);
      if (practitionerSessions.length === 0) continue;

      let exposureValue: number;
      switch (type) {
        case 'dashboard':
          exposureValue = expo.dashboardViews;
          break;
        case 'insight':
          exposureValue = expo.insightExposureCount;
          break;
        case 'report':
          exposureValue = expo.reportUsageCount;
          break;
        case 'research':
          exposureValue = expo.researchDashboardUsage;
          break;
      }

      // Outcome: average adherence or failure rate
      const scores = practitionerSessions
        .map((s) => s.score)
        .filter((sc): sc is number => sc != null && typeof sc === 'number');
      const outcome = scores.length > 0
        ? scores.reduce((a, b) => a + b, 0) / scores.length
        : 0;

      if (exposureValue > 0 || outcome > 0) {
        pairs.push({ exposure: exposureValue, outcome });
      }
    }

    if (pairs.length < 3) {
      return { label: this.labelForType(type), correlation: 0, direction: 'none', confidence: 'low', evidenceCount: pairs.length };
    }

    // Compute Pearson correlation coefficient
    const correlation = this.pearsonCorrelation(pairs.map((p) => p.exposure), pairs.map((p) => p.outcome));
    const abs = Math.abs(correlation);
    let direction: CorrelationDirection;
    if (abs < 0.1) direction = 'none';
    else if (correlation > 0) direction = 'positive';
    else direction = 'negative';

    let confidence: ConfidenceLevel;
    if (pairs.length >= 10 && abs >= 0.3) confidence = 'high';
    else if (pairs.length >= 5 && abs >= 0.15) confidence = 'medium';
    else confidence = 'low';

    return {
      label: this.labelForType(type),
      correlation: Math.round(correlation * 10_000) / 10_000,
      direction,
      confidence,
      evidenceCount: pairs.length,
    };
  }

  private labelForType(type: 'dashboard' | 'insight' | 'report' | 'research'): string {
    switch (type) {
      case 'dashboard': return 'Dashboard Exposure vs Adherence';
      case 'insight': return 'Insight Exposure vs Validator Failures';
      case 'report': return 'Report Usage vs Progression Reliability';
      case 'research': return 'Research Dashboard Usage vs Completion Rates';
    }
  }

  private pearsonCorrelation(x: number[], y: number[]): number {
    const n = x.length;
    if (n !== y.length || n < 2) return 0;

    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((a, b, i) => a + b * y[i], 0);
    const sumX2 = x.reduce((a, b) => a + b * b, 0);
    const sumY2 = y.reduce((a, b) => a + b * b, 0);

    const num = n * sumXY - sumX * sumY;
    const den = Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));
    return den === 0 ? 0 : num / den;
  }
}
