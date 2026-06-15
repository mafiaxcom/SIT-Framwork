import { describe, it, expect } from 'vitest';
import { CohortEffectivenessEngine } from '../CohortEffectivenessEngine';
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

describe('CohortEffectivenessEngine', () => {
  it('returns zeroed metrics for empty sessions', () => {
    const engine = new CohortEffectivenessEngine();
    const report = engine.computeReport([]);
    expect(report.cohorts.length).toBe(3);
    for (const c of report.cohorts) {
      expect(c.practitionerCount).toBe(0);
      expect(c.totalSessions).toBe(0);
    }
  });

  it('assigns practitioners with <=3 sessions to NEW cohort', () => {
    const engine = new CohortEffectivenessEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-01T00:00:00Z', traderId: 't1', score: 70 }),
      makeSession({ startedAt: '2025-01-02T00:00:00Z', traderId: 't1', score: 75 }),
      makeSession({ startedAt: '2025-01-03T00:00:00Z', traderId: 't1', score: 80 }),
    ];
    const report = engine.computeReport(sessions);
    const newCohort = report.cohorts.find((c) => c.cohort === 'NEW');
    expect(newCohort?.totalSessions).toBe(3);
  });

  it('assigns practitioners with 4-10 sessions to INTERMEDIATE cohort', () => {
    const engine = new CohortEffectivenessEngine();
    const sessions = Array.from({ length: 5 }, (_, i) =>
      makeSession({ startedAt: `2025-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`, traderId: 't2', score: 70 }),
    );
    const report = engine.computeReport(sessions);
    const inter = report.cohorts.find((c) => c.cohort === 'INTERMEDIATE');
    expect(inter?.totalSessions).toBe(5);
  });

  it('assigns practitioners with >10 sessions to ADVANCED cohort', () => {
    const engine = new CohortEffectivenessEngine();
    const sessions = Array.from({ length: 12 }, (_, i) =>
      makeSession({ startedAt: `2025-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`, traderId: 't3', score: 80 }),
    );
    const report = engine.computeReport(sessions);
    const adv = report.cohorts.find((c) => c.cohort === 'ADVANCED');
    expect(adv?.totalSessions).toBe(12);
  });

  it('computes average adherence per cohort', () => {
    const engine = new CohortEffectivenessEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-01T00:00:00Z', traderId: 't1', score: 60 }),
      makeSession({ startedAt: '2025-01-02T00:00:00Z', traderId: 't1', score: 80 }),
    ];
    const report = engine.computeReport(sessions);
    const newCohort = report.cohorts.find((c) => c.cohort === 'NEW');
    expect(newCohort?.averageAdherence).toBeGreaterThan(0);
  });

  it('computes validator failure frequency', () => {
    const engine = new CohortEffectivenessEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-01T00:00:00Z', traderId: 't1', validationState: 'INVALIDATED' }),
      makeSession({ startedAt: '2025-01-02T00:00:00Z', traderId: 't1', validationState: null }),
    ];
    const report = engine.computeReport(sessions);
    const newCohort = report.cohorts.find((c) => c.cohort === 'NEW');
    expect(newCohort?.validatorFailureFrequency).toBeGreaterThan(0);
  });

  it('identifies strongest cohort by adherence', () => {
    const engine = new CohortEffectivenessEngine();
    const sessions = [
      // NEW: low scores
      ...Array.from({ length: 2 }, (_, i) =>
        makeSession({ startedAt: `2025-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`, traderId: 't1', score: 50 }),
      ),
      // ADVANCED: high scores
      ...Array.from({ length: 12 }, (_, i) =>
        makeSession({ startedAt: `2025-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`, traderId: 't3', score: 90 }),
      ),
    ];
    const report = engine.computeReport(sessions);
    expect(report.strongestCohort).toBe('ADVANCED');
  });

  it('identifies weakest cohort by adherence', () => {
    const engine = new CohortEffectivenessEngine();
    const sessions = [
      ...Array.from({ length: 2 }, (_, i) =>
        makeSession({ startedAt: `2025-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`, traderId: 't1', score: 30 }),
      ),
      ...Array.from({ length: 5 }, (_, i) =>
        makeSession({ startedAt: `2025-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`, traderId: 't2', score: 60 }),
      ),
    ];
    const report = engine.computeReport(sessions);
    expect(report.weakestCohort).toBe('NEW');
  });

  it('identifies highest growth cohort', () => {
    const engine = new CohortEffectivenessEngine();
    const sessions = [
      ...Array.from({ length: 2 }, (_, i) =>
        makeSession({ startedAt: `2025-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`, traderId: 't1', score: 50, status: 'COMPLETED' }),
      ),
      ...Array.from({ length: 5 }, (_, i) =>
        makeSession({ startedAt: `2025-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`, traderId: 't2', score: 60, status: 'COMPLETED' }),
      ),
    ];
    const report = engine.computeReport(sessions);
    expect(report.highestGrowthCohort).toBeDefined();
  });

  it('is deterministic — same input produces same report', () => {
    const engine = new CohortEffectivenessEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-01T00:00:00Z', traderId: 't1', score: 70 }),
      makeSession({ startedAt: '2025-01-02T00:00:00Z', traderId: 't1', score: 80 }),
    ];
    const r1 = engine.computeReport(sessions);
    const r2 = engine.computeReport(sessions);
    expect(r1.strongestCohort).toBe(r2.strongestCohort);
    expect(r1.cohorts[0].averageAdherence).toBe(r2.cohorts[0].averageAdherence);
  });

  it('is read-only — does not mutate input', () => {
    const engine = new CohortEffectivenessEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-01T00:00:00Z', traderId: 't1', score: 70 }),
    ];
    const originalLen = sessions.length;
    engine.computeReport(sessions);
    expect(sessions.length).toBe(originalLen);
  });

  it('handles multiple practitioners across cohorts', () => {
    const engine = new CohortEffectivenessEngine();
    const sessions = [
      ...Array.from({ length: 2 }, (_, i) =>
        makeSession({ startedAt: `2025-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`, traderId: 'newbie', score: 50 }),
      ),
      ...Array.from({ length: 5 }, (_, i) =>
        makeSession({ startedAt: `2025-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`, traderId: 'inter', score: 70 }),
      ),
      ...Array.from({ length: 15 }, (_, i) =>
        makeSession({ startedAt: `2025-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`, traderId: 'pro', score: 90 }),
      ),
    ];
    const report = engine.computeReport(sessions);
    expect(report.cohorts.find((c) => c.cohort === 'NEW')?.practitionerCount).toBe(1);
    expect(report.cohorts.find((c) => c.cohort === 'INTERMEDIATE')?.practitionerCount).toBe(1);
    expect(report.cohorts.find((c) => c.cohort === 'ADVANCED')?.practitionerCount).toBe(1);
  });
});
