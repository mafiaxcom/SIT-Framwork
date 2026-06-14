// ============================================================
// src/application/events/index.ts
//
// Application events barrel export.
//
// Re-exports:
//   - EventBus interface
//   - InProcessEventBus implementation
//   - EventHandler type
//   - UnsubscribeFn type
//   - ReadModelUpdater
//   - createEventPersistenceHandler
//   - wireEventHandlers
// ============================================================

export type { EventBus, EventHandler, UnsubscribeFn } from './event-bus';
export { InProcessEventBus } from './event-bus';

export { ReadModelUpdater, createEventPersistenceHandler } from './event-handlers';

export { wireEventHandlers } from './event-dispatcher';
