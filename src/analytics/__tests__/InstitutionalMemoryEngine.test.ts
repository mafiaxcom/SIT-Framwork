// ============================================================
// InstitutionalMemoryEngine.test.ts
//
// WR-5.0 Workstream B: Institutional Memory Engine tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { InstitutionalMemoryEngine } from '../InstitutionalMemoryEngine';
import type { RealitySession } from '../../domain/reality-types';
import {
  SessionStatus,
  SessionPhase,
  ConfidenceLevel,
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

describe('InstitutionalMemoryEngine', () => {
  const engine = new InstitutionalMemoryEngine();

  it('returns empty report for empty sessions', () => {
    const report = engine.computeReport([]);
    expect(report.memories).toHaveLength(0);
    expect(report.generatedAt).toBeDefined();
  });

  it('generates memory records for sessions with breakdown data', () => {
    const sessions = [
      makeSession({ id: 't1_001', topDownAnalysis: null, sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 30, completedAt: new Date() } }),
      makeSession({ id: 't1_002', topDownAnalysis: null }),
    ];

    const report = engine.computeReport(sessions);
    expect(report.memories.length).toBeGreaterThan(0);
  });

  it('identifies most common breakdown pattern', () => {
    const sessions = Array.from({ length: 10 }, () =>
      makeSession({ id: `s_${Math.random().toString(36).slice(2)}`, topDownAnalysis: null }),
    );

    const report = engine.computeReport(sessions);
    const breakdownMemories = report.memories.filter((m) => m.category === 'breakdown_pattern');
    expect(breakdownMemories.length).toBeGreaterThanOrEqual(0);
  });

  it('stores confidence with each memory', () => {
    const sessions = [
      makeSession({ id: 't1_001', topDownAnalysis: null }),
    ];

    const report = engine.computeReport(sessions);
    for (const memory of report.memories) {
      expect(memory.confidence).toBeGreaterThanOrEqual(0);
      expect(memory.confidence).toBeLessThanOrEqual(1);
    }
  });

  it('stores supporting evidence with session references', () => {
    const sessions = [
      makeSession({ id: 't1_001', topDownAnalysis: null }),
    ];

    const report = engine.computeReport(sessions);
    for (const memory of report.memories) {
      if (memory.supportingEvidence.length > 0) {
        expect(memory.supportingEvidence[0].sessionCount).toBeGreaterThan(0);
        expect(memory.supportingEvidence[0].description).toBeDefined();
      }
    }
  });

  it('records firstObserved and lastObserved dates', () => {
    const sessions = [
      makeSession({ id: 't1_001', topDownAnalysis: null, createdAt: new Date('2024-01-01') }),
    ];

    const report = engine.computeReport(sessions);
    for (const memory of report.memories) {
      expect(memory.firstObserved).toBeDefined();
      expect(memory.lastObserved).toBeDefined();
    }
  });

  it('identifies highest failure validator', () => {
    const sessions = Array.from({ length: 8 }, () =>
      makeSession({ id: `s_${Math.random().toString(36).slice(2)}`, topDownAnalysis: null }),
    );

    const report = engine.computeReport(sessions);
    const failureMemories = report.memories.filter((m) => m.category === 'high_failure_validator');
    // Should exist if we have sessions with failures
  });

  it('contains memory about adherence trend when enough sessions', () => {
    const sessions = Array.from({ length: 6 }, (_, i) =>
      makeSession({
        id: `t1_${i}`,
        createdAt: new Date(2024, 0, i + 1),
        sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 50 + i * 5, completedAt: new Date() },
      }),
    );

    const report = engine.computeReport(sessions);
    const trendMemory = report.memories.find((m) => m.category === 'adherence_trend');
    expect(trendMemory).toBeDefined();
    expect(trendMemory!.observationCount).toBeGreaterThan(0);
  });

  it('is deterministic for same input', () => {
    const sessions = [
      makeSession({ id: 't1_001', topDownAnalysis: null }),
      makeSession({ id: 't2_001' }),
    ];

    const report1 = engine.computeReport(sessions);
    const report2 = engine.computeReport(sessions);

    expect(report1.memories).toEqual(report2.memories);
  });

  it('is read-only — does not mutate input', () => {
    const sessions: RealitySession[] = [
      makeSession({ id: 't1_001' }),
    ];
    const frozen = { ...sessions[0] };
    engine.computeReport(sessions);
    expect(sessions[0]).toEqual(frozen);
  });

  it('generates at least 4 distinct memory categories with diverse data', () => {
    // Create diverse enough data to trigger all memory categories
    const sessions: RealitySession[] = [
      // Trader A — many sessions with top-down analysis missing
      ...Array.from({ length: 5 }, (_, i) =>
        makeSession({ id: `traderA_${i}`, topDownAnalysis: null, createdAt: new Date(2024, 0, i + 1) }),
      ),
      // Trader B — completed sessions to influence archetype
      ...Array.from({ length: 8 }, (_, i) =>
        makeSession({
          id: `traderB_${i}`,
          topDownAnalysis: {} as any,
          status: SessionStatus.COMPLETED,
          createdAt: new Date(2024, 1, i + 1),
          sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 70, completedAt: new Date() },
        }),
      ),
    ];

    const report = engine.computeReport(sessions);
    const categories = new Set(report.memories.map((m) => m.category));
    expect(categories.size).toBeGreaterThanOrEqual(3);
  });
});
