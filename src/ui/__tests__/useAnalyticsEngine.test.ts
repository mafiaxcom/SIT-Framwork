import { describe, it, expect } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useAnalyticsEngine } from '../hooks/useAnalyticsEngine';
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

describe('useAnalyticsEngine', () => {
  const sessions: SessionSummaryDTO[] = [
    makeSession({ sessionId: 's1', startedAt: '2025-06-10T00:00:00Z', totalScore: 80 }),
    makeSession({ sessionId: 's2', startedAt: '2025-06-11T00:00:00Z', totalScore: 90 }),
  ];
  const scores: import('../../application').ScoreDTO[] = [];
  const currentSession = null;

  it('returns summary metrics', () => {
    const { result } = renderHook(() =>
      useAnalyticsEngine(sessions, scores, currentSession),
    );
    expect(result.current.summary.totalSessions).toBe(2);
    expect(result.current.summary.averageScore).toBe(85);
  });

  it('returns trend data for all three periods', () => {
    const { result } = renderHook(() =>
      useAnalyticsEngine(sessions, scores, currentSession),
    );
    expect(result.current.trends).toHaveLength(3);
    const periods = result.current.trends.map((t) => t.period);
    expect(periods).toContain('last7');
    expect(periods).toContain('last30');
    expect(periods).toContain('allTime');
  });

  it('returns category performance', () => {
    const { result } = renderHook(() =>
      useAnalyticsEngine(sessions, scores, currentSession),
    );
    expect(Array.isArray(result.current.categoryPerformance)).toBe(true);
  });

  it('returns empty benchmarks when no current session', () => {
    const { result } = renderHook(() =>
      useAnalyticsEngine(sessions, scores, null),
    );
    expect(result.current.benchmarks).toHaveLength(0);
  });

  it('returns insights array', () => {
    const { result } = renderHook(() =>
      useAnalyticsEngine(sessions, scores, currentSession),
    );
    expect(Array.isArray(result.current.insights)).toBe(true);
  });

  it('buildReport is a function', () => {
    const { result } = renderHook(() =>
      useAnalyticsEngine(sessions, scores, currentSession),
    );
    expect(typeof result.current.buildReport).toBe('function');
  });

  it('buildReport produces a valid report', () => {
    const { result } = renderHook(() =>
      useAnalyticsEngine(sessions, scores, currentSession),
    );
    const report = result.current.buildReport(null);
    expect(report.generatedAt).toBeTruthy();
    expect(report.summary.totalSessions).toBe(2);
  });

  it('returns stable references between renders', () => {
    const { result, rerender } = renderHook(() =>
      useAnalyticsEngine(sessions, scores, currentSession),
    );
    const firstSummary = result.current.summary;
    rerender();
    const secondSummary = result.current.summary;
    expect(firstSummary).toBe(secondSummary);
  });

  it('recomputes when sessions change', () => {
    const { result, rerender } = renderHook(
      ({ s }) => useAnalyticsEngine(s, scores, currentSession),
      { initialProps: { s: sessions } },
    );
    expect(result.current.summary.totalSessions).toBe(2);

    const fewerSessions = sessions.slice(0, 1);
    rerender({ s: fewerSessions });
    expect(result.current.summary.totalSessions).toBe(1);
  });
});
