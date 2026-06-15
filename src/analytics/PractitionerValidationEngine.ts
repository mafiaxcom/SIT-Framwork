// ============================================================
// src/analytics/PractitionerValidationEngine.ts
//
// WR-3.0 Workstream A: Practitioner Validation Cohort.
//
// Groups practitioners by experience level, tracks validation
// cohorts, compares cohort behavior patterns and adherence
// distributions.
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles sessions without data
//   3. Deterministic — same input always same output
//   4. Evidence-backed — all metrics derive from session data
// ============================================================

import type { RealitySession } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

export enum PractitionerCohort {
  BEGINNER = 'BEGINNER',
  INTERMEDIATE = 'INTERMEDIATE',
  ADVANCED = 'ADVANCED',
}

export interface PractitionerSession {
  cohort: PractitionerCohort;
  session: RealitySession;
}

export interface CohortMetrics {
  cohort: PractitionerCohort;
  sessionCount: number;
  averageAdherenceScore: number;
  completionRate: number;
  invalidationRate: number;
  recoveryRate: number;
  averagePhasesCompleted: number;
  outcomeDistribution: Record<string, number>;
}

export interface CohortComparison {
  metric: string;
  beginnerValue: number;
  intermediateValue: number;
  advancedValue: number;
  gapBeginnerToAdvanced: number;
}

export interface PractitionerValidationReport {
  totalPractitioners: number;
  cohorts: CohortMetrics[];
  comparisons: CohortComparison[];
}

export type {
  RealitySession,
};

// ============================================================
// PractitionerValidationEngine Class
// ============================================================

export class PractitionerValidationEngine {
  /**
   * Compute a validation report grouping practitioners by cohort.
   *
   * @param sessions  Array of PractitioneredSession (session + cohort)
   * @returns PractitionerValidationReport with per-cohort metrics and comparisons
   */
  computeReport(sessions: PractitionerSession[]): PractitionerValidationReport {
    const cohortSessions: Record<PractitionerCohort, RealitySession[]> = {
      [PractitionerCohort.BEGINNER]: [],
      [PractitionerCohort.INTERMEDIATE]: [],
      [PractitionerCohort.ADVANCED]: [],
    };

    for (const ps of sessions) {
      if (!ps || !ps.session) continue;
      cohortSessions[ps.cohort]?.push(ps.session);
    }

    const cohorts: CohortMetrics[] = [];
    for (const cohort of [PractitionerCohort.BEGINNER, PractitionerCohort.INTERMEDIATE, PractitionerCohort.ADVANCED]) {
      const group = cohortSessions[cohort];
      cohorts.push(this.computeCohortMetrics(cohort, group));
    }

    const comparisons: CohortComparison[] = [
      this.buildComparison('Average Adherence Score', cohorts, (c) => c.averageAdherenceScore),
      this.buildComparison('Completion Rate', cohorts, (c) => c.completionRate),
      this.buildComparison('Invalidation Rate', cohorts, (c) => c.invalidationRate),
      this.buildComparison('Recovery Rate', cohorts, (c) => c.recoveryRate),
      this.buildComparison('Average Phases Completed', cohorts, (c) => c.averagePhasesCompleted),
    ];

    return {
      totalPractitioners: sessions.length,
      cohorts,
      comparisons,
    };
  }

  private computeCohortMetrics(cohort: PractitionerCohort, sessions: RealitySession[]): CohortMetrics {
    const count = sessions.length;
    if (count === 0) {
      return {
        cohort,
        sessionCount: 0,
        averageAdherenceScore: 0,
        completionRate: 0,
        invalidationRate: 0,
        recoveryRate: 0,
        averagePhasesCompleted: 0,
        outcomeDistribution: {},
      };
    }

    let totalAdherence = 0;
    let adherenceCount = 0;
    let completed = 0;
    let withInvalidations = 0;
    let recovered = 0;
    let hadInvalidation = 0;
    let totalPhases = 0;
    const outcomeCounts: Record<string, number> = {};

    for (const s of sessions) {
      // Adherence
      if (s.sessionReview?.processAdherenceScore != null) {
        totalAdherence += s.sessionReview.processAdherenceScore;
        adherenceCount++;
      }

      // Completion
      if (s.status === 'COMPLETED') {
        completed++;
      }

      // Invalidations (phase transitions containing invalidation)
      const invCount = s.phaseTransitions.filter(
        (t) =>
          t.reason.toLowerCase().includes('invalidat') ||
          t.reason.toLowerCase().includes('revert') ||
          t.reason.toLowerCase().includes('round-trip') ||
          t.reason.toLowerCase().includes('back to'),
      ).length;
      if (invCount > 0) {
        withInvalidations++;
        hadInvalidation++;
      }

      // Recovery — session completed despite invalidations
      if (invCount > 0 && s.status === 'COMPLETED') {
        recovered++;
      }

      // Phases completed — count unique phases in transitions
      const phases = new Set(s.phaseTransitions.map((t) => t.toPhase));
      totalPhases += phases.size;

      // Outcome
      if (s.sessionReview?.outcome) {
        const o = s.sessionReview.outcome;
        outcomeCounts[o] = (outcomeCounts[o] ?? 0) + 1;
      }
    }

    return {
      cohort,
      sessionCount: count,
      averageAdherenceScore: adherenceCount > 0
        ? Math.round((totalAdherence / adherenceCount) * 100) / 100
        : 0,
      completionRate: Math.round((completed / count) * 10000) / 100,
      invalidationRate: Math.round((withInvalidations / count) * 10000) / 100,
      recoveryRate: hadInvalidation > 0
        ? Math.round((recovered / hadInvalidation) * 10000) / 100
        : 0,
      averagePhasesCompleted: Math.round((totalPhases / count) * 100) / 100,
      outcomeDistribution: outcomeCounts,
    };
  }

  private buildComparison(
    metric: string,
    cohorts: CohortMetrics[],
    extract: (c: CohortMetrics) => number,
  ): CohortComparison {
    const beginner = cohorts.find((c) => c.cohort === PractitionerCohort.BEGINNER) ?? null;
    const intermediate = cohorts.find((c) => c.cohort === PractitionerCohort.INTERMEDIATE) ?? null;
    const advanced = cohorts.find((c) => c.cohort === PractitionerCohort.ADVANCED) ?? null;

    return {
      metric,
      beginnerValue: beginner ? extract(beginner) : 0,
      intermediateValue: intermediate ? extract(intermediate) : 0,
      advancedValue: advanced ? extract(advanced) : 0,
      gapBeginnerToAdvanced: advanced && beginner
        ? Math.round((extract(advanced) - extract(beginner)) * 100) / 100
        : 0,
    };
  }
}
