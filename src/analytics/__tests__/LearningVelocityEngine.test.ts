// ============================================================
// LearningVelocityEngine.test.ts
//
// WR-6.0 Workstream A: Learning Velocity Engine tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { LearningVelocityEngine } from '../LearningVelocityEngine';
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

describe('LearningVelocityEngine', () => {
  const engine = new LearningVelocityEngine();

  it('returns zero report for empty sessions', () => {
    const report = engine.computeReport([]);
    expect(report.overallVelocity).toBe(0);
    expect(report.patternDiscoveryRate).toBe(0);
    expect(report.knowledgeCreationRate).toBe(0);
    expect(report.memoryGrowthRate).toBe(0);
    expect(report.generatedAt).toBeDefined();
  });

  it('returns default empty velocity metrics when no sessions', () => {
    const report = engine.computeReport([]);
    expect(report.weeklyVelocity.window).toBe('week');
    expect(report.weeklyVelocity.velocityScore).toBe(0);
    expect(report.weeklyVelocity.sessionCount).toBe(0);
    expect(report.monthlyVelocity.window).toBe('month');
    expect(report.monthlyVelocity.velocityScore).toBe(0);
    expect(report.quarterlyVelocity.window).toBe('quarter');
    expect(report.quarterlyVelocity.velocityScore).toBe(0);
  });

  it('computes weekly velocity from sessions', () => {
    const sessions = [
      makeSession({ id: 's1', createdAt: new Date('2024-01-01') }),
      makeSession({ id: 's2', createdAt: new Date('2024-01-03') }),
      makeSession({ id: 's3', createdAt: new Date('2024-01-08') }),
    ];
    const report = engine.computeReport(sessions);
    expect(report.weeklyVelocity.sessionCount).toBe(3);
    expect(report.weeklyVelocity.velocityScore).toBeGreaterThanOrEqual(0);
  });

  it('computes monthly velocity from sessions', () => {
    const sessions = [
      makeSession({ id: 's1', createdAt: new Date('2024-01-01') }),
      makeSession({ id: 's2', createdAt: new Date('2024-02-01') }),
    ];
    const report = engine.computeReport(sessions);
    expect(report.monthlyVelocity.sessionCount).toBe(2);
    expect(report.monthlyVelocity.velocityScore).toBeGreaterThanOrEqual(0);
  });

  it('computes quarterly velocity from sessions', () => {
    const sessions = [
      makeSession({ id: 's1', createdAt: new Date('2024-01-01') }),
      makeSession({ id: 's2', createdAt: new Date('2024-04-01') }),
      makeSession({ id: 's3', createdAt: new Date('2024-07-01') }),
    ];
    const report = engine.computeReport(sessions);
    expect(report.quarterlyVelocity.sessionCount).toBe(3);
    expect(report.quarterlyVelocity.velocityScore).toBeGreaterThanOrEqual(0);
  });

  it('calculates pattern discovery rate', () => {
    const sessions = [
      makeSession({ id: 's1', topDownAnalysis: null }),
      makeSession({ id: 's2', topDownAnalysis: null }),
      makeSession({ id: 's3', waitingState: { kpoiReference: {} as any, enteredAt: new Date(), durationMs: 0, observations: [{ timestamp: new Date(), note: 'o1', price: 100 }, { timestamp: new Date(), note: 'o2', price: 101 }, { timestamp: new Date(), note: 'o3', price: 102 }, { timestamp: new Date(), note: 'o4', price: 103 }, { timestamp: new Date(), note: 'o5', price: 104 }, { timestamp: new Date(), note: 'o6', price: 105 }], priceRelativeToKpoi: 'above', relatedInstruments: [] } }),
    ];
    const report = engine.computeReport(sessions);
    expect(report.patternDiscoveryRate).toBeGreaterThan(0);
  });

  it('calculates knowledge creation rate', () => {
    const sessions = [
      makeSession({
        id: 's1',
        sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 75, completedAt: new Date() },
      }),
      makeSession({ id: 's2' }),
    ];
    const report = engine.computeReport(sessions);
    expect(report.knowledgeCreationRate).toBeGreaterThan(0);
  });

  it('calculates memory growth rate', () => {
    const sessions = [
      makeSession({
        id: 's1',
        sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 75, completedAt: new Date() },
        topDownAnalysis: {} as any,
      }),
      makeSession({ id: 's2' }),
    ];
    const report = engine.computeReport(sessions);
    expect(report.memoryGrowthRate).toBeGreaterThan(0);
  });

  it('computes overall velocity as average of three windows', () => {
    const sessions = [
      makeSession({ id: 's1', createdAt: new Date('2024-01-01') }),
      makeSession({ id: 's2', createdAt: new Date('2024-06-01') }),
      makeSession({ id: 's3', createdAt: new Date('2024-12-01') }),
    ];
    const report = engine.computeReport(sessions);
    const expectedAvg = (report.weeklyVelocity.velocityScore + report.monthlyVelocity.velocityScore + report.quarterlyVelocity.velocityScore) / 3;
    expect(report.overallVelocity).toBeCloseTo(expectedAvg, 10);
  });

  it('is deterministic', () => {
    const sessions = [
      makeSession({ id: 's1', topDownAnalysis: null }),
      makeSession({ id: 's2', waitingState: { kpoiReference: {} as any, enteredAt: new Date(), durationMs: 0, observations: [], priceRelativeToKpoi: 'above', relatedInstruments: [] } }),
    ];
    const report1 = engine.computeReport(sessions);
    const report2 = engine.computeReport(sessions);
    expect(report1.weeklyVelocity).toEqual(report2.weeklyVelocity);
    expect(report1.monthlyVelocity).toEqual(report2.monthlyVelocity);
    expect(report1.quarterlyVelocity).toEqual(report2.quarterlyVelocity);
  });

  it('is read-only — does not mutate input', () => {
    const sessions: RealitySession[] = [
      makeSession({ id: 's1' }),
    ];
    const frozen = { ...sessions[0] };
    engine.computeReport(sessions);
    expect(sessions[0]).toEqual(frozen);
  });

  it('handles single session gracefully', () => {
    const sessions = [
      makeSession({ id: 's1', createdAt: new Date('2024-01-15') }),
    ];
    const report = engine.computeReport(sessions);
    expect(report.weeklyVelocity.sessionCount).toBe(1);
    expect(report.overallVelocity).toBeGreaterThanOrEqual(0);
  });
});
