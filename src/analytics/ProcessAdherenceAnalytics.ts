// ============================================================
// src/analytics/ProcessAdherenceAnalytics.ts
//
// WR-1.2 Deliverable 2: Process Adherence Analytics.
//
// Measures stage-by-stage compliance rates — what percentage
// of sessions that reach each phase actually complete it,
// and component-level completion across the 14 components.
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles missing data gracefully
//   3. Deterministic — same input always same output
// ============================================================

import type { RealitySession } from '../domain/reality-types';
import { SessionPhase, RealityComponentId } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

export interface PhaseAdherenceEntry {
  phase: string;
  /** Number of sessions that ever entered this phase. */
  sessionsReached: number;
  /** Number of sessions that completed this phase (progressed to next). */
  sessionsCompleted: number;
  /** Percentage of sessions that completed the phase once reached. */
  adherenceRate: number;
}

export interface ComponentAdherenceEntry {
  component: string;
  phase: string;
  /** Number of sessions where this component has non-null data. */
  sessionsCompleted: number;
  /** Number of sessions that reached the parent phase. */
  sessionsReached: number;
  /** Percentage of sessions that completed this component within the phase. */
  adherenceRate: number;
}

export interface ProcessAdherenceReport {
  totalSessions: number;
  phaseAdherence: PhaseAdherenceEntry[];
  componentAdherence: ComponentAdherenceEntry[];
  /** Average adherence rate across all phases. */
  overallAdherenceRate: number;
}

// ============================================================
// Helpers
// ============================================================

/** Map from component ID → field accessor on RealitySession. */
const COMPONENT_FIELDS: Record<string, (s: RealitySession) => unknown> = {
  [RealityComponentId.INSTRUMENT_SELECTION]: (s) => s.topDownAnalysis?.instrumentSelection ?? null,
  [RealityComponentId.MONTHLY_ANALYSIS]: (s) => s.topDownAnalysis?.monthlyAnalysis ?? null,
  [RealityComponentId.WEEKLY_ANALYSIS]: (s) => s.topDownAnalysis?.weeklyAnalysis ?? null,
  [RealityComponentId.DAILY_ANALYSIS]: (s) => s.topDownAnalysis?.dailyAnalysis ?? null,
  [RealityComponentId.KPOI_IDENTIFICATION]: (s) => s.topDownAnalysis?.keyPointOfInterest ?? null,
  [RealityComponentId.WAITING_STATE]: (s) => s.waitingState ?? null,
  [RealityComponentId.POI_CONTACT]: (s) => s.poiContact ?? null,
  [RealityComponentId.EXECUTION_OPPOSING_MOVE]: (s) => s.executionOpposingMove ?? null,
  [RealityComponentId.DROP_TO_EXECUTION_TIMEFRAME]: (s) => s.executionTimeframe ?? null,
  [RealityComponentId.DERIVED_FLOORS_CEILINGS]: (s) => s.derivedFloorsCeilings ?? null,
  [RealityComponentId.ENTRY_SEQUENCE]: (s) => s.entrySequence ?? null,
  [RealityComponentId.TRADE_MANAGEMENT_DECISION]: (s) => s.tradeManagement ?? null,
  [RealityComponentId.EXIT_RECORD]: (s) => s.exitRecord ?? null,
  [RealityComponentId.SESSION_REVIEW]: (s) => s.sessionReview ?? null,
};

/** Which phase each component belongs to. */
const COMPONENT_PHASE: Record<string, string> = {
  [RealityComponentId.INSTRUMENT_SELECTION]: SessionPhase.PLANNING,
  [RealityComponentId.MONTHLY_ANALYSIS]: SessionPhase.PLANNING,
  [RealityComponentId.WEEKLY_ANALYSIS]: SessionPhase.PLANNING,
  [RealityComponentId.DAILY_ANALYSIS]: SessionPhase.PLANNING,
  [RealityComponentId.KPOI_IDENTIFICATION]: SessionPhase.PLANNING,
  [RealityComponentId.WAITING_STATE]: SessionPhase.WAITING,
  [RealityComponentId.POI_CONTACT]: SessionPhase.EXECUTION,
  [RealityComponentId.EXECUTION_OPPOSING_MOVE]: SessionPhase.EXECUTION,
  [RealityComponentId.DROP_TO_EXECUTION_TIMEFRAME]: SessionPhase.EXECUTION,
  [RealityComponentId.DERIVED_FLOORS_CEILINGS]: SessionPhase.EXECUTION,
  [RealityComponentId.ENTRY_SEQUENCE]: SessionPhase.EXECUTION,
  [RealityComponentId.TRADE_MANAGEMENT_DECISION]: SessionPhase.MANAGEMENT,
  [RealityComponentId.EXIT_RECORD]: SessionPhase.MANAGEMENT,
  [RealityComponentId.SESSION_REVIEW]: SessionPhase.REVIEW,
};

