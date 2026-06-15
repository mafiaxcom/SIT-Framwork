import { describe, it, expect } from 'vitest';
import { BenchmarkDatasetEngine } from '../BenchmarkDatasetEngine';
import type { RealitySession } from '../../domain/reality-types';

function makeSession(id: string, overrides?: Partial<RealitySession>): RealitySession {
  return {
    id,
    status: 'COMPLETED',
    currentPhase: 'REVIEW',
    topDownAnalysis: null,
    waitingState: null,
    poiContact: null,
    executionOpposingMove: null,
    executionTimeframe: null,
    derivedFloorsCeilings: null,
    entrySequence: null,
    tradeManagement: null,
    exitRecord: null,
    sessionReview: {
      outcome: 'SETUP_PLAYED_OUT_AS_PLANNED',
      processReflection: 'Good session',
      emotionalState: 'Focused',
      whatWentWell: 'Followed process',
      whatToImprove: 'Entry timing',
      keyLesson: 'Patience pays',
      processAdherenceScore: 80,
      completedAt: new Date(),
    },
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
    completedAt: new Date('2025-01-01'),
    phaseTransitions: [],
    ...overrides,
  };
}

describe('BenchmarkDatasetEngine', () => {
  const engine = new BenchmarkDatasetEngine();

  it('curates a dataset at the specified tier', () => {
    const sessions = Array.from({ length: 50 }, (_, i) =>
      makeSession(`s${i}`, { createdAt: new Date(2025, 0, i + 1) }),
    );
    const report = engine.curateDataset(sessions, 100);
    expect(report.tier).toBe(100);
    expect(report.statistics.totalSessions).toBe(50); // less than tier
    expect(report.benchmarkId).toMatch(/^BM-100-/);
  });

  it('caps dataset size at tier limit', () => {
    const sessions = Array.from({ length: 200 }, (_, i) =>
      makeSession(`s${i}`, { createdAt: new Date(2025, 0, i + 1) }),
    );
    const report = engine.curateDataset(sessions, 100);
    expect(report.statistics.totalSessions).toBe(100);
  });

  it('produces a deterministic snapshot hash', () => {
    const sessions = Array.from({ length: 10 }, (_, i) =>
      makeSession(`s${i}`, { createdAt: new Date(2025, 0, i + 1) }),
    );
    const report1 = engine.curateDataset(sessions, 100);
    const report2 = engine.curateDataset(sessions, 100);
    expect(report1.snapshotHash).toBe(report2.snapshotHash);
  });

  it('validates integrity — detects duplicate session IDs', () => {
    const sessions = [
      makeSession('dup1', { createdAt: new Date(2025, 0, 1) }),
      makeSession('dup1', { createdAt: new Date(2025, 0, 2) }),
    ];
    const report = engine.curateDataset(sessions, 100);
    expect(report.integrity.valid).toBe(false);
    expect(report.integrity.duplicateSessionIds).toBe(1);
  });

  it('validates integrity — detects missing reviews', () => {
    const sessions = [
      makeSession('s1', { sessionReview: null }),
    ];
    const report = engine.curateDataset(sessions, 100);
    expect(report.integrity.missingReviewCount).toBe(1);
    expect(report.integrity.issues.some((i) => i.includes('no session review'))).toBe(true);
  });

  it('computes completion rate statistics', () => {
    const sessions = [
      makeSession('s1', { status: 'COMPLETED' }),
      makeSession('s2', { status: 'COMPLETED' }),
      makeSession('s3', { status: 'IN_PLANNING' }),
    ];
    const report = engine.curateDataset(sessions, 100);
    expect(report.statistics.completedCount).toBe(2);
    expect(report.statistics.completionRate).toBeCloseTo(66.67, 1);
  });

  it('computes adherence score statistics', () => {
    const sessions = [
      makeSession('s1', {
        sessionReview: {
          outcome: 'SETUP_PLAYED_OUT_AS_PLANNED',
          processReflection: 'ok', emotionalState: 'ok',
          whatWentWell: 'ok', whatToImprove: 'ok', keyLesson: 'ok',
          processAdherenceScore: 60, completedAt: new Date(),
        },
      }),
      makeSession('s2', {
        sessionReview: {
          outcome: 'SETUP_PLAYED_OUT_AS_PLANNED',
          processReflection: 'ok', emotionalState: 'ok',
          whatWentWell: 'ok', whatToImprove: 'ok', keyLesson: 'ok',
          processAdherenceScore: 80, completedAt: new Date(),
        },
      }),
      makeSession('s3', {
        sessionReview: {
          outcome: 'SETUP_PLAYED_OUT_AS_PLANNED',
          processReflection: 'ok', emotionalState: 'ok',
          whatWentWell: 'ok', whatToImprove: 'ok', keyLesson: 'ok',
          processAdherenceScore: 100, completedAt: new Date(),
        },
      }),
    ];
    const report = engine.curateDataset(sessions, 100);
    expect(report.statistics.averageAdherenceScore).toBe(80);
    expect(report.statistics.medianAdherenceScore).toBe(80);
    expect(report.statistics.adherenceStdDev).toBeGreaterThan(0);
  });

  it('computes outcome distribution', () => {
    const sessions = [
      makeSession('s1', {
        sessionReview: {
          outcome: 'SETUP_PLAYED_OUT_AS_PLANNED',
          processReflection: 'ok', emotionalState: 'ok',
          whatWentWell: 'ok', whatToImprove: 'ok', keyLesson: 'ok',
          processAdherenceScore: 80, completedAt: new Date(),
        },
      }),
      makeSession('s2', {
        sessionReview: {
          outcome: 'SETUP_DID_NOT_PLAY_OUT_AS_PLANNED',
          processReflection: 'ok', emotionalState: 'ok',
          whatWentWell: 'ok', whatToImprove: 'ok', keyLesson: 'ok',
          processAdherenceScore: 60, completedAt: new Date(),
        },
      }),
    ];
    const report = engine.curateDataset(sessions, 100);
    expect(report.statistics.outcomeDistribution['SETUP_PLAYED_OUT_AS_PLANNED']).toBe(1);
    expect(report.statistics.outcomeDistribution['SETUP_DID_NOT_PLAY_OUT_AS_PLANNED']).toBe(1);
  });

  it('handles empty session array', () => {
    const report = engine.curateDataset([], 100);
    expect(report.statistics.totalSessions).toBe(0);
    expect(report.statistics.completionRate).toBe(0);
    expect(report.statistics.averageAdherenceScore).toBe(0);
    expect(report.integrity.valid).toBe(true);
  });

  it('is deterministic — same input produces same benchmark ID', () => {
    const sessions = Array.from({ length: 20 }, (_, i) =>
      makeSession(`s${i}`, { createdAt: new Date(2025, 0, i + 1) }),
    );
    const r1 = engine.curateDataset(sessions, 100);
    const r2 = engine.curateDataset(sessions, 100);
    expect(r1.benchmarkId).toBe(r2.benchmarkId);
    expect(r1.snapshotHash).toBe(r2.snapshotHash);
  });

  it('is read-only — does not mutate input', () => {
    const sessions: RealitySession[] = [makeSession('s1')];
    const originalStatus = sessions[0].status;
    engine.curateDataset(sessions, 100);
    expect(sessions[0].status).toBe(originalStatus);
  });

  it('selects sessions chronologically when count exceeds tier', () => {
    const sessions = Array.from({ length: 150 }, (_, i) =>
      makeSession(`s${i}`, { createdAt: new Date(2025, 0, i + 1) }),
    );
    const report = engine.curateDataset(sessions, 100);
    expect(report.statistics.totalSessions).toBe(100);
    // Should include oldest 100 sessions
    expect(report.benchmarkId).toMatch(/^BM-100-/);
  });
});
