// ============================================================
// src/analytics/WorkflowPathAnalytics.ts
//
// WR-2.0 Objective 2: Workflow Path Analytics.
//
// Analyzes phase transition paths taken by practitioners:
//   - Most common successful workflow paths
//   - Most common failure paths
//   - Most common invalidation paths
//   - Most common recovery paths
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles empty/missing data gracefully
//   3. Deterministic — same input always same output
// ============================================================

import type { RealitySession } from '../domain/reality-types';
import { SessionPhase } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

/** A single path segment between two phases. */
export interface PathSegment {
  fromPhase: string | null;
  toPhase: string;
  reason: string;
}

/** Frequency of a specific path across sessions. */
export interface PathFrequency {
  /** The path as an ordered list of phase names. */
  path: string[];
  /** Number of sessions that followed this path. */
  count: number;
  /** Percentage of total sessions. */
  percentage: number;
  /** Example session IDs that match this path. */
  exampleSessionIds: string[];
}

/** Analysis of recovery paths — paths that follow an invalidation. */
export interface RecoveryPathAnalysis {
  /** Most common recovery destinations after invalidation. */
  recoveryDestinations: { destination: string; count: number; percentage: number }[];
  /** Average number of transitions consumed during recovery. */
  averageRecoverySteps: number;
  /** Total number of invalidation events observed. */
  totalInvalidationEvents: number;
  /** Sessions that recovered successfully (reached EXECUTION or beyond). */
  sessionsRecovered: number;
  /** Recovery rate as percentage of invalidation events. */
  recoveryRate: number;
}

export interface WorkflowPathReport {
  totalSessions: number;
  /** Most common full paths (all phases visited). */
  commonPaths: PathFrequency[];
  /** Most common paths for completed sessions (status === COMPLETED). */
  commonSuccessPaths: PathFrequency[];
  /** Most common paths for sessions with invalidation events. */
  commonInvalidationPaths: PathFrequency[];
  /** Where practitioners most frequently stop. */
  abandonmentPoints: { phase: string; count: number; percentage: number }[];
  /** Which phases generate the most invalidations. */
  phaseInvalidationCounts: { phase: string; count: number }[];
  /** Recovery path analysis. */
  recoveryAnalysis: RecoveryPathAnalysis;
  /** Total count of unique paths observed. */
  uniquePathCount: number;
}

// ============================================================
// Constants
// ============================================================

const PHASES = [
  SessionPhase.PLANNING,
  SessionPhase.WAITING,
  SessionPhase.EXECUTION,
  SessionPhase.MANAGEMENT,
  SessionPhase.REVIEW,
];

// ============================================================
// WorkflowPathAnalytics Class
// ============================================================

