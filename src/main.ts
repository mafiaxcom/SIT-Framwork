// ============================================================
// src/main.ts
//
// Trading Process Application — entry point.
//
// Creates the application, initialises state, and exposes the
// public API for the UI layer (Phase 4).
//
// Usage:
//   import { app } from './main';
//   app.executeCommand({ type: 'CREATE_SESSION', payload: {...} });
//   console.log(app.getApplicationState());
// ============================================================

import { createApplication } from './application/di';

// ============================================================
// Application Singleton
// ============================================================

/**
 * The single application instance.
 *
 * Created once at startup and exported for the UI layer to use.
 * The StateManager is pre-initialized:
 *   - Session list is loaded from the repository
 *   - If exactly one IN_PROGRESS session exists, it is auto-loaded
 *   - Otherwise, the app is ready for the user to select or create
 */
const app = createApplication();

// Initialise the state manager (load sessions, auto-load if single active)
app.getStateManager().initialize();

export { app };
export type { Application } from './application/di';
