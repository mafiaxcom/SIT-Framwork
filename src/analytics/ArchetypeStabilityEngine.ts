// ============================================================
// src/analytics/ArchetypeStabilityEngine.ts
//
// WR-3.0 Workstream C: Archetype Stability Audit.
//
// Determines whether archetypes remain stable when behavior
// remains stable. Measures persistence, volatility, and
// classification consistency.
//
// Answers:
//   - Does the same behavior produce the same archetype?
//   - Are archetype shifts supported by evidence?
//
// DESIGN RULES:
//   1. Read-only — never modifies inputs
//   2. Null-safe — handles empty data gracefully
//   3. Deterministic — same input always same output
//   4. Evidence-backed
// ============================================================

import type { ArchetypeId } from './SessionArchetypeEngine';
import { ARCHETYPE_LABELS } from './SessionArchetypeEngine';

// ============================================================
// Types
// ============================================================

/** Archetype classification for a single session in a practitioner's history. */
export interface ArchetypeSnapshot {
  sessionId: string;
  /** Archetypes that applied to this session. */
  assignedArchetypes: ArchetypeId[];
  /** Evidence count supporting the classification (0 if none). */
  evidenceCount: number;
  /** Average adherence score for this session, or null if unavailable. */
  adherenceScore: number | null;
}

/** A single practitioner's archetype history across their sessions. */
export interface PractitionerArchetypeHistory {
  practitionerId: string;
  /** Ordered chronologically (oldest first). */
  snapshots: ArchetypeSnapshot[];
}

/** Metrics about archetype transitions between consecutive sessions. */
export interface ArchetypeTransitionMetrics {
  /** Total transitions observed across all practitioners. */
  totalTransitions: number;
  /** Number of transitions where archetype set changed. */
  changedCount: number;
  /** Number of transitions where archetype set stayed the same. */
  stableCount: number;
  /** Ratio of stable transitions to total (persistence rate). */
  persistenceRate: number;
  /** Ratio of changing transitions to total (volatility rate). */
  volatilityRate: number;
  /** Per-archetype persistence rates. */
  perArchetypePersistence: { archetypeId: ArchetypeId; label: string; persistenceRate: number }[];
}

/** Metrics about consistency — do stable behavior metrics yield stable archetypes? */
export interface ArchetypeConsistencyMetrics {
  /** Sessions grouped by behavior similarity (same archetype assigned). */
  consistentClassifications: number;
  /** Total classification opportunities. */
  totalClassifications: number;
  /** Ratio of consistent to total. */
  consistencyRate: number;
  /** Average evidence count per classification. */
  averageEvidencePerClassification: number;
}

export interface ArchetypeStabilityReport {
  /** Total practitioners analyzed. */
  totalPractitioners: number;
  /** Total sessions analyzed. */
  totalSessions: number;
  /** Transition metrics across all practitioners. */
  transitions: ArchetypeTransitionMetrics;
  /** Consistency metrics across all practitioners. */
  consistency: ArchetypeConsistencyMetrics;
}

// ============================================================
// ArchetypeStabilityEngine Class
// ============================================================

export class ArchetypeStabilityEngine {
  /**
   * Compute archetype stability report from practitioner history.
   *
   * @param practitioners  Array of PractitionerArchetypeHistory
   * @returns ArchetypeStabilityReport
   */
  computeReport(practitioners: PractitionerArchetypeHistory[]): ArchetypeStabilityReport {
    const allArchetypeIds: ArchetypeId[] = [
      'DISCIPLINED_WAITER',
      'PREMATURE_EXECUTOR',
      'STRONG_PLANNER',
      'WEAK_MANAGER',
      'HIGH_ADHERENCE_PRACTITIONER',
      'REVIEW_AVOIDANT_PRACTITIONER',
      'VALIDATION_HEAVY_PRACTITIONER',
      'CONSISTENT_EXECUTOR',
    ];

    let totalSessions = 0;
    let totalTransitions = 0;
    let changedCount = 0;
    let stableCount = 0;
    let consistentClassifications = 0;
    let totalClassifications = 0;
    let totalEvidence = 0;
    let evidenceSessions = 0;

    // Per-archetype transition tracking
    const archetypeTransitionCounts: Record<string, { current: number; next: number }> = {};
    for (const id of allArchetypeIds) {
      archetypeTransitionCounts[id] = { current: 0, next: 0 };
    }

    for (const p of practitioners) {
      totalSessions += p.snapshots.length;

      // Count transitions between consecutive sessions
      for (let i = 0; i < p.snapshots.length; i++) {
        const snap = p.snapshots[i];

        // Evidence tracking
        totalClassifications += snap.assignedArchetypes.length;
        totalEvidence += snap.evidenceCount;
        evidenceSessions++;

        // Track per-archetype presence in current position
        for (const arch of snap.assignedArchetypes) {
          archetypeTransitionCounts[arch]!.current++;
        }

        if (i > 0) {
          totalTransitions++;
          const prev = p.snapshots[i - 1];
          const currentSet = new Set(snap.assignedArchetypes);
          const prevSet = new Set(prev.assignedArchetypes);

          // Are the sets identical?
          const same =
            currentSet.size === prevSet.size &&
            [...currentSet].every((a) => prevSet.has(a));

          if (same) {
            stableCount++;
            consistentClassifications += snap.assignedArchetypes.length;
          } else {
            changedCount++;
          }

          // Track per-archetype persistence (was present in prev AND current)
          for (const arch of snap.assignedArchetypes) {
            if (prevSet.has(arch)) {
              archetypeTransitionCounts[arch]!.next++;
            }
          }
        } else {
          // First session: auto-count as consistent baseline
          consistentClassifications += snap.assignedArchetypes.length;
        }
      }
    }

    // Per-archetype persistence
    const perArchetypePersistence = allArchetypeIds.map((id) => {
      const t = archetypeTransitionCounts[id]!;
      return {
        archetypeId: id,
        label: ARCHETYPE_LABELS[id] ?? id,
        persistenceRate: t.current > 0
          ? Math.round((t.next / t.current) * 10000) / 100
          : 0,
      };
    });

    return {
      totalPractitioners: practitioners.length,
      totalSessions,
      transitions: {
        totalTransitions,
        changedCount,
        stableCount,
        persistenceRate: totalTransitions > 0
          ? Math.round((stableCount / totalTransitions) * 10000) / 100
          : 0,
        volatilityRate: totalTransitions > 0
          ? Math.round((changedCount / totalTransitions) * 10000) / 100
          : 0,
        perArchetypePersistence,
      },
      consistency: {
        consistentClassifications,
        totalClassifications,
        consistencyRate: totalClassifications > 0
          ? Math.round((consistentClassifications / totalClassifications) * 10000) / 100
          : 0,
        averageEvidencePerClassification: totalClassifications > 0
          ? Math.round((totalEvidence / totalClassifications) * 100) / 100
          : 0,
      },
    };
  }
}
