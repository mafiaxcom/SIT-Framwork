import { describe, it, expect } from 'vitest';
import { PlatformMaturityEngine } from '../PlatformMaturityEngine';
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

describe('PlatformMaturityEngine', () => {
  it('returns Emerging tier for empty sessions', () => {
    const engine = new PlatformMaturityEngine();
    const report = engine.computeReport([]);
    expect(report.maturityTier).toBe('Emerging');
    expect(report.dimensions.length).toBe(6);
  });

  it('returns all 6 dimensions', () => {
    const engine = new PlatformMaturityEngine();
    const sessions = [makeSession({ startedAt: '2025-01-01T00:00:00Z', score: 80, status: 'COMPLETED' })];
    const report = engine.computeReport(sessions);
    const names = report.dimensions.map((d) => d.name);
    expect(names).toContain('Workflow Fidelity');
    expect(names).toContain('Validation Quality');
    expect(names).toContain('Evidence Coverage');
    expect(names).toContain('Insight Reliability');
    expect(names).toContain('Practitioner Consistency');
    expect(names).toContain('Population Health');
  });

  it('each dimension has score, maxScore, percentage, and detail', () => {
    const engine = new PlatformMaturityEngine();
    const sessions = [makeSession({ startedAt: '2025-01-01T00:00:00Z', score: 80, status: 'COMPLETED' })];
    const report = engine.computeReport(sessions);
    for (const dim of report.dimensions) {
      expect(typeof dim.score).toBe('number');
      expect(typeof dim.maxScore).toBe('number');
      expect(typeof dim.percentage).toBe('number');
      expect(typeof dim.detail).toBe('string');
      expect(dim.detail.length).toBeGreaterThan(0);
    }
  });

  it('computes Workflow Fidelity from completed sessions', () => {
    const engine = new PlatformMaturityEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-01T00:00:00Z', status: 'COMPLETED' }),
      makeSession({ startedAt: '2025-01-02T00:00:00Z', status: 'COMPLETED' }),
      makeSession({ startedAt: '2025-01-03T00:00:00Z', status: 'IN_PROGRESS' }),
    ];
    const report = engine.computeReport(sessions);
    const wf = report.dimensions.find((d) => d.name === 'Workflow Fidelity');
    expect(wf?.score).toBeGreaterThan(0);
  });

  it('computes Validation Quality from invalidation rate', () => {
    const engine = new PlatformMaturityEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-01T00:00:00Z', validationState: 'INVALIDATED' }),
      makeSession({ startedAt: '2025-01-02T00:00:00Z', validationState: null }),
    ];
    const report = engine.computeReport(sessions);
    const vq = report.dimensions.find((d) => d.name === 'Validation Quality');
    expect(vq?.percentage).toBe(50);
  });

  it('computes Evidence Coverage from sessions with scores', () => {
    const engine = new PlatformMaturityEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-01T00:00:00Z', score: 80 }),
      makeSession({ startedAt: '2025-01-02T00:00:00Z', score: null }),
    ];
    const report = engine.computeReport(sessions);
    const ec = report.dimensions.find((d) => d.name === 'Evidence Coverage');
    expect(ec?.percentage).toBe(50);
  });

  it('computes overall score and tier correctly', () => {
    const engine = new PlatformMaturityEngine();
    const sessions = Array.from({ length: 20 }, (_, i) =>
      makeSession({
        startedAt: `2025-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`,
        status: 'COMPLETED',
        score: 85,
        validationState: null,
        traderId: i < 5 ? 't1' : 't2',
      }),
    );
    const report = engine.computeReport(sessions);
    expect(report.overallMaxScore).toBe(600);
    expect(report.overallScore).toBeGreaterThan(400);
    expect(report.overallPercentage).toBeGreaterThan(0);
    expect(report.maturityTier).toMatch(/^(Emerging|Developing|Established|Mature|Research Grade)$/);
  });

  it('is deterministic — same input produces same output', () => {
    const engine = new PlatformMaturityEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-01T00:00:00Z', score: 80, status: 'COMPLETED' }),
    ];
    const r1 = engine.computeReport(sessions);
    const r2 = engine.computeReport(sessions);
    expect(r1.maturityTier).toBe(r2.maturityTier);
    expect(r1.overallPercentage).toBe(r2.overallPercentage);
  });

  it('is read-only — does not mutate input', () => {
    const engine = new PlatformMaturityEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-01T00:00:00Z', score: 80 }),
    ];
    const originalLen = sessions.length;
    engine.computeReport(sessions);
    expect(sessions.length).toBe(originalLen);
  });

  it('tier progression matches percentage thresholds', () => {
    const engine = new PlatformMaturityEngine();

    const bad = [makeSession({ startedAt: '2025-01-01T00:00:00Z', status: 'IN_PROGRESS', validationState: 'INVALIDATED' })];
    expect(engine.computeReport(bad).maturityTier).toBe('Emerging');

    // Every dimension must score highly for Research Grade
    // Need validationState set for Insight Reliability + score for Evidence Coverage
    const good = Array.from({ length: 10 }, (_, i) =>
      makeSession({
        startedAt: `2025-01-${String(i + 1).padStart(2, '0')}T00:00:00Z`,
        status: 'COMPLETED',
        score: 100,
        validationState: 'VALID',
        traderId: 't1',
      }),
    );
    expect(engine.computeReport(good).maturityTier).toBe('Research Grade');
  });
});
