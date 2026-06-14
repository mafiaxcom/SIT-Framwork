import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, act } from '@testing-library/react';
import React from 'react';
import { TelemetryProvider, useTelemetry } from '../../telemetry/TelemetryProvider';

function TestConsumer() {
  const { track, flush } = useTelemetry();
  return (
    <div>
      <button data-testid="track-btn" onClick={() => track('user_action', { from: 'test' })}>
        Track
      </button>
      <button data-testid="flush-btn" onClick={() => flush()}>
        Flush
      </button>
    </div>
  );
}

describe('TelemetryProvider', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders children', () => {
    const screen = render(
      <TelemetryProvider adapterName="noop">
        <div data-testid="child">Hello</div>
      </TelemetryProvider>,
    );
    expect(screen.getByTestId('child')).toBeDefined();
  });

  it('provides track and flush functions', () => {
    let captured: any = null;
    function Capture() {
      captured = useTelemetry();
      return null;
    }
    render(
      <TelemetryProvider adapterName="noop">
        <Capture />
      </TelemetryProvider>,
    );
    expect(captured).not.toBeNull();
    expect(typeof captured.track).toBe('function');
    expect(typeof captured.flush).toBe('function');
  });

  it('useTelemetry returns noop functions outside provider', () => {
    let captured: any = null;
    function Capture() {
      captured = useTelemetry();
      return null;
    }
    render(<Capture />);
    expect(captured.track).toBeDefined();
    expect(captured.flush).toBeDefined();
    // Should not throw
    expect(() => captured.track('test')).not.toThrow();
    expect(() => captured.flush()).not.toThrow();
  });

  it('track does not throw with console adapter', () => {
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    let captured: any = null;
    function Capture() {
      captured = useTelemetry();
      return null;
    }
    render(
      <TelemetryProvider adapterName="console">
        <Capture />
      </TelemetryProvider>,
    );
    expect(() => captured.track('user_action', { key: 'val' })).not.toThrow();
    consoleSpy.mockRestore();
  });

  it('disposes on unmount', () => {
    const { unmount } = render(
      <TelemetryProvider adapterName="noop">
        <div />
      </TelemetryProvider>,
    );
    expect(() => unmount()).not.toThrow();
  });
});
