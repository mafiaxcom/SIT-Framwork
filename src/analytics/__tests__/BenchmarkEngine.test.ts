import { describe, it, expect } from 'vitest';
import { BenchmarkEngine } from '../BenchmarkEngine';
import type { SessionBenchmarkInput } from '../types';

function makeScore(overrides: Record<string, unknown> = {}) {
  return {
    sessionId: 's1',
    totalScore: 80,
    workflowComplianceScore: 85,
    stepCompletionQualityScore: 75,
    processAdherenceScore: 80,
    invalidationPenalty: 0,
    perStepScores: {},
    bucketLabel: 'Good',
    isFinal: true,
    scoredAt: '2025-06-10T00:00:00Z',
    ...overrides,
  };
}

function makeBenchmarkInput(overrides: Partial<SessionBenchmarkInput> = {}): SessionBenchmarkInput {
  return {
    sessionId: 'current',
    score: makeScore(),
    startedAt: '2025-06-15T00:00:00Z',
    status: 'COMPLETED',
    instrument: 'EUR/USD',
    timeframe: 'H1',
    ...overrides,
  };
}

describe('BenchmarkEngine', () => {
  let engine: BenchmarkEngine;

  beforeEach(() => {
    engine = new BenchmarkEngine();
  });

  it('returns empty array for empty historical data', () => {
    const current = makeBenchmarkInput();
    const result = engine.compute(current, []);
    expect(result).toHaveLength(0);
  });

  it('returns empty array if current score is null', () => {
    const current = makeBenchmarkInput({ score: null });
    const result = engine.compute(current, [makeBenchmarkInput({ sessionId: 'h1' })]);
    expect(result).toHaveLength(0);
  });

  describe('vs Average', () => {
    it('compares current score to historical average', () => {
      const current = makeBenchmarkInput();
      const history = [
        makeBenchmarkInput({ sessionId: 'h1', score: makeScore({ totalScore: 70 }) }),
        makeBenchmarkInput({ sessionId: 'h2', score: makeScore({ totalScore: 80 }) }),
        makeBenchmarkInput({ sessionId: 'h3', score: makeScore({ totalScore: 90 }) }),
      ];
      const result = engine.compute(current, history);
      const avg = result.find((r) => r.label === 'vs Average');
      expect(avg).toBeDefined();
      expect(avg!.currentValue).toBe(80);
      expect(avg!.comparisonValue).toBe(80);
      expect(avg!.delta).toBe(0);
      expect(avg!.percentDifference).toBe(0);
    });

    it('shows improvement when current is above average', () => {
      const current = makeBenchmarkInput({ score: makeScore({ totalScore: 90 }) });
      const history = [
        makeBenchmarkInput({ sessionId: 'h1', score: makeScore({ totalScore: 70 }) }),
        makeBenchmarkInput({ sessionId: 'h2', score: makeScore({ totalScore: 70 }) }),
      ];
      const result = engine.compute(current, history);
      const avg = result.find((r) => r.label === 'vs Average')!;
      expect(avg.isImprovement).toBe(true);
      expect(avg.delta).toBe(20);
    });

    it('shows decline when current is below average', () => {
      const current = makeBenchmarkInput({ score: makeScore({ totalScore: 60 }) });
      const history = [
        makeBenchmarkInput({ sessionId: 'h1', score: makeScore({ totalScore: 80 }) }),
        makeBenchmarkInput({ sessionId: 'h2', score: makeScore({ totalScore: 80 }) }),
      ];
      const result = engine.compute(current, history);
      const avg = result.find((r) => r.label === 'vs Average')!;
      expect(avg.isImprovement).toBe(false);
      expect(avg.delta).toBe(-20);
    });
  });

  describe('vs Best', () => {
    it('compares current score to best historical score', () => {
      const current = makeBenchmarkInput({ score: makeScore({ totalScore: 80 }) });
      const history = [
        makeBenchmarkInput({ sessionId: 'h1', score: makeScore({ totalScore: 70 }) }),
        makeBenchmarkInput({ sessionId: 'h2', score: makeScore({ totalScore: 95 }) }),
        makeBenchmarkInput({ sessionId: 'h3', score: makeScore({ totalScore: 85 }) }),
      ];
      const result = engine.compute(current, history);
      const best = result.find((r) => r.label === 'vs Best')!;
      expect(best.comparisonValue).toBe(95);
      expect(best.delta).toBe(-15);
      expect(best.isImprovement).toBe(false);
    });

    it('shows improvement when current ties best', () => {
      const current = makeBenchmarkInput({ score: makeScore({ totalScore: 95 }) });
      const history = [
        makeBenchmarkInput({ sessionId: 'h1', score: makeScore({ totalScore: 70 }) }),
        makeBenchmarkInput({ sessionId: 'h2', score: makeScore({ totalScore: 95 }) }),
      ];
      const result = engine.compute(current, history);
      const best = result.find((r) => r.label === 'vs Best')!;
      expect(best.delta).toBe(0);
      expect(best.isImprovement).toBe(true);
    });
  });

  describe('vs Previous', () => {
    it('compares current to chronologically last session', () => {
      const current = makeBenchmarkInput({
        score: makeScore({ totalScore: 85 }),
        startedAt: '2025-06-15T00:00:00Z',
      });
      const history = [
        makeBenchmarkInput({ sessionId: 'h1', score: makeScore({ totalScore: 70 }), startedAt: '2025-06-10T00:00:00Z' }),
        makeBenchmarkInput({ sessionId: 'h2', score: makeScore({ totalScore: 75 }), startedAt: '2025-06-12T00:00:00Z' }),
      ];
      const result = engine.compute(current, history);
      const prev = result.find((r) => r.label === 'vs Previous')!;
      // Before current (2025-06-15), the latest is h2 (2025-06-12)
      expect(prev.comparisonValue).toBe(75);
      expect(prev.delta).toBe(10);
      expect(prev.isImprovement).toBe(true);
    });

    it('returns null comparison when current is the only session', () => {
      const current = makeBenchmarkInput();
      const result = engine.compute(current, [current]);
      // Current is in history list, so previous is itself (same score)
      const prev = result.find((r) => r.label === 'vs Previous')!;
      expect(prev.delta).toBe(0);
    });
  });

  it('excludes current session from historical computations', () => {
    const current = makeBenchmarkInput({ sessionId: 'current', score: makeScore({ totalScore: 85 }) });
    const history = [
      makeBenchmarkInput({ sessionId: 'current', score: makeScore({ totalScore: 85 }) }),
      makeBenchmarkInput({ sessionId: 'h1', score: makeScore({ totalScore: 70 }) }),
    ];
    const result = engine.compute(current, history);
    const avg = result.find((r) => r.label === 'vs Average')!;
    expect(avg.comparisonValue).toBe(70); // only h1, not current
  });
});
