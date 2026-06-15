// ============================================================
// src/analytics/MentorStabilityAnalytics.ts
//
// WR-2.0 Objective 4: Mentor Stability Analytics.
//
// Measures stability and variance across the mentor workflow:
//   - Which workflow stages remain most stable
//   - Which workflow stages generate the most variance
//   - Which validator groups correlate with adherence
//   - Which process elements practitioners struggle with most
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles sessions without data gracefully
//   3. Deterministic — same input always same output
// ============================================================

import type { RealitySession } from '../domain/reality-types';
import { SessionPhase } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

/** Stability metrics for a single workflow stage. */
export interface StageStability {
  /** The phase this stage represents. */
  phase: string;
  /** Percentage of sessions that reached this phase. */
  reachRate: number;
  /** Percentage of sessions that completed this phase (when reached). */
  completionRate: number;
  /** Number of unique transition patterns observed entering this phase. */
  entryVariance: number;
  /** Number of unique transition patterns observed leaving this phase. */
  exitVariance: number;
  /** Standard deviation of completion rates (lower = more stable). */
  stabilityScore: number;
}

/** Analysis of how strongly validator groups correlate with adherence. */
export interface ValidatorImpactAnalysis {
  /** The validator rule ID or group identifier. */
  validatorGroup: string;
  /** Number of sessions affected by this validator group. */
  sessionsAffected: number;
  /** Average adherence score among affected sessions. */
  averageAdherenceWhenPresent: number;
  /** Average adherence score among unaffected sessions. */
  averageAdherenceWhenAbsent: number;
  /** Impact delta (adherence difference between affected and unaffected). */
  impactDelta: number;
}

/** Elements that practitioners struggle with most. */
export interface StrugglePoint {
  /** The component or phase where struggle occurs. */
  element: string;
  /** Description of the struggle. */
  description: string;
  /** Number of sessions exhibiting this struggle. */
  affectedSessions: number;
  /** Percentage of total sessions. */
  percentage: number;
}

export interface VarianceAnalysis {
  /** Overall variance score across all stages. */
  overallVarianceScore: number;
  /** Per-stage stability metrics. */
  stageStability: StageStability[];
  /** Most stable stages (sorted ascending by variance). */
  mostStableStages: string[];
  /** Most variable stages (sorted descending by variance). */
  mostVariableStages: string[];
}

export interface StabilityReport {
  totalSessions: number;
  /** Variance analysis across workflow stages. */
  variance: VarianceAnalysis;
  /** Validator impact on adherence. */
  validatorImpact: ValidatorImpactAnalysis[];
  /** Practitioner struggle points. */
  strugglePoints: StrugglePoint[];
}

// ============================================================
// Constants
// ============================================================

const PHASE_ORDER: SessionPhase[] = [
  SessionPhase.PLANNING,
  SessionPhase.WAITING,
  SessionPhase.EXECUTION,
  SessionPhase.MANAGEMENT,
  SessionPhase.REVIEW,
];

const VALIDATOR_GROUPS = [
  { group: 'MONTHLY', rules: ['V-MONTHLY-1', 'V-MONTHLY-2', 'V-MONTHLY-3'] },
  { group: 'WEEKLY', rules: ['V-WEEKLY-1', 'V-WEEKLY-2', 'V-WEEKLY-3'] },
  { group: 'DAILY', rules: ['V-DAILY-1', 'V-DAILY-2'] },
  { group: 'KPOI', rules: ['V-KPOI-1', 'V-KPOI-2', 'V-KPOI-3', 'V-KPOI-4'] },
  { group: 'WAITING', rules: ['V-WAIT-1', 'V-WAIT-2', 'V-WAIT-3'] },
  { group: 'OPMOVE', rules: ['V-OPMOVE-1', 'V-OPMOVE-2'] },
  { group: 'ENTRY', rules: ['V-ENTRY-1', 'V-ENTRY-2', 'V-ENTRY-3', 'V-ENTRY-4', 'V-ENTRY-5', 'V-ENTRY-6', 'V-ENTRY-7', 'V-ENTRY-8'] },
  { group: 'MANAGEMENT', rules: ['V-MGMT-1', 'V-MGMT-2', 'V-MGMT-3'] },
  { group: 'EXIT', rules: ['V-EXIT-1', 'V-EXIT-2'] },
  { group: 'REVIEW', rules: ['V-REVIEW-1', 'V-REVIEW-2'] },
];

