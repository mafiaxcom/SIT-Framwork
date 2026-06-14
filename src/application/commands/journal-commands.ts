// ============================================================
// src/application/commands/journal-commands.ts
//
// Journal command handlers.
//
// UC-J1: CreateJournalEntry — creates a journal entry at Step 13
// and completes the journal step.
//
// The journal entry is constructed in the application layer
// (pure data assembly, not business logic) and passed as inputs
// to CompleteStep for step 13 (journal_and_score).
// ============================================================

import { isLastWorkflowStep } from '../../domain';

import type { AnalysisSession, JournalEntry, SessionId, StepEntityId } from '../../domain';

import {
  SESSION_NOT_FOUND,
  SESSION_NOT_AT_JOURNAL_STEP,
  JOURNAL_FIELD_REQUIRED,
  success,
  failure,
} from '../errors';

import type {
  CreateJournalEntryCommand,
  CompleteStepCommand,
  HandlerDeps,
} from './command-types';

import { handleCompleteStep } from './workflow-commands';

/**
 * Validate that the session is at the journal step.
 */
function isSessionAtJournalStep(session: AnalysisSession): boolean {
  // Session must be IN_PROGRESS and on step 13
  if (session.status !== 'IN_PROGRESS') return false;

  const journalStep = session.steps.find(
    (s) => s.stepId === 'journal_and_score',
  );
  if (!journalStep) return false;

  return journalStep.status === 'IN_PROGRESS';
}

/**
 * Create a journal entry and complete the journal step.
 *
 * Flow:
 *   1. Find session.
 *   2. Validate session is at step 13.
 *   3. Validate required journal fields.
 *   4. Construct journal entry data as step inputs.
 *   5. Delegate to CompleteStep for journal_and_score.
 *   6. Return SessionDTO.
 */
export function handleCreateJournalEntry(
  command: CreateJournalEntryCommand,
  deps: HandlerDeps,
) {
  const {
    sessionId,
    sessionOutcome,
    processReflection,
    emotionalState,
    whatWentWell,
    whatToImprove,
    keyLesson,
  } = command.payload;

  // 1. Find session
  const session = deps.sessionRepo.findById(sessionId);
  if (!session) {
    return failure(SESSION_NOT_FOUND);
  }

  // 2. Validate session is at step 13
  if (!isSessionAtJournalStep(session)) {
    return failure(SESSION_NOT_AT_JOURNAL_STEP);
  }

  // 3. Validate required journal fields
  if (!processReflection || processReflection.trim().length === 0) {
    return failure(JOURNAL_FIELD_REQUIRED, { field: 'processReflection' });
  }
  if (!whatWentWell || whatWentWell.trim().length === 0) {
    return failure(JOURNAL_FIELD_REQUIRED, { field: 'whatWentWell' });
  }
  if (!whatToImprove || whatToImprove.trim().length === 0) {
    return failure(JOURNAL_FIELD_REQUIRED, { field: 'whatToImprove' });
  }
  if (!keyLesson || keyLesson.trim().length === 0) {
    return failure(JOURNAL_FIELD_REQUIRED, { field: 'keyLesson' });
  }

  // 4. Construct journal data as step inputs for journal_and_score
  const completeStepCommand: CompleteStepCommand = {
    type: 'COMPLETE_STEP',
    payload: {
      sessionId,
      stepId: 'journal_and_score',
      inputs: {
        stepId: 'journal_and_score',
        data: {
          priorStepEntityId: '' as StepEntityId,
          sessionOutcome,
          processReflection,
          emotionalState: emotionalState ?? null,
          whatWentWell,
          whatToImprove,
          keyLesson,
        },
      },
      outputs: {
        stepId: 'journal_and_score',
        data: {
          sessionOutcome,
          processReflection,
          emotionalState: emotionalState ?? null,
          whatWentWell,
          whatToImprove,
          keyLesson,
        },
      },
    },
  };

  // 5. Delegate to CompleteStep
  return handleCompleteStep(completeStepCommand, deps);
}
