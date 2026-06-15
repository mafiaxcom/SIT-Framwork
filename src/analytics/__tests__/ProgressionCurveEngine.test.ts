// ============================================================
// test: ProgressionCurveEngine.test.ts
//
// WR-2.0 Objective 3: ProgressionCurveEngine unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { ProgressionCurveEngine } from '../ProgressionCurveEngine';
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

function sessionWithReview(
  score: number,
  outcome: string,
  createdAt: Date,
  overrides?: Partial<RealitySession>,
): RealitySession {
  return minimalSession({
    currentPhase: SessionPhase.REVIEW,
    sessionReview: {
      outcome: outcome as any,
      processReflection: 'OK',
      emotionalState: 'Calm',
      whatWentWell: 'Good',
      whatToImprove: 'Better',
      keyLesson: 'Learn',
      processAdherenceScore: score,
      completedAt: new Date(),
    },
    completedAt: new Date(),
    createdAt,
    ...overrides,
  });
}

describe('ProgressionCurveEngine', () => {
  it('constructor works', () => {
    const engine = new ProgressionCurveEngine();
    expect(engine).toBeInstanceOf(ProgressionCurveEngine);
  });

  it('returns empty curves for empty sessions', () => {
    const engine = new ProgressionCurveEngine();
    const report = engine.computeReport([]);
    expect(report.totalSessions).toBe(0);
    expect(report.adherenceCurve.snapshots).toEqual([]);
    expect(report.invalidationCurve.snapshots).toEqual([]);
  });

  it('returns curves for a single session', () => {
    const engine = new ProgressionCurveEngine();
    const sessions = [sessionWithReview(85, 'SETUP_PLAYED_OUT_AS_PLANNED', new Date('2026-01-01'))];
    const report = engine.computeReport(sessions);
    expect(report.totalSessions).toBe(1);
    expect(report.adherenceCurve.snapshots.length).toBe(1);
    expect(report.adherenceCurve.snapshots[0].value).toBe(85);
  });

  it('detects improving adherence trend', () => {
    const engine = new ProgressionCurveEngine();
    const sessions = [
      sessionWithReview(50, 'SETUP_PLAYED_OUT_AS_PLANNED', new Date('2026-01-01')),
      sessionWithReview(60, 'SETUP_PLAYED_OUT_AS_PLANNED', new Date('2026-02-01')),
      sessionWithReview(80, 'SETUP_PLAYED_OUT_AS_PLANNED', new Date('2026-03-01')),
      sessionWithReview(90, 'SETUP_PLAYED_OUT_AS_PLANNED', new Date('2026-04-01')),
    ];
    const report = engine.computeReport(sessions);
    expect(report.adherenceCurve.direction).toBe('improving');
    // Second half should be higher
    expect(report.adherenceCurve.secondHalfAverage).toBeGreaterThan(report.adherenceCurve.firstHalfAverage);
  });

  it('detects declining invalidation trend (fewer invalidations over time)', () => {
    const engine = new ProgressionCurveEngine();
    const sessions = [
      minimalSession({
        createdAt: new Date('2026-01-01'),
        phaseTransitions: [
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Complete' },
          { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Invalidation' },
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Again' },
          { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Invalidation' },
        ],
      }),
      minimalSession({
        createdAt: new Date('2026-02-01'),
        phaseTransitions: [
          { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Complete' },
        ],
      }),
    ];
    const report = engine.computeReport(sessions);
    // First session has 2 invalidations, second has 0 — improving (fewer)
    expect(report.invalidationCurve.snapshots[0].value).toBe(2);
    expect(report.invalidationCurve.snapshots[1].value).toBe(0);
  });

  it('detects review quality improvement', () => {
    const engine = new ProgressionCurveEngine();
    const sessions = [
      sessionWithReview(70, 'SESSION_ABANDONED', new Date('2026-01-01')),
      sessionWithReview(75, 'EARLY_EXIT', new Date('2026-02-01')),
      sessionWithReview(85, 'SETUP_PLAYED_OUT_AS_PLANNED', new Date('2026-03-01')),
    ];
    const report = engine.computeReport(sessions);
    expect(report.reviewCurve.snapshots.length).toBe(3);
    // quality improves over time
    expect(report.reviewCurve.snapshots[0].value).toBe(0); // SESSION_ABANDONED
    expect(report.reviewCurve.snapshots[1].value).toBe(50); // EARLY_EXIT
    expect(report.reviewCurve.snapshots[2].value).toBe(100); // SETUP_PLAYED_OUT_AS_PLANNED
  });

  it('sorts sessions chronologically', () => {
    const engine = new ProgressionCurveEngine();
    const sessions = [
      sessionWithReview(90, 'SETUP_PLAYED_OUT_AS_PLANNED', new Date('2026-03-01')),
      sessionWithReview(70, 'SETUP_PLAYED_OUT_AS_PLANNED', new Date('2026-01-01')),
      sessionWithReview(80, 'SETUP_PLAYED_OUT_AS_PLANNED', new Date('2026-02-01')),
    ];
    const report = engine.computeReport(sessions);
    expect(report.adherenceCurve.snapshots[0].sessionIndex).toBe(0);
    expect(report.adherenceCurve.snapshots[0].value).toBe(70);
    expect(report.adherenceCurve.snapshots[1].value).toBe(80);
    expect(report.adherenceCurve.snapshots[2].value).toBe(90);
  });

  it('is deterministic — same input produces same report', () => {
    const engine = new ProgressionCurveEngine();
    const sessions = [
      sessionWithReview(70, 'SETUP_PLAYED_OUT_AS_PLANNED', new Date('2026-01-01')),
      sessionWithReview(85, 'SETUP_PLAYED_OUT_AS_PLANNED', new Date('2026-02-01')),
    ];
    const report1 = engine.computeReport(sessions);
    const report2 = engine.computeReport(sessions);
    expect(report1.adherenceCurve.snapshots).toEqual(report2.adherenceCurve.snapshots);
    expect(report1.adherenceCurve.direction).toBe(report2.adherenceCurve.direction);
  });

  it('is read-only — no mutation', () => {
    const engine = new ProgressionCurveEngine();
    const session = sessionWithReview(85, 'SETUP_PLAYED_OUT_AS_PLANNED', new Date('2026-01-01'));
    const scoreBefore = session.sessionReview?.processAdherenceScore;
    engine.computeReport([session]);
    expect(session.sessionReview?.processAdherenceScore).toBe(scoreBefore);
  });

  it('all required fields present in report', () => {
    const engine = new ProgressionCurveEngine();
    const report = engine.computeReport([sessionWithReview(85, 'SETUP_PLAYED_OUT_AS_PLANNED', new Date('2026-01-01'))]);
    expect(report).toHaveProperty('totalSessions');
    expect(report).toHaveProperty('adherenceCurve');
    expect(report).toHaveProperty('invalidationCurve');
    expect(report).toHaveProperty('reviewCurve');
    expect(report).toHaveProperty('waitingCurve');
    expect(report.adherenceCurve).toHaveProperty('metric');
    expect(report.adherenceCurve).toHaveProperty('snapshots');
    expect(report.adherenceCurve).toHaveProperty('direction');
    expect(report.adherenceCurve).toHaveProperty('changeMagnitude');
  });
});
