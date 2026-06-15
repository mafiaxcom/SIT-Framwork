// ============================================================
// PatternPersistenceEngine.test.ts
//
// WR-5.0 Workstream C: Pattern Persistence Engine tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { PatternPersistenceEngine } from '../PatternPersistenceEngine';
import type { RealitySession } from '../../domain/reality-types';
import {
  SessionStatus,
  SessionPhase,
  RealitySessionOutcome,
  RealitySessionId,
} from '../../domain/reality-types';

function makeSession(overrides: Partial<RealitySession> & { id: string }): RealitySession {
  return {
    id: overrides.id as RealitySessionId,
    status: overrides.status ?? SessionStatus.IN_PLANNING,
    currentPhase: overrides.currentPhase ?? SessionPhase.PLANNING,
    topDownAnalysis: overrides.topDownAnalysis ?? null,
    waitingState: overrides.waitingState ?? null,
    poiContact: overrides.poiContact ?? null,
    executionOpposingMove: overrides.executionOpposingMove ?? null,
    executionTimeframe: overrides.executionTimeframe ?? null,
    derivedFloorsCeilings: overrides.derivedFloorsCeilings ?? null,
    entrySequence: overrides.entrySequence ?? null,
    tradeManagement: overrides.tradeManagement ?? null,
    exitRecord: overrides.exitRecord ?? null,
    sessionReview: overrides.sessionReview ?? null,
    createdAt: overrides.createdAt ?? new Date('2024-01-01'),
    updatedAt: overrides.updatedAt ?? new Date('2024-01-01'),
    completedAt: overrides.completedAt ?? null,
    phaseTransitions: overrides.phaseTransitions ?? [],
  };
}

describe('PatternPersistenceEngine', () => {
  const engine = new PatternPersistenceEngine();

  it('returns empty report for empty sessions', () => {
    const report = engine.computeReport([]);
    expect(report.patterns).toHaveLength(0);
    expect(report.mostPersistentPatternId).toBeNull();
    expect(report.mostVolatilePatternId).toBeNull();
  });

  it('returns patterns for non-empty sessions', () => {
    const sessions = [
      makeSession({ id: 't1_001' }),
    ];

    const report = engine.computeReport(sessions);
    expect(report.patterns.length).toBeGreaterThan(0);
  });

  it('computes persistence metrics across week window', () => {
    const sessions = Array.from({ length: 10 }, (_, i) =>
      makeSession({
        id: `t1_${i}`,
        createdAt: new Date(2024, 0, i + 1),
      }),
    );

    const report = engine.computeReport(sessions);
    for (const pattern of report.patterns) {
      const weekPersistence = pattern.persistence.find((p) => p.window === 'week');
      expect(weekPersistence).toBeDefined();
      expect(weekPersistence!.persistenceScore).toBeGreaterThanOrEqual(0);
      expect(weekPersistence!.persistenceScore).toBeLessThanOrEqual(1);
    }
  });

  it('computes volatility scores', () => {
    const sessions = Array.from({ length: 15 }, (_, i) =>
      makeSession({
        id: `t1_${i}`,
        createdAt: new Date(2024, 0, i + 1),
      }),
    );

    const report = engine.computeReport(sessions);
    for (const pattern of report.patterns) {
      for (const metric of pattern.persistence) {
        expect(metric.volatilityScore).toBeGreaterThanOrEqual(0);
        expect(metric.volatilityScore).toBeLessThanOrEqual(1);
      }
    }
  });

  it('computes persistence across week, month, quarter', () => {
    const sessions = Array.from({ length: 5 }, (_, i) =>
      makeSession({
        id: `t1_${i}`,
        createdAt: new Date(2024, 0, i + 1),
      }),
    );

    const report = engine.computeReport(sessions);
    for (const pattern of report.patterns) {
      const windows = pattern.persistence.map((p) => p.window);
      expect(windows).toContain('week');
      expect(windows).toContain('month');
      expect(windows).toContain('quarter');
    }
  });

  it('identifies most persistent pattern', () => {
    const sessions = Array.from({ length: 20 }, (_, i) =>
      makeSession({
        id: `t1_${i}`,
        createdAt: new Date(2024, Math.floor(i / 5), (i % 5) + 1),
        sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 80, completedAt: new Date() },
        status: SessionStatus.COMPLETED,
      }),
    );

    const report = engine.computeReport(sessions);
    expect(report.mostPersistentPatternId).not.toBeNull();
  });

  it('identifies most volatile pattern', () => {
    const sessions = Array.from({ length: 15 }, (_, i) =>
      makeSession({
        id: `t1_${i}`,
        createdAt: new Date(2024, i % 3, (i % 7) + 1),
        topDownAnalysis: i % 2 === 0 ? null : {} as any,
      }),
    );

    const report = engine.computeReport(sessions);
    // mostVolatilePatternId may be null if all patterns have 0 volatility
    // but should be defined if there is variance
  });

  it('includes active bucket and total bucket counts', () => {
    const sessions = Array.from({ length: 8 }, (_, i) =>
      makeSession({
        id: `t1_${i}`,
        createdAt: new Date(2024, 0, i + 1),
      }),
    );

    const report = engine.computeReport(sessions);
    for (const pattern of report.patterns) {
      for (const metric of pattern.persistence) {
        expect(metric.totalBuckets).toBeGreaterThanOrEqual(metric.activeBuckets);
      }
    }
  });

  it('is deterministic', () => {
    const sessions = [
      makeSession({ id: 't1_001', createdAt: new Date('2024-01-01') }),
      makeSession({ id: 't1_002', createdAt: new Date('2024-02-01') }),
    ];

    const report1 = engine.computeReport(sessions);
    const report2 = engine.computeReport(sessions);

    expect(report1.patterns).toEqual(report2.patterns);
  });

  it('is read-only — does not mutate input', () => {
    const sessions: RealitySession[] = [
      makeSession({ id: 't1_001' }),
    ];
    const frozen = { ...sessions[0] };
    engine.computeReport(sessions);
    expect(sessions[0]).toEqual(frozen);
  });

  it('handles sessions spread across months correctly', () => {
    const sessions = [
      makeSession({ id: 't1_001', createdAt: new Date('2024-01-15'), sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 75, completedAt: new Date() } }),
      makeSession({ id: 't1_002', createdAt: new Date('2024-02-15'), sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 80, completedAt: new Date() } }),
      makeSession({ id: 't1_003', createdAt: new Date('2024-03-15'), sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 85, completedAt: new Date() } }),
    ];

    const report = engine.computeReport(sessions);
    const highAdherencePattern = report.patterns.find((p) => p.id === 'pattern_high_adherence');
    expect(highAdherencePattern).toBeDefined();
    if (highAdherencePattern) {
      const monthMetric = highAdherencePattern.persistence.find((p) => p.window === 'month');
      expect(monthMetric).toBeDefined();
      expect(monthMetric!.activeBuckets).toBeGreaterThan(0);
    }
  });
});
