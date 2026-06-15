// ============================================================
// src/analytics/SessionOutcomeAnalytics.ts
//
// WR-1.2 Deliverable 1: Session Outcome Analytics.
//
// Measures outcome distribution, completion rates, and
// drop-off patterns across all RealitySessions.
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles missing data gracefully
//   3. Deterministic — same input always same output
// ============================================================

import type { RealitySession, RealitySessionOutcome } from '../domain/reality-types';
import { SessionPhase } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

export interface OutcomeDistributionEntry {
  outcome: RealitySessionOutcome;
  count: number;
  percentage: number;
}

export interface DropOffEntry {
  phase: string;
  /** Sessions whose last recorded phase is this value — i.e. they never progressed further. */
  count: number;
  percentage: number;
}

export interface SessionOutcomeReport {
  /** Total number of sessions analyzed. */
  totalSessions: number;
  /** Sessions with a non-null completedAt timestamp. */
  completedSessions: number;
  /** Percentage of sessions marked completed. */
  completionRate: number;
  /** Sessions with outcome SESSION_ABANDONED. */
  abandonedSessions: number;
  /** Distribution of phases where sessions terminated (no further progress). */
  dropOffByPhase: DropOffEntry[];
  /** Distribution of all session outcomes (among sessions with a review). */
  outcomeDistribution: OutcomeDistributionEntry[];
}

// ============================================================
// SessionOutcomeAnalytics Class
// ============================================================

export class SessionOutcomeAnalytics {
  /**
   * Compute session outcome analytics from a set of sessions.
   *
   * @param sessions  Array of RealitySession instances
   * @returns SessionOutcomeReport with outcome distribution and drop-off data
   */
  computeReport(sessions: RealitySession[]): SessionOutcomeReport {
    const totalSessions = sessions.length;

    if (totalSessions === 0) {
      return {
        totalSessions: 0,
        completedSessions: 0,
        completionRate: 0,
        abandonedSessions: 0,
        dropOffByPhase: [],
        outcomeDistribution: [],
      };
    }

    // ── Completed sessions ──
    const completedSessions = sessions.filter((s) => s.completedAt !== null).length;
    const completionRate = Math.round((completedSessions / totalSessions) * 100);

    // ── Outcome distribution ──
    const outcomeCounts = new Map<RealitySessionOutcome, number>();
    for (const session of sessions) {
      const outcome = session.sessionReview?.outcome;
      if (outcome) {
        outcomeCounts.set(outcome, (outcomeCounts.get(outcome) ?? 0) + 1);
      }
    }

    const sessionsWithOutcome = [...outcomeCounts.values()].reduce((sum, c) => sum + c, 0);
    const outcomeDistribution: OutcomeDistributionEntry[] = [...outcomeCounts.entries()]
      .map(([outcome, count]) => ({
        outcome,
        count,
        percentage: sessionsWithOutcome > 0 ? Math.round((count / sessionsWithOutcome) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    // ── Abandoned sessions ──
    const abandonedSessions = outcomeCounts.get('SESSION_ABANDONED' as RealitySessionOutcome) ?? 0;

    // ── Drop-off by phase ──
    const phaseOrder = [SessionPhase.PLANNING, SessionPhase.WAITING, SessionPhase.EXECUTION, SessionPhase.MANAGEMENT, SessionPhase.REVIEW];
    const dropOffCounts = new Map<string, number>();
    for (const phase of phaseOrder) {
      dropOffCounts.set(phase, 0);
    }

    for (const session of sessions) {
      // The current phase is where the session is now — sessions that never completed
      // reveal where they dropped off.
      const lastPhase = session.currentPhase;
      if (lastPhase && !session.completedAt) {
        dropOffCounts.set(lastPhase, (dropOffCounts.get(lastPhase) ?? 0) + 1);
      }
    }

    const sessionsNotCompleted = totalSessions - completedSessions;
    const dropOffByPhase: DropOffEntry[] = [...dropOffCounts.entries()]
      .filter(([_, count]) => count > 0)
      .map(([phase, count]) => ({
        phase,
        count,
        percentage: sessionsNotCompleted > 0 ? Math.round((count / sessionsNotCompleted) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      totalSessions,
      completedSessions,
      completionRate,
      abandonedSessions,
      dropOffByPhase,
      outcomeDistribution,
    };
  }
}
