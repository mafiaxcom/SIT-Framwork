// ============================================================
// src/analytics/CohortEffectivenessEngine.ts
//
// WR-4.0 Workstream B: Cohort Effectiveness Engine.
//
// Compares practitioner cohorts (New, Intermediate, Advanced)
// across adherence, validator failures, completion rate,
// archetype stability, and progression reliability.
//
// DESIGN RULES:
//   1. Read-only — never modifies inputs
//   2. Null-safe — handles empty data gracefully
//   3. Deterministic — same input always same output
//   4. Evidence-backed
// ============================================================

import type { RealitySession } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

export type CohortLevel = 'NEW' | 'INTERMEDIATE' | 'ADVANCED';

export interface CohortMetrics {
  cohort: CohortLevel;
  practitionerCount: number;
  totalSessions: number;
  averageAdherence: number;
  validatorFailureFrequency: number;
  completionRate: number;
  archetypeStability: number;
  progressionReliability: number;
}

export interface CohortComparison {
  cohorts: CohortMetrics[];
  strongestCohort: CohortLevel | null;
  weakestCohort: CohortLevel | null;
  highestGrowthCohort: CohortLevel | null;
}

// ============================================================
// CohortEffectivenessEngine
// ============================================================

export class CohortEffectivenessEngine {
  /**
   * Compare practitioner cohorts.
   *
   * @param sessions  All sessions with traderId for cohort assignment
   * @returns CohortComparison
   */
  computeReport(sessions: RealitySession[]): CohortComparison {
    const cohortMap = this.assignCohorts(sessions);

    const cohortLevels: CohortLevel[] = ['NEW', 'INTERMEDIATE', 'ADVANCED'];
    const metricsList: CohortMetrics[] = cohortLevels.map((level) => {
      const cohortSessions = cohortMap.get(level) ?? [];
      return this.computeCohortMetrics(level, cohortSessions);
    });

    const strongestCohort = this.findStrongest(metricsList);
    const weakestCohort = this.findWeakest(metricsList);
    const highestGrowthCohort = this.findHighestGrowth(metricsList);

    return {
      cohorts: metricsList,
      strongestCohort,
      weakestCohort,
      highestGrowthCohort,
    };
  }

  // ---- Internal helpers ----

  private assignCohorts(sessions: RealitySession[]): Map<CohortLevel, RealitySession[]> {
    const grouped = new Map<CohortLevel, RealitySession[]>();
    grouped.set('NEW', []);
    grouped.set('INTERMEDIATE', []);
    grouped.set('ADVANCED', []);

    // Count sessions per trader
    const traderSessionCount = new Map<string, RealitySession[]>();
    for (const s of sessions) {
      const pid = s.traderId ?? s.sessionId;
      if (!traderSessionCount.has(pid)) traderSessionCount.set(pid, []);
      traderSessionCount.get(pid)!.push(s);
    }

    // Assign cohort based on session count
    for (const [pid, traderSessions] of traderSessionCount) {
      const count = traderSessions.length;
      let cohort: CohortLevel;
      if (count <= 3) cohort = 'NEW';
      else if (count <= 10) cohort = 'INTERMEDIATE';
      else cohort = 'ADVANCED';

      for (const s of traderSessions) {
        grouped.get(cohort)!.push(s);
      }
    }

    return grouped;
  }

  private computeCohortMetrics(level: CohortLevel, sessions: RealitySession[]): CohortMetrics {
    if (sessions.length === 0) {
      return {
        cohort: level,
        practitionerCount: 0,
        totalSessions: 0,
        averageAdherence: 0,
        validatorFailureFrequency: 0,
        completionRate: 0,
        archetypeStability: 0,
        progressionReliability: 0,
      };
    }

    const uniqueTraders = new Set(sessions.map((s) => s.traderId ?? s.sessionId)).size;
    const scores = sessions
      .map((s) => s.score)
      .filter((sc): sc is number => sc != null && typeof sc === 'number');
    const averageAdherence = scores.length > 0
      ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100
      : 0;

    const failedSessions = sessions.filter(
      (s) => s.validationState === 'INVALIDATED' || s.validationFailures != null,
    ).length;
    const validatorFailureFrequency = sessions.length > 0
      ? Math.round((failedSessions / sessions.length) * 100) / 100
      : 0;

    const completed = sessions.filter(
      (s) => s.status === 'COMPLETED' || s.sessionStatus === 'COMPLETED',
    ).length;
    const completionRate = sessions.length > 0
      ? Math.round((completed / sessions.length) * 10_000) / 100
      : 0;

    // Archetype stability heuristic: sessions with consistent status
    const stableSessions = sessions.filter(
      (s) => s.status === 'COMPLETED' || s.status === 'IN_PROGRESS',
    ).length;
    const archetypeStability = sessions.length > 0
      ? Math.round((stableSessions / sessions.length) * 10_000) / 100
      : 0;

    // Progression reliability: ratio of completed to failed
    const progressionReliability = failedSessions > 0
      ? Math.round((completed / (completed + failedSessions)) * 10_000) / 100
      : completed > 0 ? 100 : 0;

    return {
      cohort: level,
      practitionerCount: uniqueTraders,
      totalSessions: sessions.length,
      averageAdherence,
      validatorFailureFrequency,
      completionRate,
      archetypeStability,
      progressionReliability,
    };
  }

  private findStrongest(metricsList: CohortMetrics[]): CohortLevel | null {
    let best: CohortMetrics | null = null;
    for (const m of metricsList) {
      if (m.totalSessions === 0) continue;
      if (best == null || m.averageAdherence > best.averageAdherence) {
        best = m;
      }
    }
    return best?.cohort ?? null;
  }

  private findWeakest(metricsList: CohortMetrics[]): CohortLevel | null {
    let worst: CohortMetrics | null = null;
    for (const m of metricsList) {
      if (m.totalSessions === 0) continue;
      if (worst == null || m.averageAdherence < worst.averageAdherence) {
        worst = m;
      }
    }
    return worst?.cohort ?? null;
  }

  private findHighestGrowth(metricsList: CohortMetrics[]): CohortLevel | null {
    // Growth is approximated by progressionReliability (completed/active ratio)
    let best: CohortMetrics | null = null;
    for (const m of metricsList) {
      if (m.totalSessions === 0) continue;
      if (best == null || m.progressionReliability > best.progressionReliability) {
        best = m;
      }
    }
    return best?.cohort ?? null;
  }
}
