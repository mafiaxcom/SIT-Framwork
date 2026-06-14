import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ConsoleAdapter } from '../../telemetry/adapters/ConsoleAdapter';
import { TelemetryEventType } from '../../telemetry/EventTypes';

describe('ConsoleAdapter', () => {
  let adapter: ConsoleAdapter;
  let consoleSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // Stub env to non-test so console.log is called
    vi.stubEnv('NODE_ENV', 'development');
    adapter = new ConsoleAdapter();
    consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleSpy.mockRestore();
    vi.unstubAllEnvs();
  });

  it('logs event to console', () => {
    adapter.record({
      type: TelemetryEventType.APP_STARTED,
      timestamp: '2026-06-13T12:00:00Z',
      data: { view: 'selector' },
    });

    expect(consoleSpy).toHaveBeenCalledTimes(1);
    expect(consoleSpy.mock.calls[0][0]).toContain('[Telemetry]');
    expect(consoleSpy.mock.calls[0][0]).toContain(TelemetryEventType.APP_STARTED);
  });

  it('includes data when present', () => {
    adapter.record({
      type: TelemetryEventType.USER_ACTION,
      timestamp: '2026-06-13T12:00:00Z',
      data: { action: 'click' },
    });

    const output = JSON.stringify(consoleSpy.mock.calls[0][1]);
    expect(output).toContain('click');
  });

  it('handles event without data', () => {
    adapter.record({
      type: TelemetryEventType.APP_STARTED,
      timestamp: '2026-06-13T12:00:00Z',
    });

    expect(consoleSpy).toHaveBeenCalledTimes(1);
  });

  it('is silent in test environment', () => {
    vi.stubEnv('NODE_ENV', 'test');
    adapter.record({
      type: TelemetryEventType.USER_ACTION,
      timestamp: '2026-06-13T12:00:00Z',
    });
    expect(consoleSpy).not.toHaveBeenCalled();
  });
});
