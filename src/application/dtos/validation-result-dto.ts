// ============================================================
// src/application/dtos/validation-result-dto.ts
//
// ValidationResultDTO — a user-safe serialisable representation
// of a single validation check performed on a step's inputs.
//
// Rules:
//   - Plain object (no methods, no classes).
//   - Primitive types only (string, number, boolean, null).
//   - ISO 8601 strings for all dates.
//   - No branded types, no enums.
// ============================================================

/**
 * DTO for a single validation result.
 *
 * Derived from domain ValidationResult:
 *   - validationId → validationId (string)
 *   - validationName → validationName (string)
 *   - passed → passed (boolean)
 *   - message → message (string)
 *   - severity → severity (string — enum name)
 *   - validatedAt → validatedAt (ISO 8601 string)
 */
export interface ValidationResultDTO {
  /** Unique identifier for this validation result (string, not branded). */
  validationId: string;

  /** Machine-readable name of the validation rule that ran. */
  validationName: string;

  /** Whether the validation passed. */
  passed: boolean;

  /** Human-readable message describing the validation outcome. */
  message: string;

  /** Severity level as an uppercase string ('ERROR' | 'WARNING' | 'INFO'). */
  severity: string;

  /** When the validation was performed, as an ISO 8601 string. */
  validatedAt: string;
}
