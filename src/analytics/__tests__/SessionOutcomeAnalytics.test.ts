// ============================================================
// test: SessionOutcomeAnalytics.test.ts
//
// WR-1.2 Deliverable 1: SessionOutcomeAnalytics unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { SessionOutcomeAnalytics } from '../SessionOutcomeAnalytics';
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
    createdAt: new Date(),
    updatedAt: new Date(),
    completedAt: null,
    phaseTransitions: [],
    ...overrides,
  };
}

describe('SessionOutcomeAnalytics', () => {
  it('constructor works', () => {
    const analytics = new SessionOutcomeAnalytics();
    expect(analytics).toBeInstanceOf(SessionOutcomeAnalytics);
  });

  it('computeReport with empty array returns zeros', () => {
    const analytics = new SessionOutcomeAnalytics();
    const report = analytics.computeReport([]);
    expect(report.totalSessions).toBe(0);
    expect(report.completedSessions).toBe(0);
    expect(report.completionRate).toBe(0);
    expect(report.outcomeDistribution).toHaveLength(0);
    expect(report.dropOffByPhase).toHaveLength(0);
  });

  it('computeReport with completed sessions shows outcome distribution', () => {
    const analytics = new SessionOutcomeAnalytics();
    const session = minimalSession({
      status: SessionStatus.COMPLETED,
      currentPhase: SessionPhase.REVIEW,
      sessionReview: {
        outcome: 'SETUP_PLAYED_OUT_AS_PLANNED' as any,
        processReflection: 'Good',
        emotionalState: 'Calm',
        whatWentWell: 'Well',
        whatToImprove: 'Timing',
        keyLesson: 'Patience',
        processAdherenceScore: 85,
        completedAt: new Date(),
      },
      completedAt: new Date(),
    });

    const report = analytics.computeReport([session]);
    expect(report.totalSessions).toBe(1);
    expect(report.completedSessions).toBe(1);
    expect(report.completionRate).toBe(100);
    expect(report.outcomeDistribution).toHaveLength(1);
    expect(report.outcomeDistribution[0].outcome).toBe('SETUP_PLAYED_OUT_AS_PLANNED');
    expect(report.outcomeDistribution[0].percentage).toBe(100);
  });

  it('detects drop-off in planning phase (incomplete sessions)', () => {
    const analytics = new SessionOutcomeAnalytics();
    const session = minimalSession(); // IN_PLANNING, no completedAt
    const report = analytics.computeReport([session]);
    expect(report.totalSessions).toBe(1);
    expect(report.completedSessions).toBe(0);
    expect(report.completionRate).toBe(0);
    expect(report.dropOffByPhase).toHaveLength(1);
    expect(report.dropOffByPhase[0].phase).toBe(SessionPhase.PLANNING);
  });

  it('shows multiple outcome types with percentages', () => {
    const analytics = new SessionOutcomeAnalytics();
    const s1 = minimalSession({
      status: SessionStatus.COMPLETED,
      currentPhase: SessionPhase.REVIEW,
      sessionReview: { outcome: 'SETUP_PLAYED_OUT_AS_PLANNED' as any, processReflection: 'a', emotionalState: 'b', whatWentWell: 'c', whatToImprove: 'd', keyLesson: 'e', processAdherenceScore: 80, completedAt: new Date() },
      completedAt: new Date(),
    });
    const s2 = minimalSession({
      status: SessionStatus.COMPLETED,
      currentPhase: SessionPhase.REVIEW,
      sessionReview: { outcome: 'SETUP_DID_NOT_PLAY_OUT' as any, processReflection: 'a', emotionalState: 'b', whatWentWell: 'c', whatToImprove: 'd', keyLesson: 'e', processAdherenceScore: 60, completedAt: new Date() },
      completedAt: new Date(),
    });
    const s3 = minimalSession({
      status: SessionStatus.COMPLETED,
      currentPhase: SessionPhase.REVIEW,
      sessionReview: { outcome: 'SETUP_PLAYED_OUT_AS_PLANNED' as any, processReflection: 'a', emotionalState: 'b', whatWentWell: 'c', whatToImprove: 'd', keyLesson: 'e', processAdherenceScore: 90, completedAt: new Date() },
      completedAt: new Date(),
    });

    const report = analytics.computeReport([s1, s2, s3]);
    expect(report.completionRate).toBe(100);
    expect(report.outcomeDistribution).toHaveLength(2);

    const playedOut = report.outcomeDistribution.find(
      (o) => o.outcome === 'SETUP_PLAYED_OUT_AS_PLANNED',
    );
    const didNotPlay = report.outcomeDistribution.find(
      (o) => o.outcome === 'SETUP_DID_NOT_PLAY_OUT',
    );
    expect(playedOut).toBeDefined();
    expect(didNotPlay).toBeDefined();
    expect(playedOut!.count).toBe(2);
    expect(playedOut!.percentage).toBe(67);
    expect(didNotPlay!.count).toBe(1);
    expect(didNotPlay!.percentage).toBe(33);
  });

  it('counts abandoned sessions', () => {
    const analytics = new SessionOutcomeAnalytics();
    const session = minimalSession({
      status: SessionStatus.COMPLETED,
      currentPhase: SessionPhase.REVIEW,
      sessionReview: {
        outcome: 'SESSION_ABANDONED' as any,
        processReflection: 'a',
        emotionalState: 'b',
        whatWentWell: 'c',
        whatToImprove: 'd',
        keyLesson: 'e',
        processAdherenceScore: 30,
        completedAt: new Date(),
      },
      completedAt: new Date(),
    });
    const report = analytics.computeReport([session]);
    expect(report.abandonedSessions).toBe(1);
  });

  it('is read-only — no mutation', () => {
    const analytics = new SessionOutcomeAnalytics();
    const session = minimalSession();
    const phaseBefore = session.currentPhase;
    analytics.computeReport([session]);
    expect(session.currentPhase).toBe(phaseBefore);
  });
});