// ============================================================
// Helpers
// ============================================================

function hasReachedPhase(session: RealitySession, phase: SessionPhase): boolean {
  const idx = PHASE_ORDER.indexOf(phase);
  const currentIdx = PHASE_ORDER.indexOf(session.currentPhase);
  if (currentIdx >= idx) return true;
  return session.phaseTransitions.some((t) => t.toPhase === phase);
}

function hasCompletedPhase(session: RealitySession, phase: SessionPhase): boolean {
  const idx = PHASE_ORDER.indexOf(phase);
  const currentIdx = PHASE_ORDER.indexOf(session.currentPhase);
  if (currentIdx > idx) return true;
  if (currentIdx === idx && session.completedAt) return true;
  if (idx < PHASE_ORDER.length - 1) {
    return session.phaseTransitions.some((t) => t.fromPhase === phase && t.toPhase === PHASE_ORDER[idx + 1]);
  }
  if (phase === SessionPhase.REVIEW && session.completedAt) return true;
  return false;
}

function standardDeviation(values: number[]): number {
  if (values.length < 2) return 0;
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  const sqDiffs = values.map((v) => (v - mean) ** 2);
  return Math.sqrt(sqDiffs.reduce((s, d) => s + d, 0) / (values.length - 1));
}

// ============================================================
// MentorStabilityAnalytics Class
// ============================================================

