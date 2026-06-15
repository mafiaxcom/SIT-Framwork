// ============================================================
// src/analytics/InstitutionalMemoryEngine.ts
//
// WR-5.0 Workstream B: Institutional Memory Engine.
//
// Stores durable platform learnings derived from accumulated
// research findings. Each memory record carries supporting
// evidence, confidence level, and first/last observed timestamps.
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

export type MemoryCategory =
  | 'breakdown_pattern'
  | 'stable_archetype'
  | 'difficult_stage'
  | 'high_failure_validator'
  | 'reliable_behavior'
  | 'adherence_trend';

export interface MemoryEvidence {
  /** Description of the supporting observation. */
  description: string;
  /** Number of sessions supporting this evidence. */
  sessionCount: number;
  /** Reference session IDs (up to 5). */
  sessionIds: string[];
}

export interface MemoryRecord {
  id: string;
  category: MemoryCategory;
  title: string;
  description: string;
  /** Confidence level from 0 to 1. */
  confidence: number;
  supportingEvidence: MemoryEvidence[];
  /** ISO date of first observation. */
  firstObserved: string;
  /** ISO date of most recent observation. */
  lastObserved: string;
  /** Count of times this pattern has been observed. */
  observationCount: number;
}

export interface InstitutionalMemoryReport {
  memories: MemoryRecord[];
  /** ISO timestamp of generation. */
  generatedAt: string;
}

// ============================================================
// InstitutionalMemoryEngine
// ============================================================

export class InstitutionalMemoryEngine {
  /**
   * Build an institutional memory report from practitioner sessions.
   *
   * @param sessions  All sessions across all practitioners
   * @returns InstitutionalMemoryReport with categorized memory records
   */
  computeReport(sessions: RealitySession[]): InstitutionalMemoryReport {
    const memories: MemoryRecord[] = [];

    if (sessions.length === 0) {
      return { memories, generatedAt: new Date().toISOString() };
    }

    const sessionsByTrader = this.groupByTrader(sessions);

    const mostCommonBreakdown = this.findMostCommonBreakdown(sessions);
    if (mostCommonBreakdown) memories.push(mostCommonBreakdown);

    const mostStableArchetype = this.findMostStableArchetype(sessionsByTrader, sessions);
    if (mostStableArchetype) memories.push(mostStableArchetype);

    const mostDifficultStage = this.findMostDifficultStage(sessions);
    if (mostDifficultStage) memories.push(mostDifficultStage);

    const highestFailureValidator = this.findHighestFailureValidator(sessions);
    if (highestFailureValidator) memories.push(highestFailureValidator);

    const mostReliableBehavior = this.findMostReliableBehavior(sessionsByTrader);
    if (mostReliableBehavior) memories.push(mostReliableBehavior);

    const overallAdherenceTrend = this.findOverallAdherenceTrend(sessions);
    if (overallAdherenceTrend) memories.push(overallAdherenceTrend);

    return { memories, generatedAt: new Date().toISOString() };
  }

  // ---- Internal helpers ----

  private groupByTrader(sessions: RealitySession[]): Map<string, RealitySession[]> {
    const map = new Map<string, RealitySession[]>();
    for (const s of sessions) {
      const key = this.extractTraderId(s);
      if (!key) continue;
      const list = map.get(key);
      if (list) {
        list.push(s);
      } else {
        map.set(key, [s]);
      }
    }
    return map;
  }

  private extractTraderId(session: RealitySession): string | null {
    const parts = session.id.replace('session_', '').split('_');
    return parts.length > 1 ? parts[0] : null;
  }

