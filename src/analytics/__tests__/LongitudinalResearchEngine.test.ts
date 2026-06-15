import { describe, it, expect } from 'vitest';
import { LongitudinalResearchEngine } from '../LongitudinalResearchEngine';
import type { RealitySession } from '../../domain/reality-types';

function makeSession(overrides: Partial<RealitySession> & { startedAt: string }): RealitySession {
  return {
    sessionId: overrides.sessionId ?? `s-${Math.random().toString(36).slice(2, 8)}`,
    traderId: overrides.traderId ?? 'trader-1',
    status: overrides.status ?? 'IN_PROGRESS',
    score: overrides.score ?? null,
    validationState: overrides.validationState ?? null,
    validationFailures: overrides.validationFailures ?? null,
    sessionStatus: overrides.sessionStatus ?? null,
    startedAt: overrides.startedAt,
    ...overrides,
  } as RealitySession;
}

describe('LongitudinalResearchEngine', () => {
  it('returns zero changes for empty sessions', () => {
    const engine = new LongitudinalResearchEngine();
    const report = engine.computeReport([]);
    expect(report.thirtyDay.sufficientData).toBe(false);
    expect(report.sixtyDay.sufficientData).toBe(false);
    expect(report.ninetyDay.sufficientData).toBe(false);
  });

  it('returns zero changes for a single session', () => {
    const engine = new LongitudinalResearchEngine();
    const sessions = [makeSession({ startedAt: '2025-01-01T00:00:00Z', score: 80 })];
    const report = engine.computeReport(sessions);
    expect(report.thirtyDay.sufficientData).toBe(false);
  });

  it('computes 30-day adherence change with sufficient data', () => {
    const engine = new LongitudinalResearchEngine();
    const now = new Date('2025-06-15T00:00:00Z').getTime();
    const sessions = Array.from({ length: 20 }, (_, i) => {
      const day = i < 10 ? 20 : 5; // first 10 from day 20 ago, last 10 from day 5 ago
      return makeSession({
        startedAt: new Date(now - day * 86_400_000 * (1 + i * 0.01)).toISOString(),
        score: i < 10 ? 60 + i : 70 + (i - 10),
      });
    });
    // Ensure all dates are within 30 days
    const report = engine.computeReport(sessions, now);
    expect(report.thirtyDay.sufficientData).toBe(true);
    expect(report.thirtyDay.change).toBeGreaterThan(0); // second half higher scores
  });

  it('computes 60-day adherence change', () => {
    const engine = new LongitudinalResearchEngine();
    const now = new Date('2025-06-15T00:00:00Z').getTime();
    const sessions = Array.from({ length: 20 }, (_, i) => {
      const day = i < 10 ? 50 : 10;
      return makeSession({
        startedAt: new Date(now - day * 86_400_000 - i * 86_400).toISOString(),
        score: i < 10 ? 65 : 85,
      });
    });
    const report = engine.computeReport(sessions, now);
    expect(report.sixtyDay.sufficientData).toBe(true);
  });

  it('computes 90-day adherence change', () => {
    const engine = new LongitudinalResearchEngine();
    const now = new Date('2025-06-15T00:00:00Z').getTime();
    const sessions = Array.from({ length: 20 }, (_, i) => {
      const day = i < 10 ? 80 : 20;
      return makeSession({
        startedAt: new Date(now - day * 86_400_000 - i * 86_400).toISOString(),
        score: i < 10 ? 70 : 90,
      });
    });
    const report = engine.computeReport(sessions, now);
    expect(report.ninetyDay.sufficientData).toBe(true);
  });

  it('produces adherence trend points bucketed by month', () => {
    const engine = new LongitudinalResearchEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-15T00:00:00Z', score: 70 }),
      makeSession({ startedAt: '2025-02-10T00:00:00Z', score: 80 }),
      makeSession({ startedAt: '2025-03-05T00:00:00Z', score: 90 }),
    ];
    const report = engine.computeReport(sessions);
    expect(report.adherenceTrend.length).toBeGreaterThanOrEqual(3);
    expect(report.adherenceTrend[0].period).toBe('2025-01');
  });

  it('produces validator failure trend', () => {
    const engine = new LongitudinalResearchEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-15T00:00:00Z', validationState: 'INVALIDATED' }),
      makeSession({ startedAt: '2025-02-10T00:00:00Z', validationState: null }),
    ];
    const report = engine.computeReport(sessions);
    expect(report.validatorFailureTrend.length).toBeGreaterThanOrEqual(1);
    expect(report.validatorFailureTrend[0].failuresPerSession).toBeDefined();
  });

  it('produces completion rate trend', () => {
    const engine = new LongitudinalResearchEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-15T00:00:00Z', status: 'COMPLETED' }),
      makeSession({ startedAt: '2025-02-10T00:00:00Z', status: 'IN_PROGRESS' }),
    ];
    const report = engine.computeReport(sessions);
    expect(report.completionRateTrend.length).toBeGreaterThanOrEqual(1);
  });

  it('produces archetype migration trend', () => {
    const engine = new LongitudinalResearchEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-15T00:00:00Z', traderId: 't1' }),
      makeSession({ startedAt: '2025-02-10T00:00:00Z', traderId: 't1' }),
      makeSession({ startedAt: '2025-03-05T00:00:00Z', traderId: 't1' }),
    ];
    const report = engine.computeReport(sessions);
    expect(report.archetypeMigrationTrend.length).toBeGreaterThanOrEqual(1);
  });

  it('is deterministic — same input produces same output', () => {
    const engine = new LongitudinalResearchEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-15T00:00:00Z', score: 75 }),
      makeSession({ startedAt: '2025-02-10T00:00:00Z', score: 85 }),
    ];
    const r1 = engine.computeReport(sessions);
    const r2 = engine.computeReport(sessions);
    expect(r1.thirtyDay.change).toBe(r2.thirtyDay.change);
    expect(r1.adherenceTrend.length).toBe(r2.adherenceTrend.length);
  });

  it('is read-only — does not mutate input', () => {
    const engine = new LongitudinalResearchEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-15T00:00:00Z', score: 75 }),
    ];
    const originalLen = sessions.length;
    engine.computeReport(sessions);
    expect(sessions.length).toBe(originalLen);
  });

  it('handles null-safe — sessions with missing startedAt', () => {
    const engine = new LongitudinalResearchEngine();
    const sessions = [
      makeSession({ startedAt: undefined as unknown as string }),
      makeSession({ startedAt: '2025-06-01T00:00:00Z', score: 80 }),
    ];
    // Should not crash
    const report = engine.computeReport(sessions);
    expect(report).toBeDefined();
  });
});
