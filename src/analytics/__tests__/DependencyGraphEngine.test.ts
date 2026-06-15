// ============================================================
// src/analytics/__tests__/DependencyGraphEngine.test.ts
//
// WR-6.1 Workstream B: Analytics Dependency Graph — tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { DependencyGraphEngine } from '../DependencyGraphEngine';
import type { DependencyGraphReport } from '../DependencyGraphEngine';

describe('DependencyGraphEngine', () => {
  const engine = new DependencyGraphEngine();

  it('returns a complete dependency graph report', () => {
    const report = engine.analyze();
    expect(report).toBeDefined();
    expect(report.nodes).toBeDefined();
    expect(report.edges).toBeDefined();
    expect(report.nodes.length).toBeGreaterThan(0);
  });

  it('includes all major engines as nodes', () => {
    const report = engine.analyze();
    const nodeNames = report.nodes.map((n) => n.name);
    expect(nodeNames).toContain('AnalyticsEngine');
    expect(nodeNames).toContain('EvidenceWarehouse');
    expect(nodeNames).toContain('PatternDetector');
    expect(nodeNames).toContain('KnowledgeGraphEngine');
    expect(nodeNames).toContain('InsightsEngine');
  });

  it('each node has valid layer, inDegree, outDegree', () => {
    const report = engine.analyze();
    for (const node of report.nodes) {
      expect(node.layer).toBeTruthy();
      expect(typeof node.inDegree).toBe('number');
      expect(typeof node.outDegree).toBe('number');
      expect(node.inDegree).toBeGreaterThanOrEqual(0);
      expect(node.outDegree).toBeGreaterThanOrEqual(0);
    }
  });

  it('edges have valid from and to fields', () => {
    const report = engine.analyze();
    for (const edge of report.edges) {
      expect(edge.from).toBeTruthy();
      expect(edge.to).toBeTruthy();
      expect(typeof edge.crossLayer).toBe('boolean');
    }
  });

  it('detects cross-layer edges', () => {
    const report = engine.analyze();
    const crossLayerEdges = report.edges.filter((e) => e.crossLayer);
    // Evidence → Intelligence is a cross-layer dependency
    expect(crossLayerEdges.length).toBeGreaterThan(0);
  });

  it('reports isolated components', () => {
    const report = engine.analyze();
    expect(Array.isArray(report.isolatedComponents)).toBe(true);
  });

  it('reports duplicate dependency chains', () => {
    const report = engine.analyze();
    expect(Array.isArray(report.duplicateDependencyChains)).toBe(true);
  });

  it('reports max dependency depth as positive number', () => {
    const report = engine.analyze();
    expect(report.maxDependencyDepth).toBeGreaterThan(0);
  });

  it('reports layer ordering', () => {
    const report = engine.analyze();
    expect(report.layerOrder.length).toBeGreaterThan(0);
    expect(report.layerOrder).toContain('evidence');
    expect(report.layerOrder).toContain('intelligence');
    expect(report.layerOrder).toContain('knowledge');
  });

  it('reports cross-layer edge count', () => {
    const report = engine.analyze();
    expect(report.crossLayerEdgeCount).toBeGreaterThanOrEqual(0);
  });

  it('reports 0 circular dependencies (healthy graph)', () => {
    const report = engine.analyze();
    expect(report.circularDependencyCount).toBe(0);
  });

  it('reports health score as 0-100', () => {
    const report = engine.analyze();
    expect(report.healthScore).toBeGreaterThanOrEqual(0);
    expect(report.healthScore).toBeLessThanOrEqual(100);
  });

  it('is deterministic', () => {
    const report1 = engine.analyze();
    const report2 = engine.analyze();
    expect(report1.nodes.length).toBe(report2.nodes.length);
    expect(report1.edges.length).toBe(report2.edges.length);
    expect(report1.healthScore).toBe(report2.healthScore);
    expect(report1.maxDependencyDepth).toBe(report2.maxDependencyDepth);
  });
});