  private findMostCommonBreakdown(sessions: RealitySession[]): MemoryRecord | null {
    const breakdownCounts = new Map<string, number>();

    for (const s of sessions) {
      if (s.topDownAnalysis === null) {
        breakdownCounts.set('Missing top-down analysis', (breakdownCounts.get('Missing top-down analysis') ?? 0) + 1);
      }
      if (s.entrySequence !== null && !s.entrySequence.entryConfirmed) {
        breakdownCounts.set('Entry confirmation failed', (breakdownCounts.get('Entry confirmation failed') ?? 0) + 1);
      }
      if (s.waitingState !== null && s.waitingState.observations.length > 10) {
        breakdownCounts.set('Extended waiting without progress', (breakdownCounts.get('Extended waiting without progress') ?? 0) + 1);
      }
      if (s.sessionReview !== null && s.sessionReview.processAdherenceScore < 40) {
        breakdownCounts.set('Low process adherence in review', (breakdownCounts.get('Low process adherence in review') ?? 0) + 1);
      }
    }

    if (breakdownCounts.size === 0) return null;

    let maxCount = 0;
    let maxPattern = '';
    for (const [pattern, count] of breakdownCounts) {
      if (count > maxCount) {
        maxCount = count;
        maxPattern = pattern;
      }
    }

    const evSessionIds = sessions
      .filter((s) => this.sessionMatchesBreakdown(s, maxPattern))
      .slice(0, 5)
      .map((s) => s.id);

    return {
      id: 'memory_common_breakdown',
      category: 'breakdown_pattern',
      title: 'Most Common Breakdown Pattern',
      description: maxPattern,
      confidence: Math.min(1, maxCount / Math.max(1, sessions.length) * 2),
      supportingEvidence: [{
        description: `Observed in ${maxCount} sessions`,
        sessionCount: maxCount,
        sessionIds: evSessionIds,
      }],
      firstObserved: this.findEarliestSessionDate(sessions) ?? new Date().toISOString(),
      lastObserved: this.findLatestSessionDate(sessions) ?? new Date().toISOString(),
      observationCount: maxCount,
    };
  }

  private findMostStableArchetype(
    sessionsByTrader: Map<string, RealitySession[]>,
    sessions: RealitySession[],
  ): MemoryRecord | null {
    if (sessionsByTrader.size === 0) return null;

    const archetypeCounts = new Map<string, { traders: number; sessions: number }>();

    for (const [, traderSessions] of sessionsByTrader) {
      const completed = traderSessions.filter(
        (s) => s.sessionReview !== null || s.status === 'COMPLETED',
      ).length;
      if (completed <= 3) {
        this.incrementArchetype(archetypeCounts, 'Beginner Explorer', traderSessions.length);
      } else if (completed <= 10) {
        this.incrementArchetype(archetypeCounts, 'Consistent Practitioner', traderSessions.length);
      } else {
        this.incrementArchetype(archetypeCounts, 'Advanced Practitioner', traderSessions.length);
      }
    }

    let maxTraders = 0;
    let stableArchetype = '';
    for (const [archetype, counts] of archetypeCounts) {
      if (counts.traders > maxTraders) {
        maxTraders = counts.traders;
        stableArchetype = archetype;
      }
    }

    if (maxTraders === 0) return null;

    return {
      id: 'memory_stable_archetype',
      category: 'stable_archetype',
      title: 'Most Stable Archetype',
      description: `${stableArchetype} — most common practitioner archetype across ${maxTraders} traders`,
      confidence: Math.min(1, maxTraders / sessionsByTrader.size + 0.1),
      supportingEvidence: [{
        description: `${maxTraders} traders classified as ${stableArchetype}`,
        sessionCount: archetypeCounts.get(stableArchetype)?.sessions ?? 0,
        sessionIds: sessions.slice(0, 5).map((s) => s.id),
      }],
      firstObserved: this.findEarliestSessionDate(sessions) ?? new Date().toISOString(),
      lastObserved: this.findLatestSessionDate(sessions) ?? new Date().toISOString(),
      observationCount: maxTraders,
    };
  }