export class MentorStabilityAnalytics {
  /**
   * Compute mentor stability analytics from a set of sessions.
   *
   * @param sessions  Array of RealitySession instances
   * @returns StabilityReport with variance, validator impact, and struggle points
   */
  computeReport(sessions: RealitySession[]): StabilityReport {
    const totalSessions = sessions.length;

    if (totalSessions === 0) {
      return {
        totalSessions: 0,
        variance: {
          overallVarianceScore: 0,
          stageStability: [],
          mostStableStages: [],
          mostVariableStages: [],
        },
        validatorImpact: [],
        strugglePoints: [],
      };
    }

    // ── Stage stability ──
    const stageStability: StageStability[] = PHASE_ORDER.map((phase) => {
      const reached = sessions.filter((s) => hasReachedPhase(s, phase)).length;
      const completed = sessions.filter((s) => hasCompletedPhase(s, phase)).length;
      const reachRate = totalSessions > 0 ? Math.round((reached / totalSessions) * 100) : 0;
      const completionRate = reached > 0 ? Math.round((completed / reached) * 100) : 0;

      // Entry variance: unique fromPhase values for transitions entering this phase
      const entryFromPhases = new Set<string>();
      // Exit variance: unique toPhase values for transitions leaving this phase
      const exitToPhases = new Set<string>();
      for (const s of sessions) {
        for (const t of s.phaseTransitions) {
          if (t.toPhase === phase && t.fromPhase !== null) entryFromPhases.add(t.fromPhase);
          if (t.fromPhase === phase) exitToPhases.add(t.toPhase);
        }
      }

      // Stability score: standard deviation of completion per session (binary: 1=completed, 0=not)
      const completionValues = sessions.map((s) => (hasCompletedPhase(s, phase) ? 1 : 0));
      const stabilityScore = Math.round(standardDeviation(completionValues) * 100) / 100;

      return {
        phase,
        reachRate,
        completionRate,
        entryVariance: entryFromPhases.size,
        exitVariance: exitToPhases.size,
        stabilityScore,
      };
    });

    const overallVarianceScore = Math.round(
      stageStability.reduce((s, st) => s + st.stabilityScore, 0) / stageStability.length * 100,
    ) / 100;

    const sortedByStability = [...stageStability].sort((a, b) => a.stabilityScore - b.stabilityScore);
    const mostStableStages = sortedByStability.slice(0, 2).map((s) => s.phase);
    const mostVariableStages = [...sortedByStability].reverse().slice(0, 2).map((s) => s.phase);

    // ── Validator impact analysis ──
    const validatorImpact: ValidatorImpactAnalysis[] = VALIDATOR_GROUPS.map(({ group, rules }) => {
      // Infer validator group activation from session data patterns
      let affectedCount = 0;
      let affectedAdherenceSum = 0;
      let unaffectedCount = 0;
      let unaffectedAdherenceSum = 0;

      // Determine group activation based on component presence relevant to the group
      for (const s of sessions) {
        const isAffected = this.isValidatorGroupActive(s, group);
        const score = s.sessionReview?.processAdherenceScore ?? 0;

        if (isAffected) {
          affectedCount++;
          affectedAdherenceSum += score;
        } else {
          unaffectedCount++;
          unaffectedAdherenceSum += score;
        }
      }

      return {
        validatorGroup: group,
        sessionsAffected: affectedCount,
        averageAdherenceWhenPresent: affectedCount > 0 ? Math.round(affectedAdherenceSum / affectedCount) : 0,
        averageAdherenceWhenAbsent: unaffectedCount > 0 ? Math.round(unaffectedAdherenceSum / unaffectedCount) : 0,
        impactDelta: 0, // computed below
      };
    });

    // Compute impact delta
    for (const v of validatorImpact) {
      v.impactDelta = v.averageAdherenceWhenPresent - v.averageAdherenceWhenAbsent;
    }

    // Sort by absolute impact descending
    validatorImpact.sort((a, b) => Math.abs(b.impactDelta) - Math.abs(a.impactDelta));

    // ── Struggle points ──
    const strugglePoints: StrugglePoint[] = [];

    // 1. Completed without review
    const noReviewCount = sessions.filter((s) => s.completedAt && !s.sessionReview).length;
    if (noReviewCount > 0) {
      strugglePoints.push({
        element: 'Session Review',
        description: 'Sessions completed without a recorded session review',
        affectedSessions: noReviewCount,
        percentage: Math.round((noReviewCount / totalSessions) * 100),
      });
    }

    // 2. Entry without management
    const noMgmtCount = sessions.filter(
      (s) => s.entrySequence?.entryConfirmed && !s.tradeManagement,
    ).length;
    if (noMgmtCount > 0) {
      strugglePoints.push({
        element: 'Trade Management',
        description: 'Sessions with confirmed entry but no trade management decision',
        affectedSessions: noMgmtCount,
        percentage: Math.round((noMgmtCount / totalSessions) * 100),
      });
    }

    // 3. KPOI without waiting state
    const noWaitCount = sessions.filter(
      (s) => s.topDownAnalysis?.keyPointOfInterest && !s.waitingState,
    ).length;
    if (noWaitCount > 0) {
      strugglePoints.push({
        element: 'Waiting State',
        description: 'Sessions with KPOI identified but no waiting state recorded',
        affectedSessions: noWaitCount,
        percentage: Math.round((noWaitCount / totalSessions) * 100),
      });
    }

    // 4. Premature exits from waiting
    const prematureCount = sessions.filter((s) => {
      const hadWaiting = s.phaseTransitions.some((t) => t.toPhase === 'WAITING' as any);
      return hadWaiting && !s.poiContact;
    }).length;
    if (prematureCount > 0) {
      strugglePoints.push({
        element: 'Waiting Discipline',
        description: 'Sessions that left WAITING phase without POI contact (premature exit)',
        affectedSessions: prematureCount,
        percentage: Math.round((prematureCount / totalSessions) * 100),
      });
    }

    strugglePoints.sort((a, b) => b.affectedSessions - a.affectedSessions);

    return {
      totalSessions,
      variance: {
        overallVarianceScore,
        stageStability,
        mostStableStages,
        mostVariableStages,
      },
      validatorImpact,
      strugglePoints,
    };
  }

  /**
   * Determine whether a validator group is "active" for a session based on
   * whether the session has data that would trigger rules in that group.
   */
  private isValidatorGroupActive(session: RealitySession, group: string): boolean {
    switch (group) {
      case 'MONTHLY':
        return session.topDownAnalysis?.monthlyAnalysis != null;
      case 'WEEKLY':
        return session.topDownAnalysis?.weeklyAnalysis != null;
      case 'DAILY':
        return session.topDownAnalysis?.dailyAnalysis != null;
      case 'KPOI':
        return session.topDownAnalysis?.keyPointOfInterest != null;
      case 'WAITING':
        return session.waitingState != null || session.phaseTransitions.some((t) => t.toPhase === 'WAITING' as any);
      case 'OPMOVE':
        return session.executionOpposingMove != null;
      case 'ENTRY':
        return session.entrySequence != null;
      case 'MANAGEMENT':
        return session.tradeManagement != null;
      case 'EXIT':
        return session.exitRecord != null;
      case 'REVIEW':
        return session.sessionReview != null;
      default:
        return false;
    }
  }
}
