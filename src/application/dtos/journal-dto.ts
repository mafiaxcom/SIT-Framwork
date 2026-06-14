// ============================================================
// src/application/dtos/journal-dto.ts
//
// JournalDTO — a user-safe serialisable representation of a
// journal entry created during Step 13 (Journal & Score).
//
// Rules:
//   - Plain object (no methods, no classes).
//   - Primitive types only (string, number, boolean, null).
//   - ISO 8601 strings for all dates.
//   - No branded types, no enums.
// ============================================================

/**
 * DTO for a single journal entry.
 *
 * Derived from domain JournalEntry:
 *   - journalId → journalId (string)
 *   - sessionId → sessionId (string)
 *   - sessionOutcome → sessionOutcome (string — enum name)
 *   - processReflection, emotionalState, whatWentWell,
 *     whatToImprove, keyLesson → same (string | null)
 *   - createdAt → createdAt (ISO 8601 string)
 */
export interface JournalDTO {
  /** Unique identifier for this journal entry (string, not branded). */
  journalId: string;

  /** Session identifier this entry belongs to (string, not branded). */
  sessionId: string;

  /** Session outcome as an uppercase string (e.g. 'SETUP_PLAYED_OUT_AS_PLANNED'). */
  sessionOutcome: string;

  /** Reflection on the overall trading process. */
  processReflection: string;

  /** Emotional state during the trade (optional). */
  emotionalState: string | null;

  /** What went well during the process. */
  whatWentWell: string;

  /** What could be improved next time. */
  whatToImprove: string;

  /** Key lesson learned from this session. */
  keyLesson: string;

  /** When the journal entry was created, as an ISO 8601 string. */
  createdAt: string;
}
