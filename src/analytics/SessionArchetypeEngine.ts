// ============================================================
// src/analytics/SessionArchetypeEngine.ts
//
// WR-2.0 Objective 1: Session Archetype Engine.
//
// Classifies practitioner behavior patterns from completed
// sessions using evidence-based classification only.
// No subjective scoring, no recommendations.
// Multiple archetypes may apply simultaneously.
// ============================================================

import type { RealitySession } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

/** Known practitioner archetype identifiers. */
export type ArchetypeId =
  | 'DISCIPLINED_WAITER'
  | 'PREMATURE_EXECUTOR'
  | 'STRONG_PLANNER'
  | 'WEAK_MANAGER'
  | 'HIGH_ADHERENCE_PRACTITIONER'
  | 'REVIEW_AVOIDANT_PRACTITIONER'
  | 'VALIDATION_HEAVY_PRACTITIONER'
  | 'CONSISTENT_EXECUTOR';

/** Human-readable label for an archetype. */
export const ARCHETYPE_LABELS: Record<ArchetypeId, string> = {
  DISCIPLINED_WAITER: 'Disciplined Waiter',
  PREMATURE_EXECUTOR: 'Premature Executor',
  STRONG_PLANNER: 'Strong Planner',
  WEAK_MANAGER: 'Weak Manager',
  HIGH_ADHERENCE_PRACTITIONER: 'High Adherence Practitioner',
  REVIEW_AVOIDANT_PRACTITIONER: 'Review-Avoidant Practitioner',
  VALIDATION_HEAVY_PRACTITIONER: 'Validation-Heavy Practitioner',
  CONSISTENT_EXECUTOR: 'Consistent Executor',
};

/** Evidence supporting a single archetype classification. */
export interface ArchetypeEvidence {
  /** The archetype this evidence supports. */
  archetypeId: ArchetypeId;
  /** Specific fact from session data that supports the classification. */
  fact: string;
  /** Session ID this evidence came from. */
  sessionId: string;
}

/** Archetype classification for a single session. */
export interface SessionArchetype {
  /** The archetype identifier. */
  archetypeId: ArchetypeId;
  /** Human-readable label. */
  label: string;
  /** Whether this archetype applies to the session. */
  applies: boolean;
  /** Evidence supporting the classification (empty if not applicable). */
  evidence: ArchetypeEvidence[];
}

/** Aggregate report across all sessions. */
export interface ArchetypeReport {
  /** Total number of sessions analyzed. */
  totalSessions: number;
  /** Per-session archetype classifications. */
  sessionArchetypes: SessionArchetype[];
  /** Aggregate counts — how many sessions match each archetype. */
  archetypeCounts: { archetypeId: ArchetypeId; label: string; count: number; percentage: number }[];
  /** All evidence records across all sessions. */
  evidence: ArchetypeEvidence[];
}

// ============================================================
// SessionArchetypeEngine Class
// ============================================================

export class SessionArchetypeEngine {
  /**
   * Compute archetype classifications for all sessions.
   *
   * @param sessions  Array of RealitySession instances
   * @returns ArchetypeReport with per-session and aggregate data
   */
  computeReport(sessions: RealitySession[]): ArchetypeReport {
    const totalSessions = sessions.length;

    if (totalSessions === 0) {
      return {
        totalSessions: 0,
        sessionArchetypes: [],
        archetypeCounts: [],
        evidence: [],
      };
    }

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

    const allEvidence: ArchetypeEvidence[] = [];
    const sessionArchetypes: SessionArchetype[] = [];
    const countMap = new Map<ArchetypeId, number>();

    for (const session of sessions) {
      for (const archetypeId of allArchetypeIds) {
        const result = this.classifySession(session, archetypeId, sessions);
        sessionArchetypes.push(result);
        if (result.applies) {
          allEvidence.push(...result.evidence);
          countMap.set(archetypeId, (countMap.get(archetypeId) ?? 0) + 1);
        }
      }
    }

    const archetypeCounts = allArchetypeIds.map((archetypeId) => {
      const count = countMap.get(archetypeId) ?? 0;
      return {
        archetypeId,
        label: ARCHETYPE_LABELS[archetypeId],
        count,
        percentage: totalSessions > 0 ? Math.round((count / totalSessions) * 100) : 0,
      };
    });

    return {
      totalSessions,
      sessionArchetypes,
      archetypeCounts,
      evidence: allEvidence,
    };
  }

