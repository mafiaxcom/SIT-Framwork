// ============================================================
// src/application/dtos/score-dto.ts
//
// ScoreDTO — a user-safe serialisable representation of a
// SessionScore value object with computed bucket label and
// isFinal flag.
//
// Rules:
//   - Plain object (no methods, no classes).
//   - Primitive types only (string, number, boolean, null).
//   - ISO 8601 strings for all dates.
//   - No branded types, no enums.
//   - Score bucket label computed from totalScore per
//     SCORING_SPEC.md §3.3.
// ============================================================

/**
 * Score bucket labels derived from totalScore, per SCORING_SPEC.md §3.3.
 */
export const SCORE_BUCKETS = [
  { min: 90, max: 100, label: 'Excellent' },
  { min: 75, max: 89, label: 'Good' },
  { min: 50, max: 74, label: 'Satisfactory' },
  { min: 25, max: 49, label: 'Needs Work' },
  { min: 0, max: 24, label: 'Review Required' },
] as const;

/**
 * Resolve the score bucket label for a given totalScore.
 *
 * @param totalScore  The total process-adherence score (0-100).
 * @returns           The human-readable bucket label.
 */
export function getScoreBucketLabel(totalScore: number): string {
  for (const bucket of SCORE_BUCKETS) {
    if (totalScore >= bucket.min && totalScore <= bucket.max) {
      return bucket.label;
    }
  }
  // Defensive fallback — should never be reached for 0-100 values.
  return 'Review Required';
}

/**
 * DTO for session process-adherence score.
 *
 * Derived from domain SessionScore with additional view-specific
 * fields (bucketLabel, isFinal).
 *
 * Fields:
 *   - totalScore (number 0-100)
 *   - workflowComplianceScore (number 0-100)
 *   - stepCompletionQualityScore (number 0-100)
 *   - processAdherenceScore (number 0-100)
 *   - invalidationPenalty (number 0-50)
 *   - perStepScores (Record<string, number> — keyed by WorkflowStepId)
 *   - bucketLabel (string — computed from totalScore)
 *   - isFinal (boolean — true for COMPLETED sessions)
 *   - scoredAt (ISO 8601 string)
 */
export interface ScoreDTO {
  /** Session identifier this score belongs to. */
  sessionId: string;

  /** Total process-adherence score (0-100). */
  totalScore: number;

  /** Workflow compliance score component (0-100). */
  workflowComplianceScore: number;

  /** Step completion quality score component (0-100). */
  stepCompletionQualityScore: number;

  /** Process adherence score component (0-100). */
  processAdherenceScore: number;

  /** Invalidation penalty applied (0-50). */
  invalidationPenalty: number;

  /** Per-step quality scores keyed by WorkflowStepId (e.g. 'htf_bias': 85). */
  perStepScores: Record<string, number>;

  /** Human-readable score bucket label ('Excellent', 'Good', 'Satisfactory', 'Needs Work', 'Review Required'). */
  bucketLabel: string;

  /** Whether this is a final score (true for COMPLETED sessions). */
  isFinal: boolean;

  /** When the score was calculated, as an ISO 8601 string. */
  scoredAt: string;
}
