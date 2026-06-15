// ============================================================
// src/domain/session.ts
//
// Session domain functions for the Trading Process Application.
//
// Governs AnalysisSession lifecycle and WorkflowStep state
// transitions per STATE_MACHINE.md:
//   - Session states: IN_PROGRESS, COMPLETED, ABANDONED
//   - Step states: LOCKED, AVAILABLE, IN_PROGRESS, COMPLETED,
//     INVALIDATED
//   - Invalidation cascade: editing a completed step
//     invalidates all downstream steps
//
// Pure functions — no side effects, no storage, no UI.
// Every function returns a new AnalysisSession instance
// without mutating the input.
// ============================================================

import {
  type WorkflowStepId,
  type AnalysisSession,
  type WorkflowStep,
  type StepInputs,
  type StepOutputs,
  type ValidationResult,
  type Timeframe,
  StepStatus,
  SessionStatus,
} from './types';

import type { InstrumentType } from '../instruments';

import {
  getWorkflowStep,
  getWorkflowStepBySequence,
  getAllWorkflowSteps,
  isLastWorkflowStep,
} from './workflow';

// ============================================================
// Helpers
// ============================================================

/**
 * Deep-clone a session. All mutation is applied to the clone.
 * The original session is never modified.
 */
function cloneSession(session: AnalysisSession): AnalysisSession {
  return structuredClone(session);
}

/**
 * Compute the first non-COMPLETED step's sequence number.
 * If all 13 steps are COMPLETED, returns 13.
 */
function computeCurrentStepNumber(steps: WorkflowStep[]): number {
  for (let i = 0; i < steps.length; i++) {
    if (steps[i].status !== StepStatus.COMPLETED) {
      return steps[i].sequenceNumber;
    }
  }
  return 13;
}

/**
 * Count how many steps are in COMPLETED status.
 */
function countCompletedSteps(steps: WorkflowStep[]): number {
  return steps.filter((s) => s.status === StepStatus.COMPLETED).length;
}

/**
 * Check whether every step with a sequence number less than the
 * given threshold is in COMPLETED status.
 */
function areAllPriorStepsCompleted(
  steps: WorkflowStep[],
  sequenceNumber: number,
): boolean {
  for (let i = 0; i < steps.length; i++) {
    if (steps[i].sequenceNumber < sequenceNumber && steps[i].status !== StepStatus.COMPLETED) {
      return false;
    }
  }
  return true;
}

/**
 * Generate a unique identifier string.
 */
function createId(): string {
  return crypto.randomUUID();
}

// ============================================================
// Session Lifecycle
// ============================================================

/**
 * Create a new AnalysisSession with all 13 steps initialised.
 *
 * Step 1 (htf_bias) starts as AVAILABLE. All other steps start
 * as LOCKED.
 *
 * @param instrument  The trading instrument.
 * @param timeframe   The selected higher timeframe.
 * @returns            A new session in IN_PROGRESS status.
 */
export function createSession(
  instrument: InstrumentType,
  timeframe: Timeframe,
): AnalysisSession {
  const sessionId = createId() as string & { readonly __brand: 'SessionId' };
  const now = new Date();
  const workflowDefs = getAllWorkflowSteps();

  const steps: WorkflowStep[] = workflowDefs.map((def, index) => ({
    stepEntityId: createId() as string & { readonly __brand: 'StepEntityId' },
    sessionId,
    stepId: def.id,
    sequenceNumber: def.sequenceNumber,
    status: index === 0 ? StepStatus.AVAILABLE : StepStatus.LOCKED,
    inputs: null,
    outputs: null,
    validationResults: [],
    startedAt: null,
    completedAt: null,
    invalidatedAt: null,
    notes: null,
  }));

  return {
    sessionId,
    instrument,
    timeframe,
    status: SessionStatus.IN_PROGRESS,
    startedAt: now,
    completedAt: null,
    abandonedAt: null,
    steps,
    currentStepNumber: 1,
    invalidationCount: 0,
    journalEntries: [],
    score: null,
  };
}

