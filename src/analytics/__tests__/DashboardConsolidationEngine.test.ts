// ============================================================
// src/analytics/__tests__/DashboardConsolidationEngine.test.ts
//
// WR-6.1 Workstream C: Dashboard Consolidation Audit — tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { DashboardConsolidationEngine } from '../DashboardConsolidationEngine';
import type { DashboardConsolidationReport, DashboardOverlapEntry } from '../DashboardConsolidationEngine';

describe('DashboardConsolidationEngine', () => {
  const engine = new DashboardConsolidationEngine();

  it('returns a complete consolidation report', () => {
    const report = engine.analyze();
    expect(report).toBeDefined();
    expect(report.entries).toBeDefined();
    expect(report.overlapMatrix).toBeDefined();
    expect(report.entries.length).toBeGreaterThan(0);
  });

  it('includes all known dashboards', () => {
    const report = engine.analyze();
    const dashboardNames = report.entries.map((e) => e.dashboard);
    expect(dashboardNames).toContain('ExecutiveAnalyticsDashboard');
    expect(dashboardNames).toContain('ResearchDashboard');
    expect(dashboardNames).toContain('KnowledgeDashboard');
    expect(dashboardNames).toContain('OrganizationalIntelligenceDashboard');
  });

  it('each entry has totalMetrics, uniqueMetrics, sharedMetrics', () => {
    const report = engine.analyze();
    for (const entry of report.entries) {
      expect(entry.totalMetrics).toBeGreaterThanOrEqual(0);
      expect(Array.isArray(entry.uniqueMetrics)).toBe(true);
      expect(Array.isArray(entry.sharedMetrics)).toBe(true);
      expect(entry.uniqueMetrics.length + entry.sharedMetrics.length).toBe(entry.totalMetrics);
    }
  });

  it('reports duplicate metrics', () => {
    const report = engine.analyze();
    expect(Array.isArray(report.duplicateMetrics)).toBe(true);
    // sessionCount should be a duplicate (appears in 3 dashboards)
    const sessionCountDups = report.duplicateMetrics.filter((m) => m.name === 'sessionCount');
    expect(sessionCountDups.length).toBeGreaterThanOrEqual(1);
  });

  it('duplicate metrics have isDuplicate=true', () => {
    const report = engine.analyze();
    for (const metric of report.duplicateMetrics) {
      expect(metric.isDuplicate).toBe(true);
      expect(metric.displayedIn.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('each overlap matrix entry has valid fields', () => {
    const report = engine.analyze();
    for (const entry of report.overlapMatrix) {
      expect(entry.dashboardA).toBeTruthy();
      expect(entry.dashboardB).toBeTruthy();
      expect(entry.sharedMetricCount).toBeGreaterThan(0);
      expect(entry.overlapPercentage).toBeGreaterThanOrEqual(0);
      expect(entry.overlapPercentage).toBeLessThanOrEqual(100);
    }
  });

  it('reports consolidation recommendations', () => {
    const report = engine.analyze();
    expect(Array.isArray(report.consolidationRecommendations)).toBe(true);
  });

  it('recommendations have required fields', () => {
    const report = engine.analyze();
    for (const rec of report.consolidationRecommendations) {
      expect(rec.summary).toBeTruthy();
      expect(Array.isArray(rec.involvedDashboards)).toBe(true);
      expect(rec.action).toMatch(/^(merge|deduplicate|reorganize|keep)$/);
      expect(rec.priority).toMatch(/^(high|medium|low)$/);
    }
  });

  it('consolidation score is 0-100', () => {
    const report = engine.analyze();
    expect(report.consolidationScore).toBeGreaterThanOrEqual(0);
    expect(report.consolidationScore).toBeLessThanOrEqual(100);
  });

  it('reports totalUniqueMetrics and totalDuplicateMetrics', () => {
    const report = engine.analyze();
    expect(report.totalUniqueMetrics).toBeGreaterThan(0);
    expect(report.totalDuplicateMetrics).toBeGreaterThanOrEqual(0);
    expect(report.totalUniqueMetrics + report.totalDuplicateMetrics).toBeGreaterThan(0);
  });

  it('unique metrics have isDuplicate=false', () => {
    const report = engine.analyze();
    for (const metric of report.uniqueMetricsAcrossAll) {
      expect(metric.isDuplicate).toBe(false);
    }
  });

  it('is deterministic', () => {
    const report1 = engine.analyze();
    const report2 = engine.analyze();
    expect(report1.totalDashboards).toBe(report2.totalDashboards);
    expect(report1.totalUniqueMetrics).toBe(report2.totalUniqueMetrics);
    expect(report1.consolidationScore).toBe(report2.consolidationScore);
    expect(report1.overlapMatrix.length).toBe(report2.overlapMatrix.length);
  });
});
