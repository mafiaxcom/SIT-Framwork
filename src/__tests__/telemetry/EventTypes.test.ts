import { describe, it, expect } from 'vitest';
import { TelemetryEventType } from '../../telemetry/EventTypes';

describe('TelemetryEventType', () => {
  it('defines all expected event types', () => {
    expect(TelemetryEventType.APP_STARTED).toBe('app_started');
    expect(TelemetryEventType.USER_ACTION).toBe('user_action');
    expect(TelemetryEventType.VIEW_CHANGED).toBe('view_changed');
    expect(TelemetryEventType.STEP_NAVIGATED).toBe('step_navigated');
    expect(TelemetryEventType.WORKFLOW_TRANSITION).toBe('workflow_transition');
    expect(TelemetryEventType.SESSION_CREATED).toBe('session_created');
    expect(TelemetryEventType.SESSION_LOADED).toBe('session_loaded');
    expect(TelemetryEventType.SESSION_ABANDONED).toBe('session_abandoned');
  });

  it('defines recovery event types', () => {
    expect(TelemetryEventType.RECOVERY_ATTEMPTED).toBe('recovery_attempted');
    expect(TelemetryEventType.RECOVERY_SUCCESS).toBe('recovery_success');
    expect(TelemetryEventType.RECOVERY_FAILED).toBe('recovery_failed');
  });

  it('defines persistence event types', () => {
    expect(TelemetryEventType.PERSISTENCE_SAVE).toBe('persistence_save');
    expect(TelemetryEventType.PERSISTENCE_LOAD).toBe('persistence_load');
    expect(TelemetryEventType.PERSISTENCE_ERROR).toBe('persistence_error');
    expect(TelemetryEventType.DATA_SAVED).toBe('data_saved');
    expect(TelemetryEventType.DATA_EXPORTED).toBe('data_exported');
    expect(TelemetryEventType.DATA_IMPORTED).toBe('data_imported');
  });

  it('defines error event types', () => {
    expect(TelemetryEventType.ERROR_OCCURRED).toBe('error_occurred');
    expect(TelemetryEventType.ERROR_RETRY).toBe('error_retry');
    expect(TelemetryEventType.ERROR_RETRY_SUCCESS).toBe('error_retry_success');
  });

  it('all event types are unique strings', () => {
    const values = Object.values(TelemetryEventType);
    const unique = new Set(values);
    expect(unique.size).toBe(values.length);
  });

  it('all event types are non-empty strings', () => {
    const values = Object.values(TelemetryEventType);
    for (const v of values) {
      expect(v.length).toBeGreaterThan(0);
    }
  });
});