/**
 * Abandon a session. No further modifications are permitted.
 *
 * Guard: session must be in IN_PROGRESS status.
 *
 * @param session  The session to abandon.
 * @returns         A new session with status ABANDONED.
 */
export function abandonSession(session: AnalysisSession): AnalysisSession {
  if (session.status !== SessionStatus.IN_PROGRESS) {
    throw new Error(
      `Cannot abandon session '${session.sessionId}': ` +
      `session is in '${session.status}' status. Only IN_PROGRESS sessions can be abandoned.`,
    );
  }

  const clone = cloneSession(session);
  clone.status = SessionStatus.ABANDONED;
  clone.abandonedAt = new Date();
  return clone;
}

/**
 * Mark a session as completed.
 *
 * Guard: the session must be in IN_PROGRESS status.
 * Guard: all 13 steps must be in COMPLETED status.
 *
 * @param session  The session to complete.
 * @returns         A new session with status COMPLETED.
 */
export function completeSession(session: AnalysisSession): AnalysisSession {
  if (session.status !== SessionStatus.IN_PROGRESS) {
    throw new Error(
      `Cannot complete session '${session.sessionId}': ` +
      `session is in '${session.status}' status. Only IN_PROGRESS sessions can be completed.`,
    );
  }

  const completedCount = countCompletedSteps(session.steps);
  if (completedCount !== 13) {
    throw new Error(
      `Cannot complete session '${session.sessionId}': ` +
      `only ${completedCount} of 13 steps are COMPLETED. ` +
      'All 13 steps must be completed before the session can be completed.',
    );
  }

  const clone = cloneSession(session);
  clone.status = SessionStatus.COMPLETED;
  clone.completedAt = new Date();
  clone.currentStepNumber = 13;
  return clone;
}

// ============================================================
// Step Transitions
// ============================================================

/**
 * Start working on a step.
 *
 * Guard: step must be in AVAILABLE status.
 * Guard: all prior steps must be COMPLETED.
 *
 * @param session  The current session.
 * @param stepId   The step to activate.
 * @returns         A new session with the step in IN_PROGRESS.
 */
export function startStep(
  session: AnalysisSession,
  stepId: WorkflowStepId,
): AnalysisSession {
  if (session.status !== SessionStatus.IN_PROGRESS) {
    throw new Error(
      `Cannot start step '${stepId}': session '${session.sessionId}' ` +
      `is in '${session.status}' status. Session must be IN_PROGRESS.`,
    );
  }

  const def = getWorkflowStep(stepId);

  if (!areAllPriorStepsCompleted(session.steps, def.sequenceNumber)) {
    throw new Error(
      `Cannot start step '${stepId}': not all prior steps are COMPLETED. ` +
      'All preceding steps must be completed before this step can be started.',
    );
  }

  const clone = cloneSession(session);
  const stepIndex = def.sequenceNumber - 1;
  const step = clone.steps[stepIndex];

  if (step.status !== StepStatus.AVAILABLE) {
    throw new Error(
      `Cannot start step '${stepId}': step is in '${step.status}' status. ` +
      'Only AVAILABLE steps can be started.',
    );
  }

  step.status = StepStatus.IN_PROGRESS;
  step.startedAt = new Date();
  clone.currentStepNumber = computeCurrentStepNumber(clone.steps);
  return clone;
}

/**
 * Complete a step with validated inputs and outputs.
 *
 * Guard: step must be in IN_PROGRESS status.
 * Guard: all prior steps must be COMPLETED.
 *
 * When a step is completed:
 *   1. Its inputs, outputs, and validation results are recorded.
 *   2. The next step (if any) transitions LOCKED→AVAILABLE or
 *      INVALIDATED→AVAILABLE.
 *   3. If the completed step is the last (journal_and_score),
 *      the session transitions to COMPLETED.
 *
 * @param session            The current session.
 * @param stepId             The step to complete.
 * @param inputs             The validated step inputs.
 * @param outputs            The structured step outputs.
 * @param validationResults  The validation results (default empty).
 * @returns                   A new session with the step COMPLETED.
 */
