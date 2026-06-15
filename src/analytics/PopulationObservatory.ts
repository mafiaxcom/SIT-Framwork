// ============================================================
// src/analytics/PopulationObservatory.ts
//
// WR-2.1 Workstream D: Population Observatory.
//
// Provides aggregate platform health visibility at the
// population level across three dimensions:
//   - Workflow Health: stage completion, invalidation, recovery
//   - Validator Health: failure frequency, trends, common failures
//   - Practitioner Health: archetypes, progression, adherence
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles empty datasets gracefully
//   3. Deterministic — same input always same output
//   4. Population-level only — no individual session data
//   5. No recommendations
// ============================================================

import type { RealitySession, SessionPhase } from '../domain/reality-types';

// ============================================================
// Types — Workflow Health
// ============================================================

/** Per-phase completion rates across the population. */
export interface PhaseCompletionMetric {
  phase: string;
  /** Number of sessions that reached this phase. */
  sessionsReached: number;
  /** Number of sessions that completed this phase. */
  sessionsCompleted: number;
  /** sessionsCompleted / sessionsReached as percentage. */
  completionRate: number;
}

/** Invalidation metrics across the population. */
export interface InvalidationMetrics {
  /** Total invalidation events detected. */
  totalInvalidations: number;
  /** Percentage of sessions with at least one invalidation. */
  sessionsWithInvalidationRate: number;
  /** Average invalidations per session across all sessions. */
  averageInvalidationsPerSession: number;
}

/** Recovery metrics — sessions that continued after invalidation. */
export interface RecoveryMetrics {
  /** Number of sessions that experienced at least one invalidation event. */
  sessionsWithInvalidation: number;
  /** Number of sessions that both invalidated and later completed. */
  sessionsRecovered: number;
  /** sessionsRecovered / sessionsWithInvalidation as percentage. */
  recoveryRate: number;
}

export interface WorkflowHealthMetrics {
  /** Number of sessions analyzed. */
  totalSessions: number;
  /** Per-phase completion rates. */
  phaseCompletion: PhaseCompletionMetric[];
  /** Session completion rate (completed / total). */
  sessionCompletionRate: number;
  /** Invalidation metrics. */
  invalidationMetrics: InvalidationMetrics;
  /** Recovery metrics. */
  recoveryMetrics: RecoveryMetrics;
}

// ============================================================
// Types — Validator Health
// ============================================================

export interface ValidatorFrequencyEntry {
  /** Rule ID (e.g. V-ENTRY-3). */
  ruleId: string;
  /** Number of invalidation events matching this rule pattern. */
  count: number;
  /** Percentage of total invalidations. */
  percentage: number;
}

export interface ValidatorHealthMetrics {
  /** Total validation failures across the population. */
  totalFailures: number;
  /** Breakdown of failures by rule group. */
  failuresByRule: ValidatorFrequencyEntry[];
  /** Top 5 most common failure rules. */
  topFailures: ValidatorFrequencyEntry[];
  /** Number of unique rule groups that had failures. */
  uniqueFailedRuleGroups: number;
}

// ============================================================
// Types — Practitioner Health
// ============================================================

export interface ArchetypeDistributionEntry {
  archetypeId: string;
  label: string;
  count: number;
  percentage: number;
}

export interface AdherenceDistributionEntry {
  range: string;
  count: number;
  percentage: number;
}

export interface PractitionerHealthMetrics {
  /** Number of sessions analyzed. */
  totalSessions: number;
  /** Distribution of archetypes across sessions. */
  archetypeDistribution: ArchetypeDistributionEntry[];
  /** Distribution of adherence scores across ranges. */
  adherenceDistribution: AdherenceDistributionEntry[];
  /** Average adherence score across the population. */
  averageAdherenceScore: number | null;
}

// ============================================================
// Types — Population Report
// ============================================================

export interface PopulationReport {
  /** Timestamp of observation. */
  observedAt: Date;
  /** Number of sessions in the population. */
  populationSize: number;
  /** Workflow health metrics. */
  workflowHealth: WorkflowHealthMetrics;
  /** Validator health metrics. */
  validatorHealth: ValidatorHealthMetrics;
  /** Practitioner health metrics. */
  practitionerHealth: PractitionerHealthMetrics;
}

// ============================================================
// Helpers
// ============================================================

const ALL_PHASES = ['PLANNING', 'WAITING', 'EXECUTION', 'MANAGEMENT', 'REVIEW'];
const KNOWN_ARCHETYPE_LABELS: Record<string, string> = {
  DISCIPLINED_WAITER: 'Disciplined Waiter',
  PREMATURE_EXECUTOR: 'Premature Executor',
  STRONG_PLANNER: 'Strong Planner',
  WEAK_MANAGER: 'Weak Manager',
  HIGH_ADHERENCE_PRACTITIONER: 'High Adherence Practitioner',
  REVIEW_AVOIDANT_PRACTITIONER: 'Review-Avoidant Practitioner',
  VALIDATION_HEAVY_PRACTITIONER: 'Validation-Heavy Practitioner',
  CONSISTENT_EXECUTOR: 'Consistent Executor',
};

