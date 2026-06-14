// ============================================================
// src/infrastructure/event-bus/index.ts
//
// Event bus barrel export.
//
// Re-exports InProcessEventBus from the application events
// module. The implementation lives at the application layer
// because it's an in-process concern, not a port/adapter.
// ============================================================

export { InProcessEventBus } from '../../application/events';
