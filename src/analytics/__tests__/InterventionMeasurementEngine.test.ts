import { describe, it, expect } from 'vitest';
import { InterventionMeasurementEngine, type InterventionExposure } from '../InterventionMeasurementEngine';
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

function makeExposure(overrides?: Partial<InterventionExposure>): InterventionExposure {
  return {
    dashboardViews: overrides?.dashboardViews ?? 0,
    insightExposureCount: overrides?.insightExposureCount ?? 0,
    reportUsageCount: overrides?.reportUsageCount ?? 0,
    researchDashboardUsage: overrides?.researchDashboardUsage ?? 0,
  };
}

describe('InterventionMeasurementEngine', () => {
  it('returns low confidence with fewer than 3 practitioners', () => {
    const engine = new InterventionMeasurementEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-01T00:00:00Z', traderId: 't1', score: 70 }),
    ];
    const exposures: Record<string, InterventionExposure> = {
      t1: makeExposure({ dashboardViews: 10 }),
    };
    const report = engine.computeReport(sessions, exposures);
    expect(report.totalPractitionersMeasured).toBe(1);
    expect(report.dashboardExposureVsAdherence.confidence).toBe('low');
  });

  it('measures dashboard exposure vs adherence correlation', () => {
    const engine = new InterventionMeasurementEngine();
    const sessions: RealitySession[] = [];
    const exposures: Record<string, InterventionExposure> = {};

    for (let i = 0; i < 10; i++) {
      const pid = `t${i}`;
      sessions.push(
        makeSession({ startedAt: '2025-01-01T00:00:00Z', traderId: pid, score: 50 + i * 3 }),
      );
      exposures[pid] = makeExposure({ dashboardViews: i * 2 });
    }

    const report = engine.computeReport(sessions, exposures);
    expect(report.dashboardExposureVsAdherence.evidenceCount).toBeGreaterThanOrEqual(3);
  });

  it('measures insight exposure vs validator failures', () => {
    const engine = new InterventionMeasurementEngine();
    const sessions: RealitySession[] = [];
    const exposures: Record<string, InterventionExposure> = {};

    for (let i = 0; i < 10; i++) {
      const pid = `t${i}`;
      sessions.push(
        makeSession({
          startedAt: '2025-01-01T00:00:00Z',
          traderId: pid,
          score: 70 - i * 2,
          validationState: i > 5 ? 'INVALIDATED' : null,
        }),
      );
      exposures[pid] = makeExposure({ insightExposureCount: i });
    }

    const report = engine.computeReport(sessions, exposures);
    expect(report.insightExposureVsValidatorFailures.evidenceCount).toBeGreaterThanOrEqual(3);
  });

  it('measures report usage vs progression reliability', () => {
    const engine = new InterventionMeasurementEngine();
    const sessions: RealitySession[] = [];
    const exposures: Record<string, InterventionExposure> = {};

    for (let i = 0; i < 8; i++) {
      const pid = `t${i}`;
      sessions.push(
        makeSession({ startedAt: '2025-01-01T00:00:00Z', traderId: pid, score: 60 + i * 4 }),
      );
      exposures[pid] = makeExposure({ reportUsageCount: i + 1 });
    }

    const report = engine.computeReport(sessions, exposures);
    expect(report.reportUsageVsProgressionReliability.evidenceCount).toBeGreaterThanOrEqual(3);
  });

  it('measures research dashboard usage vs completion rates', () => {
    const engine = new InterventionMeasurementEngine();
    const sessions: RealitySession[] = [];
    const exposures: Record<string, InterventionExposure> = {};

    for (let i = 0; i < 8; i++) {
      const pid = `t${i}`;
      sessions.push(
        makeSession({
          startedAt: '2025-01-01T00:00:00Z',
          traderId: pid,
          score: 70,
          status: i > 3 ? 'COMPLETED' : 'IN_PROGRESS',
        }),
      );
      exposures[pid] = makeExposure({ researchDashboardUsage: i < 4 ? 0 : 5 });
    }

    const report = engine.computeReport(sessions, exposures);
    expect(report.researchDashboardUsageVsCompletionRates.evidenceCount).toBeGreaterThanOrEqual(3);
  });

  it('each correlation indicator has label, direction, and confidence', () => {
    const engine = new InterventionMeasurementEngine();
    const sessions: RealitySession[] = [];
    const exposures: Record<string, InterventionExposure> = {};

    for (let i = 0; i < 5; i++) {
      const pid = `t${i}`;
      sessions.push(
        makeSession({ startedAt: '2025-01-01T00:00:00Z', traderId: pid, score: 70 }),
      );
      exposures[pid] = makeExposure({ dashboardViews: i });
    }

    const report = engine.computeReport(sessions, exposures);
    for (const key of ['dashboardExposureVsAdherence', 'insightExposureVsValidatorFailures', 'reportUsageVsProgressionReliability', 'researchDashboardUsageVsCompletionRates'] as const) {
      const indicator = report[key];
      expect(typeof indicator.label).toBe('string');
      expect(indicator.label.length).toBeGreaterThan(0);
      expect(['positive', 'negative', 'none']).toContain(indicator.direction);
      expect(['high', 'medium', 'low']).toContain(indicator.confidence);
    }
  });

  it('reports total practitioners measured', () => {
    const engine = new InterventionMeasurementEngine();
    const sessions: RealitySession[] = [];
    const exposures: Record<string, InterventionExposure> = {};

    for (let i = 0; i < 7; i++) {
      const pid = `t${i}`;
      sessions.push(
        makeSession({ startedAt: '2025-01-01T00:00:00Z', traderId: pid, score: 70 }),
      );
      exposures[pid] = makeExposure({ dashboardViews: i });
    }

    const report = engine.computeReport(sessions, exposures);
    expect(report.totalPractitionersMeasured).toBe(7);
  });

  it('is deterministic — same input produces same output', () => {
    const engine = new InterventionMeasurementEngine();
    const sessions: RealitySession[] = [];
    const exposures: Record<string, InterventionExposure> = {};

    for (let i = 0; i < 5; i++) {
      const pid = `t${i}`;
      sessions.push(
        makeSession({ startedAt: '2025-01-01T00:00:00Z', traderId: pid, score: 60 + i * 5 }),
      );
      exposures[pid] = makeExposure({ dashboardViews: i });
    }

    const r1 = engine.computeReport(sessions, exposures);
    const r2 = engine.computeReport(sessions, exposures);
    expect(r1.dashboardExposureVsAdherence.correlation).toBe(r2.dashboardExposureVsAdherence.correlation);
  });

  it('is read-only — does not mutate inputs', () => {
    const engine = new InterventionMeasurementEngine();
    const sessions: RealitySession[] = [
      makeSession({ startedAt: '2025-01-01T00:00:00Z', traderId: 't1', score: 70 }),
    ];
    const exposures: Record<string, InterventionExposure> = { t1: makeExposure({ dashboardViews: 5 }) };
    const originalLen = sessions.length;
    engine.computeReport(sessions, exposures);
    expect(sessions.length).toBe(originalLen);
  });
});
