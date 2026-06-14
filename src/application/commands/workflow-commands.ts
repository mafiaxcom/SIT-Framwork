// ============================================================
// src/application/commands/workflow-commands.ts
//
// Workflow command handlers:
//   - UC-W1: StartStep
//   - UC-W2: CompleteStep  (with validation + optional scoring)
//   - UC-W3: EditStep (InvalidateFromStep)
//   - UC-W4: AbandonStep
//
// ============================================================

import {
  startStep as domainStartStep,
  completeStep as domainCompleteStep,
  invalidateFromStep as domainInvalidateFromStep,
  abandonStep as domainAbandonStep,
  calculateScore as domainCalculateScore,
  isLastWorkflowStep,
  validateStepInputs,
  validateStepDependencies,
  validateStepOutputs,
  createStepStartedEvent,
  createStepCompletedEvent,
  createStepsInvalidatedEvent,
  createSessionCompletedEvent,
} from '../../domain';

import type { ValidationResult } from '../../domain';

import {
  SESSION_NOT_FOUND,
  VALIDATION_FAILED,
  DEPENDENCY_FAILED,
  OUTPUT_INVALID,
  SESSION_NOT_AT_JOURNAL_STEP,
  success,
  failure,
  mapDomainError,
  isDomainError,
} from '../errors';

import type {
  StartStepCommand,
  CompleteStepCommand,
  EditStepCommand,
  AbandonStepCommand,
  HandlerDeps,
} from './command-types';

import { toSessionDTO } from './mappers';

// ============================================================
// UC-W1: StartStep
// ============================================================

/**
 * Start working on a step.
 *
 * Validates:
 *   - session exists
 *
 * Delegates to domain.startStep() then persists and emits event.
 * Domain function throws if step is not AVAILABLE or prior steps
 * are not completed.
 */
export function handleStartStep(
  command: StartStepCommand,
  deps: HandlerDeps,
) {
  const { sessionId, stepId } = command.payload;

  // 1. Find session
  const session = deps.sessionRepo.findById(sessionId);
  if (!session) {
    return failure(SESSION_NOT_FOUND);
  }

  // 2. Delegate to domain
  try {
    const updatedSession = domainStartStep(session, stepId);
    const step = updatedSession.steps.find((s) => s.stepId === stepId)!;

    // 3. Persist
    deps.sessionRepo.save(updatedSession);

    // 4. Emit domain event
    const event = createStepStartedEvent(
      updatedSession.sessionId,
      step.stepEntityId,
      stepId,
      step.sequenceNumber,
    );
    deps.eventBus.publish(event);

    // 5. Return DTO
    return success(toSessionDTO(updatedSession));
  } catch (error) {
    if (isDomainError(error)) {
      return failure(mapDomainError(error as Error, 'startStep'));
    }
    throw error;
  }
}

// ============================================================
// UC-W2: CompleteStep
// ============================================================

/**
 * Complete a step with validated inputs, outputs, and validation
 * results.
 *
 * Flow:
 *   1. Find session.
 *   2. Run domain validation (inputs → dependencies → outputs).
 *   3. If validation errors exist, reject with appropriate code.
 *   4. Delegate to domain.completeStep().
 *   5. If last step (step 13), calculate and attach score.
 *   6. Persist.
 *   7. Emit events (STEP_COMPLETED + possibly SESSION_COMPLETED).
 *   8. Return SessionDTO.
 */
