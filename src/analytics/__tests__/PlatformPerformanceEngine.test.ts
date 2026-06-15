// ============================================================
// src/analytics/__tests__/PlatformPerformanceEngine.test.ts
//
// WR-6.1 Workstream D: Performance & Scalability Audit — tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { PlatformPerformanceEngine } from '../PlatformPerformanceEngine';
import type { PerformanceReadinessReport, LoadSimulationResult } from '../PlatformPerformanceEngine';

describe('PlatformPerformanceEngine', () => {
  const engine = new PlatformPerformanceEngine();

  it('returns a complete performance readiness report', () => {
    const report = engine.simulate();
    expect(report).toBeDefined();
    expect(report.simulations).toBeDefined();
    expect(report.simulations.length).toBeGreaterThan(0);
  });

  it('simulates all 4 session tiers (10, 100, 1000, 10000)', () => {
    const report = engine.simulate();
    const tiers = report.simulations.map((s) => s.sessionCount);
    expect(tiers).toContain(10);
    expect(tiers).toContain(100);
    expect(tiers).toContain(1000);
    expect(tiers).toContain(10000);
  });

  it('each simulation has valid estimated execution time', () => {
    const report = engine.simulate();
    for (const sim of report.simulations) {
      expect(sim.estimatedExecutionMs).toBeGreaterThan(0);
      expect(typeof sim.estimatedMemoryMb).toBe('number');
    }
  });

  it('execution time increases with session count', () => {
    const report = engine.simulate();
    for (let i = 1; i < report.simulations.length; i++) {
      expect(report.simulations[i].estimatedExecutionMs)
        .toBeGreaterThanOrEqual(report.simulations[i - 1].estimatedExecutionMs);
    }
  });

  it('memory usage increases with session count', () => {
    const report = engine.simulate();
    for (let i = 1; i < report.simulations.length; i++) {
      expect(report.simulations[i].estimatedMemoryMb)
        .toBeGreaterThanOrEqual(report.simulations[i - 1].estimatedMemoryMb);
    }
  });

  it('each simulation includes complexity class', () => {
    const report = engine.simulate();
    for (const sim of report.simulations) {
      expect(sim.complexityClass).toBeTruthy();
      expect(typeof sim.fanOutFactor).toBe('number');
    }
  });

  it('reports recomputation hotspots', () => {
    const report = engine.simulate();
    expect(Array.isArray(report.recomputationHotspots)).toBe(true);
    expect(report.recomputationHotspots.length).toBeGreaterThan(0);
  });

  it('hotspots have engineName and suggestion', () => {
    const report = engine.simulate();
    for (const hotspot of report.recomputationHotspots) {
      expect(hotspot.engineName).toBeTruthy();
      expect(hotspot.suggestion).toBeTruthy();
      expect(typeof hotspot.flagged).toBe('boolean');
    }
  });

  it('reports maxRecommendedSessions', () => {
    const report = engine.simulate();
    expect(report.maxRecommendedSessions).toBeGreaterThanOrEqual(10);
    expect([10, 100, 1000, 10000]).toContain(report.maxRecommendedSessions);
  });

  it('reports memoryGrowthRateMbPer1000', () => {
    const report = engine.simulate();
    expect(report.memoryGrowthRateMbPer1000).toBeGreaterThan(0);
  });

  it('reports readiness tier as valid value', () => {
    const report = engine.simulate();
    expect(['READY', 'WARNING', 'NOT_READY']).toContain(report.readinessTier);
  });

  it('reports performance score as 0-100', () => {
    const report = engine.simulate();
    expect(report.performanceScore).toBeGreaterThanOrEqual(0);
    expect(report.performanceScore).toBeLessThanOrEqual(100);
  });

  it('is deterministic', () => {
    const report1 = engine.simulate();
    const report2 = engine.simulate();
    expect(report1.simulations.length).toBe(report2.simulations.length);
    expect(report1.performanceScore).toBe(report2.performanceScore);
    expect(report1.readinessTier).toBe(report2.readinessTier);
  });
});
