import { describe, it, expect } from 'vitest';
import { ReportBuilder } from '../ReportBuilder';
import type { SessionSummaryDTO } from '../../application';

function makeSession(overrides: Partial<SessionSummaryDTO> & { sessionId: string; startedAt: string; totalScore: number | null }): SessionSummaryDTO {
  return {
    instrument: 'EUR/USD',
    timeframe: 'H1',
    status: 'COMPLETED',
    completedSteps: 13,
    totalSteps: 13,
    progressPercent: 100,
    currentStepId: null,
    scoreBucketLabel: overrides.totalScore !== null ? 'Good' : null,
    ...overrides,
  };
}

function makeScore(sessionId: string, totalScore: number) {
  return {
    sessionId,
    totalScore,
    workflowComplianceScore: totalScore,
    stepCompletionQualityScore: totalScore - 5,
    processAdherenceScore: totalScore - 2,
    invalidationPenalty: 0,
    perStepScores: { htf_bias: totalScore },
    bucketLabel: totalScore >= 80 ? 'Good' : 'Satisfactory',
    isFinal: true,
    scoredAt: '2025-06-10T00:00:00Z',
  };
}

describe('ReportBuilder', () => {
  let builder: ReportBuilder;

  beforeEach(() => {
    builder = new ReportBuilder();
  });

  it('builds a complete report', () => {
    const sessions = [
      makeSession({ sessionId: 's1', startedAt: '2025-06-10T00:00:00Z', totalScore: 80 }),
      makeSession({ sessionId: 's2', startedAt: '2025-06-11T00:00:00Z', totalScore: 90 }),
    ];
    const scores = [
      makeScore('s1', 80),
      makeScore('s2', 90),
    ];
    const report = builder.build(sessions, scores, null);
    expect(report.generatedAt).toBeTruthy();
    expect(report.summary.totalSessions).toBe(2);
    expect(report.summary.averageScore).toBe(85);
    expect(Array.isArray(report.trends)).toBe(true);
    expect(Array.isArray(report.benchmarks)).toBe(true);
    expect(Array.isArray(report.insights)).toBe(true);
    expect(Array.isArray(report.categoryPerformance)).toBe(true);
  });

  it('builds report with current session benchmarks', () => {
    const sessions = [
      makeSession({ sessionId: 's1', startedAt: '2025-06-10T00:00:00Z', totalScore: 80 }),
    ];
    const scores = [makeScore('s1', 80)];
    const current = {
      sessionId: 'current',
      score: makeScore('current', 85),
      startedAt: '2025-06-15T00:00:00Z',
      status: 'COMPLETED' as const,
      instrument: 'EUR/USD',
      timeframe: 'H1',
    };
    const report = builder.build(sessions, scores, current);
    expect(report.benchmarks.length).toBeGreaterThan(0);
  });

  it('toJson serializes report to formatted JSON', () => {
    const sessions: SessionSummaryDTO[] = [];
    const json = builder.toJson(builder.build(sessions, [], null));
    expect(typeof json).toBe('string');
    const parsed = JSON.parse(json);
    expect(parsed.summary).toBeDefined();
    expect(parsed.trends).toBeDefined();
    expect(parsed.insights).toBeDefined();
    expect(parsed.generatedAt).toBeTruthy();
  });

  it('toJson produces valid parseable JSON', () => {
    const sessions = [
      makeSession({ sessionId: 's1', startedAt: '2025-06-10T00:00:00Z', totalScore: 80 }),
    ];
    const report = builder.build(sessions, [makeScore('s1', 80)], null);
    const json = builder.toJson(report);
    expect(() => JSON.parse(json)).not.toThrow();
  });

  it('toText generates readable plain text', () => {
    const sessions = [
      makeSession({ sessionId: 's1', startedAt: '2025-06-10T00:00:00Z', totalScore: 80 }),
      makeSession({ sessionId: 's2', startedAt: '2025-06-11T00:00:00Z', totalScore: 90 }),
    ];
    const report = builder.build(sessions, [makeScore('s1', 80), makeScore('s2', 90)], null);
    const text = builder.toText(report);
    expect(text).toContain('Analytics Report');
    expect(text).toContain('Total Sessions: 2');
    expect(text).toContain('Average Score: 85');
  });

  it('handles empty sessions gracefully', () => {
    const report = builder.build([], [], null);
    expect(report.summary.totalSessions).toBe(0);
    expect(report.summary.averageScore).toBeNull();
  });

  it('report structure matches AnalyticsReport type', () => {
    const report = builder.build([], [], null);
    const keys = Object.keys(report).sort();
    expect(keys).toEqual(['benchmarks', 'categoryPerformance', 'generatedAt', 'insights', 'summary', 'trends']);
  });
});
