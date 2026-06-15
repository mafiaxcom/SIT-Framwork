// ============================================================
// src/analytics/KnowledgeConflictEngine.ts
//
// WR-6.0 Workstream D: Knowledge Conflict Engine.
//
// Detects contradictions in institutional knowledge:
// conflicting findings, competing patterns, inconsistent
// research outcomes, and opposing institutional memories.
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

export type ConflictSeverity = 'high' | 'medium' | 'low';
export type ConflictCategory =
  | 'conflicting_findings'
  | 'competing_patterns'
  | 'inconsistent_outcomes'
  | 'opposing_memories';

export interface ConflictRecord {
  id: string;
  category: ConflictCategory;
  /** Title of the conflict. */
  title: string;
  /** Description of the conflicting information. */
  description: string;
  /** Severity of the conflict. */
  severity: ConflictSeverity;
  /** Confidence that this is a genuine conflict (0-1). */
  confidence: number;
  /** Session IDs supporting side A. */
  sideASessionIds: string[];
  /** Session IDs supporting side B. */
  sideBSessionIds: string[];
  /** Resolution suggestion if available. */
  resolutionSuggestion: string;
}

export interface KnowledgeConflictReport {
  conflicts: ConflictRecord[];
  /** Total number of unresolved conflicts. */
  unresolvedCount: number;
  /** Overall conflict density (conflicts per session). */
  conflictDensity: number;
  generatedAt: string;
}

// ============================================================
// KnowledgeConflictEngine
// ============================================================

export class KnowledgeConflictEngine {
  /**
   * Detect knowledge conflicts from sessions.
   *
   * @param sessions  All sessions
   * @returns KnowledgeConflictReport
   */
  detectConflicts(sessions: RealitySession[]): KnowledgeConflictReport {
    const conflicts: ConflictRecord[] = [];

    if (sessions.length === 0) {
      return {
        conflicts,
        unresolvedCount: 0,
        conflictDensity: 0,
        generatedAt: new Date().toISOString(),
      };
    }

    this.detectConflictingFindings(conflicts, sessions);
    this.detectCompetingPatterns(conflicts, sessions);
    this.detectInconsistentOutcomes(conflicts, sessions);
    this.detectOpposingMemories(conflicts, sessions);

    const unresolvedCount = conflicts.filter(
      (c) => c.severity === 'high' || c.severity === 'medium',
    ).length;

    const conflictDensity = Math.round((conflicts.length / sessions.length) * 100) / 100;

    return {
      conflicts,
      unresolvedCount,
      conflictDensity,
      generatedAt: new Date().toISOString(),
    };
  }

  // ---- Conflict detection methods ----

  private detectConflictingFindings(
    conflicts: ConflictRecord[],
    sessions: RealitySession[],
  ): void {
    // Find sessions where top-down analysis says one thing but review says another
    const highFinalBias: RealitySession[] = [];
    const lowFinalBias: RealitySession[] = [];

    for (const s of sessions) {
      if (!s.topDownAnalysis || !s.sessionReview) continue;
      if (s.topDownAnalysis.overallConfidence === 'HIGH') {
        highFinalBias.push(s);
      } else if (s.topDownAnalysis.overallConfidence === 'LOW') {
        lowFinalBias.push(s);
      }
    }

    // Check if low-confidence analyses still produce good outcomes
    const lowWithGoodOutcomes = lowFinalBias.filter(
      (s) => s.sessionReview!.processAdherenceScore >= 70,
    );
    const highWithPoorOutcomes = highFinalBias.filter(
      (s) => s.sessionReview!.processAdherenceScore < 50,
    );

    if (lowWithGoodOutcomes.length > 0 && highWithPoorOutcomes.length > 0) {
      conflicts.push({
        id: 'conflict_confidence_vs_outcome',
        category: 'conflicting_findings',
        title: 'Analysis Confidence vs Actual Outcome',
        description: `${lowWithGoodOutcomes.length} low-confidence analyses achieved good outcomes while ${highWithPoorOutcomes.length} high-confidence analyses had poor outcomes`,
        severity: lowWithGoodOutcomes.length > 3 || highWithPoorOutcomes.length > 3 ? 'high' : 'medium',
        confidence: Math.min(1, (lowWithGoodOutcomes.length + highWithPoorOutcomes.length) / 10),
        sideASessionIds: lowWithGoodOutcomes.slice(0, 5).map((s) => s.id),
        sideBSessionIds: highWithPoorOutcomes.slice(0, 5).map((s) => s.id),
        resolutionSuggestion: 'Review analysis criteria — confidence level may not reliably predict outcome quality',
      });
    }
  }