/** Ordered phases for funnel analysis. */
const PHASE_ORDER: SessionPhase[] = [
  SessionPhase.PLANNING,
  SessionPhase.WAITING,
  SessionPhase.EXECUTION,
  SessionPhase.MANAGEMENT,
  SessionPhase.REVIEW,
];

/** Indicator that a session passed through a given phase. */
function hasReachedPhase(session: RealitySession, phase: SessionPhase): boolean {
  const idx = PHASE_ORDER.indexOf(phase);
  const currentIdx = PHASE_ORDER.indexOf(session.currentPhase);
  // Session is currently at this phase or later
  if (currentIdx >= idx) return true;
  // Session has a phase transition into this phase
  return session.phaseTransitions.some((t) => t.toPhase === phase);
}

/** Indicator that a session completed a phase (moved past it). */
function hasCompletedPhase(session: RealitySession, phase: SessionPhase): boolean {
  const idx = PHASE_ORDER.indexOf(phase);
  const currentIdx = PHASE_ORDER.indexOf(session.currentPhase);
  // Passed through this phase
  if (currentIdx > idx) return true;
  // Still in this phase but session is completed overall
  if (currentIdx === idx && session.completedAt) return true;
  // Phase transition from this phase to the next
  if (idx < PHASE_ORDER.length - 1) {
    return session.phaseTransitions.some((t) => t.fromPhase === phase && t.toPhase === PHASE_ORDER[idx + 1]);
  }
  // REVIEW phase is completed if session is completed
  if (phase === SessionPhase.REVIEW && session.completedAt) return true;
  return false;
}

// ============================================================
// ProcessAdherenceAnalytics Class
// ============================================================

export class ProcessAdherenceAnalytics {
  /**
   * Compute process adherence metrics from a set of sessions.
   *
   * @param sessions  Array of RealitySession instances
   * @returns ProcessAdherenceReport with phase and component adherence rates
   */
  computeReport(sessions: RealitySession[]): ProcessAdherenceReport {
    const totalSessions = sessions.length;

    if (totalSessions === 0) {
      return {
        totalSessions: 0,
        phaseAdherence: [],
        componentAdherence: [],
        overallAdherenceRate: 0,
      };
    }

    // ── Phase adherence ──
    const phaseAdherence: PhaseAdherenceEntry[] = PHASE_ORDER.map((phase) => {
      const sessionsReached = sessions.filter((s) => hasReachedPhase(s, phase)).length;
      const sessionsCompleted = sessions.filter((s) => hasCompletedPhase(s, phase)).length;
      const adherenceRate =
        sessionsReached > 0 ? Math.round((sessionsCompleted / sessionsReached) * 100) : 0;
      return { phase, sessionsReached, sessionsCompleted, adherenceRate };
    });

    // ── Component adherence ──
    const componentAdherence: ComponentAdherenceEntry[] = (Object.keys(COMPONENT_FIELDS) as RealityComponentId[]).map((compId) => {
      const phase = COMPONENT_PHASE[compId];
      const sessionsReached = sessions.filter((s) => hasReachedPhase(s, phase as SessionPhase)).length;
      const getter = COMPONENT_FIELDS[compId];
      const sessionsCompleted = sessions.filter((s) => getter(s) !== null && getter(s) !== undefined).length;
      const adherenceRate =
        sessionsReached > 0 ? Math.round((sessionsCompleted / sessionsReached) * 100) : 0;
      return { component: compId, phase, sessionsCompleted, sessionsReached, adherenceRate };
    });

    // ── Overall adherence rate ──
    const totalRate = phaseAdherence.reduce((sum, p) => sum + p.adherenceRate, 0);
    const overallAdherenceRate =
      phaseAdherence.length > 0 ? Math.round(totalRate / phaseAdherence.length) : 0;

    return {
      totalSessions,
      phaseAdherence,
      componentAdherence,
      overallAdherenceRate,
    };
  }
}
