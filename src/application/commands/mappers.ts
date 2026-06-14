// ============================================================
// src/application/commands/mappers.ts
//
// DTO conversion functions — transform domain types to DTOs.
//
// Pure functions. No side effects.
// Every domain type has a corresponding to*DTO function.
// ============================================================

import type {
  AnalysisSession,
  WorkflowStep,
  ValidationResult,
  JournalEntry,
  SessionScore,
  Timeframe,
  SessionStatus,
  WorkflowStepId,
} from '../../domain';

import { getWorkflowStep, getSessionProgress } from '../../domain';

import type {
  ValidationResultDTO,
  StepDTO,
  JournalDTO,
  ScoreDTO,
  SessionDTO,
  SessionSummaryDTO,
} from '../dtos';

import { getScoreBucketLabel } from '../dtos';

// ============================================================
// Helpers
// ============================================================

function dateToISO(d: Date | null | undefined): string | null {
  if (!d) return null;
  return d.toISOString();
}

function enumToString(value: string | null | undefined): string | null {
  return value ?? null;
}

// ============================================================
// ValidationResult → ValidationResultDTO
// ============================================================

export function toValidationResultDTO(vr: ValidationResult): ValidationResultDTO {
  return {
    validationId: vr.validationId,
    validationName: vr.validationName,
    passed: vr.passed,
    message: vr.message,
    severity: vr.severity,
    validatedAt: vr.validatedAt.toISOString(),
  };
}

// ============================================================
// WorkflowStep → StepDTO
// ============================================================

export function toStepDTO(step: WorkflowStep): StepDTO {
  const def = getWorkflowStep(step.stepId);
  return {
    stepEntityId: step.stepEntityId,
    sessionId: step.sessionId,
    stepId: step.stepId,
    sequenceNumber: step.sequenceNumber,
    status: step.status,
    inputs: step.inputs ? (step.inputs.data as unknown as Record<string, unknown>) : null,
    outputs: step.outputs ? (step.outputs.data as unknown as Record<string, unknown>) : null,
    validationResults: step.validationResults.map(toValidationResultDTO),
    startedAt: dateToISO(step.startedAt),
    completedAt: dateToISO(step.completedAt),
    invalidatedAt: dateToISO(step.invalidatedAt),
    notes: step.notes,
    title: def.title,
  };
}

// ============================================================
// JournalEntry → JournalDTO
// ============================================================

export function toJournalDTO(entry: JournalEntry): JournalDTO {
  return {
    journalId: entry.journalId,
    sessionId: entry.sessionId,
    sessionOutcome: entry.sessionOutcome,
    processReflection: entry.processReflection,
    emotionalState: entry.emotionalState,
    whatWentWell: entry.whatWentWell,
    whatToImprove: entry.whatToImprove,
    keyLesson: entry.keyLesson,
    createdAt: entry.createdAt.toISOString(),
  };
}

// ============================================================
// SessionScore → ScoreDTO
// ============================================================

export function toScoreDTO(score: SessionScore, isFinal: boolean, sessionId?: string): ScoreDTO {
  return {
    sessionId: sessionId ?? '',
    totalScore: score.totalScore,
    workflowComplianceScore: score.workflowComplianceScore,
    stepCompletionQualityScore: score.stepCompletionQualityScore,
    processAdherenceScore: score.processAdherenceScore,
    invalidationPenalty: score.invalidationPenalty,
    perStepScores: score.perStepScores as Record<string, number>,
    bucketLabel: getScoreBucketLabel(score.totalScore),
    isFinal,
    scoredAt: score.scoredAt.toISOString(),
  };
}

// ============================================================
// AnalysisSession → SessionDTO
// ============================================================

export function toSessionDTO(
  session: AnalysisSession,
  isScoreFinal?: boolean,
): SessionDTO {
  const progress = getSessionProgress(session);

  return {
    sessionId: session.sessionId,
    instrument: session.instrument,
    timeframe: session.timeframe,
    status: session.status,
    startedAt: session.startedAt.toISOString(),
    completedAt: dateToISO(session.completedAt),
    abandonedAt: dateToISO(session.abandonedAt),
    steps: session.steps.map(toStepDTO),
    currentStepNumber: session.currentStepNumber,
    invalidationCount: session.invalidationCount,
    journalEntries: session.journalEntries.map(toJournalDTO),
    score: session.score
      ? toScoreDTO(session.score, isScoreFinal ?? session.status === 'COMPLETED', session.sessionId)
      : null,
    completedSteps: progress.completedSteps,
    totalSteps: progress.totalSteps,
    progressPercent: progress.percentage,
    validationResults: [],
  };
}

// ============================================================
// AnalysisSession → SessionSummaryDTO
// ============================================================

export function toSessionSummaryDTO(session: AnalysisSession): SessionSummaryDTO {
  const progress = getSessionProgress(session);

  return {
    sessionId: session.sessionId,
    instrument: session.instrument,
    timeframe: session.timeframe,
    status: session.status,
    startedAt: session.startedAt.toISOString(),
    completedSteps: progress.completedSteps,
    totalSteps: progress.totalSteps,
    progressPercent: progress.percentage,
    currentStepId:
      session.status === 'IN_PROGRESS' ? progress.currentStepId : null,
    totalScore: session.score?.totalScore ?? null,
    scoreBucketLabel: session.score
      ? getScoreBucketLabel(session.score.totalScore)
      : null,
  };
}
