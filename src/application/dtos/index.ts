// ============================================================
// src/application/dtos/index.ts
//
// Application DTOs barrel export.
//
// Re-exports all Data Transfer Object types and helper functions
// used by command/query handlers, state management, and UI.
//
// DTOs are plain objects with primitive-only fields. No methods,
// no classes, no branded types, no enums.
// ============================================================

export type { ValidationResultDTO } from './validation-result-dto';

export type { StepDTO } from './step-dto';

export type { JournalDTO } from './journal-dto';

export type { ScoreDTO } from './score-dto';
export { getScoreBucketLabel } from './score-dto';

export type { SessionDTO } from './session-dto';

export type { SessionSummaryDTO } from './session-summary-dto';
