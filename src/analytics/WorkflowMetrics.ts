// ============================================================
// src/analytics/WorkflowMetrics.ts
//
// WR-1.1 Track 4.1: Metrics Layer.
//
// Computes aggregate workflow performance metrics from a
// collection of RealitySessions.
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles missing data gracefully
//   3. Deterministic — same input always same output
// ============================================================

import type { RealitySession } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

export interface WorkflowMetricPoint {
  sessionId: string;
  phase: string;
  value: number;
  timestamp: Date;
}

export interface WorkflowMetricsReport {
  planningCompletionRate: number;
  waitingPhaseDuration: number;
  executionDuration: number;
  managementCompletionRate: number;
  reviewCompletionRate: number;
  averageAdherenceScore: number;
  totalSessions: number;
  completedSessions: number;
}

// ============================================================
// WorkflowMetrics Class
// ============================================================

export class WorkflowMetrics {
  /**
   * Compute aggregate workflow metrics from a set of sessions.
   *
   * @param sessions  Array of RealitySession instances
   * @returns WorkflowMetricsReport with computed values
   */
  computeMetrics(sessions: RealitySession[]): WorkflowMetricsReport {
    const totalSessions = sessions.length;

    if (totalSessions === 0) {
      return {
        planningCompletionRate: 0,
        waitingPhaseDuration: 0,
        executionDuration: 0,
        managementCompletionRate: 0,
        reviewCompletionRate: 0,
        averageAdherenceScore: 0,
        totalSessions: 0,
        completedSessions: 0,
      };
    }

    // ── Planning completion rate ──
    const sessionsWithTopDown = sessions.filter(
      (s) => s.topDownAnalysis !== null && s.topDownAnalysis !== undefined,
    ).length;
    const planningCompletionRate = Math.round((sessionsWithTopDown / totalSessions) * 100);

    // ── Management completion rate (sessions that reached execution) ──
    const sessionsWithExecution = sessions.filter(
      (s) => s.entrySequence !== null,
    ).length;
    const sessionsWithMgmt = sessions.filter(
      (s) => s.tradeManagement !== null,
    ).length;
    const managementCompletionRate =
      sessionsWithExecution > 0
        ? Math.round((sessionsWithMgmt / sessionsWithExecution) * 100)
        : 0;

    // ── Review completion rate ──
    const sessionsWithReview = sessions.filter(
      (s) => s.sessionReview !== null,
    ).length;
    const reviewCompletionRate = Math.round((sessionsWithReview / totalSessions) * 100);

    // ── Average adherence score ──
    const scores = sessions
      .filter((s) => s.sessionReview !== null && typeof s.sessionReview!.processAdherenceScore === 'number')
      .map((s) => s.sessionReview!.processAdherenceScore);
    const averageAdherenceScore =
      scores.length > 0
        ? Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length)
        : 0;

    // ── Waiting phase duration (average) ──
    const waitingDurations = sessions
      .filter(
        (s) =>
          s.createdAt &&
          s.poiContact?.contactObservedAt,
      )
      .map(
        (s) => s.poiContact!.contactObservedAt.getTime() - s.createdAt.getTime(),
      );
    const waitingPhaseDuration =
      waitingDurations.length > 0
        ? Math.round(waitingDurations.reduce((sum, d) => sum + d, 0) / waitingDurations.length)
        : 0;

    // ── Execution duration (average) ──
    const executionDurations = sessions
      .filter(
        (s) =>
          s.entrySequence?.enteredAt &&
          s.exitRecord?.exitedAt,
      )
      .map(
        (s) => s.exitRecord!.exitedAt.getTime() - s.entrySequence!.enteredAt!.getTime(),
      );
    const executionDuration =
      executionDurations.length > 0
        ? Math.round(executionDurations.reduce((sum, d) => sum + d, 0) / executionDurations.length)
        : 0;

    // ── Completed sessions ──
    const completedSessions = sessions.filter((s) => s.completedAt !== null).length;

    return {
      planningCompletionRate,
      waitingPhaseDuration,
      executionDuration,
      managementCompletionRate,
      reviewCompletionRate,
      averageAdherenceScore,
      totalSessions,
      completedSessions,
    };
  }
}
