/**
 * usePerformanceMetrics — tracks timing durations for key
 * application operations using performance.now().
 */

import { useRef, useCallback, useState } from 'react';

export interface PerformanceMetricEntry {
  name: string;
  durationMs: number;
  timestamp: string;
}

export interface PerformanceMetricsState {
  metrics: PerformanceMetricEntry[];
}

export interface UsePerformanceMetricsReturn {
  /** Start a named measurement.  Call the returned function to stop. */
  startMeasure: (name: string) => () => void;
  /** Record a manually-measured duration. */
  recordMetric: (name: string, durationMs: number) => void;
  /** Return all recorded metrics. */
  getMetrics: () => PerformanceMetricEntry[];
  /** Clear all recorded metrics. */
  clearMetrics: () => void;
}

export function usePerformanceMetrics(): UsePerformanceMetricsReturn {
  const [, setTick] = useState(0);
  const metricsRef = useRef<PerformanceMetricEntry[]>([]);

  const startMeasure = useCallback((name: string): (() => void) => {
    const start = performance.now();
    return () => {
      const durationMs = performance.now() - start;
      metricsRef.current = [
        ...metricsRef.current,
        { name, durationMs, timestamp: new Date().toISOString() },
      ];
      setTick((t) => t + 1);
    };
  }, []);

  const recordMetric = useCallback((name: string, durationMs: number) => {
    metricsRef.current = [
      ...metricsRef.current,
      { name, durationMs, timestamp: new Date().toISOString() },
    ];
    setTick((t) => t + 1);
  }, []);

  const getMetrics = useCallback(() => {
    return [...metricsRef.current];
  }, []);

  const clearMetrics = useCallback(() => {
    metricsRef.current = [];
    setTick((t) => t + 1);
  }, []);

  return { startMeasure, recordMetric, getMetrics, clearMetrics };
}