export function handleCompleteStep(
  command: CompleteStepCommand,
  deps: HandlerDeps,
) {
  const { sessionId, stepId, inputs, outputs } = command.payload;

  // 1. Find session
  const session = deps.sessionRepo.findById(sessionId);
  if (!session) {
    return failure(SESSION_NOT_FOUND);
  }

  // 2. Find step entity for validation
  const stepDef = session.steps.find((s) => s.stepId === stepId);
  if (!stepDef) {
    return failure(SESSION_NOT_FOUND);
  }
  const stepEntityId = stepDef.stepEntityId;

  // 3. Run domain validation
  const allValidationResults: ValidationResult[] = [];

  // 3a. Validate inputs
  const inputResults = validateStepInputs(stepEntityId, inputs);
  allValidationResults.push(...inputResults);

  const errorInputResults = inputResults.filter(
    (r) => !r.passed && r.severity === 'ERROR',
  );
  if (errorInputResults.length > 0) {
    return failure(VALIDATION_FAILED, {
      validationResults: inputResults,
    });
  }

  // 3b. Validate dependencies
  const depResults = validateStepDependencies(session.steps, stepId);
  allValidationResults.push(...depResults);

  const errorDepResults = depResults.filter(
    (r) => !r.passed && r.severity === 'ERROR',
  );
  if (errorDepResults.length > 0) {
    return failure(DEPENDENCY_FAILED, {
      validationResults: depResults,
    });
  }

  // 3c. Validate outputs
  const outputResults = validateStepOutputs(stepEntityId, outputs);
  allValidationResults.push(...outputResults);

  const errorOutputResults = outputResults.filter(
    (r) => !r.passed && r.severity === 'ERROR',
  );
  if (errorOutputResults.length > 0) {
    return failure(OUTPUT_INVALID, {
      validationResults: outputResults,
    });
  }

  // 4. Delegate to domain
  try {
    let updatedSession = domainCompleteStep(
      session,
      stepId,
      inputs,
      outputs,
      allValidationResults,
    );

    // 5. If last step, calculate and attach score
    if (isLastWorkflowStep(stepId)) {
      const score = domainCalculateScore(updatedSession);
      updatedSession = {
        ...updatedSession,
        score,
      };
    }

    // 6. Persist
    deps.sessionRepo.save(updatedSession);

    // 7. Emit events
    const completedStep = updatedSession.steps.find(
      (s) => s.stepId === stepId,
    )!;

    const stepCompletedEvent = createStepCompletedEvent(
      updatedSession.sessionId,
      completedStep.stepEntityId,
      stepId,
      completedStep.sequenceNumber,
      inputs,
      outputs,
      allValidationResults,
    );
    deps.eventBus.publish(stepCompletedEvent);

    // If session was completed, emit SESSION_COMPLETED
    if (isLastWorkflowStep(stepId)) {
      const sessionCompletedEvent = createSessionCompletedEvent(
        updatedSession.sessionId,
        'COMPLETED',
        updatedSession.score?.totalScore ?? 0,
      );
      deps.eventBus.publish(sessionCompletedEvent);
    }

    // 8. Return DTO
    return success(toSessionDTO(updatedSession, true));
  } catch (error) {
    if (isDomainError(error)) {
      return failure(mapDomainError(error as Error, 'completeStep'));
    }
    throw error;
  }
}

// ============================================================
// UC-W3: EditStep (InvalidateFromStep)
// ============================================================

/**
 * Reopen a completed step for editing, invalidating all
 * downstream steps.
 *
 * Validates:
 *   - session exists
 *
 * Delegates to domain.invalidateFromStep() then persists and
 * emits STEPS_INVALIDATED event.
 */
export function handleEditStep(
  command: EditStepCommand,
  deps: HandlerDeps,
) {
  const { sessionId, stepId } = command.payload;

  // 1. Find session
  const session = deps.sessionRepo.findById(sessionId);
  if (!session) {
    return failure(SESSION_NOT_FOUND);
  }

  // 2. Delegate to domain
  try {
    const updatedSession = domainInvalidateFromStep(session, stepId);

    // 3. Persist
    deps.sessionRepo.save(updatedSession);

    // 4. Emit domain event
    const invalidatedSteps = updatedSession.steps
      .filter((s) => s.status === 'INVALIDATED' && s.invalidatedAt !== null)
      .map((s) => ({
        stepEntityId: s.stepEntityId,
        stepId: s.stepId,
        sequenceNumber: s.sequenceNumber,
      }));

    const event = createStepsInvalidatedEvent(
      updatedSession.sessionId,
      stepId,
      session.steps.find((s) => s.stepId === stepId)?.sequenceNumber ?? 0,
      invalidatedSteps,
    );
    deps.eventBus.publish(event);

    // 5. Return DTO
    return success(toSessionDTO(updatedSession));
  } catch (error) {
    if (isDomainError(error)) {
      return failure(mapDomainError(error as Error, 'invalidateFromStep'));
    }
    throw error;
  }
}

// ============================================================
// UC-W4: AbandonStep
// ============================================================

/**
 * Abandon changes on an IN_PROGRESS step, returning it to
 * AVAILABLE status.
 *
 * Validates:
 *   - session exists
 *
 * Delegates to domain.abandonStep() then persists.
 * No event is emitted for this operation per APPLICATION_ARCHITECTURE.md.
 */
export function handleAbandonStep(
  command: AbandonStepCommand,
  deps: HandlerDeps,
) {
  const { sessionId, stepId } = command.payload;

  // 1. Find session
  const session = deps.sessionRepo.findById(sessionId);
  if (!session) {
    return failure(SESSION_NOT_FOUND);
  }

  // 2. Delegate to domain
  try {
    const updatedSession = domainAbandonStep(session, stepId);

    // 3. Persist
    deps.sessionRepo.save(updatedSession);

    // 4. Return DTO (no event emitted per spec)
    return success(toSessionDTO(updatedSession));
  } catch (error) {
    if (isDomainError(error)) {
      return failure(mapDomainError(error as Error, 'abandonStep'));
    }
    throw error;
  }
}
