import { describe, it, expect } from 'vitest';
import { NoopAdapter } from '../../telemetry/adapters/NoopAdapter';
import { TelemetryEventType } from '../../telemetry/EventTypes';

describe('NoopAdapter', () => {
  it('does nothing when record is called', () => {
    const adapter = new NoopAdapter();
    expect(() =>
      adapter.record({
        type: TelemetryEventType.USER_ACTION,
        timestamp: '2026-06-13T12:00:00Z',
      }),
    ).not.toThrow();
  });

  it('can be instantiated without errors', () => {
    expect(() => new NoopAdapter()).not.toThrow();
  });
});
