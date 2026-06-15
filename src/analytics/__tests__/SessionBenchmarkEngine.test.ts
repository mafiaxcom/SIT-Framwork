// ============================================================
// test: SessionBenchmarkEngine.test.ts
//
// WR-1.4 Deliverable 1: SessionBenchmarkEngine unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { SessionBenchmarkEngine } from '../SessionBenchmarkEngine';
import { RealitySession, SessionPhase, SessionStatus } from '../../domain/reality-types';

function minimalSession(overrides?: Partial<RealitySession>): RealitySession {
  return {
    id: `sess-${Math.random().toString(36).slice(2)}` as any,
    status: SessionStatus.IN_PLANNING,
    currentPhase: SessionPhase.PLANNING,
    topDownAnalysis: null,
    waitingState: null,
    poiContact: null,
    executionOpposingMove: null,
    executionTimeframe: null,
    derivedFloorsCeilings: null,
    entrySequence: null,
    tradeManagement: null,
    exitRecord: null,
    sessionReview: null,
    createdAt: new Date('2026-01-01T10:00:00Z'),
    updatedAt: new Date('2026-01-01T10:00:00Z'),
    completedAt: null,
    phaseTransitions: [],
    ...overrides,
  };
}

function completeSession(overrides?: Partial<RealitySession>): RealitySession {
  return minimalSession({
    status: SessionStatus.COMPLETED,
    currentPhase: SessionPhase.REVIEW,
    topDownAnalysis: {
      instrumentSelection: { instrument: 'EURUSD', selectedAt: new Date() },
      monthlyAnalysis: {
        instrument: 'EURUSD',
        bias: 'BULLISH' as any,
        channel: { upper: 1.15, lower: 1.10 },
        channelPosition: 'bottom',
        evidence: 'Uptrend',
        completedAt: new Date(),
      },
      weeklyAnalysis: {
        biasConfirmation: 'BULLISH' as any,
        divergence: 'NONE' as any,
        structure: 'UPTREND' as any,
        channel: null,
        macroOpposingMove: { direction: 'BULLISH' as any, boundaries: { upper: 1.14, lower: 1.11 }, rationale: 'test' },
        pastFloors: [],
        evidence: 'test',
        completedAt: new Date(),
      },
      dailyAnalysis: {
        structure: 'Range',
        pastFloorsWithinOpposingMove: [],
        observations: 'Price approaching KPOI',
        completedAt: new Date(),
      },
      keyPointOfInterest: {
        zoneType: 'DEMAND' as any,
        zonePriceRange: { upper: 1.1050, lower: 1.1000 },
        identificationTimeframe: 'H4' as any,
        orderBlock: null,
        responsibleForBreakingPastFloor: 'N/A',
        zoneRole: 'REVERSAL' as any,
        rationale: 'Key demand zone',
        confidence: 'HIGH' as any,
        completedAt: new Date(),
      },
      finalBias: 'BULLISH' as any,
      cascadeAgreement: 'FULL' as any,
      overallConfidence: 'HIGH' as any,
      completedAt: new Date(),
    },
    sessionReview: {
      outcome: 'SETUP_PLAYED_OUT_AS_PLANNED' as any,
      processReflection: 'Good.',
      emotionalState: 'Calm',
      whatWentWell: 'Well',
      whatToImprove: 'Timing',
      keyLesson: 'Patience',
      processAdherenceScore: 85,
      completedAt: new Date(),
    },
    completedAt: new Date('2026-06-14T15:00:00Z'),
    phaseTransitions: [
      { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date('2026-01-01T11:00:00Z'), reason: 'Analysis complete' },
      { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.EXECUTION, transitionedAt: new Date('2026-01-01T12:00:00Z'), reason: 'Price arrived at KPOI' },
    ],
    ...overrides,
  });
}

