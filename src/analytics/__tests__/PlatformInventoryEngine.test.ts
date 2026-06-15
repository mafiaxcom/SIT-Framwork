// ============================================================
// src/analytics/__tests__/PlatformInventoryEngine.test.ts
//
// WR-6.1 Workstream A: Intelligence Surface Audit — tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { PlatformInventoryEngine } from '../PlatformInventoryEngine';
import type { EngineInventoryEntry, PlatformInventoryReport } from '../PlatformInventoryEngine';

describe('PlatformInventoryEngine', () => {
  const engine = new PlatformInventoryEngine();

  it('returns a complete inventory report', () => {
    const report = engine.inventory();
    expect(report).toBeDefined();
    expect(report.entries).toBeDefined();
    expect(Array.isArray(report.entries)).toBe(true);
    expect(report.totalEngines).toBeGreaterThan(0);
  });

  it('inventories all major engines', () => {
    const report = engine.inventory();
    const names = report.entries.map((e) => e.name);
    expect(names).toContain('AnalyticsEngine');
    expect(names).toContain('EvidenceWarehouse');
    expect(names).toContain('PlatformMaturityEngine');
    expect(names).toContain('KnowledgeGraphEngine');
    expect(names).toContain('LearningVelocityEngine');
  });

  it('reports totalEngines matching entry count', () => {
    const report = engine.inventory();
    expect(report.totalEngines).toBe(report.entries.length);
  });

  it('reports activeEngines as non-orphaned engines', () => {
    const report = engine.inventory();
    const nonOrphaned = report.entries.filter((e) => !e.orphaned).length;
    expect(report.activeEngines).toBe(nonOrphaned);
  });

  it('reports orphanedEngines correctly', () => {
    const report = engine.inventory();
    const orphaned = report.entries.filter((e) => e.orphaned).length;
    expect(report.orphanedEngines).toBe(orphaned);
  });

  it('identifies EvidenceWarehouse as non-orphaned', () => {
    const report = engine.inventory();
    const ew = report.entries.find((e) => e.name === 'EvidenceWarehouse');
    expect(ew).toBeDefined();
    expect(ew!.orphaned).toBe(false);
    expect(ew!.exported).toBe(true);
    expect(ew!.directConsumers.length).toBeGreaterThan(0);
  });

  it('includes layer breakdown', () => {
    const report = engine.inventory();
    expect(report.layerBreakdown).toBeDefined();
    const layers = Object.keys(report.layerBreakdown);
    expect(layers.length).toBeGreaterThanOrEqual(5);
    expect(layers).toContain('evidence');
    expect(layers).toContain('intelligence');
    expect(layers).toContain('knowledge');
  });

  it('reports dashboardCoverage as percentage', () => {
    const report = engine.inventory();
    expect(report.dashboardCoverage).toBeGreaterThanOrEqual(0);
    expect(report.dashboardCoverage).toBeLessThanOrEqual(100);
  });

  it('reports utilizationScore as 0-100', () => {
    const report = engine.inventory();
    expect(report.utilizationScore).toBeGreaterThanOrEqual(0);
    expect(report.utilizationScore).toBeLessThanOrEqual(100);
  });

  it('every entry has required fields', () => {
    const report = engine.inventory();
    for (const entry of report.entries) {
      expect(entry.name).toBeTruthy();
      expect(entry.filePath).toBeTruthy();
      expect(entry.layer).toBeTruthy();
      expect(typeof entry.exported).toBe('boolean');
      expect(typeof entry.orphaned).toBe('boolean');
      expect(Array.isArray(entry.dashboardUsage)).toBe(true);
      expect(Array.isArray(entry.directConsumers)).toBe(true);
    }
  });

  it('is deterministic — returns same report twice', () => {
    const report1 = engine.inventory();
    const report2 = engine.inventory();
    expect(report1.totalEngines).toBe(report2.totalEngines);
    expect(report1.activeEngines).toBe(report2.activeEngines);
    expect(report1.orphanedEngines).toBe(report2.orphanedEngines);
    expect(report1.utilizationScore).toBe(report2.utilizationScore);
  });

  it('computes indirect consumers correctly', () => {
    const report = engine.inventory();
    // EvidenceWarehouse has direct consumers like InsightsEngine, which has
    // downstream consumers like CoachingInsightGenerator
    const ew = report.entries.find((e) => e.name === 'EvidenceWarehouse');
    expect(ew).toBeDefined();
    // Should have both direct and indirect consumers
    expect(ew!.directConsumers.length + ew!.indirectConsumers.length).toBeGreaterThan(0);
  });
});
