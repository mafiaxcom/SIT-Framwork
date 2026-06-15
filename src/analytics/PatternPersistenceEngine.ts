// ============================================================
// src/analytics/PatternPersistenceEngine.ts
//
// WR-5.0 Workstream C: Pattern Persistence Engine.
//
// Measures which patterns persist across weeks, months, and
// quarters. Produces persistence and volatility scores for
// recurring patterns from practitioner session data.
//
// DESIGN RULES:
//   1. Read-only — never modifies inputs
//   2. Null-safe — handles empty data gracefully
//   3. Deterministic — same input always same output
//   4. Evidence-backed
// ============================================================

import type { RealitySession } from '../domain/reality-types';

// ============================================================
// Types
// ============================================================

export type TimeWindow = 'week' | 'month' | 'quarter';

export interface PersistenceMetric {
  /** Time window the metric covers. */
  window: TimeWindow;
  /** Number of time buckets with pattern present. */
  activeBuckets: number;
  /** Total number of time buckets. */
  totalBuckets: number;
  /** Persistence score: fraction of buckets where pattern appears (0-1). */
  persistenceScore: number;
  /** Volatility score: how much the pattern frequency varies (0-1). */
  volatilityScore: number;
}

export interface RecurringPattern {
  id: string;
  /** Human-readable pattern label. */
  label: string;
  /** Category of pattern. */
  category: 'adherence' | 'validator_failure' | 'stage_completion' | 'archetype';
  /** Count of total occurrences. */
  totalOccurrences: number;
  /** Persistence metrics across all time windows. */
  persistence: PersistenceMetric[];
}

export interface PatternPersistenceReport {
  patterns: RecurringPattern[];
  /** Overall most persistent pattern ID. */
  mostPersistentPatternId: string | null;
  /** Overall most volatile pattern ID. */
  mostVolatilePatternId: string | null;
  /** ISO timestamp of generation. */
  generatedAt: string;
}

// ============================================================
// PatternPersistenceEngine
// ============================================================

export class PatternPersistenceEngine {
  /**
   * Analyze pattern persistence from practitioner sessions.
   *
   * @param sessions  All sessions with timestamps
   * @returns PatternPersistenceReport
   */
  computeReport(sessions: RealitySession[]): PatternPersistenceReport {
    const patterns: RecurringPattern[] = [];

    if (sessions.length === 0) {
      return {
        patterns,
        mostPersistentPatternId: null,
        mostVolatilePatternId: null,
        generatedAt: new Date().toISOString(),
      };
    }

    // Define candidate patterns
    patterns.push(this.buildAdherencePattern(sessions));
    patterns.push(this.buildStageCompletionPattern(sessions));
    patterns.push(this.buildValidatorFailurePattern(sessions));
    patterns.push(this.buildArchetypePattern(sessions));
    patterns.push(this.buildWaitingDurationPattern(sessions));
    patterns.push(this.buildReviewQualityPattern(sessions));

    // Compute persistence metrics for each
    for (const pattern of patterns) {
      pattern.persistence = [
        this.computePersistence(pattern, sessions, 'week'),
        this.computePersistence(pattern, sessions, 'month'),
        this.computePersistence(pattern, sessions, 'quarter'),
      ];
    }

    const filtered = patterns.filter((p) => p.totalOccurrences > 0);

    const mostPersistentPatternId = this.findMostPersistent(filtered);
    const mostVolatilePatternId = this.findMostVolatile(filtered);

    return {
      patterns: filtered,
      mostPersistentPatternId,
      mostVolatilePatternId,
      generatedAt: new Date().toISOString(),
    };
  }

  // ---- Pattern builders ----

  private buildAdherencePattern(sessions: RealitySession[]): RecurringPattern {
    const highAdherence = sessions.filter(
      (s) => s.sessionReview !== null && s.sessionReview.processAdherenceScore >= 70,
    ).length;

    return {
      id: 'pattern_high_adherence',
      label: 'High Process Adherence (Score ≥ 70)',
      category: 'adherence',
      totalOccurrences: highAdherence,
      persistence: [],
    };
  }

  private buildStageCompletionPattern(sessions: RealitySession[]): RecurringPattern {
    const completed = sessions.filter(
      (s) => s.status === 'COMPLETED' || s.sessionReview !== null,
    ).length;

    return {
      id: 'pattern_stage_completion',
      label: 'Full Session Completion',
      category: 'stage_completion',
      totalOccurrences: completed,
      persistence: [],
    };
  }

  private buildValidatorFailurePattern(sessions: RealitySession[]): RecurringPattern {
    const failures = sessions.filter(
      (s) => s.topDownAnalysis === null || (s.entrySequence !== null && !s.entrySequence.entryConfirmed),
    ).length;

    return {
      id: 'pattern_validator_failure',
      label: 'Validator Failure Occurrence',
      category: 'validator_failure',
      totalOccurrences: failures,
      persistence: [],
    };
  }

  private buildArchetypePattern(sessions: RealitySession[]): RecurringPattern {
    const withAnalysis = sessions.filter((s) => s.topDownAnalysis !== null).length;

    return {
      id: 'pattern_archetype_planning',
      label: 'Archetype: Planning-Focused Sessions',
      category: 'archetype',
      totalOccurrences: withAnalysis,
      persistence: [],
    };
  }

