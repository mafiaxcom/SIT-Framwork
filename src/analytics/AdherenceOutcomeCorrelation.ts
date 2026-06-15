// ============================================================
// src/analytics/AdherenceOutcomeCorrelation.ts
//
// WR-1.2 Deliverable 6: Adherence-vs-Outcome Correlation.
//
// Reports on how process adherence scores correlate with
// session outcomes, phase completion behavior, and identifies
// which factors predict session outcomes.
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

export interface OutcomeScoreCorrelationEntry {
  outcome: RealitySessionOutcome;
  count: number;
  averageAdherenceScore: number;
  minScore: number;
  maxScore: number;
  medianScore: number;
}

export interface PhaseCompletionByOutcomeEntry {
  outcome: RealitySessionOutcome;
  count: number;
  /** Percentage of sessions with this outcome that completed planning. */
  planningCompletedPct: number;
  /** Percentage that completed waiting. */
  waitingCompletedPct: number;
  /** Percentage that completed execution. */
  executionCompletedPct: number;
  /** Percentage that completed management. */
  managementCompletedPct: number;
  /** Percentage that completed review. */
  reviewCompletedPct: number;
}

export interface ScoreRangeBucket {
  range: string;
  lower: number;
  upper: number;
  count: number;
  outcomes: Record<string, number>;
}

export interface AdherenceOutcomeReport {
  totalSessions: number;
  /** Map of phases → completion count for each outcome. */
  phaseCompletionByOutcome: PhaseCompletionByOutcomeEntry[];
  /** Adherence score statistics grouped by outcome. */
  outcomeScoreCorrelation: OutcomeScoreCorrelationEntry[];
  /** Sessions bucketed by score ranges, with outcome distribution per bucket. */
  scoreRangeBuckets: ScoreRangeBucket[];
}

// ============================================================
// Helpers
// ============================================================

function medianScore(scores: number[]): number {
  if (scores.length === 0) return 0;
  const sorted = [...scores].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? Math.round((sorted[mid - 1] + sorted[mid]) / 2)
    : sorted[mid];
}

const PHASE_ORDER: SessionPhase[] = [
  SessionPhase.PLANNING,
  SessionPhase.WAITING,
  SessionPhase.EXECUTION,
  SessionPhase.MANAGEMENT,
  SessionPhase.REVIEW,
];

function hasCompletedPhase(session: RealitySession, phase: SessionPhase): boolean {
  const idx = PHASE_ORDER.indexOf(phase);
  const currentIdx = PHASE_ORDER.indexOf(session.currentPhase);
  if (currentIdx > idx) return true;
  if (currentIdx === idx && session.completedAt) return true;
  if (idx < PHASE_ORDER.length - 1) {
    return session.phaseTransitions.some(
      (t) => t.fromPhase === phase && t.toPhase === PHASE_ORDER[idx + 1],
    );
  }
  if (phase === SessionPhase.REVIEW && session.completedAt) return true;
  return false;
}

// ============================================================
// AdherenceOutcomeCorrelation Class
// ============================================================

export class AdherenceOutcomeCorrelation {
  /**
   * Compute adherence-vs-outcome correlation from a set of sessions.
   *
   * @param sessions  Array of RealitySession instances
   * @returns AdherenceOutcomeReport with correlation data
   */
  computeReport(sessions: RealitySession[]): AdherenceOutcomeReport {
    const totalSessions = sessions.length;

    if (totalSessions === 0) {
      return {
        totalSessions: 0,
        phaseCompletionByOutcome: [],
        outcomeScoreCorrelation: [],
        scoreRangeBuckets: [],
      };
    }

    // ── Outcome → score correlation ──
    const outcomeScores = new Map<
      RealitySessionOutcome,
      number[]
    >();

    for (const session of sessions) {
      const outcome = session.sessionReview?.outcome;
      const score = session.sessionReview?.processAdherenceScore;
      if (outcome && typeof score === 'number') {
        const list = outcomeScores.get(outcome) ?? [];
        list.push(score);
        outcomeScores.set(outcome, list);
      }
    }

    const outcomeScoreCorrelation: OutcomeScoreCorrelationEntry[] = [...outcomeScores.entries()]
      .map(([outcome, scores]) => ({
        outcome,
        count: scores.length,
        averageAdherenceScore: Math.round(scores.reduce((s, v) => s + v, 0) / scores.length),
        minScore: Math.min(...scores),
        maxScore: Math.max(...scores),
        medianScore: medianScore(scores),
      }))
      .sort((a, b) => b.averageAdherenceScore - a.averageAdherenceScore);

    // ── Phase completion by outcome ──
    const outcomePhaseData = new Map<
      RealitySessionOutcome,
      { count: number; planning: number; waiting: number; execution: number; management: number; review: number }
    >();

    for (const session of sessions) {
      const outcome = session.sessionReview?.outcome;
      if (!outcome) continue;

      let entry = outcomePhaseData.get(outcome);
      if (!entry) {
        entry = { count: 0, planning: 0, waiting: 0, execution: 0, management: 0, review: 0 };
        outcomePhaseData.set(outcome, entry);
      }
      entry.count++;

      if (hasCompletedPhase(session, SessionPhase.PLANNING)) entry.planning++;
      if (hasCompletedPhase(session, SessionPhase.WAITING)) entry.waiting++;
      if (hasCompletedPhase(session, SessionPhase.EXECUTION)) entry.execution++;
      if (hasCompletedPhase(session, SessionPhase.MANAGEMENT)) entry.management++;
      if (hasCompletedPhase(session, SessionPhase.REVIEW)) entry.review++;
    }

    const phaseCompletionByOutcome: PhaseCompletionByOutcomeEntry[] = [...outcomePhaseData.entries()]
      .map(([outcome, data]) => ({
        outcome,
        count: data.count,
        planningCompletedPct: Math.round((data.planning / data.count) * 100),
        waitingCompletedPct: Math.round((data.waiting / data.count) * 100),
        executionCompletedPct: Math.round((data.execution / data.count) * 100),
        managementCompletedPct: Math.round((data.management / data.count) * 100),
        reviewCompletedPct: Math.round((data.review / data.count) * 100),
      }))
      .sort((a, b) => b.count - a.count);

    // ── Score range buckets ──
    const buckets: { lower: number; upper: number; label: string }[] = [
      { lower: 0, upper: 25, label: '0-25' },
      { lower: 26, upper: 50, label: '26-50' },
      { lower: 51, upper: 75, label: '51-75' },
      { lower: 76, upper: 100, label: '76-100' },
    ];

    const scoreRangeBuckets: ScoreRangeBucket[] = buckets.map((bucket) => {
      const bucketOutcomes: Record<string, number> = {};
      let count = 0;

      for (const session of sessions) {
        const score = session.sessionReview?.processAdherenceScore;
        if (typeof score !== 'number') continue;
        if (score >= bucket.lower && score <= bucket.upper) {
          count++;
          const outcome = session.sessionReview?.outcome;
          if (outcome) {
            bucketOutcomes[outcome] = (bucketOutcomes[outcome] ?? 0) + 1;
          }
        }
      }

      return {
        range: bucket.label,
        lower: bucket.lower,
        upper: bucket.upper,
        count,
        outcomes: bucketOutcomes,
      };
    }).filter((b) => b.count > 0);

    return {
      totalSessions,
      phaseCompletionByOutcome,
      outcomeScoreCorrelation,
      scoreRangeBuckets,
    };
  }
}