function detectInvalidation(reason: string): boolean {
  const lower = reason.toLowerCase();
  return lower.includes('invalidat') || lower.includes('revert') ||
    lower.includes('round-trip') || lower.includes('back to');
}

function extractRuleGroup(reason: string): string {
  // Try to extract a rule ID pattern like V-XXXX-N from the reason
  const match = reason.match(/V-[A-Z]+-\d+/);
  if (match) return match[0];
  // Otherwise, categorize by keywords
  if (reason.toLowerCase().includes('kpoi')) return 'V-KPOI';
  if (reason.toLowerCase().includes('entry')) return 'V-ENTRY';
  if (reason.toLowerCase().includes('mgmt') || reason.toLowerCase().includes('management')) return 'V-MGMT';
  if (reason.toLowerCase().includes('review')) return 'V-REVIEW';
  if (reason.toLowerCase().includes('wait')) return 'V-WAIT';
  if (reason.toLowerCase().includes('drop')) return 'V-DROP';
  if (reason.toLowerCase().includes('fc') || reason.toLowerCase().includes('floor')) return 'V-FC';
  if (reason.toLowerCase().includes('opmove') || reason.toLowerCase().includes('opposing')) return 'V-OPMOVE';
  if (reason.toLowerCase().includes('weekly')) return 'V-WEEKLY';
  if (reason.toLowerCase().includes('monthly')) return 'V-MONTHLY';
  if (reason.toLowerCase().includes('daily')) return 'V-DAILY';
  if (reason.toLowerCase().includes('exit')) return 'V-EXIT';
  return 'V-OTHER';
}

// ============================================================
// PopulationObservatory Class
// ============================================================

export class PopulationObservatory {
  /**
   * Observe the population and compute aggregate health metrics.
   *
   * @param sessions  Array of RealitySession instances
   * @returns PopulationReport
   */
  observe(sessions: RealitySession[]): PopulationReport {
    return {
      observedAt: new Date(),
      populationSize: sessions.length,
      workflowHealth: this.computeWorkflowHealth(sessions),
      validatorHealth: this.computeValidatorHealth(sessions),
      practitionerHealth: this.computePractitionerHealth(sessions),
    };
  }

  private computeWorkflowHealth(sessions: RealitySession[]): WorkflowHealthMetrics {
    if (sessions.length === 0) {
      return {
        totalSessions: 0,
        phaseCompletion: [],
        sessionCompletionRate: 0,
        invalidationMetrics: {
          totalInvalidations: 0,
          sessionsWithInvalidationRate: 0,
          averageInvalidationsPerSession: 0,
        },
        recoveryMetrics: {
          sessionsWithInvalidation: 0,
          sessionsRecovered: 0,
          recoveryRate: 0,
        },
      };
    }

    const total = sessions.length;
    const completed = sessions.filter((s) => s.completedAt !== null).length;

    // Phase completion
    const phaseCompletion: PhaseCompletionMetric[] = ALL_PHASES.map((phase) => {
      const reached = sessions.filter(
        (s) =>
          s.currentPhase === (phase as any) ||
          s.phaseTransitions.some((t) => t.toPhase === (phase as any)),
      ).length;
      const phaseCompleted = sessions.filter((s) => {
        // A phase is "completed" if the session reached a later phase
        const phaseIndex = ALL_PHASES.indexOf(phase);
        const laterPhases = ALL_PHASES.slice(phaseIndex + 1);
        return laterPhases.some(
          (lp) =>
            s.currentPhase === (lp as any) ||
            s.phaseTransitions.some((t) => t.toPhase === (lp as any)),
        );
      }).length;

      return {
        phase,
        sessionsReached: reached,
        sessionsCompleted: phaseCompleted,
        completionRate: reached > 0 ? Math.round((phaseCompleted / reached) * 100) : 0,
      };
    });

    // Invalidation metrics
    const invalidationCounts = sessions.map(
      (s) => s.phaseTransitions.filter((t) => detectInvalidation(t.reason)).length,
    );
    const totalInvalidations = invalidationCounts.reduce((sum, c) => sum + c, 0);
    const sessionsWithInvalidation = invalidationCounts.filter((c) => c > 0).length;

    // Recovery metrics
    const sessionsRecovered = sessions.filter(
      (s) =>
        s.phaseTransitions.some((t) => detectInvalidation(t.reason)) &&
        s.completedAt !== null,
    ).length;

    return {
      totalSessions: total,
      phaseCompletion,
      sessionCompletionRate: Math.round((completed / total) * 100),
      invalidationMetrics: {
        totalInvalidations,
        sessionsWithInvalidationRate: Math.round((sessionsWithInvalidation / total) * 100),
        averageInvalidationsPerSession: total > 0 ? Math.round((totalInvalidations / total) * 100) / 100 : 0,
      },
      recoveryMetrics: {
        sessionsWithInvalidation,
        sessionsRecovered,
        recoveryRate: sessionsWithInvalidation > 0
          ? Math.round((sessionsRecovered / sessionsWithInvalidation) * 100)
          : 0,
      },
    };
  }

