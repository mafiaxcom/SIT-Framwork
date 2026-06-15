import { describe, it, expect } from 'vitest';
import { ResearchDatasetEngine } from '../ResearchDatasetEngine';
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

describe('ResearchDatasetEngine', () => {
  it('generates a v1 dataset with metadata', () => {
    const engine = new ResearchDatasetEngine();
    const sessions = [makeSession({ startedAt: '2025-01-01T00:00:00Z' })];
    const dataset = engine.generateDataset(sessions, 'WR Research Dataset v1');
    expect(dataset.version).toBe('WR Research Dataset v1');
    expect(dataset.metadata.version).toBe('WR Research Dataset v1');
    expect(dataset.metadata.generatedAt).toBeDefined();
    expect(dataset.metadata.description).toContain('Baseline');
  });

  it('generates a v2 dataset', () => {
    const engine = new ResearchDatasetEngine();
    const sessions = [makeSession({ startedAt: '2025-01-01T00:00:00Z' })];
    const dataset = engine.generateDataset(sessions, 'WR Research Dataset v2');
    expect(dataset.version).toBe('WR Research Dataset v2');
    expect(dataset.metadata.description).toContain('Expanded');
  });

  it('generates a v3 dataset', () => {
    const engine = new ResearchDatasetEngine();
    const sessions = [makeSession({ startedAt: '2025-01-01T00:00:00Z' })];
    const dataset = engine.generateDataset(sessions, 'WR Research Dataset v3');
    expect(dataset.version).toBe('WR Research Dataset v3');
    expect(dataset.metadata.description).toContain('Full');
  });

  it('reports correct session count', () => {
    const engine = new ResearchDatasetEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-01T00:00:00Z' }),
      makeSession({ startedAt: '2025-01-02T00:00:00Z' }),
    ];
    const dataset = engine.generateDataset(sessions, 'WR Research Dataset v1');
    expect(dataset.sessionCount).toBe(2);
  });

  it('reports cohort counts', () => {
    const engine = new ResearchDatasetEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-01T00:00:00Z', traderId: 'newbie' }),
      makeSession({ startedAt: '2025-01-02T00:00:00Z', traderId: 'newbie' }),
      makeSession({ startedAt: '2025-01-03T00:00:00Z', traderId: 'newbie' }),
      makeSession({ startedAt: '2025-01-04T00:00:00Z', traderId: 'pro', score: 90 }),
      makeSession({ startedAt: '2025-01-05T00:00:00Z', traderId: 'pro', score: 90 }),
      makeSession({ startedAt: '2025-01-06T00:00:00Z', traderId: 'pro', score: 90 }),
      makeSession({ startedAt: '2025-01-07T00:00:00Z', traderId: 'pro', score: 90 }),
      makeSession({ startedAt: '2025-01-08T00:00:00Z', traderId: 'pro', score: 90 }),
      makeSession({ startedAt: '2025-01-09T00:00:00Z', traderId: 'pro', score: 90 }),
      makeSession({ startedAt: '2025-01-10T00:00:00Z', traderId: 'pro', score: 90 }),
      makeSession({ startedAt: '2025-01-11T00:00:00Z', traderId: 'pro', score: 90 }),
      makeSession({ startedAt: '2025-01-12T00:00:00Z', traderId: 'pro', score: 90 }),
      makeSession({ startedAt: '2025-01-13T00:00:00Z', traderId: 'pro', score: 90 }),
      makeSession({ startedAt: '2025-01-14T00:00:00Z', traderId: 'pro', score: 90 }),
      makeSession({ startedAt: '2025-01-15T00:00:00Z', traderId: 'pro', score: 90 }),
    ];
    const dataset = engine.generateDataset(sessions, 'WR Research Dataset v2');
    expect(dataset.cohortCounts.NEW).toBe(3);
    expect(dataset.cohortCounts.ADVANCED).toBe(12);
  });

  it('computes evidence counts', () => {
    const engine = new ResearchDatasetEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-01T00:00:00Z', score: 70 }),
      makeSession({ startedAt: '2025-01-02T00:00:00Z', score: null }),
    ];
    const dataset = engine.generateDataset(sessions, 'WR Research Dataset v1');
    expect(dataset.evidenceCount).toBe(1);
  });

  it('generates a deterministic integrity hash', () => {
    const engine = new ResearchDatasetEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-01T00:00:00Z', sessionId: 's1' }),
      makeSession({ startedAt: '2025-01-02T00:00:00Z', sessionId: 's2' }),
    ];
    const d1 = engine.generateDataset(sessions, 'WR Research Dataset v1');
    const d2 = engine.generateDataset(sessions, 'WR Research Dataset v1');
    expect(d1.integrityHash).toBe(d2.integrityHash);
  });

  it('verifyIntegrity returns true for intact dataset', () => {
    const engine = new ResearchDatasetEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-01T00:00:00Z', sessionId: 's1' }),
    ];
    const dataset = engine.generateDataset(sessions, 'WR Research Dataset v1');
    expect(engine.verifyIntegrity(dataset)).toBe(true);
  });

  it('produces immutable output — defensive copy', () => {
    const engine = new ResearchDatasetEngine();
    const sessions = [
      makeSession({ startedAt: '2025-01-01T00:00:00Z', sessionId: 's1' }),
    ];
    const dataset = engine.generateDataset(sessions, 'WR Research Dataset v1');
    // Modify original — the dataset snapshot should retain its own copy
    sessions.push(
      makeSession({ startedAt: '2025-01-02T00:00:00Z', sessionId: 's2' }),
    );
    expect(dataset.sessionCount).toBe(1); // original count preserved
  });

  it('handles empty sessions gracefully', () => {
    const engine = new ResearchDatasetEngine();
    const dataset = engine.generateDataset([], 'WR Research Dataset v1');
    expect(dataset.sessionCount).toBe(0);
    expect(dataset.evidenceCount).toBe(0);
    expect(dataset.integrityHash).toBeDefined();
  });
});
