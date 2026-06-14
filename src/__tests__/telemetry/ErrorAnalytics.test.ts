import { describe, it, expect, beforeEach } from 'vitest';
import { ErrorAnalytics } from '../../telemetry/ErrorAnalytics';
import { TelemetryEventType } from '../../telemetry/EventTypes';

function createNoopTelemetry() {
  const events: Array<{ type: string; data?: Record<string, unknown> }> = [];
  return {
    track: (type: string, data?: Record<string, unknown>) => {
      events.push({ type, data });
    },
    flush: () => {},
    _events: events,
  };
}

describe('ErrorAnalytics', () => {
  let telemetry: ReturnType<typeof createNoopTelemetry>;
  let analytics: ErrorAnalytics;

  beforeEach(() => {
    telemetry = createNoopTelemetry();
    analytics = new ErrorAnalytics(telemetry);
  });

  it('tracks error occurrence', () => {
    analytics.trackError('VALIDATION_ERROR', 'ERROR', true);
    expect(telemetry._events).toContainEqual(
      expect.objectContaining({
        type: TelemetryEventType.ERROR_OCCURRED,
        data: expect.objectContaining({ code: 'VALIDATION_ERROR', severity: 'ERROR', recoverable: true }),
      }),
    );
  });

  it('tracks error as FATAL', () => {
    analytics.trackError('CRITICAL_FAILURE', 'FATAL', false);
    expect(telemetry._events[0].data?.severity).toBe('FATAL');
  });

  it('tracks retry and retry success', () => {
    analytics.trackRetry('TIMEOUT');
    expect(telemetry._events[0].type).toBe(TelemetryEventType.ERROR_RETRY);

    analytics.trackRetrySuccess('TIMEOUT');
    expect(telemetry._events[1].type).toBe(TelemetryEventType.ERROR_RETRY_SUCCESS);
  });

  it('tracks recovery attempts', () => {
    analytics.trackRecoveryAttempted('auto-restore');
    expect(telemetry._events[0].type).toBe(TelemetryEventType.RECOVERY_ATTEMPTED);
  });

  it('tracks recovery success', () => {
    analytics.trackRecoverySuccess('auto-restore');
    expect(telemetry._events[0].type).toBe(TelemetryEventType.RECOVERY_SUCCESS);
  });

  it('computes metrics correctly', () => {
    analytics.trackError('E1', 'ERROR', true);
    analytics.trackError('E2', 'ERROR', true);
    analytics.trackError('E3', 'FATAL', false);
    analytics.trackRecoveryAttempted('reset');
    analytics.trackRecoverySuccess('reset');

    const metrics = analytics.getMetrics();
    expect(metrics.errorsPerSession).toBe(3);
    expect(metrics.fatalErrorRate).toBeCloseTo(1 / 3);
    expect(metrics.recoverySuccessRate).toBe(1);
  });

  it('resets all counters', () => {
    analytics.trackError('E1', 'FATAL', false);
    analytics.trackRecoveryAttempted('refresh');
    analytics.reset();

    const metrics = analytics.getMetrics();
    expect(metrics.errorsPerSession).toBe(0);
    expect(metrics.fatalErrorRate).toBe(0);
    expect(metrics.recoverySuccessRate).toBe(0);
  });

  it('returns zero rates when no events recorded', () => {
    const metrics = analytics.getMetrics();
    expect(metrics.fatalErrorRate).toBe(0);
    expect(metrics.recoverySuccessRate).toBe(0);
  });
});
