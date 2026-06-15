// ============================================================
// src/application/commands/command-types.ts
//
// Command type definitions for the Trading Process Application.
//
// Every command is a plain object with a `type` discriminant.
// Command handlers receive a command and a set of dependencies.
//
// ============================================================

import type {
  SessionId,
  WorkflowStepId,
  StepInputs,
  StepOutputs,
  Timeframe,
  SessionOutcome,
} from '../../domain';

import type { InstrumentType } from '../../instruments';

import type { SessionRepository } from '../ports/session-repository-port';
import type { Clock } from '../ports/clock-port';
import type { EventBus } from '../events/event-bus';

// ============================================================
// Handlers Dependencies
// ============================================================

/**
 * Dependencies shared by all command handlers.
 */
export interface HandlerDeps {
  sessionRepo: SessionRepository;
  clock: Clock;
  eventBus: EventBus;
}

// ============================================================
// Session Commands
// ============================================================

export interface CreateSessionCommand {
  type: 'CREATE_SESSION';
  payload: {
    instrument: InstrumentType;
    timeframe: Timeframe;
  };
}

export interface AbandonSessionCommand {
  type: 'ABANDON_SESSION';
  payload: {
    sessionId: SessionId;
    reason: string | null;
  };
}

// ============================================================
// Workflow Commands
// ============================================================

export interface StartStepCommand {
  type: 'START_STEP';
  payload: {
    sessionId: SessionId;
    stepId: WorkflowStepId;
  };
}

export interface CompleteStepCommand {
  type: 'COMPLETE_STEP';
  payload: {
    sessionId: SessionId;
    stepId: WorkflowStepId;
    inputs: StepInputs;
    outputs: StepOutputs;
  };
}

export interface EditStepCommand {
  type: 'EDIT_STEP';
  payload: {
    sessionId: SessionId;
    stepId: WorkflowStepId;
  };
}

export interface AbandonStepCommand {
  type: 'ABANDON_STEP';
  payload: {
    sessionId: SessionId;
    stepId: WorkflowStepId;
  };
}

// ============================================================
// Journal Commands
// ============================================================

export interface CreateJournalEntryCommand {
  type: 'CREATE_JOURNAL_ENTRY';
  payload: {
    sessionId: SessionId;
    sessionOutcome: SessionOutcome;
    processReflection: string;
    emotionalState: string | null;
    whatWentWell: string;
    whatToImprove: string;
    keyLesson: string;
  };
}

// ============================================================
// Command Union Type
// ============================================================

/**
 * Discriminated union of all commands.
 * Use `switch (command.type)` for exhaustive narrowing.
 */
export type Command =
  | CreateSessionCommand
  | AbandonSessionCommand
  | StartStepCommand
  | CompleteStepCommand
  | EditStepCommand
  | AbandonStepCommand
  | CreateJournalEntryCommand;

// ============================================================
// Command Handler Type
// ============================================================

/**
 * A command handler takes a command and dependencies,
 * executes the use-case, and returns a result.
 *
 * The Result type uses unknown for the success type because
 * different commands return different DTOs. Callers narrow
 * based on the command type.
 */
import type { Result, AppError } from '../errors';

export type CommandHandler<T extends Command = Command> = (
  command: T,
  deps: HandlerDeps,
) => Result<unknown, AppError>;

/**
 * Registry mapping command types to their handlers.
 */
export type CommandHandlerRegistry = {
  [K in Command['type']]: CommandHandler<Extract<Command, { type: K }>>;
};
