// ============================================================
// src/application/commands/command-dispatcher.ts
//
// Command Dispatcher — routes commands to their handlers by type.
//
// Provides:
//   - createCommandDispatcher() — registers all handlers and
//     returns a dispatch function.
//   - dispatch() — takes a command, routes to the correct
//     handler, and returns the result.
//
// ============================================================

import type {
  Command,
  CommandHandlerRegistry,
  HandlerDeps,
} from './command-types';

import { handleCreateSession, handleAbandonSession } from './session-commands';
import {
  handleStartStep,
  handleCompleteStep,
  handleEditStep,
  handleAbandonStep,
} from './workflow-commands';
import { handleCreateJournalEntry } from './journal-commands';

import type { Result, AppError } from '../errors';

/**
 * Build the command handler registry with all handlers.
 */
function buildRegistry(deps: HandlerDeps): CommandHandlerRegistry {
  return {
    CREATE_SESSION: (cmd) => handleCreateSession(cmd as any, deps),
    ABANDON_SESSION: (cmd) => handleAbandonSession(cmd as any, deps),
    START_STEP: (cmd) => handleStartStep(cmd as any, deps),
    COMPLETE_STEP: (cmd) => handleCompleteStep(cmd as any, deps),
    EDIT_STEP: (cmd) => handleEditStep(cmd as any, deps),
    ABANDON_STEP: (cmd) => handleAbandonStep(cmd as any, deps),
    CREATE_JOURNAL_ENTRY: (cmd) => handleCreateJournalEntry(cmd as any, deps),
  };
}

/**
 * Dispatch a command to the appropriate handler.
 *
 * @param command  The command to dispatch.
 * @param deps     Shared dependencies (repo, clock, event bus).
 * @returns        The result from the matched handler.
 */
export function dispatch(
  command: Command,
  deps: HandlerDeps,
): Result<unknown, AppError> {
  const registry = buildRegistry(deps);
  const handler = registry[command.type] as (cmd: Command) => Result<unknown, AppError>;
  return handler(command);
}

/**
 * Create a dispatch function with pre-bound dependencies.
 *
 * Usage:
 *   const deps = { sessionRepo, clock, eventBus };
 *   const cmd = { type: 'CREATE_SESSION', payload: { ... } };
 *   const result = createDispatcher(deps)(cmd);
 */
export function createDispatcher(deps: HandlerDeps) {
  return (command: Command): Result<unknown, AppError> => {
    return dispatch(command, deps);
  };
}
