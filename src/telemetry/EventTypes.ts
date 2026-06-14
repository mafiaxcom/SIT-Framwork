/**
 * Telemetry event type identifiers.
 */

export const TelemetryEventType = {
  // ── Application Lifecycle ──────────────────────────
  APP_STARTED: 'app_started',

  // ── User Actions ────────────────────────────────────
  USER_ACTION: 'user_action',
  VIEW_CHANGED: 'view_changed',
  STEP_NAVIGATED: 'step_navigated',

  // ── Workflow ────────────────────────────────────────
  WORKFLOW_TRANSITION: 'workflow_transition',

  // ── Session Lifecycle ───────────────────────────────
  SESSION_CREATED: 'session_created',
  SESSION_LOADED: 'session_loaded',
  SESSION_ABANDONED: 'session_abandoned',

  // ── Recovery ────────────────────────────────────────
  RECOVERY_ATTEMPTED: 'recovery_attempted',
  RECOVERY_SUCCESS: 'recovery_success',
  RECOVERY_FAILED: 'recovery_failed',

  // ── Persistence ─────────────────────────────────────
  PERSISTENCE_SAVE: 'persistence_save',
  PERSISTENCE_LOAD: 'persistence_load',
  PERSISTENCE_ERROR: 'persistence_error',
  PERSISTENCE_IMPORT: 'persistence_import',
  PERSISTENCE_EXPORT: 'persistence_export',
  DATA_SAVED: 'data_saved',
  DATA_EXPORTED: 'data_exported',
  DATA_IMPORTED: 'data_imported',

  // ── Analytics ──────────────────────────────────────
  ANALYTICS_REPORT_GENERATED: 'analytics_report_generated',
  ANALYTICS_REPORT_EXPORTED: 'analytics_report_exported',
  ANALYTICS_DASHBOARD_VIEWED: 'analytics_dashboard_viewed',

  // ── Search & Command Palette ─────────────────────────
  SEARCH_PERFORMED: 'search_performed',
  SEARCH_RESULT_CLICKED: 'search_result_clicked',
  SEARCH_SAVED: 'search_saved',
  COMMAND_EXECUTED: 'command_executed',
  COMMAND_PALETTE_OPENED: 'command_palette_opened',
  KEYBOARD_SHORTCUT_TRIGGERED: 'keyboard_shortcut_triggered',

  // ── Navigation ──────────────────────────────────────
  NAVIGATION_HISTORY_BACK: 'navigation_history_back',
  NAVIGATION_HISTORY_FORWARD: 'navigation_history_forward',

  // ── Favorites & Activity ─────────────────────────────
  FAVORITE_ADDED: 'favorite_added',
  FAVORITE_REMOVED: 'favorite_removed',
  ACTIVITY_VIEWED: 'activity_viewed',
  ACTIVITY_CLEARED: 'activity_cleared',

  // ── Error ───────────────────────────────────────────
  ERROR_OCCURRED: 'error_occurred',
  ERROR_RETRY: 'error_retry',
  ERROR_RETRY_SUCCESS: 'error_retry_success',
} as const;

export type TelemetryEventType = (typeof TelemetryEventType)[keyof typeof TelemetryEventType];

export interface TelemetryEvent {
  type: TelemetryEventType;
  timestamp: string;
  data?: Record<string, unknown>;
}

export type TelemetryAdapter = {
  record(event: TelemetryEvent): void;
  flush?(): void;
};
