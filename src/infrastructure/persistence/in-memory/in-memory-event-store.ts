// ============================================================
// src/infrastructure/persistence/in-memory/in-memory-event-store.ts
//
// In-memory implementation of EventStore.
//
// Array-backed append-only log. Suitable for development,
// testing, and single-process deployments.
//
// Events are stored in insertion order. Version numbers are
// computed as array index + 1 per session.
// ============================================================

import type { DomainEvent, SessionId } from '../../../domain';
import type { EventStore } from '../../../application/ports';

/**
 * In-memory event store.
 *
 * Stores events in an array. All operations are synchronous.
 */
export class InMemoryEventStore implements EventStore {
  private readonly events: DomainEvent[] = [];

  append(event: DomainEvent): void {
    this.events.push(event);
  }

  appendAll(events: DomainEvent[]): void {
    this.events.push(...events);
  }

  findBySessionId(sessionId: SessionId): DomainEvent[] {
    return this.events
      .filter((e) => e.aggregateId === sessionId)
      .map((e) => structuredClone(e));
  }

  findSince(timestamp: Date): DomainEvent[] {
    return this.events
      .filter((e) => e.timestamp.getTime() > timestamp.getTime())
      .map((e) => structuredClone(e));
  }

  findSinceVersion(sessionId: SessionId, version: number): DomainEvent[] {
    const sessionEvents = this.events.filter(
      (e) => e.aggregateId === sessionId,
    );
    // Version is 1-indexed: version 1 = first event at index 0
    return sessionEvents
      .slice(version)
      .map((e) => structuredClone(e));
  }

  getLatestVersion(sessionId: SessionId): number {
    const count = this.events.filter(
      (e) => e.aggregateId === sessionId,
    ).length;
    return count;
  }

  /**
   * Return all stored events (useful in tests).
   */
  all(): DomainEvent[] {
    return this.events.map((e) => structuredClone(e));
  }

  /**
   * Return the total number of stored events.
   */
  count(): number {
    return this.events.length;
  }

  /**
   * Remove all events (useful in tests and teardown).
   */
  clear(): void {
    this.events.length = 0;
  }
}