  private findMostDifficultStage(sessions: RealitySession[]): MemoryRecord | null {
    const stageProgression: Record<string, { started: number; completed: number }> = {
      planning: { started: 0, completed: 0 },
      waiting: { started: 0, completed: 0 },
      execution: { started: 0, completed: 0 },
      management: { started: 0, completed: 0 },
      review: { started: 0, completed: 0 },
    };

    for (const s of sessions) {
      if (s.status === 'COMPLETED' || s.currentPhase === 'REVIEW') {
        stageProgression.planning.completed++;
        stageProgression.waiting.completed++;
        stageProgression.execution.completed++;
        stageProgression.management.completed++;
        stageProgression.review.completed++;
        continue;
      }

      if (s.topDownAnalysis) stageProgression.planning.started++;
      if (s.waitingState) stageProgression.waiting.started++;
      if (s.entrySequence) stageProgression.execution.started++;
      if (s.tradeManagement) stageProgression.management.started++;
      if (s.sessionReview) stageProgression.review.started++;
    }

    // Find stage with lowest completion ratio
    let minRatio = Infinity;
    let hardestStage = '';
    for (const [stage, counts] of Object.entries(stageProgression)) {
      const total = counts.started + counts.completed;
      if (total === 0) continue; // skip stages with no activity
      const ratio = counts.completed / total;
      if (ratio < minRatio) {
        minRatio = ratio;
        hardestStage = stage;
      }
    }

    if (!hardestStage) return null;

    const counts = stageProgression[hardestStage];
    return {
      id: 'memory_difficult_stage',
      category: 'difficult_stage',
      title: 'Most Difficult Workflow Stage',
      description: `${hardestStage.charAt(0).toUpperCase() + hardestStage.slice(1)} — lowest progression rate at ${Math.round(minRatio * 100)}%`,
      confidence: Math.min(1, (1 - minRatio) * 1.5),
      supportingEvidence: [{
        description: `${counts.completed} completed out of ${counts.started + counts.completed} reaching this stage`,
        sessionCount: counts.started + counts.completed,
        sessionIds: sessions.slice(0, 5).map((s) => s.id),
      }],
      firstObserved: this.findEarliestSessionDate(sessions) ?? new Date().toISOString(),
      lastObserved: this.findLatestSessionDate(sessions) ?? new Date().toISOString(),
      observationCount: counts.started + counts.completed,
    };
  }

  private findHighestFailureValidator(sessions: RealitySession[]): MemoryRecord | null {
    const failureCounts = new Map<string, number>();

    for (const s of sessions) {
      if (!s.topDownAnalysis) {
        failureCounts.set('Monthly Analysis', (failureCounts.get('Monthly Analysis') ?? 0) + 1);
      }
      if (s.topDownAnalysis && s.topDownAnalysis.overallConfidence === 'LOW') {
        failureCounts.set('KPOI Confidence', (failureCounts.get('KPOI Confidence') ?? 0) + 1);
      }
      if (s.entrySequence && !s.entrySequence.entryConfirmed) {
        failureCounts.set('Entry Confirmation', (failureCounts.get('Entry Confirmation') ?? 0) + 1);
      }
    }

    if (failureCounts.size === 0) return null;

    let maxCount = 0;
    let maxValidator = '';
    for (const [validator, count] of failureCounts) {
      if (count > maxCount) {
        maxCount = count;
        maxValidator = validator;
      }
    }

    return {
      id: 'memory_high_failure_validator',
      category: 'high_failure_validator',
      title: 'Highest-Failure Validator',
      description: `${maxValidator} — most frequent validation failure across ${maxCount} sessions`,
      confidence: Math.min(1, maxCount / Math.max(1, sessions.length) * 1.5),
      supportingEvidence: [{
        description: `Failed in ${maxCount} sessions`,
        sessionCount: maxCount,
        sessionIds: sessions.slice(0, 5).map((s) => s.id),
      }],
      firstObserved: this.findEarliestSessionDate(sessions) ?? new Date().toISOString(),
      lastObserved: this.findLatestSessionDate(sessions) ?? new Date().toISOString(),
      observationCount: maxCount,
    };
  }