export function completeStep(
  session: AnalysisSession,
  stepId: WorkflowStepId,
  inputs: StepInputs,
  outputs: StepOutputs,
  validationResults: ValidationResult[] = [],
): AnalysisSession {
  if (session.status !== SessionStatus.IN_PROGRESS) {
    throw new Error(
      `Cannot complete step '${stepId}': session '${session.sessionId}' ` +
      `is in '${session.status}' status. Session must be IN_PROGRESS.`,
    );
  }

  const def = getWorkflowStep(stepId);

  if (!areAllPriorStepsCompleted(session.steps, def.sequenceNumber)) {
    throw new Error(
      `Cannot complete step '${stepId}': not all prior steps are COMPLETED. ` +
      'All preceding steps must be completed before this step can be completed.',
    );
  }

  const clone = cloneSession(session);
  const stepIndex = def.sequenceNumber - 1;
  const step = clone.steps[stepIndex];

  if (step.status !== StepStatus.IN_PROGRESS) {
    throw new Error(
      `Cannot complete step '${stepId}': step is in '${step.status}' status. ` +
      'Only IN_PROGRESS steps can be completed.',
    );
  }

  // ── Enforce monotonic completedAt ─────────────────────
  const now = new Date();
  if (stepIndex > 0) {
    const priorStep = clone.steps[stepIndex - 1];
    if (
      priorStep.completedAt &&
      priorStep.status === StepStatus.COMPLETED &&
      now.getTime() < priorStep.completedAt.getTime()
    ) {
      throw new Error(
        `Cannot complete step '${stepId}': completedAt (${now.toISOString()}) ` +
        `is before prior step's completedAt (${priorStep.completedAt.toISOString()}). ` +
        'Timestamps must be monotonically non-decreasing.',
      );
    }
  }

  // ── Record inputs, outputs, validation results (defensive clone) ──
  step.inputs = structuredClone(inputs);
  step.outputs = structuredClone(outputs);
  step.validationResults = structuredClone(validationResults);
  step.status = StepStatus.COMPLETED;
  step.completedAt = now;

  // ── Unlock the next step if it exists ───────────────────
  const nextSequenceNumber = def.sequenceNumber + 1;
  if (nextSequenceNumber <= 13) {
    const nextStep = clone.steps[nextSequenceNumber - 1];
    if (
      nextStep.status === StepStatus.LOCKED ||
      nextStep.status === StepStatus.INVALIDATED
    ) {
      nextStep.status = StepStatus.AVAILABLE;
    }
  }

  // ── Complete the session if step 13 was completed ───────
  if (isLastWorkflowStep(stepId)) {
    clone.status = SessionStatus.COMPLETED;
    clone.completedAt = new Date();
  }

  clone.currentStepNumber = computeCurrentStepNumber(clone.steps);
  return clone;
}

/**
 * Abandon changes on a step, returning it to AVAILABLE status.
 *
 * This is the inverse of startStep() — it un-starts a step
 * without recording any data, allowing the trader to start
 * fresh on that step later.
 *
 * Guard: session must be in IN_PROGRESS status.
 * Guard: step must be in IN_PROGRESS status.
 *
 * @param session  The current session.
 * @param stepId   The step to reset.
 * @returns         A new session with the step in AVAILABLE.
 */
