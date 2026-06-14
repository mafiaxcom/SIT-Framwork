import { describe, it, expect, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { usePerformanceMetrics } from '../../ui/hooks/usePerformanceMetrics';

describe('usePerformanceMetrics', () => {
  let hook: { current: ReturnType<typeof usePerformanceMetrics> };

  beforeEach(() => {
    hook = renderHook(() => usePerformanceMetrics()).result;
  });

  it('starts with empty metrics', () => {
    expect(hook.current.getMetrics()).toEqual([]);
  });

  it('records a named metric', () => {
    act(() => {
      hook.current.recordMetric('render', 42);
    });

    const metrics = hook.current.getMetrics();
    expect(metrics).toHaveLength(1);
    expect(metrics[0].name).toBe('render');
    expect(metrics[0].durationMs).toBe(42);
    expect(metrics[0].timestamp).toBeTruthy();
  });

  it('startMeasure returns a stop function that records duration', () => {
    let stop: () => void;
    act(() => {
      stop = hook.current.startMeasure('operation');
    });

    // Simulate time passing
    act(() => {
      stop();
    });

    const metrics = hook.current.getMetrics();
    expect(metrics).toHaveLength(1);
    expect(metrics[0].name).toBe('operation');
    expect(metrics[0].durationMs).toBeGreaterThanOrEqual(0);
  });

  it('records multiple metrics in order', () => {
    act(() => {
      hook.current.recordMetric('a', 10);
      hook.current.recordMetric('b', 20);
    });

    const metrics = hook.current.getMetrics();
    expect(metrics).toHaveLength(2);
    expect(metrics[0].name).toBe('a');
    expect(metrics[1].name).toBe('b');
  });

  it('clearMetrics removes all recorded metrics', () => {
    act(() => {
      hook.current.recordMetric('a', 10);
      hook.current.recordMetric('b', 20);
      hook.current.clearMetrics();
    });

    expect(hook.current.getMetrics()).toEqual([]);
  });

  it('startMeasure can be called multiple times concurrently', () => {
    let stop1: () => void;
    let stop2: () => void;

    act(() => {
      stop1 = hook.current.startMeasure('op1');
      stop2 = hook.current.startMeasure('op2');
    });

    act(() => {
      stop1();
      stop2();
    });

    const metrics = hook.current.getMetrics();
    expect(metrics).toHaveLength(2);
    expect(metrics.map((m) => m.name).sort()).toEqual(['op1', 'op2']);
  });

  it('getMetrics returns a copy, not the internal array', () => {
    act(() => {
      hook.current.recordMetric('x', 1);
    });

    const metrics = hook.current.getMetrics();
    metrics.push({ name: 'fake', durationMs: 0, timestamp: '' });

    // Original should still be length 1
    expect(hook.current.getMetrics()).toHaveLength(1);
  });
});
