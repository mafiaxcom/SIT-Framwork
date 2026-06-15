// ============================================================
// src/analytics/ProgressionCurveEngine.ts
//
// WR-2.0 Objective 3: Practitioner Progression Curves.
//
// Measures improvement over time across multiple dimensions:
//   - Adherence improvement over time
//   - Validator failure reduction over time
//   - Review quality improvement over time
//   - Waiting discipline improvement over time
//
// DESIGN RULES:
//   1. Read-only — never modifies sessions
//   2. Null-safe — handles sessions without data
//   3. Deterministic — same input always same output
//   4. No forecasting — historical comparison only
// ============================================================

import type { RealitySession } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

/** A single data point on a progression curve. */
export interface ProgressionSnapshot {
  /** Session index in chronological order (0-based). */
  sessionIndex: number;
  /** Session ID. */
  sessionId: string;
  /** The measured value at this point. */
  value: number;
}

/** A named progression curve across sessions. */
export interface ProgressionCurve {
  /** Name of the metric being tracked. */
  metric: string;
  /** Data points in chronological order. */
  snapshots: ProgressionSnapshot[];
  /** Value from the first half vs second half (improvement detection). */
  firstHalfAverage: number;
  secondHalfAverage: number;
  /** Trend direction inferred from the curve. */
  direction: 'improving' | 'declining' | 'stable';
  /** Magnitude of change between first and second half (percentage points). */
  changeMagnitude: number;
}

export interface ProgressionReport {
  totalSessions: number;
  /** Progression curve for process adherence scores. */
  adherenceCurve: ProgressionCurve;
  /** Progression curve for invalidation count reduction. */
  invalidationCurve: ProgressionCurve;
  /** Progression curve for review outcome quality. */
  reviewCurve: ProgressionCurve;
  /** Progression curve for waiting discipline. */
  waitingCurve: ProgressionCurve;
}

// ============================================================
// Helpers
// ============================================================

/** Compute first-half vs second-half averages for improvement detection. */
function computeHalves(values: number[]): {
  firstHalfAverage: number;
  secondHalfAverage: number;
  direction: 'improving' | 'declining' | 'stable';
  changeMagnitude: number;
} {
  if (values.length < 2) {
    return { firstHalfAverage: values[0] ?? 0, secondHalfAverage: values[0] ?? 0, direction: 'stable', changeMagnitude: 0 };
  }

  const mid = Math.ceil(values.length / 2);
  const firstHalf = values.slice(0, mid);
  const secondHalf = values.slice(mid);

  const avg = (arr: number[]) => arr.reduce((s, v) => s + v, 0) / arr.length;
  const fAvg = avg(firstHalf);
  const sAvg = avg(secondHalf);
  const diff = sAvg - fAvg;

  let direction: 'improving' | 'declining' | 'stable';
  if (Math.abs(diff) < 5) {
    direction = 'stable';
  } else if (diff > 0) {
    direction = 'improving';
  } else {
    direction = 'declining';
  }

  return {
    firstHalfAverage: Math.round(fAvg * 100) / 100,
    secondHalfAverage: Math.round(sAvg * 100) / 100,
    direction,
    changeMagnitude: Math.round(Math.abs(diff) * 100) / 100,
  };
}

/** Quality score for a review outcome. */
function reviewOutcomeScore(outcome: string | undefined): number {
  switch (outcome) {
    case 'SETUP_PLAYED_OUT_AS_PLANNED': return 100;
    case 'PROCESS_FOLLOWED_NO_TRADE': return 80;
    case 'EARLY_EXIT': return 50;
    case 'SETUP_DID_NOT_PLAY_OUT': return 40;
    case 'SESSION_ABANDONED': return 0;
    default: return 0;
  }
}

// ============================================================
// ProgressionCurveEngine Class
// ============================================================

export class ProgressionCurveEngine {
  /**
   * Compute progression curves from a set of sessions.
   *
   * @param sessions  Array of RealitySession instances
   * @returns ProgressionReport with improvement curves
   */
  computeReport(sessions: RealitySession[]): ProgressionReport {
    const totalSessions = sessions.length;

    // Sort chronologically by createdAt
    const sorted = [...sessions].sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
    );

    // ── Adherence curve ──
    const adherenceSnapshots: ProgressionSnapshot[] = sorted
      .map((s, i) => ({
        sessionIndex: i,
        sessionId: s.id,
        value: s.sessionReview?.processAdherenceScore ?? 0,
      }));

    const adherenceValues = adherenceSnapshots.map((s) => s.value);

    const adherenceCurve: ProgressionCurve = {
      metric: 'Process Adherence',
      snapshots: adherenceSnapshots,
      ...computeHalves(adherenceValues),
    };

    // ── Invalidation curve (lower = better) ──
    const invalidationSnapshots: ProgressionSnapshot[] = sorted.map((s, i) => {
      const count = s.phaseTransitions.filter(
        (t) =>
          t.reason.toLowerCase().includes('invalidat') ||
          t.reason.toLowerCase().includes('revert') ||
          t.reason.toLowerCase().includes('round-trip') ||
          t.reason.toLowerCase().includes('back to'),
      ).length;
      return { sessionIndex: i, sessionId: s.id, value: count };
    });

    const invalidationValues = invalidationSnapshots.map((s) => s.value);
    // For invalidation: lower in second half = improving
    const invRaw = computeHalves(invalidationValues);
    const invalidationCurve: ProgressionCurve = {
      metric: 'Invalidation Count',
      snapshots: invalidationSnapshots,
      ...invRaw,
      // Invert direction for invalidation (lower is better)
      direction:
        invRaw.direction === 'improving' ? 'declining' :
        invRaw.direction === 'declining' ? 'improving' :
        'stable',
    };

    // ── Review quality curve ──
    const reviewSnapshots: ProgressionSnapshot[] = sorted.map((s, i) => ({
      sessionIndex: i,
      sessionId: s.id,
      value: s.sessionReview ? reviewOutcomeScore(s.sessionReview.outcome) : 0,
    }));

    const reviewValues = reviewSnapshots.map((s) => s.value);

    const reviewCurve: ProgressionCurve = {
      metric: 'Review Quality',
      snapshots: reviewSnapshots,
      ...computeHalves(reviewValues),
    };

    // ── Waiting discipline curve ──
    const waitingSnapshots: ProgressionSnapshot[] = sorted.map((s, i) => {
      const hadWaiting = s.phaseTransitions.some((t) => t.toPhase === 'WAITING' as any);
      const hasPoiContact = s.poiContact !== null;
      // Score: 100 if waited for POI, 50 if in waiting but no POI, 0 if never waited
      const value = hadWaiting ? (hasPoiContact ? 100 : 50) : 0;
      return { sessionIndex: i, sessionId: s.id, value };
    });

    const waitingValues = waitingSnapshots.map((s) => s.value);

    const waitingCurve: ProgressionCurve = {
      metric: 'Waiting Discipline',
      snapshots: waitingSnapshots,
      ...computeHalves(waitingValues),
    };

    return {
      totalSessions,
      adherenceCurve,
      invalidationCurve,
      reviewCurve,
      waitingCurve,
    };
  }
}
