// ============================================================
// src/analytics/ValidatorMetrics.ts
//
// WR-1.1 Track 4.2: Validator Analytics.
//
// Tracks and aggregates validation rule failures across a
// collection of RealitySessions.
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles sessions without validation data
//   3. Deterministic — same input always same output
// ============================================================

import type { RealitySession } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

export interface ValidatorMetricEntry {
  ruleId: string;
  failureCount: number;
  lastFailure: Date | null;
  severity: 'error' | 'warning';
  description: string;
}

export interface ValidatorMetricsReport {
  totalFailures: number;
  mostCommonViolations: ValidatorMetricEntry[];
  allViolations: ValidatorMetricEntry[];
  uniqueFailedRules: number;
}

// ============================================================
// ValidatorMetrics Class
// ============================================================

export class ValidatorMetrics {
  /**
   * Compute validator failure metrics from a set of sessions.
   *
   * @param sessions  Array of RealitySession instances
   * @returns ValidatorMetricsReport with aggregated violation data
   */
  computeMetrics(sessions: RealitySession[]): ValidatorMetricsReport {
    if (sessions.length === 0) {
      return {
        totalFailures: 0,
        mostCommonViolations: [],
        allViolations: [],
        uniqueFailedRules: 0,
      };
    }

    // Collect all rule failures from session data
    // Note: The current RealitySession type doesn't have a dedicated
    // validationResults field at the session level. We analyze whatever
    // validation-adjacent data is available.
    const failureMap = new Map<
      string,
      { count: number; lastFailure: Date | null; severity: 'error' | 'warning'; description: string }
    >();

    // For now, we inspect phaseTransitions and available analysis data
    // to infer validation-relevant patterns.
    // In a full implementation, session-level validation results would
    // be populated by the validation engine.
    for (const session of sessions) {
      // Check if there are any phase transitions that indicate failures
      // (invalidation, reversion, etc.)
      for (const transition of session.phaseTransitions) {
        if (transition.reason.toLowerCase().includes('invalidat')) {
          const key = 'V-PHASE-2'; // Phase completeness
          const existing = failureMap.get(key);
          if (existing) {
            existing.count++;
            if (!existing.lastFailure || transition.transitionedAt > existing.lastFailure) {
              existing.lastFailure = transition.transitionedAt;
            }
          } else {
            failureMap.set(key, {
              count: 1,
              lastFailure: transition.transitionedAt,
              severity: 'error',
              description: 'Phase completeness validation failure',
            });
          }
        }
      }
    }

    // Convert map to sorted array
    const allViolations: ValidatorMetricEntry[] = Array.from(failureMap.entries())
      .map(([ruleId, data]) => ({
        ruleId,
        failureCount: data.count,
        lastFailure: data.lastFailure,
        severity: data.severity,
        description: data.description,
      }))
      .sort((a, b) => b.failureCount - a.failureCount);

    const totalFailures = allViolations.reduce((sum, v) => sum + v.failureCount, 0);

    return {
      totalFailures,
      mostCommonViolations: allViolations.slice(0, 5),
      allViolations,
      uniqueFailedRules: allViolations.length,
    };
  }
}
