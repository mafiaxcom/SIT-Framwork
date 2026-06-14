import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { TelemetryService } from '../../telemetry/TelemetryService';
import { TelemetryEventType } from '../../telemetry/EventTypes';
import { NoopAdapter } from '../../telemetry/adapters/NoopAdapter';

describe('TelemetryService', () => {
  let service: TelemetryService;

  beforeEach(() => {
    vi.useFakeTimers();
    service = new TelemetryService(new NoopAdapter(), 1000);
  });

  afterEach(() => {
    service.dispose();
    vi.useRealTimers();
  });

  it('queues events and flushes on timeout', () => {
    const flushSpy = vi.spyOn(service as any, 'flush');
    service.track(TelemetryEventType.USER_ACTION, { test: true });

    expect(flushSpy).not.toHaveBeenCalled();

    vi.advanceTimersByTime(1000);
    expect(flushSpy).toHaveBeenCalledTimes(1);
  });

  it('tracks event without data', () => {
    service.track(TelemetryEventType.APP_STARTED);
    const events = (service as any).buffer;
    expect(events).toHaveLength(1);
    expect(events[0].type).toBe(TelemetryEventType.APP_STARTED);
    expect(events[0].data).toBeUndefined();
  });

  it('tracks event with custom data', () => {
    service.track(TelemetryEventType.STEP_NAVIGATED, { stepId: 'step-1' });
    const events = (service as any).buffer;
    expect(events[0].data).toEqual({ stepId: 'step-1' });
  });

  it('flushes buffer immediately when flush() is called', () => {
    service.track(TelemetryEventType.USER_ACTION);
    service.track(TelemetryEventType.VIEW_CHANGED);

    service.flush();
    const events = (service as any).buffer;
    expect(events).toHaveLength(0);
  });

  it('dispose clears the buffer', () => {
    service.track(TelemetryEventType.USER_ACTION);
    service.dispose();

    expect((service as any).buffer).toHaveLength(0);
  });

  it('pendingCount returns number of buffered events', () => {
    expect(service.pendingCount).toBe(0);
    service.track(TelemetryEventType.USER_ACTION);
    expect(service.pendingCount).toBe(1);
    service.track(TelemetryEventType.VIEW_CHANGED);
    expect(service.pendingCount).toBe(2);
    service.flush();
    expect(service.pendingCount).toBe(0);
  });
});
