// ============================================================
// src/application/events/event-bus.ts
//
// Event Bus port interface and in-process implementation for
// the Trading Process Application.
//
// The EventBus is a publish/subscribe notification mechanism
// for domain events. Handlers are invoked synchronously in the
// same process tick when publish() is called.
//
// Separation from EventStore (port):
//   - EventStore persists events (write-ahead log).
//   - EventBus notifies in-memory handlers (side effects).
//
// ============================================================

import type { DomainEvent } from '../../domain';

// ============================================================
// Event Handler Types
// ============================================================

/**
 * A handler function that receives a domain event.
 *
 * The type parameter constrains which event types the handler
 * subscribes to. The `*` wildcard matches all event types.
 */
export type EventHandler<T extends DomainEvent = DomainEvent> = (
  event: T,
) => void;

/**
 * Unsubscribe function returned by subscribe().
 * Call to remove the handler from future event notifications.
 */
export type UnsubscribeFn = () => void;

// ============================================================
// EventBus Port Interface
// ============================================================

/**
 * In-process event bus for domain event notification.
 *
 * Handlers are invoked synchronously in publish order.
 * Throwing handlers are caught and do not crash the bus
 * or prevent other handlers from running.
 */
export interface EventBus {
  /**
   * Publish a domain event to all subscribed handlers.
   *
   * All handlers are invoked synchronously. If a handler
   * throws, the error is caught and logged; other handlers
   * continue to execute.
   *
   * @param event  The domain event to publish.
   */
  publish(event: DomainEvent): void;

  /**
   * Subscribe a handler to one or more event types.
   *
   * @param type     Event type to listen for, or '*' for all events.
   * @param handler  The handler to invoke when an event is published.
   * @returns        An unsubscribe function to remove the handler.
   */
  subscribe(
    type: DomainEvent['type'] | '*',
    handler: EventHandler,
  ): UnsubscribeFn;

  /**
   * Remove a previously subscribed handler.
   *
   * Both type and handler reference must match the original
   * subscription. If the handler was registered multiple times
   * for the same type, only one registration is removed.
   *
   * @param type     The event type the handler was subscribed to.
   * @param handler  The handler reference to remove.
   */
  unsubscribe(type: DomainEvent['type'] | '*', handler: EventHandler): void;
}

// ============================================================
// InProcessEventBus — synchronous in-process implementation
// ============================================================

/**
 * Synchronous in-process event bus implementation.
 *
 * Design:
 *   - Handlers are stored in a Map keyed by event type.
 *   - The '*' key stores handlers that receive ALL events.
 *   - publish() invokes type-specific handlers first, then
 *     wildcard handlers.
 *   - Each handler invocation is wrapped in try/catch to
 *     prevent one failing handler from crashing the bus.
 */
export class InProcessEventBus implements EventBus {
  /** Map of event type → Set of handler references. */
  private readonly handlers = new Map<
    DomainEvent['type'] | '*',
    Set<EventHandler>
  >();

  publish(event: DomainEvent): void {
    // Invoke type-specific handlers
    const typeHandlers = this.handlers.get(event.type);
    if (typeHandlers) {
      for (const handler of Array.from(typeHandlers)) {
        try {
          handler(event);
        } catch (error) {
          console.error(
            `[EventBus] Handler failed for event '${event.type}':`,
            error,
          );
        }
      }
    }

    // Invoke wildcard ('*') handlers
    const wildcardHandlers = this.handlers.get('*');
    if (wildcardHandlers) {
      for (const handler of Array.from(wildcardHandlers)) {
        try {
          handler(event);
        } catch (error) {
          console.error(
            `[EventBus] Wildcard handler failed for event '${event.type}':`,
            error,
          );
        }
      }
    }
  }

  subscribe(
    type: DomainEvent['type'] | '*',
    handler: EventHandler,
  ): UnsubscribeFn {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, new Set());
    }
    this.handlers.get(type)!.add(handler);

    // Return an unsubscribe function
    return () => {
      this.unsubscribe(type, handler);
    };
  }

  unsubscribe(
    type: DomainEvent['type'] | '*',
    handler: EventHandler,
  ): void {
    const handlers = this.handlers.get(type);
    if (handlers) {
      handlers.delete(handler);
      if (handlers.size === 0) {
        this.handlers.delete(type);
      }
    }
  }

  /**
   * Return the number of registered handlers (useful in tests).
   */
  handlerCount(): number {
    let count = 0;
    for (const handlers of this.handlers.values()) {
      count += handlers.size;
    }
    return count;
  }

  /**
   * Remove all handlers (useful in tests and teardown).
   */
  clear(): void {
    this.handlers.clear();
  }
}