  /**
   * Classify a single session against a specific archetype.
   */
  private classifySession(
    session: RealitySession,
    archetypeId: ArchetypeId,
    allSessions: RealitySession[],
  ): SessionArchetype {
    const sid = session.id;

    switch (archetypeId) {
      case 'DISCIPLINED_WAITER': {
        const hasWaitingState = session.waitingState !== null;
        const hasPoiContact = session.poiContact !== null;
        const applies = hasWaitingState && hasPoiContact;
        const evidence: ArchetypeEvidence[] = applies
          ? [
              { archetypeId, fact: 'Session has a waiting state with observations', sessionId: sid },
              { archetypeId, fact: `Session reached POI contact at ${session.poiContact!.contactPrice}`, sessionId: sid },
            ]
          : [];
        return { archetypeId, label: ARCHETYPE_LABELS[archetypeId], applies, evidence };
      }

      case 'PREMATURE_EXECUTOR': {
        const leftWaiting = session.phaseTransitions.some(
          (t) => t.toPhase === 'WAITING' as any,
        );
        const hasPoiContact = session.poiContact !== null;
        // Left waiting but never got POI contact
        const applies = leftWaiting && !hasPoiContact;
        const evidence: ArchetypeEvidence[] = applies
          ? [
              { archetypeId, fact: 'Session transitioned into WAITING phase', sessionId: sid },
              { archetypeId, fact: 'Session left WAITING phase without recording POI contact', sessionId: sid },
            ]
          : [];
        return { archetypeId, label: ARCHETYPE_LABELS[archetypeId], applies, evidence };
      }

      case 'STRONG_PLANNER': {
        const td = session.topDownAnalysis;
        const allComponentsPresent =
          td?.instrumentSelection != null &&
          td?.monthlyAnalysis != null &&
          td?.weeklyAnalysis != null &&
          td?.dailyAnalysis != null &&
          td?.keyPointOfInterest != null;
        const applies = allComponentsPresent;
        const evidence: ArchetypeEvidence[] = applies
          ? [
              { archetypeId, fact: 'Instrument selection completed', sessionId: sid },
              { archetypeId, fact: 'Monthly analysis completed', sessionId: sid },
              { archetypeId, fact: 'Weekly analysis completed', sessionId: sid },
              { archetypeId, fact: 'Daily analysis completed', sessionId: sid },
              { archetypeId, fact: 'KPOI identification completed', sessionId: sid },
            ]
          : [];
        return { archetypeId, label: ARCHETYPE_LABELS[archetypeId], applies, evidence };
      }

      case 'WEAK_MANAGER': {
        const reachedManagement = session.currentPhase === 'MANAGEMENT' as any ||
          session.currentPhase === 'REVIEW' as any ||
          session.phaseTransitions.some((t) => t.toPhase === 'MANAGEMENT' as any);
        const hasTradeManagement = session.tradeManagement !== null;
        const applies = reachedManagement && !hasTradeManagement;
        const evidence: ArchetypeEvidence[] = applies
          ? [
              { archetypeId, fact: 'Session reached MANAGEMENT phase', sessionId: sid },
              { archetypeId, fact: 'No trade management decision recorded', sessionId: sid },
            ]
          : [];
        return { archetypeId, label: ARCHETYPE_LABELS[archetypeId], applies, evidence };
      }

      case 'HIGH_ADHERENCE_PRACTITIONER': {
        const score = session.sessionReview?.processAdherenceScore;
        const applies = score != null && score >= 80;
        const evidence: ArchetypeEvidence[] = applies
          ? [
              { archetypeId, fact: `Process adherence score of ${score} (≥80 threshold)`, sessionId: sid },
            ]
          : [];
        return { archetypeId, label: ARCHETYPE_LABELS[archetypeId], applies, evidence };
      }

      case 'REVIEW_AVOIDANT_PRACTITIONER': {
        const isCompleted = session.completedAt !== null;
        const hasReview = session.sessionReview !== null;
        const applies = isCompleted && !hasReview;
        const evidence: ArchetypeEvidence[] = applies
          ? [
              { archetypeId, fact: 'Session is marked as completed', sessionId: sid },
              { archetypeId, fact: 'No session review recorded despite completion', sessionId: sid },
            ]
          : [];
        return { archetypeId, label: ARCHETYPE_LABELS[archetypeId], applies, evidence };
      }

      case 'VALIDATION_HEAVY_PRACTITIONER': {
        const invalidationCount = session.phaseTransitions.filter(
          (t) =>
            t.reason.toLowerCase().includes('invalidat') ||
            t.reason.toLowerCase().includes('revert') ||
            t.reason.toLowerCase().includes('round-trip') ||
            t.reason.toLowerCase().includes('back to'),
        ).length;
        const applies = invalidationCount >= 2;
        const evidence: ArchetypeEvidence[] = applies
          ? [
              { archetypeId, fact: `${invalidationCount} invalidation/reversion transitions detected`, sessionId: sid },
            ]
          : [];
        return { archetypeId, label: ARCHETYPE_LABELS[archetypeId], applies, evidence };
      }

      case 'CONSISTENT_EXECUTOR': {
        const hasEntry = session.entrySequence !== null;
        const applies = hasEntry;
        const evidence: ArchetypeEvidence[] = applies
          ? [
              { archetypeId, fact: 'Session has an entry sequence', sessionId: sid },
            ]
          : [];
        return { archetypeId, label: ARCHETYPE_LABELS[archetypeId], applies, evidence };
      }

      default:
        return { archetypeId, label: ARCHETYPE_LABELS[archetypeId], applies: false, evidence: [] };
    }
  }
}