export function abandonStep(
  session: AnalysisSession,
  stepId: WorkflowStepId,
): AnalysisSession {
  if (session.status !== SessionStatus.IN_PROGRESS) {
    throw new Error(
      `Cannot abandon step '${stepId}': session '${session.sessionId}' ` +
      `is in '${session.status}' status. Session must be IN_PROGRESS.`,
    );
  }

  const def = getWorkflowStep(stepId);

  if (!areAllPriorStepsCompleted(session.steps, def.sequenceNumber)) {
    throw new Error(
      `Cannot abandon step '${stepId}': not all prior steps are COMPLETED. ` +
      'All preceding steps must be completed before this step can be abandoned.',
    );
  }

  const clone = cloneSession(session);
  const stepIndex = def.sequenceNumber - 1;
  const step = clone.steps[stepIndex];

  if (step.status !== StepStatus.IN_PROGRESS) {
    throw new Error(
      `Cannot abandon step '${stepId}': step is in '${step.status}' status. ` +
      'Only IN_PROGRESS steps can be abandoned.',
    );
  }

  step.status = StepStatus.AVAILABLE;
  step.startedAt = null;
  clone.currentStepNumber = computeCurrentStepNumber(clone.steps);
  return clone;
}

/**
 * Mark a single step as INVALIDATED.
 *
 * The step's output data is retained for reference but the
 * step cannot be progressed further until re-completed.
 *
 * @param session  The current session.
 * @param stepId   The step to invalidate.
 * @returns         A new session with the step INVALIDATED.
 */
export function invalidateStep(
  session: AnalysisSession,
  stepId: WorkflowStepId,
): AnalysisSession {
  if (session.status !== SessionStatus.IN_PROGRESS) {
    throw new Error(
      `Cannot invalidate step '${stepId}': session '${session.sessionId}' ` +
      `is in '${session.status}' status. Session must be IN_PROGRESS.`,
    );
  }

  const def = getWorkflowStep(stepId);
  const clone = cloneSession(session);
  const step = clone.steps[def.sequenceNumber - 1];

  if (step.status === StepStatus.COMPLETED || step.status === StepStatus.IN_PROGRESS) {
    step.status = StepStatus.INVALIDATED;
    step.invalidatedAt = new Date();
  }
  // If the step is already INVALIDATED this is a no-op (per
  // the state machine: INVALIDATED → INVALIDATED is stable).

  clone.currentStepNumber = computeCurrentStepNumber(clone.steps);
  return clone;
}

// ============================================================
// Invalidation Cascade
// ============================================================

/**
 * Initiate the invalidation cascade from the given step.
 *
 * When a COMPLETED step is reopened for editing:
 *   1. The edited step transitions COMPLETED → IN_PROGRESS.
 *   2. All steps after it transition to INVALIDATED
 *      (invalidation cascade, rule C1).
 *   3. Steps before the edited step remain unchanged (rule C4).
 *   4. The invalidation count is incremented.
 *
 * Guard: the step must be in COMPLETED status.
 * Guard: the session must be in IN_PROGRESS status.
 *
 * @param session  The current session.
 * @param stepId   The step being reopened for editing.
 * @returns         A new session with cascade applied.
 */
export function invalidateFromStep(
  session: AnalysisSession,
  stepId: WorkflowStepId,
): AnalysisSession {
  if (session.status !== SessionStatus.IN_PROGRESS) {
    throw new Error(
      `Cannot invalidate from step '${stepId}': session '${session.sessionId}' ` +
      `is in '${session.status}' status. Session must be IN_PROGRESS.`,
    );
  }

  const def = getWorkflowStep(stepId);
  const clone = cloneSession(session);
  const editedStep = clone.steps[def.sequenceNumber - 1];

  if (editedStep.status !== StepStatus.COMPLETED) {
    throw new Error(
      `Cannot invalidate from step '${stepId}': step is in '${editedStep.status}' status. ` +
      'Only COMPLETED steps can be reopened for editing.',
    );
  }

  // ── Step 1: Reopen the edited step for editing ──────────
  editedStep.status = StepStatus.IN_PROGRESS;
  editedStep.startedAt = new Date();

  // ── Step 2: Invalidate all downstream steps ─────────────
  for (let i = def.sequenceNumber; i < 13; i++) {
    const downstreamStep = clone.steps[i]; // i is 0-indexed array position
    if (downstreamStep.status === StepStatus.COMPLETED || downstreamStep.status === StepStatus.IN_PROGRESS) {
      downstreamStep.status = StepStatus.INVALIDATED;
      downstreamStep.invalidatedAt = new Date();
    }
  }

  // ── Step 3: Update session metadata ─────────────────────
  clone.invalidationCount = clone.invalidationCount + 1;
  clone.currentStepNumber = computeCurrentStepNumber(clone.steps);
  return clone;
}

