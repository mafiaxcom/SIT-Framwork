// ============================================================
// test: AdherenceOutcomeCorrelation.test.ts
//
// WR-1.2 Deliverable 6: AdherenceOutcomeCorrelation unit tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { AdherenceOutcomeCorrelation } from '../AdherenceOutcomeCorrelation';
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

describe('AdherenceOutcomeCorrelation', () => {
  it('constructor works', () => {
    const analytics = new AdherenceOutcomeCorrelation();
    expect(analytics).toBeInstanceOf(AdherenceOutcomeCorrelation);
  });

  it('computeReport with empty array returns zeros', () => {
    const analytics = new AdherenceOutcomeCorrelation();
    const report = analytics.computeReport([]);
    expect(report.totalSessions).toBe(0);
    expect(report.outcomeScoreCorrelation).toHaveLength(0);
    expect(report.phaseCompletionByOutcome).toHaveLength(0);
    expect(report.scoreRangeBuckets).toHaveLength(0);
  });

  it('correlates adherence scores with outcomes', () => {
    const analytics = new AdherenceOutcomeCorrelation();
    const sessions = [
      minimalSession({
        sessionReview: {
          outcome: 'SETUP_PLAYED_OUT_AS_PLANNED' as any,
          processReflection: 'a', emotionalState: 'b', whatWentWell: 'c', whatToImprove: 'd', keyLesson: 'e',
          processAdherenceScore: 90,
          completedAt: new Date(),
        },
      }),
      minimalSession({
        sessionReview: {
          outcome: 'SETUP_PLAYED_OUT_AS_PLANNED' as any,
          processReflection: 'a', emotionalState: 'b', whatWentWell: 'c', whatToImprove: 'd', keyLesson: 'e',
          processAdherenceScore: 80,
          completedAt: new Date(),
        },
      }),
      minimalSession({
        sessionReview: {
          outcome: 'SESSION_ABANDONED' as any,
          processReflection: 'a', emotionalState: 'b', whatWentWell: 'c', whatToImprove: 'd', keyLesson: 'e',
          processAdherenceScore: 40,
          completedAt: new Date(),
        },
      }),
    ];

    const report = analytics.computeReport(sessions);
    expect(report.outcomeScoreCorrelation).toHaveLength(2);

    const playedOut = report.outcomeScoreCorrelation.find(
      (o) => o.outcome === 'SETUP_PLAYED_OUT_AS_PLANNED',
    );
    const abandoned = report.outcomeScoreCorrelation.find(
      (o) => o.outcome === 'SESSION_ABANDONED',
    );

    expect(playedOut).toBeDefined();
    expect(abandoned).toBeDefined();
    expect(playedOut!.averageAdherenceScore).toBe(85); // (90 + 80) / 2
    expect(playedOut!.minScore).toBe(80);
    expect(playedOut!.maxScore).toBe(90);
    expect(abandoned!.averageAdherenceScore).toBe(40);
  });

  it('calculates phase completion percentages by outcome', () => {
    const analytics = new AdherenceOutcomeCorrelation();
    const session = minimalSession({
      sessionReview: {
        outcome: 'SETUP_PLAYED_OUT_AS_PLANNED' as any,
        processReflection: 'a', emotionalState: 'b', whatWentWell: 'c', whatToImprove: 'd', keyLesson: 'e',
        processAdherenceScore: 85,
        completedAt: new Date(),
      },
      currentPhase: SessionPhase.REVIEW,
      completedAt: new Date(),
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Created' },
        { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Planning complete' },
        { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.EXECUTION, transitionedAt: new Date(), reason: 'Price arrived' },
        { fromPhase: SessionPhase.EXECUTION, toPhase: SessionPhase.MANAGEMENT, transitionedAt: new Date(), reason: 'Entry' },
        { fromPhase: SessionPhase.MANAGEMENT, toPhase: SessionPhase.REVIEW, transitionedAt: new Date(), reason: 'Exit' },
      ],
    });

    const report = analytics.computeReport([session]);
    expect(report.phaseCompletionByOutcome).toHaveLength(1);
    const entry = report.phaseCompletionByOutcome[0];
    expect(entry.planningCompletedPct).toBe(100);
    expect(entry.executionCompletedPct).toBe(100);
    expect(entry.managementCompletedPct).toBe(100);
  });

  it('builds score range buckets with outcome distribution', () => {
    const analytics = new AdherenceOutcomeCorrelation();
    const sessions = [
      minimalSession({
        sessionReview: {
          outcome: 'SETUP_PLAYED_OUT_AS_PLANNED' as any,
          processReflection: 'a', emotionalState: 'b', whatWentWell: 'c', whatToImprove: 'd', keyLesson: 'e',
          processAdherenceScore: 85,
          completedAt: new Date(),
        },
      }),
      minimalSession({
        sessionReview: {
          outcome: 'PROCESS_FOLLOWED_NO_TRADE' as any,
          processReflection: 'a', emotionalState: 'b', whatWentWell: 'c', whatToImprove: 'd', keyLesson: 'e',
          processAdherenceScore: 30,
          completedAt: new Date(),
        },
      }),
      minimalSession({
        sessionReview: {
          outcome: 'SESSION_ABANDONED' as any,
          processReflection: 'a', emotionalState: 'b', whatWentWell: 'c', whatToImprove: 'd', keyLesson: 'e',
          processAdherenceScore: 15,
          completedAt: new Date(),
        },
      }),
    ];

    const report = analytics.computeReport(sessions);
    expect(report.scoreRangeBuckets.length).toBeGreaterThanOrEqual(2);

    const highBucket = report.scoreRangeBuckets.find((b) => b.range === '76-100');
    expect(highBucket).toBeDefined();
    expect(highBucket!.count).toBe(1);
    expect(highBucket!.outcomes['SETUP_PLAYED_OUT_AS_PLANNED']).toBe(1);
  });

  it('handles sessions without session reviews gracefully', () => {
    const analytics = new AdherenceOutcomeCorrelation();
    const session = minimalSession(); // no sessionReview
    const report = analytics.computeReport([session]);
    expect(report.totalSessions).toBe(1);
    expect(report.outcomeScoreCorrelation).toHaveLength(0);
  });

  it('sorts outcomeScoreCorrelation by average score descending', () => {
    const analytics = new AdherenceOutcomeCorrelation();
    // Create sessions manually to ensure predictable ordering
    const s1 = minimalSession({
      sessionReview: {
        outcome: 'SETUP_PLAYED_OUT_AS_PLANNED' as any,
        processReflection: 'a', emotionalState: 'b', whatWentWell: 'c', whatToImprove: 'd', keyLesson: 'e',
        processAdherenceScore: 90,
        completedAt: new Date(),
      },
    });
    const s2 = minimalSession({
      sessionReview: {
        outcome: 'SESSION_ABANDONED' as any,
        processReflection: 'a', emotionalState: 'b', whatWentWell: 'c', whatToImprove: 'd', keyLesson: 'e',
        processAdherenceScore: 30,
        completedAt: new Date(),
      },
    });

    const report = analytics.computeReport([s1, s2]);
    expect(report.outcomeScoreCorrelation[0].averageAdherenceScore).toBeGreaterThanOrEqual(
      report.outcomeScoreCorrelation[report.outcomeScoreCorrelation.length - 1].averageAdherenceScore,
    );
  });

  it('is read-only — no mutation', () => {
    const analytics = new AdherenceOutcomeCorrelation();
    const session = minimalSession();
    const phaseBefore = session.currentPhase;
    analytics.computeReport([session]);
    expect(session.currentPhase).toBe(phaseBefore);
  });
});
