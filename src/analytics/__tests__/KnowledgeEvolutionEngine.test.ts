// ============================================================
// KnowledgeEvolutionEngine.test.ts
//
// WR-6.0 Workstream B: Knowledge Evolution Engine tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { KnowledgeEvolutionEngine, KnowledgeItem } from '../KnowledgeEvolutionEngine';

describe('KnowledgeEvolutionEngine', () => {
  const engine = new KnowledgeEvolutionEngine();

  it('returns empty report for empty items', () => {
    const report = engine.analyzeEvolution([]);
    expect(report.stableKnowledge).toHaveLength(0);
    expect(report.evolvingKnowledge).toHaveLength(0);
    expect(report.retiredKnowledge).toHaveLength(0);
    expect(report.conflictingKnowledge).toHaveLength(0);
    expect(Object.keys(report.confidenceProgressions)).toHaveLength(0);
    expect(report.generatedAt).toBeDefined();
  });

  it('classifies stable knowledge correctly', () => {
    const items: KnowledgeItem[] = [
      {
        id: 'k1',
        title: 'Stable Pattern',
        description: 'Consistent over time',
        category: 'adherence',
        firstObserved: '2024-01-01',
        lastObserved: '2024-06-01',
        observationCount: 10,
        evidenceActive: true,
        hasConflict: false,
      },
    ];
    const report = engine.analyzeEvolution(items);
    expect(report.stableKnowledge).toHaveLength(1);
    expect(report.evolvingKnowledge).toHaveLength(0);
    expect(report.retiredKnowledge).toHaveLength(0);
    expect(report.conflictingKnowledge).toHaveLength(0);
  });

  it('classifies evolving knowledge when low observation count', () => {
    const items: KnowledgeItem[] = [
      {
        id: 'k2',
        title: 'New Finding',
        description: 'Just discovered',
        category: 'insight',
        firstObserved: '2024-01-01',
        lastObserved: '2024-01-15',
        observationCount: 1,
        evidenceActive: true,
        hasConflict: false,
      },
    ];
    const report = engine.analyzeEvolution(items);
    expect(report.evolvingKnowledge).toHaveLength(1);
    expect(report.stableKnowledge).toHaveLength(0);
  });

  it('classifies retired knowledge when evidence inactive', () => {
    const items: KnowledgeItem[] = [
      {
        id: 'k3',
        title: 'Old Finding',
        description: 'No longer supported',
        category: 'breakdown',
        firstObserved: '2024-01-01',
        lastObserved: '2024-03-01',
        observationCount: 5,
        evidenceActive: false,
        hasConflict: false,
      },
    ];
    const report = engine.analyzeEvolution(items);
    expect(report.retiredKnowledge).toHaveLength(1);
    expect(report.stableKnowledge).toHaveLength(0);
  });

  it('classifies conflicting knowledge when has conflict', () => {
    const items: KnowledgeItem[] = [
      {
        id: 'k4',
        title: 'Contested Finding',
        description: 'Has contradictory evidence',
        category: 'adherence',
        firstObserved: '2024-01-01',
        lastObserved: '2024-06-01',
        observationCount: 8,
        evidenceActive: true,
        hasConflict: true,
      },
    ];
    const report = engine.analyzeEvolution(items);
    expect(report.conflictingKnowledge).toHaveLength(1);
    expect(report.stableKnowledge).toHaveLength(0);
  });

  it('classifyItem returns correct status for each type', () => {
    const stable: KnowledgeItem = { id: 'k1', title: 'S', description: '', category: '', firstObserved: '2024-01-01', lastObserved: '2024-06-01', observationCount: 10, evidenceActive: true, hasConflict: false };
    const retired: KnowledgeItem = { id: 'k2', title: 'R', description: '', category: '', firstObserved: '2024-01-01', lastObserved: '2024-03-01', observationCount: 5, evidenceActive: false, hasConflict: false };
    const conflicting: KnowledgeItem = { id: 'k3', title: 'C', description: '', category: '', firstObserved: '2024-01-01', lastObserved: '2024-06-01', observationCount: 8, evidenceActive: true, hasConflict: true };
    const evolving: KnowledgeItem = { id: 'k4', title: 'E', description: '', category: '', firstObserved: '2024-01-01', lastObserved: '2024-01-15', observationCount: 1, evidenceActive: true, hasConflict: false };

    expect(engine.classifyItem(stable)).toBe('stable');
    expect(engine.classifyItem(retired)).toBe('retired');
    expect(engine.classifyItem(conflicting)).toBe('conflicting');
    expect(engine.classifyItem(evolving)).toBe('evolving');
  });

  it('confidence progression tracks changes over time', () => {
    const progression = engine.trackConfidenceProgression([
      { period: '2024-01', confidence: 0.3 },
      { period: '2024-03', confidence: 0.5 },
      { period: '2024-06', confidence: 0.8 },
    ]);
    expect(progression.points).toHaveLength(3);
    expect(progression.trend).toBe('improving');
    expect(progression.netChange).toBeCloseTo(0.5, 5);
  });

  it('confidence progression with empty points returns stable', () => {
    const progression = engine.trackConfidenceProgression([]);
    expect(progression.points).toHaveLength(0);
    expect(progression.trend).toBe('stable');
    expect(progression.netChange).toBe(0);
  });

  it('confidence progression detects declining trend', () => {
    const progression = engine.trackConfidenceProgression([
      { period: '2024-01', confidence: 0.8 },
      { period: '2024-03', confidence: 0.4 },
      { period: '2024-06', confidence: 0.2 },
    ]);
    expect(progression.trend).toBe('declining');
    expect(progression.netChange).toBeLessThan(0);
  });

  it('confidence progression with small changes is stable', () => {
    const progression = engine.trackConfidenceProgression([
      { period: '2024-01', confidence: 0.5 },
      { period: '2024-06', confidence: 0.55 },
    ]);
    expect(progression.trend).toBe('stable');
    expect(Math.abs(progression.netChange)).toBeLessThanOrEqual(0.1);
  });

  it('is deterministic', () => {
    const items: KnowledgeItem[] = [
      { id: 'k1', title: 'Test', description: '', category: '', firstObserved: '2024-01-01', lastObserved: '2024-06-01', observationCount: 5, evidenceActive: true, hasConflict: false },
      { id: 'k2', title: 'Test 2', description: '', category: '', firstObserved: '2024-01-01', lastObserved: '2024-06-01', observationCount: 1, evidenceActive: true, hasConflict: false },
    ];
    const report1 = engine.analyzeEvolution(items);
    const report2 = engine.analyzeEvolution(items);
    expect(report1.stableKnowledge).toEqual(report2.stableKnowledge);
    expect(report1.evolvingKnowledge).toEqual(report2.evolvingKnowledge);
  });

  it('sorts points chronologically in confidence progression', () => {
    const progression = engine.trackConfidenceProgression([
      { period: '2024-06', confidence: 0.5 },
      { period: '2024-01', confidence: 0.3 },
      { period: '2024-03', confidence: 0.4 },
    ]);
    expect(progression.points[0].period).toBe('2024-01');
    expect(progression.points[1].period).toBe('2024-03');
    expect(progression.points[2].period).toBe('2024-06');
  });

  it('handles mixed knowledge items in analyzeEvolution', () => {
    const items: KnowledgeItem[] = [
      { id: 'k1', title: 'Stable', description: '', category: '', firstObserved: '2024-01-01', lastObserved: '2024-06-01', observationCount: 10, evidenceActive: true, hasConflict: false },
      { id: 'k2', title: 'Evolution', description: '', category: '', firstObserved: '2024-01-01', lastObserved: '2024-01-15', observationCount: 1, evidenceActive: true, hasConflict: false },
      { id: 'k3', title: 'Retired', description: '', category: '', firstObserved: '2024-01-01', lastObserved: '2024-03-01', observationCount: 3, evidenceActive: false, hasConflict: false },
      { id: 'k4', title: 'Conflict', description: '', category: '', firstObserved: '2024-01-01', lastObserved: '2024-06-01', observationCount: 5, evidenceActive: true, hasConflict: true },
    ];
    const report = engine.analyzeEvolution(items);
    expect(report.stableKnowledge).toHaveLength(1);
    expect(report.evolvingKnowledge).toHaveLength(1);
    expect(report.retiredKnowledge).toHaveLength(1);
    expect(report.conflictingKnowledge).toHaveLength(1);
  });
});
