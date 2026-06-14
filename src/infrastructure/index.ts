// ============================================================
// src/infrastructure/index.ts
//
// Infrastructure layer barrel export.
//
// Re-exports all infrastructure implementations:
//   - InMemorySessionRepository
//   - InMemoryEventStore
//   - SystemClock
//   - InProcessEventBus
// ============================================================

export { InMemorySessionRepository, InMemoryEventStore } from './persistence';
export { SystemClock } from './clock';
export { InProcessEventBus } from './event-bus';
