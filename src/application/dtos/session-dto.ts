// ============================================================
// src/application/dtos/session-dto.ts
//
// SessionDTO — a user-safe serialisable representation of a
// complete AnalysisSession aggregate including its steps,
// journal entries, score, and computed progress indicators.
//
// Rules:
//   - Plain object (no methods, no classes).
//   - Primitive types only (string, number, boolean, null).
//   - ISO 8601 strings for all dates.
//   - No branded types, no enums.
// ============================================================

import type { StepDTO } from './step-dto';
import type { JournalDTO } from './journal-dto';
import type { ScoreDTO } from './score-dto';
import type { ValidationResultDTO } from './validation-result-dto';

/**
 * DTO for a complete AnalysisSession.
 *
 * Derived from domain AnalysisSession:
 *   - sessionId → sessionId (string)
 *   - instrument → instrument (string)
 *   - timeframe → timeframe (string)
 *   - status → status (string — enum name)
 *   - startedAt, completedAt, abandonedAt → ISO 8601 strings
 *   - steps → StepDTO[] (exactly 13 entries)
 *   - currentStepNumber → currentStepNumber (number)
 *   - invalidationCount → invalidationCount (number)
 *   - journalEntries → JournalDTO[]
 *   - score → ScoreDTO | null
 *   - completedSteps, totalSteps, progressPercent (computed)
 */
export interface SessionDTO {
  /** Session identifier (string, not branded). */
  sessionId: string;

  /** The trading instrument (e.g. "EUR/USD"). */
  instrument: string;

  /** Validation results from the current workflow step, or empty array. */
  validationResults: ValidationResultDTO[];

  /** The higher timeframe (e.g. "H1") as a string. */
  timeframe: string;

  /** Session status as an uppercase string ('IN_PROGRESS' | 'COMPLETED' | 'ABANDONED'). */
  status: string;

  /** When the session was started, as an ISO 8601 string. */
  startedAt: string;

  /** When the session was completed, as an ISO 8601 string, or null. */
  completedAt: string | null;

  /** When the session was abandoned, as an ISO 8601 string, or null. */
  abandonedAt: string | null;

  /** All 13 workflow steps, ordered by sequenceNumber. */
  steps: StepDTO[];

  /** The current active step sequence number (1-13). */
  currentStepNumber: number;

  /** Number of invalidation cascades during this session. */
  invalidationCount: number;

  /** Journal entries (at most 1, created at Step 13). */
  journalEntries: JournalDTO[];

  /** The process-adherence score, or null if not yet computed. */
  score: ScoreDTO | null;

  /** Number of steps in COMPLETED status. */
  completedSteps: number;

  /** Total steps in the workflow (always 13). */
  totalSteps: number;

  /** Progress percentage (completedSteps / totalSteps × 100), rounded. */
  progressPercent: number;
}
