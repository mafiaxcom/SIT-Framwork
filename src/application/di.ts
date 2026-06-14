// ============================================================
// src/application/di.ts
//
// Dependency injection wiring for the Trading Process Application.
//
// Wires together:
//   - Infrastructure (clock, repository, event store, event bus)
//   - Event handlers (read model updater, persistence handler)
//   - Command dispatcher with handler dependencies
//   - Query dispatcher with repository
//   - StateManager
//
// Usage:
//   const app = createApplication();
//   app.executeCommand({ type: 'CREATE_SESSION', payload: {...} });
// ============================================================

import { InMemorySessionRepository, InMemoryEventStore } from '../infrastructure/persistence';
import { SystemClock } from '../infrastructure/clock';
import { InProcessEventBus, ReadModelUpdater, createEventPersistenceHandler, wireEventHandlers } from './events';
import { createDispatcher, dispatch, type HandlerDeps } from './commands';
import { createQueryDispatcher } from './queries';
import { StateManager, type StateManagerDeps } from '../state';
import type { Command, Query, QueryResult, Result, ApplicationError } from './index';

import type { ApplicationState, PresentationState } from '../state';

// ============================================================
// Public Application Interface
// ============================================================

/**
 * Public API for the Trading Process Application.
 *
 * Provides:
 *   - executeCommand — dispatch a command and get a result
 *   - executeQuery   — dispatch a query and get a result
 *   - getApplicationState — read the current application state
 *   - getPresentationState — read the current presentation state
 *   - subscribe      — listen for state changes
 *   - getStateManager — access the full StateManager API
 */
export interface Application {
  /** Dispatch a command and return the result. */
  executeCommand: (command: Command) => Result<unknown, ApplicationError>;

  /** Dispatch a query and return the result. */
  executeQuery: (query: Query) => QueryResult;

  /** Get the current application state (snapshot). */
  getApplicationState: () => ApplicationState;

  /** Get the current presentation state (snapshot). */
  getPresentationState: () => PresentationState;

  /** Subscribe to state changes. Returns unsubscribe function. */
  subscribe: (listener: () => void) => () => void;

  /** Access the full StateManager for presentation state mutations. */
  getStateManager: () => StateManager;
}

// ============================================================
// Application Factory
// ============================================================

/**
 * Create and wire the full application.
 *
 * This is the single entry point for creating the application.
 * It initialises all infrastructure, wires events, registers
 * handlers, and creates the StateManager.
 *
 * Call once at application startup.
 */
export function createApplication(): Application {
  // ── Infrastructure ────────────────────────────────────
  const clock = new SystemClock();
  const eventBus = new InProcessEventBus();
  const sessionRepo = new InMemorySessionRepository();
  const eventStore = new InMemoryEventStore();

  // ── Event Handlers ────────────────────────────────────
  const readModelUpdater = new ReadModelUpdater(sessionRepo);

  wireEventHandlers(eventBus, readModelUpdater, eventStore);

  // ── Command Dispatcher ────────────────────────────────
  const handlerDeps: HandlerDeps = { sessionRepo, clock, eventBus };
  const commandDispatcher = createDispatcher(handlerDeps);

  // ── Query Dispatcher ──────────────────────────────────
  const queryDispatcher = createQueryDispatcher(sessionRepo);

  // ── State Manager ─────────────────────────────────────
  const stateManagerDeps: StateManagerDeps = {
    commandDispatcher: commandDispatcher as (command: Command) => Result<unknown, ApplicationError>,
    queryDispatcher: queryDispatcher as (query: Query) => QueryResult,
  };
  const stateManager = new StateManager(stateManagerDeps);

  // Build the public API
  const app: Application = {
    executeCommand: commandDispatcher as (command: Command) => Result<unknown, ApplicationError>,
    executeQuery: queryDispatcher as (query: Query) => QueryResult,
    getApplicationState: () => stateManager.getApplicationState(),
    getPresentationState: () => stateManager.getPresentationState(),
    subscribe: (listener) => stateManager.subscribe(listener),
    getStateManager: () => stateManager,
  };

  return app;
}
