// ============================================================
// test: reality-governance.test.ts
//
// WR-1.1 Track 5.1: classifyChange() unit tests.
//
// Verifies change classification is correct per CHANGE_CONTROL.md.
// ============================================================

import { describe, it, expect } from 'vitest';
import { classifyChange, describeChange } from '../reality-governance';
import type { ChangeClass } from '../reality-governance';

describe('classifyChange', () => {
  it('classifies state machine changes as CLASS_A', () => {
    const result = classifyChange(['src/domain/reality-state-machine.ts']);
    expect(result).toBe('CLASS_A');
  });

  it('classifies transition changes as CLASS_A', () => {
    expect(classifyChange(['src/domain/reality-transitions.ts'])).toBe('CLASS_A');
  });

  it('classifies validation rules changes as CLASS_A', () => {
    expect(classifyChange(['src/domain/reality-validation-rules.ts'])).toBe('CLASS_A');
  });

  it('classifies validation engine changes as CLASS_B', () => {
    const result = classifyChange(['src/domain/reality-validation-engine.ts']);
    expect(result).toBe('CLASS_B');
  });

  it('classifies analytics changes as CLASS_B', () => {
    const result = classifyChange(['src/analytics/WorkflowMetrics.ts']);
    expect(result).toBe('CLASS_B');
  });

  it('classifies insight layer artifacts as CLASS_B', () => {
    const result = classifyChange(['src/analytics/WorkflowInsightEngine.ts']);
    expect(result).toBe('CLASS_B');
  });

  it('classifies insight panel changes as CLASS_B', () => {
    const result = classifyChange(['src/ui/components/analytics/WorkflowInsightsPanel.tsx']);
    expect(result).toBe('CLASS_B');
  });

  it('classifies WR-1.4 SessionBenchmarkEngine as CLASS_B', () => {
    const result = classifyChange(['src/analytics/SessionBenchmarkEngine.ts']);
    expect(result).toBe('CLASS_B');
  });

  it('classifies WR-1.4 TraderProgressionAnalytics as CLASS_B', () => {
    const result = classifyChange(['src/analytics/TraderProgressionAnalytics.ts']);
    expect(result).toBe('CLASS_B');
  });

  it('classifies WR-1.4 MentorAlignmentEngine as CLASS_B', () => {
    const result = classifyChange(['src/analytics/MentorAlignmentEngine.ts']);
    expect(result).toBe('CLASS_B');
  });

  it('classifies WR-1.4 InsightValidationEngine as CLASS_B', () => {
    const result = classifyChange(['src/analytics/InsightValidationEngine.ts']);
    expect(result).toBe('CLASS_B');
  });

  it('classifies WR-1.4 EvidenceWarehouse as CLASS_B', () => {
    const result = classifyChange(['src/analytics/EvidenceWarehouse.ts']);
    expect(result).toBe('CLASS_B');
  });

  it('classifies WR-1.4 ExecutiveAnalyticsDashboard as CLASS_B', () => {
    const result = classifyChange(['src/ui/components/analytics/ExecutiveAnalyticsDashboard.tsx']);
    expect(result).toBe('CLASS_B');
  });

  it('classifies persistence changes as CLASS_B', () => {
    const result = classifyChange(['src/persistence/validation.ts']);
    expect(result).toBe('CLASS_B');
  });

  it('classifies test changes as CLASS_C', () => {
    const result = classifyChange(['src/domain/__tests__/validation-registry.snapshot.test.ts']);
    expect(result).toBe('CLASS_C');
  });

  it('multiple files with CLASS_A wins', () => {
    const result = classifyChange([
      'src/domain/__tests__/test.test.ts',
      'src/domain/reality-state-machine.ts',
    ]);
    expect(result).toBe('CLASS_A');
  });

  it('multiple files with CLASS_B wins over C', () => {
    const result = classifyChange([
      'src/domain/__tests__/test.test.ts',
      'src/analytics/WorkflowMetrics.ts',
    ]);
    expect(result).toBe('CLASS_B');
  });

  it('empty array returns CLASS_C', () => {
    const result = classifyChange([]);
    expect(result).toBe('CLASS_C');
  });

  it('classifyChange is read-only — no side effects', () => {
    const input = ['src/domain/reality-state-machine.ts'];
    const inputCopy = [...input];
    classifyChange(input);
    expect(input).toEqual(inputCopy);
  });

  it('classifies governance checklist as CLASS_C', () => {
    const result = classifyChange(['.omo/governance/release-checklist.md']);
    expect(result).toBe('CLASS_C');
  });
});

describe('describeChange', () => {
  it('returns CLASS_A description for workflow changes', () => {
    const result = describeChange(['src/domain/reality-state-machine.ts']);
    expect(result.changeClass).toBe('CLASS_A');
    expect(result.details).toContain('transcript evidence');
  });

  it('returns CLASS_B description for analytics changes', () => {
    const result = describeChange(['src/analytics/WorkflowMetrics.ts']);
    expect(result.changeClass).toBe('CLASS_B');
    expect(result.details).toContain('enhancement');
  });

  it('returns CLASS_C description for test changes', () => {
    const result = describeChange(['src/domain/__tests__/test.test.ts']);
    expect(result.changeClass).toBe('CLASS_C');
    expect(result.details).toContain('Maintenance');
  });

  it('handles empty array', () => {
    const result = describeChange([]);
    expect(result.changeClass).toBe('CLASS_C');
  });
});
