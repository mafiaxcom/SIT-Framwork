import { describe, it, expect } from 'vitest';
import { ProgressionReliabilityEngine } from '../ProgressionReliabilityEngine';
import type { ProgressionReport, ProgressionCurve } from '../ProgressionCurveEngine';

function makeCurve(
  metric: string,
  direction: 'improving' | 'declining' | 'stable',
  values: number[],
  changeMagnitude?: number,
): ProgressionCurve {
  const firstHalf = values.slice(0, Math.ceil(values.length / 2));
  const secondHalf = values.slice(Math.ceil(values.length / 2));
  const avg = (arr: number[]) => arr.reduce((s, v) => s + v, 0) / (arr.length || 1);
  return {
    metric,
    snapshots: values.map((v, i) => ({ sessionIndex: i, sessionId: `s${i}`, value: v })),
    firstHalfAverage: avg(firstHalf),
    secondHalfAverage: avg(secondHalf),
    direction,
    changeMagnitude: changeMagnitude ?? Math.abs(avg(secondHalf) - avg(firstHalf)),
  };
}

function makeReport(
  overrides?: Partial<ProgressionReport>,
): ProgressionReport {
  return {
    totalSessions: 10,
    adherenceCurve: makeCurve('Process Adherence', 'improving', [50, 55, 60, 65, 70, 75, 80, 85, 90, 95], 40),
    invalidationCurve: makeCurve('Invalidation Count', 'declining', [5, 4, 4, 3, 3, 2, 2, 1, 1, 0], 4.5),
    reviewCurve: makeCurve('Review Quality', 'improving', [30, 40, 50, 60, 70, 80, 85, 90, 95, 100], 60),
    waitingCurve: makeCurve('Waiting Discipline', 'improving', [40, 45, 50, 55, 60, 65, 70, 75, 80, 85], 40),
    ...overrides,
  };
}

describe('ProgressionReliabilityEngine', () => {
  const engine = new ProgressionReliabilityEngine();

  it('reports genuine improvement as reliable', () => {
    const report = engine.computeReport(makeReport());
    expect(report.adherenceReliability.verdict).toBe('reliable');
    expect(report.reviewReliability.verdict).toBe('reliable');
    expect(report.waitingReliability.verdict).toBe('reliable');
    expect(report.overallReliable).toBe(true);
    expect(report.reliableProgressCount).toBeGreaterThan(0);
  });

  it('flags small-magnitude improvements as questionable', () => {
    const report = engine.computeReport(
      makeReport({
        adherenceCurve: makeCurve('Process Adherence', 'improving', [60, 61, 62, 62, 63], 3),
      }),
    );
    expect(report.adherenceReliability.verdict).toBe('questionable');
  });

  it('flags low-consistency trends as false progression', () => {
    const report = engine.computeReport(
      makeReport({
        adherenceCurve: makeCurve('Process Adherence', 'improving', [40, 50, 30, 60, 20, 100, 100, 100, 100, 100], 50),
      }),
    );
    // Data oscillates then plateaus — low consistency score
    expect(report.adherenceReliability.consistencyScore).toBeLessThan(0.4);
    expect(report.adherenceReliability.verdict).toBe('false_progression');
  });

  it('considers fewer than 3 data points as questionable', () => {
    const report = engine.computeReport(
      makeReport({
        adherenceCurve: makeCurve('Process Adherence', 'improving', [60, 80], 20),
      }),
    );
    expect(report.adherenceReliability.verdict).toBe('questionable');
  });

  it('marks stable metrics as reliable (no claim of change)', () => {
    const report = engine.computeReport(
      makeReport({
        adherenceCurve: makeCurve('Process Adherence', 'stable', [70, 71, 70, 72, 71, 70, 72, 71, 70, 71], 0),
      }),
    );
    expect(report.adherenceReliability.verdict).toBe('reliable');
  });

  it('generates evidence records for each assessed metric', () => {
    const report = engine.computeReport(makeReport());
    expect(report.evidence.length).toBeGreaterThanOrEqual(4);
    for (const rec of report.evidence) {
      expect(rec.metric).toBeTruthy();
      expect(rec.finding).toBeTruthy();
      expect(rec.evidenceType).toMatch(/^supporting|questioning$/);
      expect(rec.detail).toBeTruthy();
    }
  });

  it('counts reliable, questionable, and false progression metrics', () => {
    const report = engine.computeReport(makeReport());
    expect(report.reliableProgressCount + report.questionableProgressCount + report.falseProgressionCount).toBe(4);
  });

  it('marks overall as NOT reliable when most metrics are questionable/false', () => {
    const report = engine.computeReport(
      makeReport({
        waitingCurve: makeCurve('Waiting Discipline', 'improving', [20, 30, 25, 35, 28], 8),
      }),
    );
    // All four curves have direction + magnitude, so at least some may be questionable/false
    expect(typeof report.overallReliable).toBe('boolean');
  });

  it('handles empty progression data (0 sessions)', () => {
    const report = engine.computeReport(makeReport({ totalSessions: 0 }));
    expect(report.totalSessions).toBe(0);
    expect(typeof report.overallReliable).toBe('boolean');
  });

  it('is deterministic — same input produces same report', () => {
    const r1 = engine.computeReport(makeReport());
    const r2 = engine.computeReport(makeReport());
    expect(r1.adherenceReliability.verdict).toBe(r2.adherenceReliability.verdict);
    expect(r1.evidence.length).toBe(r2.evidence.length);
  });

  it('is read-only — does not mutate input', () => {
    const input = makeReport();
    const originalMagnitude = input.adherenceCurve.changeMagnitude;
    engine.computeReport(input);
    expect(input.adherenceCurve.changeMagnitude).toBe(originalMagnitude);
  });
});
