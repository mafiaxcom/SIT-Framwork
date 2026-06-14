// ============================================================
// src/application/ports/event-store-port.ts
//
// Event Store port interface for the Trading Process Application.
//
// Defines the contract for persisting and querying domain events.
// Implementations (in-memory, PostgreSQL, etc.) live in the
// infrastructure layer.
//
// This is a write-ahead event store — the authoritative source of
// truth is the event log. Aggregate state can be reconstructed by
// replaying events for a given session.
// ============================================================

import type {
  SessionId,
  DomainEvent,
} from '../../domain';

/**
 * Append, query, and version-check domain events.
 *
 * All events are stored and never mutated (append-only log).
 * Each Session aggregate has its own event stream identified
 * by aggregateId (SessionId).
 */
export interface EventStore {
  /**
   * Append a single event to the store.
   *
   * @param event  The domain event to persist.
   */
  append(event: DomainEvent): void;

  /**
   * Atomically append multiple events.
   *
   * Guarantees that either all events in the batch are written
   * or none are (no partial writes).
   *
   * @param events  The domain events to persist atomically.
   */
  appendAll(events: DomainEvent[]): void;

  /**
   * Retrieve all events for a given session aggregate.
   * Events are returned in append-order (chronological).
   *
   * @param sessionId  The session aggregate to query.
   * @returns          All events for the session, oldest first.
   */
  findBySessionId(sessionId: SessionId): DomainEvent[];

  /**
   * Retrieve all events with a timestamp after the given date.
   * Useful for catch-up queries, synchronisation, and replay.
   *
   * @param since  Return events whose timestamp > this value.
   * @returns      Matching events in chronological order.
   */
  findSince(timestamp: Date): DomainEvent[];

  /**
   * Retrieve events for a session that occurred after the given
   * event store version.
   *
   * Version numbers are sequential per-session starting at 1.
   * Use getLatestVersion() to obtain the current maximum version.
   *
   * @param sessionId  The session aggregate to query.
   * @param version    Return events with version > this value.
   * @returns          Matching events in chronological order.
   */
  findSinceVersion(sessionId: SessionId, version: number): DomainEvent[];

  /**
   * Return the latest event version for a session stream.
   * Returns 0 if no events exist for the session.
   *
   * @param sessionId  The session aggregate to query.
   * @returns          The highest version number, or 0.
   */
  getLatestVersion(sessionId: SessionId): number;
}
