// ============================================================
// src/application/events/event-dispatcher.ts
//
// Event Dispatcher — wires event handlers to the EventBus at
// application startup.
//
// This is the single place where handler subscriptions are
// registered. Any new handler or handler dependency change
// should be wired here.
// ============================================================

import type { EventBus } from './event-bus';
import type { ReadModelUpdater } from './event-handlers';
import { createEventPersistenceHandler } from './event-handlers';
import type { EventStore } from '../ports/event-store-port';
import type {
  SessionCreatedEvent,
  SessionAbandonedEvent,
  SessionCompletedEvent,
  StepStartedEvent,
  StepCompletedEvent,
  StepsInvalidatedEvent,
} from '../../domain';

/**
 * Wire all event handlers to the EventBus.
 *
 * Must be called once at application startup.
 *
 * Returns an unsubscribe-all function for clean teardown.
 *
 * @param eventBus   The EventBus to subscribe to.
 * @param updater    The ReadModelUpdater instance.
 * @param eventStore The EventStore for event persistence.
 * @returns          A function that unsubscribes all handlers.
 */
export function wireEventHandlers(
  eventBus: EventBus,
  updater: ReadModelUpdater,
  eventStore: EventStore,
): () => void {
  const unsubscribers: Array<() => void> = [];

  // ── Session lifecycle handlers ──────────────────────────
  unsubscribers.push(
    eventBus.subscribe('SESSION_CREATED', (event) =>
      updater.onSessionCreated(event as SessionCreatedEvent),
    ),
  );
  unsubscribers.push(
    eventBus.subscribe('SESSION_ABANDONED', (event) =>
      updater.onSessionAbandoned(event as SessionAbandonedEvent),
    ),
  );
  unsubscribers.push(
    eventBus.subscribe('SESSION_COMPLETED', (event) =>
      updater.onSessionCompleted(event as SessionCompletedEvent),
    ),
  );

  // ── Step transition handlers ────────────────────────────
  unsubscribers.push(
    eventBus.subscribe('STEP_STARTED', (event) =>
      updater.onStepStarted(event as StepStartedEvent),
    ),
  );
  unsubscribers.push(
    eventBus.subscribe('STEP_COMPLETED', (event) =>
      updater.onStepCompleted(event as StepCompletedEvent),
    ),
  );

  // ── Invalidation handlers ───────────────────────────────
  unsubscribers.push(
    eventBus.subscribe('STEPS_INVALIDATED', (event) =>
      updater.onStepsInvalidated(event as StepsInvalidatedEvent),
    ),
  );

  // ── Event persistence (write every event to the store) ──
  const persistenceHandler = createEventPersistenceHandler(eventStore);
  unsubscribers.push(
    eventBus.subscribe('*', persistenceHandler),
  );

  // Return a function that unsubscribes all registered handlers.
  return () => {
    for (const unsubscribe of unsubscribers) {
      unsubscribe();
    }
  };
}