  private buildWaitingDurationPattern(sessions: RealitySession[]): RecurringPattern {
    const longWait = sessions.filter(
      (s) => s.waitingState !== null && s.waitingState.observations.length > 5,
    ).length;

    return {
      id: 'pattern_long_waiting',
      label: 'Extended Waiting Period (>5 observations)',
      category: 'stage_completion',
      totalOccurrences: longWait,
      persistence: [],
    };
  }

  private buildReviewQualityPattern(sessions: RealitySession[]): RecurringPattern {
    const qualityReviews = sessions.filter(
      (s) => s.sessionReview !== null && s.sessionReview.processAdherenceScore >= 50,
    ).length;

    return {
      id: 'pattern_quality_review',
      label: 'Quality Review Session (Score ≥ 50)',
      category: 'adherence',
      totalOccurrences: qualityReviews,
      persistence: [],
    };
  }

  // ---- Persistence computation ----

  private computePersistence(
    pattern: RecurringPattern,
    sessions: RealitySession[],
    window: TimeWindow,
  ): PersistenceMetric {
    const buckets = this.bucketSessions(sessions, window);
    const activeBuckets: { count: number; label: string }[] = [];

    for (const [label, bucketSessions] of buckets) {
      const occurrences = this.countPatternOccurrences(pattern, bucketSessions);
      if (occurrences > 0) {
        activeBuckets.push({ count: occurrences, label });
      }
    }

    const totalBuckets = buckets.size;
    const activeCount = activeBuckets.length;
    const persistenceScore = totalBuckets > 0 ? activeCount / totalBuckets : 0;

    // Volatility: coefficient of variation of occurrence counts across active buckets
    let volatilityScore = 0;
    if (activeBuckets.length > 1) {
      const counts = activeBuckets.map((b) => b.count);
      const mean = counts.reduce((sum, c) => sum + c, 0) / counts.length;
      if (mean > 0) {
        const variance = counts.reduce((sum, c) => sum + (c - mean) ** 2, 0) / counts.length;
        const stdDev = Math.sqrt(variance);
        volatilityScore = Math.min(1, stdDev / mean);
      }
    }

    return {
      window,
      activeBuckets: activeCount,
      totalBuckets,
      persistenceScore: Math.round(persistenceScore * 100) / 100,
      volatilityScore: Math.round(volatilityScore * 100) / 100,
    };
  }

  private countPatternOccurrences(pattern: RecurringPattern, sessions: RealitySession[]): number {
    switch (pattern.id) {
      case 'pattern_high_adherence':
        return sessions.filter(
          (s) => s.sessionReview !== null && s.sessionReview.processAdherenceScore >= 70,
        ).length;
      case 'pattern_stage_completion':
        return sessions.filter(
          (s) => s.status === 'COMPLETED' || s.sessionReview !== null,
        ).length;
      case 'pattern_validator_failure':
        return sessions.filter(
          (s) => s.topDownAnalysis === null || (s.entrySequence !== null && !s.entrySequence.entryConfirmed),
        ).length;
      case 'pattern_archetype_planning':
        return sessions.filter((s) => s.topDownAnalysis !== null).length;
      case 'pattern_long_waiting':
        return sessions.filter(
          (s) => s.waitingState !== null && s.waitingState.observations.length > 5,
        ).length;
      case 'pattern_quality_review':
        return sessions.filter(
          (s) => s.sessionReview !== null && s.sessionReview.processAdherenceScore >= 50,
        ).length;
      default:
        return 0;
    }
  }

  /** Group sessions by time bucket based on window size. */
  private bucketSessions(
    sessions: RealitySession[],
    window: TimeWindow,
  ): Map<string, RealitySession[]> {
    const buckets = new Map<string, RealitySession[]>();

    for (const s of sessions) {
      const key = this.getBucketKey(s.createdAt, window);
      const list = buckets.get(key);
      if (list) {
        list.push(s);
      } else {
        buckets.set(key, [s]);
      }
    }

    return buckets;
  }

  private getBucketKey(date: Date, window: TimeWindow): string {
    const d = new Date(date);
    const year = d.getFullYear();
    const month = d.getMonth() + 1;
    const week = this.getWeekNumber(d);

    switch (window) {
      case 'week':
        return `${year}-W${String(week).padStart(2, '0')}`;
      case 'month':
        return `${year}-${String(month).padStart(2, '0')}`;
      case 'quarter':
        const q = Math.ceil(month / 3);
        return `${year}-Q${q}`;
    }
  }

  private getWeekNumber(date: Date): number {
    const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
    const dayNum = d.getUTCDay() || 7;
    d.setUTCDate(d.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  }

  // ---- Ranking helpers ----

  private findMostPersistent(patterns: RecurringPattern[]): string | null {
    if (patterns.length === 0) return null;

    let bestId: string | null = null;
    let bestScore = -1;

    for (const p of patterns) {
      const monthly = p.persistence.find((m) => m.window === 'month');
      if (monthly && monthly.persistenceScore > bestScore) {
        bestScore = monthly.persistenceScore;
        bestId = p.id;
      }
    }

    return bestId;
  }

  private findMostVolatile(patterns: RecurringPattern[]): string | null {
    if (patterns.length === 0) return null;

    let worstId: string | null = null;
    let worstScore = -1;

    for (const p of patterns) {
      const monthly = p.persistence.find((m) => m.window === 'month');
      if (monthly && monthly.volatilityScore > worstScore) {
        worstScore = monthly.volatilityScore;
        worstId = p.id;
      }
    }

    return worstId;
  }
}
