import { describe, it, expect } from 'vitest';
import { InsightAccuracyEngine } from '../InsightAccuracyEngine';
import type { InsightAuditRecord, ReviewerAssessment } from '../InsightAccuracyEngine';

describe('InsightAccuracyEngine', () => {
  const engine = new InsightAccuracyEngine();

  function makeAudit(
    id: string,
    assessment: ReviewerAssessment,
    overrides?: Partial<InsightAuditRecord>,
  ): InsightAuditRecord {
    return {
      insightId: id,
      insightTitle: `Insight ${id}`,
      insightCategory: 'ADHERENCE',
      evidenceTrail: ['Session s1: adherence score 80'],
      assessment,
      reviewerNotes: 'Reviewed',
      assessedAt: new Date('2025-01-01'),
      ...overrides,
    };
  }

  it('returns zero metrics for empty audits', () => {
    const report = engine.computeReport([]);
    expect(report.audits).toEqual([]);
    expect(report.metrics.totalAudited).toBe(0);
    expect(report.metrics.accuracyRate).toBe(0);
    expect(report.metrics.misleadingRate).toBe(0);
    expect(report.metrics.usefulInsightRate).toBe(0);
  });

  it('computes accurate classifications correctly', () => {
    const audits = [
      makeAudit('i1', 'ACCURATE'),
      makeAudit('i2', 'ACCURATE'),
      makeAudit('i3', 'MISLEADING'),
    ];

    const report = engine.computeReport(audits);
    expect(report.metrics.accurateCount).toBe(2);
    expect(report.metrics.partiallyAccurateCount).toBe(0);
    expect(report.metrics.misleadingCount).toBe(1);
    expect(report.metrics.notUsefulCount).toBe(0);
    expect(report.metrics.accuracyRate).toBeCloseTo(66.67, 1);
  });

  it('computes misleading classifications correctly', () => {
    const audits = [
      makeAudit('i1', 'ACCURATE'),
      makeAudit('i2', 'MISLEADING'),
      makeAudit('i3', 'MISLEADING'),
    ];

    const report = engine.computeReport(audits);
    expect(report.metrics.misleadingCount).toBe(2);
    expect(report.metrics.misleadingRate).toBeCloseTo(66.67, 1);
  });

  it('computes useful insight rate as accurate + partially_accurate', () => {
    const audits = [
      makeAudit('i1', 'ACCURATE'),
      makeAudit('i2', 'PARTIALLY_ACCURATE'),
      makeAudit('i3', 'NOT_USEFUL'),
    ];

    const report = engine.computeReport(audits);
    expect(report.metrics.accurateCount).toBe(1);
    expect(report.metrics.partiallyAccurateCount).toBe(1);
    expect(report.metrics.usefulInsightRate).toBeCloseTo(66.67, 1);
  });

  it('includes all audit records in the output', () => {
    const audits = [
      makeAudit('i1', 'ACCURATE', { insightTitle: 'Test Insight', evidenceTrail: ['Evidence 1'] }),
      makeAudit('i2', 'MISLEADING', { insightCategory: 'VALIDATION' }),
    ];

    const report = engine.computeReport(audits);
    expect(report.audits.length).toBe(2);
    expect(report.audits[0].insightId).toBe('i1');
    expect(report.audits[0].insightTitle).toBe('Test Insight');
    expect(report.audits[0].insightCategory).toBe('ADHERENCE');
    expect(report.audits[1].insightCategory).toBe('VALIDATION');
  });

  it('handles all four assessment types', () => {
    const audits: InsightAuditRecord[] = [
      makeAudit('i1', 'ACCURATE'),
      makeAudit('i2', 'PARTIALLY_ACCURATE'),
      makeAudit('i3', 'MISLEADING'),
      makeAudit('i4', 'NOT_USEFUL'),
    ];

    const report = engine.computeReport(audits);
    expect(report.metrics.accurateCount).toBe(1);
    expect(report.metrics.partiallyAccurateCount).toBe(1);
    expect(report.metrics.misleadingCount).toBe(1);
    expect(report.metrics.notUsefulCount).toBe(1);
    expect(report.metrics.accuracyRate).toBe(25);
    expect(report.metrics.misleadingRate).toBe(25);
    expect(report.metrics.usefulInsightRate).toBe(50);
  });

  it('retains reviewer notes', () => {
    const audits = [
      makeAudit('i1', 'ACCURATE', {
        reviewerNotes: 'Matches session review data',
        assessedAt: new Date('2025-06-01'),
      }),
    ];

    const report = engine.computeReport(audits);
    expect(report.audits[0].reviewerNotes).toBe('Matches session review data');
    expect(report.audits[0].assessedAt.toISOString()).toContain('2025-06-01');
  });

  it('is deterministic — same input produces same report', () => {
    const audits = [
      makeAudit('i1', 'ACCURATE'),
      makeAudit('i2', 'MISLEADING'),
      makeAudit('i3', 'ACCURATE'),
    ];

    const report1 = engine.computeReport(audits);
    const report2 = engine.computeReport(audits);
    expect(report1.metrics.accuracyRate).toBe(report2.metrics.accuracyRate);
    expect(report1.metrics.misleadingRate).toBe(report2.metrics.misleadingRate);
  });

  it('is read-only — does not mutate input', () => {
    const audits = [
      makeAudit('i1', 'ACCURATE', { evidenceTrail: ['original'] }),
    ];
    const originalLength = audits.length;
    engine.computeReport(audits);
    expect(audits.length).toBe(originalLength);
  });
});
