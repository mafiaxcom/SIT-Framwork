// ============================================================
// src/application/dtos/session-summary-dto.ts
//
// SessionSummaryDTO — a lightweight, list-view representation
// of an AnalysisSession. Intended for session listing UI where
// the full session detail is unnecessary.
//
// Rules:
//   - Plain object (no methods, no classes).
//   - Primitive types only (string, number, boolean, null).
//   - ISO 8601 strings for all dates.
//   - No branded types, no enums.
// ============================================================

/**
 * Lightweight DTO for session list views.
 *
 * Contains only the fields needed to render a summary row:
 *   - sessionId, instrument, timeframe, status
 *   - startedAt (timestamp for chronological sorting)
 *   - completedSteps, totalSteps, progressPercent
 *   - currentStepId (which step the trader is on)
 *   - score total and bucketLabel (if computed)
 */
export interface SessionSummaryDTO {
  /** Session identifier (string, not branded). */
  sessionId: string;

  /** The trading instrument (e.g. "EUR/USD"). */
  instrument: string;

  /** The higher timeframe (e.g. "H1") as a string. */
  timeframe: string;

  /** Session status as an uppercase string. */
  status: string;

  /** When the session was started, as an ISO 8601 string. */
  startedAt: string;

  /** Number of steps in COMPLETED status. */
  completedSteps: number;

  /** Total steps in the workflow (always 13). */
  totalSteps: number;

  /** Progress percentage, rounded. */
  progressPercent: number;

  /** The current active step id, or null if session is completed/abandoned. */
  currentStepId: string | null;

  /** Total process-adherence score, or null if not yet computed. */
  totalScore: number | null;

  /** Score bucket label, or null if not yet computed. */
  scoreBucketLabel: string | null;
}
