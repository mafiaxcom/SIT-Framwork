// ============================================================
// src/state/selectors.ts
//
// Selector functions — pure functions that derive data from
// the ApplicationState tree.
//
// Selectors:
//   - Are pure (no side effects)
//   - Derive, reshape, or compute data from state
//   - Do NOT access external stores or services
//   - Return stable references when inputs have not changed
//     (callers may use reference equality for memoization)
// ============================================================

import type { ApplicationState, PresentationState } from './types';
import type { SessionDTO, StepDTO, ScoreDTO } from '../application';

// ============================================================
// Session Selectors
// ============================================================

/**
 * Get the currently active session DTO, or null if none loaded.
 */
export function getActiveSession(
  state: ApplicationState,
): SessionDTO | null {
  return state.activeSession;
}

/**
 * Get the session summary list (sessions shown in the selector).
 */
export function getSessionList(state: ApplicationState) {
  return state.sessionList;
}

// ============================================================
// Workflow Selectors
// ============================================================

/**
 * Get the current workflow step from the active session.
 *
 * Returns null if:
 *   - No session is loaded
 *   - No work area step is set
 *   - The step ID in the work area does not exist in the session
 */
export function getCurrentStep(
  state: ApplicationState,
): StepDTO | null {
  if (!state.activeSession || !state.workArea.stepId) return null;
  return state.activeSession.steps.find(
    (s) => s.stepId === state.workArea.stepId,
  ) ?? null;
}

/**
 * Get workflow progress summary for the active session.
 *
 * Returns null if no session is loaded.
 *
 * Derived from SessionDTO.completedSteps, totalSteps, and
 * progressPercent.
 */
export function getWorkflowProgress(
  state: ApplicationState,
): { completedSteps: number; totalSteps: number; progressPercent: number } | null {
  if (!state.activeSession) return null;
  return {
    completedSteps: state.activeSession.completedSteps,
    totalSteps: state.activeSession.totalSteps,
    progressPercent: state.activeSession.progressPercent,
  };
}

// ============================================================
// Scoring Selectors
// ============================================================

/**
 * Get the current score summary for the active session.
 *
 * Prefers the scoring state's currentScore (which may be
 * provisional during computation), falling back to the
 * score embedded in the active session DTO.
 */
export function getScoreSummary(
  state: ApplicationState,
): {
  totalScore: number | null;
  bucketLabel: string | null;
  isFinal: boolean;
  isComputing: boolean;
} {
  const score: ScoreDTO | null =
    state.scoring.currentScore ?? state.activeSession?.score ?? null;

  return {
    totalScore: score?.totalScore ?? null,
    bucketLabel: score?.bucketLabel ?? null,
    isFinal: score?.isFinal ?? false,
    isComputing: state.scoring.isComputing,
  };
}

// ============================================================
// Processing & Error Selectors
// ============================================================

/**
 * Check whether the application is currently processing a command.
 */
export function isProcessing(state: ApplicationState): boolean {
  return state.isProcessing;
}

/**
 * Get the last operation error details, if any.
 *
 * Returns null if:
 *   - No operation has been performed yet
 *   - The last operation succeeded
 */
export function getApplicationErrors(
  state: ApplicationState,
): { hasError: boolean; code: string | null; message: string | null; displayMessage: string | null } {
  if (!state.lastOperation || state.lastOperation.status === 'success') {
    return { hasError: false, code: null, message: null, displayMessage: null };
  }

  const err = state.lastOperation.error!;
  return {
    hasError: true,
    code: err.code,
    message: err.message,
    displayMessage: err.displayMessage,
  };
}

// ============================================================
// Invalidation Selectors
// ============================================================

/**
 * Check whether an invalidation cascade is currently pending.
 */
export function hasPendingInvalidation(state: ApplicationState): boolean {
  return state.invalidation.isPending;
}

/**
 * Get the IDs of steps invalidated by the current cascade.
 */
export function getInvalidatedStepIds(state: ApplicationState): string[] {
  return state.invalidation.invalidatedStepIds;
}

// ============================================================
// Work Area Selectors
// ============================================================

/**
 * Get validation results for the current work area step.
 */
export function getCurrentValidationResults(state: ApplicationState) {
  return state.workArea.validationResults;
}

// ============================================================
// Presentation Selectors
// ============================================================

/**
 * Get the step panel state for a specific step.
 *
 * Returns undefined if no panel has been initialized for that
 * step ID.
 */
export function getStepPanel(
  state: PresentationState,
  stepId: string,
) {
  return state.stepPanels[stepId];
}

/**
 * Check whether the step panel for the given step ID has
 * unsaved changes (isDirty).
 */
export function isStepFormDirty(
  state: PresentationState,
  stepId: string,
): boolean {
  return state.stepPanels[stepId]?.isDirty ?? false;
}

/**
 * Get the form data for a specific step panel.
 */
export function getStepFormData(
  state: PresentationState,
  stepId: string,
): Record<string, unknown> {
  return state.stepPanels[stepId]?.formData ?? {};
}
