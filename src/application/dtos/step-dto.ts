// ============================================================
// src/application/dtos/step-dto.ts
//
// StepDTO — a user-safe serialisable representation of a single
// WorkflowStep within an AnalysisSession.
//
// Rules:
//   - Plain object (no methods, no classes).
//   - Primitive types only (string, number, boolean, null).
//   - ISO 8601 strings for all dates.
//   - No branded types, no enums.
// ============================================================

import type { ValidationResultDTO } from './validation-result-dto';

/**
 * DTO for a single workflow step.
 *
 * Derived from domain WorkflowStep:
 *   - stepEntityId → stepEntityId (string)
 *   - sessionId → sessionId (string)
 *   - stepId → stepId (string)
 *   - sequenceNumber → sequenceNumber (number)
 *   - status → status (string — enum name)
 *   - inputs → inputs (Record<string, unknown> | null)
 *   - outputs → outputs (Record<string, unknown> | null)
 *   - validationResults → validationResults (ValidationResultDTO[])
 *   - startedAt, completedAt, invalidatedAt → ISO 8601 strings
 *   - notes → notes (string | null)
 */
export interface StepDTO {
  /** Step entity identifier (string, not branded). */
  stepEntityId: string;

  /** Session identifier this step belongs to (string, not branded). */
  sessionId: string;

  /** Which of the 13 workflow steps this is (e.g. 'htf_bias', 'trade_entry'). */
  stepId: string;

  /** Ordinal position in the workflow (1-13). */
  sequenceNumber: number;

  /** Step status as an uppercase string (e.g. 'LOCKED', 'AVAILABLE', 'IN_PROGRESS', 'COMPLETED', 'INVALIDATED'). */
  status: string;

  /** The step's input data as a plain object, or null if not yet provided. */
  inputs: Record<string, unknown> | null;

  /** The step's output data as a plain object, or null if not yet produced. */
  outputs: Record<string, unknown> | null;

  /** Validation results recorded for this step. */
  validationResults: ValidationResultDTO[];

  /** When the step was started, as an ISO 8601 string, or null. */
  startedAt: string | null;

  /** When the step was completed, as an ISO 8601 string, or null. */
  completedAt: string | null;

  /** When the step was invalidated, as an ISO 8601 string, or null. */
  invalidatedAt: string | null;

  /** Optional user notes attached to this step. */
  notes: string | null;

  /** Human-readable title of this step (from workflow definition). */
  title: string;
}
