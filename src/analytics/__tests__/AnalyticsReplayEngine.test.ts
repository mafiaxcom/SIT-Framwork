import { describe, it, expect } from 'vitest';
import { AnalyticsReplayEngine } from '../AnalyticsReplayEngine';

describe('AnalyticsReplayEngine', () => {
  const engine = new AnalyticsReplayEngine();

  it('returns EMPTY for empty baseline and replay', () => {
    const report = engine.verifyReplay({}, {});
    expect(report.status).toBe('EMPTY');
    expect(report.deterministicModuleCount).toBe(0);
    expect(report.nonDeterministicModuleCount).toBe(0);
    expect(report.totalComparisons).toBe(0);
  });

  it('returns INTACT when all metrics match exactly', () => {
    const baseline = {
      ArchetypeEngine: {
        totalSessions: 5,
        archetypeCount: 3,
        label: 'test',
      },
    };
    const replay = {
      ArchetypeEngine: {
        totalSessions: 5,
        archetypeCount: 3,
        label: 'test',
      },
    };

    const report = engine.verifyReplay(baseline, replay);
    expect(report.status).toBe('INTACT');
    expect(report.deterministicModuleCount).toBe(1);
    expect(report.nonDeterministicModuleCount).toBe(0);
    expect(report.totalComparisons).toBe(3);
    expect(report.totalMismatches).toBe(0);
  });

  it('detects DRIFT when metrics differ', () => {
    const baseline = {
      AdherenceEngine: {
        averageAdherence: 78,
        totalSessions: 10,
      },
    };
    const replay = {
      AdherenceEngine: {
        averageAdherence: 82,
        totalSessions: 10,
      },
    };

    const report = engine.verifyReplay(baseline, replay);
    expect(report.status).toBe('DRIFT_DETECTED');
    expect(report.totalMismatches).toBe(1);
    expect(report.moduleResults[0].mismatchCount).toBe(1);
    expect(report.moduleResults[0].isDeterministic).toBe(false);
  });

  it('detects BASELINE_MISMATCH when modules differ between runs', () => {
    const baseline = {
      ArchetypeEngine: { count: 5 },
      AdherenceEngine: { score: 80 },
    };
    const replay = {
      ArchetypeEngine: { count: 5 },
      // AdherenceEngine missing from replay
      ValidatorEngine: { failures: 2 }, // New module in replay
    };

    const report = engine.verifyReplay(baseline, replay);
    expect(report.status).toBe('BASELINE_MISMATCH');
    expect(report.totalMismatches).toBeGreaterThan(0);
  });

  it('correctly reports deterministic vs non-deterministic module counts', () => {
    const baseline = {
      EngineA: { x: 1, y: 2 },
      EngineB: { a: 'hello', b: 42 },
    };
    const replay = {
      EngineA: { x: 1, y: 2 },
      EngineB: { a: 'hello', b: 99 },
    };

    const report = engine.verifyReplay(baseline, replay);
    expect(report.deterministicModuleCount).toBe(1); // EngineA
    expect(report.nonDeterministicModuleCount).toBe(1); // EngineB
  });

  it('compares nested objects structurally', () => {
    const baseline = {
      Engine: {
        nested: { key1: 'val1', key2: 42 },
        flat: true,
      },
    };
    const replay = {
      Engine: {
        nested: { key1: 'val1', key2: 42 },
        flat: true,
      },
    };

    const report = engine.verifyReplay(baseline, replay);
    expect(report.status).toBe('INTACT');
  });

  it('detects nested object differences', () => {
    const baseline = {
      Engine: {
        nested: { key1: 'val1', key2: 42 },
      },
    };
    const replay = {
      Engine: {
        nested: { key1: 'val1', key2: 99 },
      },
    };

    const report = engine.verifyReplay(baseline, replay);
    expect(report.status).toBe('DRIFT_DETECTED');
    expect(report.totalMismatches).toBe(1);
  });

  it('compares Date objects correctly', () => {
    const baseline = {
      Engine: { timestamp: new Date('2025-01-01T00:00:00Z') },
    };
    const replay = {
      Engine: { timestamp: new Date('2025-01-01T00:00:00Z') },
    };

    const report = engine.verifyReplay(baseline, replay);
    expect(report.status).toBe('INTACT');
  });

  it('compares arrays element-by-element', () => {
    const baseline = {
      Engine: { values: [1, 2, 3], names: ['a', 'b'] },
    };
    const replay = {
      Engine: { values: [1, 2, 3], names: ['a', 'b'] },
    };

    const report = engine.verifyReplay(baseline, replay);
    expect(report.status).toBe('INTACT');
  });

  it('detects array differences', () => {
    const baseline = {
      Engine: { values: [1, 2, 3] },
    };
    const replay = {
      Engine: { values: [1, 2, 4] },
    };

    const report = engine.verifyReplay(baseline, replay);
    expect(report.status).toBe('DRIFT_DETECTED');
  });

  it('compares boolean values correctly', () => {
    const baseline = { Engine: { enabled: true } };
    const replay = { Engine: { enabled: true } };
    const report = engine.verifyReplay(baseline, replay);
    expect(report.status).toBe('INTACT');
  });

  it('handles null values gracefully', () => {
    const baseline = { Engine: { value: null } };
    const replay = { Engine: { value: null } };
    const report = engine.verifyReplay(baseline, replay);
    expect(report.status).toBe('INTACT');
  });

  it('handles undefined as missing key gracefully', () => {
    const baseline: Record<string, Record<string, unknown>> = {
      Engine: {},
    };
    const replay: Record<string, Record<string, unknown>> = {
      Engine: {},
    };
    const report = engine.verifyReplay(baseline, replay);
    expect(report.status).toBe('INTACT');
  });

  it('handles a module with no metrics in one run', () => {
    const baseline = {
      EngineA: { x: 1 },
      EngineB: { y: 2 },
    };
    const replay = {
      EngineA: { x: 1 },
      // EngineB missing from replay
    };

    const report = engine.verifyReplay(baseline, replay);
    expect(report.status).toBe('BASELINE_MISMATCH');
    expect(report.moduleResults.length).toBe(2);
  });

  it('is deterministic — same input produces same report', () => {
    const data = {
      Engine: { a: 1, b: 'test', c: true },
    };

    const report1 = engine.verifyReplay(data, data);
    const report2 = engine.verifyReplay(data, data);
    expect(report1.status).toBe(report2.status);
    expect(report1.totalComparisons).toBe(report2.totalComparisons);
    expect(report1.totalMismatches).toBe(report2.totalMismatches);
  });
});