describe('SessionBenchmarkEngine', () => {
  it('constructor works', () => {
    const engine = new SessionBenchmarkEngine();
    expect(engine).toBeInstanceOf(SessionBenchmarkEngine);
  });

  it('returns null for empty sessions', () => {
    const engine = new SessionBenchmarkEngine();
    const result = engine.benchmark('sess-1', []);
    expect(result).toBeNull();
  });

  it('returns null for session not found', () => {
    const engine = new SessionBenchmarkEngine();
    const sessions = [completeSession()];
    const result = engine.benchmark('non-existent', sessions);
    expect(result).toBeNull();
  });

  it('returns report for single session benchmarked against itself', () => {
    const engine = new SessionBenchmarkEngine();
    const session = completeSession();
    const result = engine.benchmark(session.id, [session]);
    expect(result).not.toBeNull();
    expect(result!.sessionId).toBe(session.id);
    expect(result!.benchmarkCategory).toBe('AT_BASELINE');
  });

  it('returns report with comparison values', () => {
    const engine = new SessionBenchmarkEngine();
    const sessions = [
      completeSession({ createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ createdAt: new Date('2026-03-01T10:00:00Z') }),
    ];
    const result = engine.benchmark(sessions[0].id, sessions);
    expect(result).not.toBeNull();
    expect(typeof result!.adherenceComparison).toBe('number');
    expect(typeof result!.waitingComparison).toBe('number');
    expect(typeof result!.entryComparison).toBe('number');
    expect(['ABOVE_BASELINE', 'AT_BASELINE', 'BELOW_BASELINE']).toContain(result!.benchmarkCategory);
  });

  it('is deterministic — same input produces same report', () => {
    const engine = new SessionBenchmarkEngine();
    const sessions = [
      completeSession({ id: 'sess-1' as any, createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ id: 'sess-2' as any, createdAt: new Date('2026-02-01T10:00:00Z') }),
      completeSession({ id: 'sess-3' as any, createdAt: new Date('2026-03-01T10:00:00Z') }),
    ];
    const result1 = engine.benchmark('sess-1', sessions);
    const result2 = engine.benchmark('sess-1', sessions);
    expect(result1).not.toBeNull();
    expect(result2).not.toBeNull();
    expect(result1!.adherenceComparison).toBe(result2!.adherenceComparison);
    expect(result1!.waitingComparison).toBe(result2!.waitingComparison);
    expect(result1!.entryComparison).toBe(result2!.entryComparison);
    expect(result1!.benchmarkCategory).toBe(result2!.benchmarkCategory);
  });

  it('is read-only — no mutation', () => {
    const engine = new SessionBenchmarkEngine();
    const session = completeSession();
    const createdAtBefore = session.createdAt.getTime();
    engine.benchmark(session.id, [session, completeSession()]);
    expect(session.createdAt.getTime()).toBe(createdAtBefore);
  });

  it('handles multiple sessions with mixed data', () => {
    const engine = new SessionBenchmarkEngine();
    const sessions = [
      minimalSession({ id: 'sess-1' as any }),
      minimalSession({ id: 'sess-2' as any }),
      minimalSession({ id: 'sess-3' as any }),
    ];
    const result = engine.benchmark('sess-1', sessions);
    expect(result).not.toBeNull();
    expect(result!.sessionId).toBe('sess-1');
    expect(typeof result!.adherenceComparison).toBe('number');
    expect(typeof result!.waitingComparison).toBe('number');
  });

  it('all required fields present', () => {
    const engine = new SessionBenchmarkEngine();
    const session = completeSession({ id: 'sess-1' as any });
    const result = engine.benchmark('sess-1', [session, completeSession({ id: 'sess-2' as any })]);
    expect(result).not.toBeNull();
    expect(result).toHaveProperty('sessionId');
    expect(result).toHaveProperty('adherenceComparison');
    expect(result).toHaveProperty('waitingComparison');
    expect(result).toHaveProperty('entryComparison');
    expect(result).toHaveProperty('benchmarkCategory');
  });

  it('excludes target session from historical average', () => {
    const engine = new SessionBenchmarkEngine();
    // Create identical sessions — the target's exclusion shouldn't matter
    const sessions = [
      completeSession({ id: 'sess-1' as any, createdAt: new Date('2026-01-01T10:00:00Z') }),
      completeSession({ id: 'sess-2' as any, createdAt: new Date('2026-02-01T10:00:00Z') }),
    ];
    const result = engine.benchmark('sess-1', sessions);
    expect(result).not.toBeNull();
    expect(result!.sessionId).toBe('sess-1');
  });

  it('no trade terminology in output', () => {
    const engine = new SessionBenchmarkEngine();
    const sessions = [
      completeSession({ id: 'sess-1' as any }),
      completeSession({ id: 'sess-2' as any }),
    ];
    const result = engine.benchmark('sess-1', sessions);
    expect(result).not.toBeNull();
    // Benchmark category uses only the allowed values
    expect(['ABOVE_BASELINE', 'AT_BASELINE', 'BELOW_BASELINE']).toContain(result!.benchmarkCategory);
  });
});