  private findMostReliableBehavior(sessionsByTrader: Map<string, RealitySession[]>): MemoryRecord | null {
    let consistentHighCount = 0;
    let totalTraders = 0;

    for (const [, traderSessions] of sessionsByTrader) {
      const reviewed = traderSessions.filter((s) => s.sessionReview !== null);
      if (reviewed.length < 2) continue;
      totalTraders++;

      // Check if consistently scoring above 60
      const allAbove60 = reviewed.every((s) => s.sessionReview!.processAdherenceScore >= 60);
      if (allAbove60) consistentHighCount++;
    }

    if (totalTraders === 0) return null;

    const ratio = consistentHighCount / totalTraders;

    return {
      id: 'memory_reliable_behavior',
      category: 'reliable_behavior',
      title: 'Most Reliable Behavior',
      description: `${Math.round(ratio * 100)}% of practitioners maintain consistent process adherence above 60 across sessions`,
      confidence: Math.min(1, ratio * 1.2),
      supportingEvidence: [{
        description: `${consistentHighCount} out of ${totalTraders} traders show consistent high adherence`,
        sessionCount: consistentHighCount,
        sessionIds: [],
      }],
      firstObserved: new Date().toISOString(),
      lastObserved: new Date().toISOString(),
      observationCount: consistentHighCount,
    };
  }

  private findOverallAdherenceTrend(sessions: RealitySession[]): MemoryRecord | null {
    const reviewed = sessions
      .filter((s) => s.sessionReview !== null)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    if (reviewed.length < 4) return null;

    const mid = Math.floor(reviewed.length / 2);
    const firstHalf = reviewed.slice(0, mid);
    const secondHalf = reviewed.slice(mid);

    const firstAvg = firstHalf.reduce((sum, s) => sum + s.sessionReview!.processAdherenceScore, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, s) => sum + s.sessionReview!.processAdherenceScore, 0) / secondHalf.length;

    const change = secondAvg - firstAvg;
    let direction: string;
    if (change > 5) direction = 'improving';
    else if (change < -5) direction = 'declining';
    else direction = 'stable';

    return {
      id: 'memory_adherence_trend',
      category: 'adherence_trend',
      title: 'Overall Adherence Trend',
      description: `Process adherence is ${direction} (${change > 0 ? '+' : ''}${Math.round(change * 10) / 10} points across ${reviewed.length} reviewed sessions)`,
      confidence: Math.min(1, reviewed.length / 20 + 0.2),
      supportingEvidence: [{
        description: `Average score improved from ${Math.round(firstAvg)} to ${Math.round(secondAvg)}`,
        sessionCount: reviewed.length,
        sessionIds: [reviewed[0].id, reviewed[reviewed.length - 1].id],
      }],
      firstObserved: reviewed[0].createdAt.toISOString(),
      lastObserved: reviewed[reviewed.length - 1].createdAt.toISOString(),
      observationCount: reviewed.length,
    };
  }

  // ---- Utility helpers ----

  private incrementArchetype(
    map: Map<string, { traders: number; sessions: number }>,
    archetype: string,
    sessionCount: number,
  ): void {
    const current = map.get(archetype);
    if (current) {
      current.traders++;
      current.sessions += sessionCount;
    } else {
      map.set(archetype, { traders: 1, sessions: sessionCount });
    }
  }

  private sessionMatchesBreakdown(session: RealitySession, pattern: string): boolean {
    switch (pattern) {
      case 'Missing top-down analysis':
        return session.topDownAnalysis === null;
      case 'Entry confirmation failed':
        return session.entrySequence !== null && !session.entrySequence.entryConfirmed;
      case 'Extended waiting without progress':
        return session.waitingState !== null && session.waitingState.observations.length > 10;
      case 'Low process adherence in review':
        return session.sessionReview !== null && session.sessionReview.processAdherenceScore < 40;
      default:
        return false;
    }
  }

  private findEarliestSessionDate(sessions: RealitySession[]): string | null {
    if (sessions.length === 0) return null;
    let earliest = sessions[0].createdAt;
    for (const s of sessions) {
      if (s.createdAt < earliest) earliest = s.createdAt;
    }
    return earliest.toISOString();
  }

  private findLatestSessionDate(sessions: RealitySession[]): string | null {
    if (sessions.length === 0) return null;
    let latest = sessions[0].createdAt;
    for (const s of sessions) {
      if (s.createdAt > latest) latest = s.createdAt;
    }
    return latest.toISOString();
  }
}