// ============================================================
// Query Functions
// ============================================================

/**
 * Return all steps that can currently be worked on.
 * A step is "available" if it is in AVAILABLE status and all
 * prior steps are COMPLETED.
 */
export function getAvailableSteps(session: AnalysisSession): WorkflowStep[] {
  if (session.status !== SessionStatus.IN_PROGRESS) {
    return [];
  }
  return session.steps.filter(
    (s) => s.status === StepStatus.AVAILABLE,
  );
}

/**
 * Return the first non-COMPLETED step's definition.
 * Throws if all steps are COMPLETED (caller should detect
 * session completion via completeSession instead).
 */
export function getCurrentStep(
  session: AnalysisSession,
): WorkflowStep {
  if (session.status === SessionStatus.COMPLETED) {
    throw new Error(
      `Session '${session.sessionId}' is COMPLETED. No current step.`,
    );
  }
  if (session.status === SessionStatus.ABANDONED) {
    throw new Error(
      `Session '${session.sessionId}' is ABANDONED. No current step.`,
    );
  }

  for (const step of session.steps) {
    if (step.status !== StepStatus.COMPLETED) {
      return step;
    }
  }

  // All steps completed but session not marked completed —
  // should not happen under normal operation.
  throw new Error(
    `Session '${session.sessionId}' has all steps COMPLETED but is not ` +
    'marked COMPLETED. Call completeSession() to finalise.',
  );
}

/**
 * Check whether the given step can be completed.
 *
 * Conditions:
 *   1. The step is in IN_PROGRESS status.
 *   2. All prior steps are COMPLETED.
 */
export function canCompleteStep(
  session: AnalysisSession,
  stepId: WorkflowStepId,
): boolean {
  if (session.status !== SessionStatus.IN_PROGRESS) {
    return false;
  }

  const def = getWorkflowStep(stepId);
  const stepIndex = def.sequenceNumber - 1;
  const step = session.steps[stepIndex];

  if (step.status !== StepStatus.IN_PROGRESS) {
    return false;
  }

  return areAllPriorStepsCompleted(session.steps, def.sequenceNumber);
}

/**
 * Check whether the given step can be started.
 *
 * Conditions:
 *   1. The step is in AVAILABLE status.
 *   2. All prior steps are COMPLETED.
 */
export function canStartStep(
  session: AnalysisSession,
  stepId: WorkflowStepId,
): boolean {
  if (session.status !== SessionStatus.IN_PROGRESS) {
    return false;
  }

  const def = getWorkflowStep(stepId);
  const stepIndex = def.sequenceNumber - 1;
  const step = session.steps[stepIndex];

  if (step.status !== StepStatus.AVAILABLE) {
    return false;
  }

  return areAllPriorStepsCompleted(session.steps, def.sequenceNumber);
}

/**
 * Return session progress information.
 */
export function getSessionProgress(
  session: AnalysisSession,
): {
  completedSteps: number;
  totalSteps: number;
  currentStepId: WorkflowStepId;
  percentage: number;
} {
  const totalSteps = 13;
  const completedCount = countCompletedSteps(session.steps);

  let currentStepId: WorkflowStepId;
  try {
    const currentStep = getCurrentStep(session);
    currentStepId = currentStep.stepId;
  } catch {
    currentStepId = 'journal_and_score' as WorkflowStepId;
  }

  return {
    completedSteps: completedCount,
    totalSteps,
    currentStepId,
    percentage: Math.round((completedCount / totalSteps) * 100),
  };
}