  private computeValidatorHealth(sessions: RealitySession[]): ValidatorHealthMetrics {
    if (sessions.length === 0) {
      return {
        totalFailures: 0,
        failuresByRule: [],
        topFailures: [],
        uniqueFailedRuleGroups: 0,
      };
    }

    const ruleCounts = new Map<string, number>();
    let totalFailures = 0;

    for (const session of sessions) {
      for (const transition of session.phaseTransitions) {
        if (detectInvalidation(transition.reason)) {
          const group = extractRuleGroup(transition.reason);
          ruleCounts.set(group, (ruleCounts.get(group) ?? 0) + 1);
          totalFailures++;
        }
      }
    }

    const failuresByRule = Array.from(ruleCounts.entries())
      .map(([ruleId, count]) => ({
        ruleId,
        count,
        percentage: totalFailures > 0 ? Math.round((count / totalFailures) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      totalFailures,
      failuresByRule,
      topFailures: failuresByRule.slice(0, 5),
      uniqueFailedRuleGroups: failuresByRule.length,
    };
  }

  private computePractitionerHealth(sessions: RealitySession[]): PractitionerHealthMetrics {
    if (sessions.length === 0) {
      return {
        totalSessions: 0,
        archetypeDistribution: [],
        adherenceDistribution: [],
        averageAdherenceScore: null,
      };
    }

    // Archetype distribution — computed from session evidence patterns
    const archetypeCounts = new Map<string, number>();
    for (const archetypeId of Object.keys(KNOWN_ARCHETYPE_LABELS)) {
      let count = 0;
      for (const session of sessions) {
        if (this.matchesArchetype(session, archetypeId)) {
          count++;
        }
      }
      if (count > 0) {
        archetypeCounts.set(archetypeId, count);
      }
    }
    const total = sessions.length;
    const archetypeDistribution = Array.from(archetypeCounts.entries())
      .map(([archetypeId, count]) => ({
        archetypeId,
        label: KNOWN_ARCHETYPE_LABELS[archetypeId] ?? archetypeId,
        count,
        percentage: total > 0 ? Math.round((count / total) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    // Adherence distribution
    const adherenceRanges: { range: string; min: number; max: number }[] = [
      { range: '0-49', min: 0, max: 49 },
      { range: '50-69', min: 50, max: 69 },
      { range: '70-89', min: 70, max: 89 },
      { range: '90-100', min: 90, max: 100 },
    ];

    const scores = sessions
      .map((s) => s.sessionReview?.processAdherenceScore)
      .filter((s): s is number => s != null);

    const adherenceDistribution = adherenceRanges.map((r) => {
      const count = scores.filter((s) => s >= r.min && s <= r.max).length;
      return {
        range: r.range,
        count,
        percentage: scores.length > 0 ? Math.round((count / scores.length) * 100) : 0,
      };
    });

    const averageAdherenceScore =
      scores.length > 0
        ? Math.round((scores.reduce((sum, s) => sum + s, 0) / scores.length) * 100) / 100
        : null;

    return {
      totalSessions: total,
      archetypeDistribution,
      adherenceDistribution,
      averageAdherenceScore,
    };
  }

  /**
   * Simplified archetype matching for population-level distribution.
   */
  private matchesArchetype(session: RealitySession, archetypeId: string): boolean {
    switch (archetypeId) {
      case 'DISCIPLINED_WAITER':
        return session.waitingState !== null && session.poiContact !== null;
      case 'PREMATURE_EXECUTOR': {
        const leftWaiting = session.phaseTransitions.some((t) => t.toPhase === 'WAITING' as any);
        return leftWaiting && session.poiContact === null;
      }
      case 'STRONG_PLANNER': {
        const td = session.topDownAnalysis;
        return (
          td?.instrumentSelection != null &&
          td?.monthlyAnalysis != null &&
          td?.weeklyAnalysis != null &&
          td?.dailyAnalysis != null &&
          td?.keyPointOfInterest != null
        );
      }
      case 'WEAK_MANAGER': {
        const reachedManagement =
          session.currentPhase === 'MANAGEMENT' as any ||
          session.currentPhase === 'REVIEW' as any ||
          session.phaseTransitions.some((t) => t.toPhase === 'MANAGEMENT' as any);
        return reachedManagement && session.tradeManagement === null;
      }
      case 'HIGH_ADHERENCE_PRACTITIONER':
        return (session.sessionReview?.processAdherenceScore ?? 0) >= 80;
      case 'REVIEW_AVOIDANT_PRACTITIONER':
        return session.completedAt !== null && session.sessionReview === null;
      case 'VALIDATION_HEAVY_PRACTITIONER': {
        const invalidationCount = session.phaseTransitions.filter(
          (t) => detectInvalidation(t.reason),
        ).length;
        return invalidationCount >= 2;
      }
      case 'CONSISTENT_EXECUTOR':
        return session.entrySequence !== null;
      default:
        return false;
    }
  }
}