  private detectCompetingPatterns(
    conflicts: ConflictRecord[],
    sessions: RealitySession[],
  ): void {
    // Find competing patterns: sessions where long waiting leads to both good and bad outcomes
    const longWaitGood: RealitySession[] = [];
    const longWaitBad: RealitySession[] = [];

    for (const s of sessions) {
      if (!s.waitingState || !s.sessionReview) continue;
      if (s.waitingState.observations.length > 5) {
        if (s.sessionReview.processAdherenceScore >= 60) {
          longWaitGood.push(s);
        } else {
          longWaitBad.push(s);
        }
      }
    }

    if (longWaitGood.length > 0 && longWaitBad.length > 0) {
      conflicts.push({
        id: 'conflict_waiting_pattern',
        category: 'competing_patterns',
        title: 'Extended Waiting Impacts',
        description: `Extended waiting (>5 observations) leads to good outcomes in ${longWaitGood.length} sessions but poor outcomes in ${longWaitBad.length} sessions`,
        severity: Math.abs(longWaitGood.length - longWaitBad.length) <= 2 ? 'high' : 'medium',
        confidence: Math.min(1, (longWaitGood.length + longWaitBad.length) / 8),
        sideASessionIds: longWaitGood.slice(0, 5).map((s) => s.id),
        sideBSessionIds: longWaitBad.slice(0, 5).map((s) => s.id),
        resolutionSuggestion: 'Investigate what differentiates successful vs unsuccessful extended waits',
      });
    }
  }

  private detectInconsistentOutcomes(
    conflicts: ConflictRecord[],
    sessions: RealitySession[],
  ): void {
    // Find sessions with similar characteristics but different outcomes
    const entryConfirmed: RealitySession[] = [];
    const entryFailed: RealitySession[] = [];

    for (const s of sessions) {
      if (!s.entrySequence || !s.sessionReview) continue;
      if (s.entrySequence.entryConfirmed) {
        entryConfirmed.push(s);
      } else {
        entryFailed.push(s);
      }
    }

    // Check if entry-confirmed sessions sometimes have lower scores than entry-failed
    const confirmedLow = entryConfirmed.filter((s) => s.sessionReview!.processAdherenceScore < 50);
    const failedHigh = entryFailed.filter((s) => s.sessionReview!.processAdherenceScore >= 70);

    if (confirmedLow.length > 0 && failedHigh.length > 0) {
      conflicts.push({
        id: 'conflict_entry_outcome',
        category: 'inconsistent_outcomes',
        title: 'Entry Confirmation and Score Inconsistency',
        description: `${confirmedLow.length} entry-confirmed sessions scored low while ${failedHigh.length} entry-failed sessions scored high`,
        severity: 'medium',
        confidence: Math.min(1, (confirmedLow.length + failedHigh.length) / 6),
        sideASessionIds: confirmedLow.slice(0, 5).map((s) => s.id),
        sideBSessionIds: failedHigh.slice(0, 5).map((s) => s.id),
        resolutionSuggestion: 'Review scoring criteria — entry confirmation may not directly correlate with process adherence score',
      });
    }
  }

  private detectOpposingMemories(
    conflicts: ConflictRecord[],
    sessions: RealitySession[],
  ): void {
    // Find opposing memories: sessions where top-down analysis was skipped but review scores are high
    const skippedAnalysis = sessions.filter(
      (s) => s.topDownAnalysis === null && s.sessionReview !== null,
    );
    const highScoresSkipped = skippedAnalysis.filter((s) => s.sessionReview!.processAdherenceScore >= 70);

    const hadAnalysis = sessions.filter(
      (s) => s.topDownAnalysis !== null && s.sessionReview !== null,
    );
    const lowScoresHadAnalysis = hadAnalysis.filter((s) => s.sessionReview!.processAdherenceScore < 40);

    if (highScoresSkipped.length > 0 && lowScoresHadAnalysis.length > 0) {
      conflicts.push({
        id: 'conflict_planning_value',
        category: 'opposing_memories',
        title: 'Planning Phase Value Assessment',
        description: `${highScoresSkipped.length} sessions achieved high scores without top-down analysis, while ${lowScoresHadAnalysis.length} sessions scored low despite having analysis`,
        severity: highScoresSkipped.length > 3 || lowScoresHadAnalysis.length > 3 ? 'high' : 'low',
        confidence: Math.min(1, (highScoresSkipped.length + lowScoresHadAnalysis.length) / 8),
        sideASessionIds: highScoresSkipped.slice(0, 5).map((s) => s.id),
        sideBSessionIds: lowScoresHadAnalysis.slice(0, 5).map((s) => s.id),
        resolutionSuggestion: 'Review whether planning phase quality (not just presence) is the key factor',
      });
    }
  }
}
