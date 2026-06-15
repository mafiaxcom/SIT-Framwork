// ============================================================
// test: InsightPrioritizer.test.ts
//
// WR-1.3 Deliverable 2: InsightPrioritizer unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { InsightPrioritizer } from '../InsightPrioritizer';
import type { WorkflowInsight, InsightSeverity } from '../WorkflowInsightEngine';

function makeInsight(
  id: string,
  severity: InsightSeverity,
  title: string,
  category: 'ADHERENCE' | 'VALIDATION' | 'WAITING' | 'ENTRY' | 'OUTCOME' | 'TREND' = 'ADHERENCE',
): WorkflowInsight {
  return {
    id,
    category,
    severity,
    title,
    description: `Description for ${id}`,
  };
}

describe('InsightPrioritizer', () => {
  it('constructor works', () => {
    const prioritizer = new InsightPrioritizer();
    expect(prioritizer).toBeInstanceOf(InsightPrioritizer);
  });

  it('returns empty array for empty input', () => {
    const prioritizer = new InsightPrioritizer();
    expect(prioritizer.prioritize([])).toHaveLength(0);
  });

  it('returns WARNING before NOTICE before INFO', () => {
    const prioritizer = new InsightPrioritizer();
    const insights = [
      makeInsight('i1', 'INFO', 'Beta'),
      makeInsight('i2', 'NOTICE', 'Alpha'),
      makeInsight('i3', 'WARNING', 'Gamma'),
    ];
    const sorted = prioritizer.prioritize(insights);
    expect(sorted[0].severity).toBe('WARNING');
    expect(sorted[1].severity).toBe('NOTICE');
    expect(sorted[2].severity).toBe('INFO');
  });

  it('sorts by title alphabetically within same severity', () => {
    const prioritizer = new InsightPrioritizer();
    const insights = [
      makeInsight('i1', 'INFO', 'Zebra'),
      makeInsight('i2', 'INFO', 'Alpha'),
      makeInsight('i3', 'INFO', 'Bravo'),
    ];
    const sorted = prioritizer.prioritize(insights);
    expect(sorted[0].title).toBe('Alpha');
    expect(sorted[1].title).toBe('Bravo');
    expect(sorted[2].title).toBe('Zebra');
  });

  it('uses id as tiebreaker when severity and title match', () => {
    const prioritizer = new InsightPrioritizer();
    const insights = [
      makeInsight('c', 'INFO', 'Same'),
      makeInsight('a', 'INFO', 'Same'),
      makeInsight('b', 'INFO', 'Same'),
    ];
    const sorted = prioritizer.prioritize(insights);
    expect(sorted[0].id).toBe('a');
    expect(sorted[1].id).toBe('b');
    expect(sorted[2].id).toBe('c');
  });

  it('does not mutate the original array', () => {
    const prioritizer = new InsightPrioritizer();
    const insights = [
      makeInsight('i1', 'INFO', 'Beta'),
      makeInsight('i2', 'WARNING', 'Alpha'),
    ];
    const originalOrder = insights.map((i) => i.id).join(',');
    prioritizer.prioritize(insights);
    expect(insights.map((i) => i.id).join(',')).toBe(originalOrder);
  });

  it('is deterministic — same input produces same order', () => {
    const prioritizer = new InsightPrioritizer();
    const insights = [
      makeInsight('i3', 'WARNING', 'Beta'),
      makeInsight('i1', 'INFO', 'Gamma'),
      makeInsight('i4', 'NOTICE', 'Alpha'),
      makeInsight('i2', 'WARNING', 'Alpha'),
    ];
    const order1 = prioritizer.prioritize(insights);
    const order2 = prioritizer.prioritize(insights);
    expect(order1.map((i) => i.id)).toEqual(order2.map((i) => i.id));
  });

  it('handles single insight', () => {
    const prioritizer = new InsightPrioritizer();
    const insights = [makeInsight('i1', 'INFO', 'Only')];
    const sorted = prioritizer.prioritize(insights);
    expect(sorted).toHaveLength(1);
    expect(sorted[0].id).toBe('i1');
  });

  it('preserves all insights (no data loss)', () => {
    const prioritizer = new InsightPrioritizer();
    const insights = [
      makeInsight('i1', 'INFO', 'Beta'),
      makeInsight('i2', 'WARNING', 'Alpha'),
      makeInsight('i3', 'NOTICE', 'Gamma'),
      makeInsight('i4', 'INFO', 'Delta'),
    ];
    const sorted = prioritizer.prioritize(insights);
    expect(sorted).toHaveLength(4);
    const ids = sorted.map((i) => i.id).sort();
    expect(ids).toEqual(['i1', 'i2', 'i3', 'i4']);
  });

  it('all severities mixed together order correctly', () => {
    const prioritizer = new InsightPrioritizer();
    const insights = [
      makeInsight('i1', 'INFO', 'A'),
      makeInsight('i2', 'NOTICE', 'B'),
      makeInsight('i3', 'WARNING', 'C'),
      makeInsight('i4', 'NOTICE', 'D'),
      makeInsight('i5', 'INFO', 'E'),
      makeInsight('i6', 'WARNING', 'F'),
    ];
    const sorted = prioritizer.prioritize(insights);
    // Should be: WARNINGs first (C, F), then NOTICEs (B, D), then INFOs (A, E)
    expect(sorted[0].severity).toBe('WARNING');
    expect(sorted[1].severity).toBe('WARNING');
    expect(sorted[2].severity).toBe('NOTICE');
    expect(sorted[3].severity).toBe('NOTICE');
    expect(sorted[4].severity).toBe('INFO');
    expect(sorted[5].severity).toBe('INFO');
  });
});
