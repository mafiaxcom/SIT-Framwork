// ============================================================
// src/application/events/event-handlers.ts
//
// Event handlers for the Trading Process Application.
//
// The ReadModelUpdater processes domain events and updates
// read models / projections. It is registered with the
// EventBus at application startup via the EventDispatcher.
//
// Each event type has a dedicated handler method. The
// ReadModelUpdater is a class so handlers can share access
// to the SessionRepository for read-model writes.
// ============================================================

import type {
  DomainEvent,
  SessionCreatedEvent,
  SessionAbandonedEvent,
  SessionCompletedEvent,
  StepStartedEvent,
  StepCompletedEvent,
  StepsInvalidatedEvent,
} from '../../domain';

import type { SessionRepository } from '../ports/session-repository-port';

/**
 * Read-side projection updater.
 *
 * Subscribes to domain events and updates read models in the
 * SessionRepository. Currently the repository IS the read model;
 * if a separate read-optimised store is introduced later, this
 * class is the single point where writes to it occur.
 */
export class ReadModelUpdater {
  constructor(private readonly sessionRepo: SessionRepository) {}

  // ── Session lifecycle handlers ──────────────────────────

  /**
   * Handle SessionCreatedEvent.
   * The session was already saved by the command handler;
   * this is a no-op for the current read-model architecture.
   */
  onSessionCreated(_event: SessionCreatedEvent): void {
    // Session is already persisted by the command handler.
    // This hook exists for future read-model projections.
  }

  /**
   * Handle SessionAbandonedEvent.
   * The session was already saved by the command handler;
   * this is a no-op for the current read-model architecture.
   */
  onSessionAbandoned(_event: SessionAbandonedEvent): void {
    // Session is already persisted by the command handler.
  }

  /**
   * Handle SessionCompletedEvent.
   * The session was already saved by the command handler;
   * this is a no-op for the current read-model architecture.
   */
  onSessionCompleted(_event: SessionCompletedEvent): void {
    // Session is already persisted by the command handler.
  }

  // ── Step transition handlers ────────────────────────────

  /**
   * Handle StepStartedEvent.
   * The session was already saved by the command handler;
   * this is a no-op for the current read-model architecture.
   */
  onStepStarted(_event: StepStartedEvent): void {
    // Session is already persisted by the command handler.
  }

  /**
   * Handle StepCompletedEvent.
   * The session was already saved by the command handler;
   * this is a no-op for the current read-model architecture.
   */
  onStepCompleted(_event: StepCompletedEvent): void {
    // Session is already persisted by the command handler.
  }

  // ── Invalidation handlers ───────────────────────────────

  /**
   * Handle StepsInvalidatedEvent.
   * The session was already saved by the command handler;
   * this is a no-op for the current read-model architecture.
   */
  onStepsInvalidated(_event: StepsInvalidatedEvent): void {
    // Session is already persisted by the command handler.
  }
}

// ============================================================
// Event Persistence Handler
// ============================================================

import type { EventStore } from '../ports/event-store-port';

/**
 * Persist all domain events to the EventStore.
 *
 * This handler subscribes to '*' and appends every event
 * to the write-ahead event store.
 */
export function createEventPersistenceHandler(eventStore: EventStore) {
  return (event: DomainEvent): void => {
    eventStore.append(event);
  };
}