export class WorkflowPathAnalytics {
  /**
   * Compute workflow path analytics from a set of sessions.
   *
   * @param sessions  Array of RealitySession instances
   * @returns WorkflowPathReport with path frequency and recovery data
   */
  computeReport(sessions: RealitySession[]): WorkflowPathReport {
    const totalSessions = sessions.length;

    if (totalSessions === 0) {
      return {
        totalSessions: 0,
        commonPaths: [],
        commonSuccessPaths: [],
        commonInvalidationPaths: [],
        abandonmentPoints: [],
        phaseInvalidationCounts: [],
        recoveryAnalysis: {
          recoveryDestinations: [],
          averageRecoverySteps: 0,
          totalInvalidationEvents: 0,
          sessionsRecovered: 0,
          recoveryRate: 0,
        },
        uniquePathCount: 0,
      };
    }

    // ── Extract paths ──
    const pathMap = new Map<string, { count: number; exampleIds: string[] }>();
    const successPathMap = new Map<string, { count: number; exampleIds: string[] }>();
    const invalidationPathMap = new Map<string, { count: number; exampleIds: string[] }>();

    const stopCounts = new Map<string, number>();
    const phaseInvalidationCounts = new Map<string, number>();
    let totalInvalidationEvents = 0;
    let totalRecoverySteps = 0;
    let recoveryEvents = 0;
    let sessionsRecovered = 0;

    for (const session of sessions) {
      // Build ordered path from transitions + current phase
      const visitedPhases: string[] = [];
      for (const t of session.phaseTransitions) {
        if (visitedPhases.length === 0 && t.fromPhase !== null) {
          visitedPhases.push(t.fromPhase);
        }
        visitedPhases.push(t.toPhase);
      }
      // Include current phase if not already the last
      if (visitedPhases.length === 0 || visitedPhases[visitedPhases.length - 1] !== session.currentPhase) {
        visitedPhases.push(session.currentPhase);
      }

      const pathKey = visitedPhases.join('→');
      const entry = pathMap.get(pathKey) ?? { count: 0, exampleIds: [] };
      entry.count++;
      if (entry.exampleIds.length < 3) entry.exampleIds.push(session.id);
      pathMap.set(pathKey, entry);

      // ── Success paths (completed sessions) ──
      if (session.completedAt !== null) {
        const sEntry = successPathMap.get(pathKey) ?? { count: 0, exampleIds: [] };
        sEntry.count++;
        if (sEntry.exampleIds.length < 3) sEntry.exampleIds.push(session.id);
        successPathMap.set(pathKey, sEntry);
      }

      // ── Invalidation paths ──
      const hasInvalidation = session.phaseTransitions.some(
        (t) =>
          t.reason.toLowerCase().includes('invalidat') ||
          t.reason.toLowerCase().includes('revert') ||
          t.reason.toLowerCase().includes('round-trip') ||
          t.reason.toLowerCase().includes('back to'),
      );
      if (hasInvalidation) {
        const iEntry = invalidationPathMap.get(pathKey) ?? { count: 0, exampleIds: [] };
        iEntry.count++;
        if (iEntry.exampleIds.length < 3) iEntry.exampleIds.push(session.id);
        invalidationPathMap.set(pathKey, iEntry);
      }

      // ── Abandonment points ──
      // Where did the session stop? (currentPhase if not completed)
      if (session.completedAt === null) {
        stopCounts.set(session.currentPhase, (stopCounts.get(session.currentPhase) ?? 0) + 1);
      }

      // ── Phase invalidation counts + recovery ──
      for (const t of session.phaseTransitions) {
        const isInvalidation =
          t.reason.toLowerCase().includes('invalidat') ||
          t.reason.toLowerCase().includes('revert') ||
          t.reason.toLowerCase().includes('round-trip') ||
          t.reason.toLowerCase().includes('back to');

        if (isInvalidation) {
          const fromPhase = t.fromPhase ?? 'UNKNOWN';
          phaseInvalidationCounts.set(fromPhase, (phaseInvalidationCounts.get(fromPhase) ?? 0) + 1);
          totalInvalidationEvents++;

          // Recovery: check if after this invalidation the session eventually progressed forward
          const idx = session.phaseTransitions.indexOf(t);
          const remainingTransitions = session.phaseTransitions.slice(idx + 1);
          if (remainingTransitions.length > 0) {
            totalRecoverySteps += remainingTransitions.length;
            recoveryEvents++;
            // Check if they reached EXECUTION or beyond
            const reachedForward = remainingTransitions.some(
              (rt) =>
                rt.toPhase === SessionPhase.EXECUTION ||
                rt.toPhase === SessionPhase.MANAGEMENT ||
                rt.toPhase === SessionPhase.REVIEW,
            );
            if (reachedForward) {
              sessionsRecovered++;
            }
          }
        }
      }

      // Count phases where invalidations originate
    }

    // ── Build report ──
    const toFrequency = (
      map: Map<string, { count: number; exampleIds: string[] }>,
    ): PathFrequency[] => {
      return [...map.entries()]
        .map(([path, data]) => ({
          path: path.split('→'),
          count: data.count,
          percentage: Math.round((data.count / totalSessions) * 100),
          exampleSessionIds: data.exampleIds,
        }))
        .sort((a, b) => b.count - a.count);
    };

    const commonPaths = toFrequency(pathMap);
    const commonSuccessPaths = toFrequency(successPathMap);
    const commonInvalidationPaths = toFrequency(invalidationPathMap);

    // Abandonment points
    const abandonmentPoints = [...stopCounts.entries()]
      .map(([phase, count]) => ({
        phase,
        count,
        percentage: Math.round((count / totalSessions) * 100),
      }))
      .sort((a, b) => b.count - a.count);

    // Phase invalidation counts
    const phaseInvalidations = [...phaseInvalidationCounts.entries()]
      .map(([phase, count]) => ({ phase, count }))
      .sort((a, b) => b.count - a.count);

    // Recovery destinations
    const recoveryDestMap = new Map<string, number>();
    for (const session of sessions) {
      for (const t of session.phaseTransitions) {
        const isInvalidation =
          t.reason.toLowerCase().includes('invalidat') ||
          t.reason.toLowerCase().includes('revert') ||
          t.reason.toLowerCase().includes('round-trip') ||
          t.reason.toLowerCase().includes('back to');
        if (isInvalidation) {
          const idx = session.phaseTransitions.indexOf(t);
          const next = session.phaseTransitions[idx + 1];
          if (next) {
            recoveryDestMap.set(next.toPhase, (recoveryDestMap.get(next.toPhase) ?? 0) + 1);
          }
        }
      }
    }

    const totalRecoveryEvents = [...recoveryDestMap.values()].reduce((s, c) => s + c, 0);
    const recoveryDestinations = [...recoveryDestMap.entries()]
      .map(([destination, count]) => ({
        destination,
        count,
        percentage: totalRecoveryEvents > 0 ? Math.round((count / totalRecoveryEvents) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    return {
      totalSessions,
      commonPaths,
      commonSuccessPaths,
      commonInvalidationPaths,
      abandonmentPoints,
      phaseInvalidationCounts: phaseInvalidations,
      recoveryAnalysis: {
        recoveryDestinations,
        averageRecoverySteps: recoveryEvents > 0 ? Math.round(totalRecoverySteps / recoveryEvents) : 0,
        totalInvalidationEvents,
        sessionsRecovered,
        recoveryRate: totalInvalidationEvents > 0
          ? Math.round((sessionsRecovered / totalInvalidationEvents) * 100)
          : 0,
      },
      uniquePathCount: pathMap.size,
    };
  }
}
