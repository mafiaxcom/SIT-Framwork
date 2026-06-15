// ============================================================
// test: WorkflowPathAnalytics.test.ts
//
// WR-2.0 Objective 2: WorkflowPathAnalytics unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { WorkflowPathAnalytics } from '../WorkflowPathAnalytics';
import type { RealitySession } from '../../domain/reality-types';
import { SessionPhase, SessionStatus } from '../../domain/reality-types';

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

describe('WorkflowPathAnalytics', () => {
  it('constructor works', () => {
    const engine = new WorkflowPathAnalytics();
    expect(engine).toBeInstanceOf(WorkflowPathAnalytics);
  });

  it('returns empty for empty sessions', () => {
    const engine = new WorkflowPathAnalytics();
    const report = engine.computeReport([]);
    expect(report.totalSessions).toBe(0);
    expect(report.commonPaths).toEqual([]);
    expect(report.uniquePathCount).toBe(0);
  });

  it('detects a single path', () => {
    const engine = new WorkflowPathAnalytics();
    const sessions = [
      minimalSession({
        currentPhase: SessionPhase.WAITING,
        phaseTransitions: [
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Analysis complete' },
        ],
      }),
    ];
    const report = engine.computeReport(sessions);
    expect(report.totalSessions).toBe(1);
    expect(report.uniquePathCount).toBe(1);
    expect(report.commonPaths[0].count).toBe(1);
    expect(report.commonPaths[0].path).toContain('PLANNING');
    expect(report.commonPaths[0].path).toContain('WAITING');
  });

  it('detects path frequencies across multiple sessions', () => {
    const engine = new WorkflowPathAnalytics();
    const sessions = [
      minimalSession({
        currentPhase: SessionPhase.WAITING,
        phaseTransitions: [
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Complete' },
        ],
      }),
      minimalSession({
        currentPhase: SessionPhase.WAITING,
        phaseTransitions: [
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Complete' },
        ],
      }),
      minimalSession({
        currentPhase: SessionPhase.PLANNING,
        phaseTransitions: [],
      }),
    ];
    const report = engine.computeReport(sessions);
    expect(report.totalSessions).toBe(3);
    expect(report.uniquePathCount).toBe(2);
    // Most common should be PLANNING→WAITING with count 2
    expect(report.commonPaths[0].count).toBe(2);
  });

  it('detects success paths (completed sessions)', () => {
    const engine = new WorkflowPathAnalytics();
    const sessions = [
      minimalSession({
        currentPhase: SessionPhase.REVIEW,
        completedAt: new Date(),
        phaseTransitions: [
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Complete' },
          { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.EXECUTION, transitionedAt: new Date(), reason: 'Arrived' },
          { fromPhase: SessionPhase.EXECUTION, toPhase: SessionPhase.MANAGEMENT, transitionedAt: new Date(), reason: 'Entry' },
          { fromPhase: SessionPhase.MANAGEMENT, toPhase: SessionPhase.REVIEW, transitionedAt: new Date(), reason: 'Done' },
        ],
      }),
    ];
    const report = engine.computeReport(sessions);
    expect(report.commonSuccessPaths.length).toBeGreaterThan(0);
    expect(report.commonSuccessPaths[0].count).toBe(1);
  });

  it('detects invalidation paths', () => {
    const engine = new WorkflowPathAnalytics();
    const sessions = [
      minimalSession({
        currentPhase: SessionPhase.PLANNING,
        phaseTransitions: [
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Complete' },
          { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Invalidation: wrong zone' },
        ],
      }),
    ];
    const report = engine.computeReport(sessions);
    expect(report.commonInvalidationPaths.length).toBeGreaterThan(0);
    expect(report.phaseInvalidationCounts.length).toBeGreaterThan(0);
  });

  it('detects abandonment points', () => {
    const engine = new WorkflowPathAnalytics();
    const sessions = [
      minimalSession({ currentPhase: SessionPhase.PLANNING, completedAt: null }),
      minimalSession({ currentPhase: SessionPhase.WAITING, completedAt: null }),
      minimalSession({ currentPhase: SessionPhase.WAITING, completedAt: null }),
    ];
    const report = engine.computeReport(sessions);
    const planningAbandon = report.abandonmentPoints.find((p) => p.phase === 'PLANNING');
    const waitingAbandon = report.abandonmentPoints.find((p) => p.phase === 'WAITING');
    expect(planningAbandon?.count).toBe(1);
    expect(waitingAbandon?.count).toBe(2);
  });

  it('analyzes recovery paths', () => {
    const engine = new WorkflowPathAnalytics();
    const sessions = [
      minimalSession({
        currentPhase: SessionPhase.EXECUTION,
        phaseTransitions: [
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Complete' },
          { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Invalidation: missed entry' },
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Re-analysis' },
          { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.EXECUTION, transitionedAt: new Date(), reason: 'Price arrived again' },
        ],
      }),
    ];
    const report = engine.computeReport(sessions);
    expect(report.recoveryAnalysis.totalInvalidationEvents).toBeGreaterThan(0);
    expect(report.recoveryAnalysis.sessionsRecovered).toBeGreaterThan(0);
    expect(report.recoveryAnalysis.recoveryDestinations.length).toBeGreaterThan(0);
  });

  it('is deterministic — same input produces same report', () => {
    const engine = new WorkflowPathAnalytics();
    const sessions = [
      minimalSession({
        currentPhase: SessionPhase.WAITING,
        phaseTransitions: [
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Complete' },
        ],
      }),
    ];
    const report1 = engine.computeReport(sessions);
    const report2 = engine.computeReport(sessions);
    expect(report1.commonPaths).toEqual(report2.commonPaths);
    expect(report1.uniquePathCount).toBe(report2.uniquePathCount);
  });

  it('is read-only — no mutation', () => {
    const engine = new WorkflowPathAnalytics();
    const session = minimalSession();
    const phaseCountBefore = session.phaseTransitions.length;
    engine.computeReport([session]);
    expect(session.phaseTransitions.length).toBe(phaseCountBefore);
  });

  it('all required fields present in report', () => {
    const engine = new WorkflowPathAnalytics();
    const report = engine.computeReport([minimalSession()]);
    expect(report).toHaveProperty('totalSessions');
    expect(report).toHaveProperty('commonPaths');
    expect(report).toHaveProperty('commonSuccessPaths');
    expect(report).toHaveProperty('commonInvalidationPaths');
    expect(report).toHaveProperty('abandonmentPoints');
    expect(report).toHaveProperty('phaseInvalidationCounts');
    expect(report).toHaveProperty('recoveryAnalysis');
    expect(report.recoveryAnalysis).toHaveProperty('recoveryDestinations');
    expect(report.recoveryAnalysis).toHaveProperty('averageRecoverySteps');
    expect(report.recoveryAnalysis).toHaveProperty('totalInvalidationEvents');
    expect(report.recoveryAnalysis).toHaveProperty('sessionsRecovered');
    expect(report.recoveryAnalysis).toHaveProperty('recoveryRate');
  });
});
