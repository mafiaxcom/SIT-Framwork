import { describe, it, expect } from 'vitest';
import { PractitionerValidationEngine, PractitionerCohort } from '../PractitionerValidationEngine';
import type { RealitySession } from '../../domain/reality-types';
import type { PractitionerSession } from '../PractitionerValidationEngine';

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

describe('PractitionerValidationEngine', () => {
  const engine = new PractitionerValidationEngine();

  it('returns empty metrics for empty dataset', () => {
    const report = engine.computeReport([]);
    expect(report.totalPractitioners).toBe(0);
    expect(report.cohorts.length).toBe(3);
    for (const cohort of report.cohorts) {
      expect(cohort.sessionCount).toBe(0);
      expect(cohort.averageAdherenceScore).toBe(0);
      expect(cohort.completionRate).toBe(0);
    }
  });

  it('groups sessions by cohort correctly', () => {
    const sessions: PractitionerSession[] = [
      { cohort: PractitionerCohort.BEGINNER, session: makeSession('s1') },
      { cohort: PractitionerCohort.BEGINNER, session: makeSession('s2') },
      { cohort: PractitionerCohort.INTERMEDIATE, session: makeSession('s3') },
      { cohort: PractitionerCohort.ADVANCED, session: makeSession('s4') },
    ];

    const report = engine.computeReport(sessions);
    expect(report.totalPractitioners).toBe(4);

    const beginner = report.cohorts.find((c) => c.cohort === PractitionerCohort.BEGINNER);
    const intermediate = report.cohorts.find((c) => c.cohort === PractitionerCohort.INTERMEDIATE);
    const advanced = report.cohorts.find((c) => c.cohort === PractitionerCohort.ADVANCED);

    expect(beginner?.sessionCount).toBe(2);
    expect(intermediate?.sessionCount).toBe(1);
    expect(advanced?.sessionCount).toBe(1);
  });

  it('computes average adherence score per cohort', () => {
    const sessions: PractitionerSession[] = [
      { cohort: PractitionerCohort.BEGINNER, session: makeSession('s1', { sessionReview: { outcome: 'SETUP_PLAYED_OUT_AS_PLANNED', processReflection: 'ok', emotionalState: 'ok', whatWentWell: 'ok', whatToImprove: 'ok', keyLesson: 'ok', processAdherenceScore: 60, completedAt: new Date() } }) },
      { cohort: PractitionerCohort.BEGINNER, session: makeSession('s2', { sessionReview: { outcome: 'SETUP_PLAYED_OUT_AS_PLANNED', processReflection: 'ok', emotionalState: 'ok', whatWentWell: 'ok', whatToImprove: 'ok', keyLesson: 'ok', processAdherenceScore: 80, completedAt: new Date() } }) },
      { cohort: PractitionerCohort.ADVANCED, session: makeSession('s3', { sessionReview: { outcome: 'SETUP_PLAYED_OUT_AS_PLANNED', processReflection: 'ok', emotionalState: 'ok', whatWentWell: 'ok', whatToImprove: 'ok', keyLesson: 'ok', processAdherenceScore: 95, completedAt: new Date() } }) },
    ];

    const report = engine.computeReport(sessions);
    const beginner = report.cohorts.find((c) => c.cohort === PractitionerCohort.BEGINNER);
    const advanced = report.cohorts.find((c) => c.cohort === PractitionerCohort.ADVANCED);

    expect(beginner?.averageAdherenceScore).toBe(70); // (60+80)/2
    expect(advanced?.averageAdherenceScore).toBe(95);
  });

  it('computes completion rate per cohort', () => {
    const sessions: PractitionerSession[] = [
      { cohort: PractitionerCohort.BEGINNER, session: makeSession('s1', { status: 'COMPLETED' }) },
      { cohort: PractitionerCohort.BEGINNER, session: makeSession('s2', { status: 'IN_PLANNING' }) },
      { cohort: PractitionerCohort.BEGINNER, session: makeSession('s3', { status: 'ABANDONED' }) },
    ];

    const report = engine.computeReport(sessions);
    const beginner = report.cohorts.find((c) => c.cohort === PractitionerCohort.BEGINNER);
    expect(beginner?.completionRate).toBeCloseTo(33.33, 1);
  });

  it('computes invalidation rate per cohort', () => {
    const sessions: PractitionerSession[] = [
      {
        cohort: PractitionerCohort.INTERMEDIATE,
        session: makeSession('s1', {
          phaseTransitions: [
            { fromPhase: null, toPhase: 'PLANNING', transitionedAt: new Date(), reason: 'Invalidation detected' },
          ],
        }),
      },
      {
        cohort: PractitionerCohort.INTERMEDIATE,
        session: makeSession('s2', {
          phaseTransitions: [],
        }),
      },
    ];

    const report = engine.computeReport(sessions);
    const intermediate = report.cohorts.find((c) => c.cohort === PractitionerCohort.INTERMEDIATE);
    expect(intermediate?.invalidationRate).toBe(50);
  });

  it('computes recovery rate as completions among invalidated sessions', () => {
    const sessions: PractitionerSession[] = [
      {
        cohort: PractitionerCohort.ADVANCED,
        session: makeSession('s1', {
          status: 'COMPLETED',
          phaseTransitions: [
            { fromPhase: null, toPhase: 'PLANNING', transitionedAt: new Date(), reason: 'Invalidation' },
          ],
        }),
      },
      {
        cohort: PractitionerCohort.ADVANCED,
        session: makeSession('s2', {
          status: 'COMPLETED',
          phaseTransitions: [
            { fromPhase: null, toPhase: 'PLANNING', transitionedAt: new Date(), reason: 'Invalidation' },
          ],
        }),
      },
    ];

    const report = engine.computeReport(sessions);
    const advanced = report.cohorts.find((c) => c.cohort === PractitionerCohort.ADVANCED);
    expect(advanced?.recoveryRate).toBe(100);
  });

  it('includes outcome distribution', () => {
    const sessions: PractitionerSession[] = [
      { cohort: PractitionerCohort.BEGINNER, session: makeSession('s1', { sessionReview: { outcome: 'SETUP_PLAYED_OUT_AS_PLANNED', processReflection: 'ok', emotionalState: 'ok', whatWentWell: 'ok', whatToImprove: 'ok', keyLesson: 'ok', processAdherenceScore: 80, completedAt: new Date() } }) },
      { cohort: PractitionerCohort.BEGINNER, session: makeSession('s2', { sessionReview: { outcome: 'SETUP_DID_NOT_PLAY_OUT_AS_PLANNED', processReflection: 'ok', emotionalState: 'ok', whatWentWell: 'ok', whatToImprove: 'ok', keyLesson: 'ok', processAdherenceScore: 60, completedAt: new Date() } }) },
    ];

    const report = engine.computeReport(sessions);
    const beginner = report.cohorts.find((c) => c.cohort === PractitionerCohort.BEGINNER);
    expect(beginner?.outcomeDistribution['SETUP_PLAYED_OUT_AS_PLANNED']).toBe(1);
    expect(beginner?.outcomeDistribution['SETUP_DID_NOT_PLAY_OUT_AS_PLANNED']).toBe(1);
  });

  it('generates cohort comparisons', () => {
    const sessions: PractitionerSession[] = [
      { cohort: PractitionerCohort.BEGINNER, session: makeSession('s1', { sessionReview: { outcome: 'SETUP_PLAYED_OUT_AS_PLANNED', processReflection: 'ok', emotionalState: 'ok', whatWentWell: 'ok', whatToImprove: 'ok', keyLesson: 'ok', processAdherenceScore: 60, completedAt: new Date() } }) },
      { cohort: PractitionerCohort.INTERMEDIATE, session: makeSession('s2', { sessionReview: { outcome: 'SETUP_PLAYED_OUT_AS_PLANNED', processReflection: 'ok', emotionalState: 'ok', whatWentWell: 'ok', whatToImprove: 'ok', keyLesson: 'ok', processAdherenceScore: 75, completedAt: new Date() } }) },
      { cohort: PractitionerCohort.ADVANCED, session: makeSession('s3', { sessionReview: { outcome: 'SETUP_PLAYED_OUT_AS_PLANNED', processReflection: 'ok', emotionalState: 'ok', whatWentWell: 'ok', whatToImprove: 'ok', keyLesson: 'ok', processAdherenceScore: 90, completedAt: new Date() } }) },
    ];

    const report = engine.computeReport(sessions);
    expect(report.comparisons.length).toBeGreaterThan(0);
    const adherenceComp = report.comparisons.find((c) => c.metric === 'Average Adherence Score');
    expect(adherenceComp).toBeDefined();
    expect(adherenceComp!.beginnerValue).toBe(60);
    expect(adherenceComp!.intermediateValue).toBe(75);
    expect(adherenceComp!.advancedValue).toBe(90);
    expect(adherenceComp!.gapBeginnerToAdvanced).toBe(30);
  });

  it('is deterministic — same input produces same report', () => {
    const sessions: PractitionerSession[] = [
      { cohort: PractitionerCohort.BEGINNER, session: makeSession('s1') },
      { cohort: PractitionerCohort.ADVANCED, session: makeSession('s2') },
    ];

    const report1 = engine.computeReport(sessions);
    const report2 = engine.computeReport(sessions);
    expect(report1.cohorts[0].averageAdherenceScore).toBe(report2.cohorts[0].averageAdherenceScore);
    expect(report1.comparisons.length).toBe(report2.comparisons.length);
  });

  it('is read-only — does not mutate input sessions', () => {
    const sessions: PractitionerSession[] = [
      { cohort: PractitionerCohort.BEGINNER, session: makeSession('s1') },
    ];
    const originalStatus = sessions[0].session.status;
    engine.computeReport(sessions);
    expect(sessions[0].session.status).toBe(originalStatus);
  });

  it('handles null-safe — missing session does not crash', () => {
    const sessions: PractitionerSession[] = [
      { cohort: PractitionerCohort.BEGINNER, session: null as unknown as RealitySession },
    ];
    const report = engine.computeReport(sessions);
    expect(report.totalPractitioners).toBe(1);
    const beginner = report.cohorts.find((c) => c.cohort === PractitionerCohort.BEGINNER);
    expect(beginner?.sessionCount).toBe(0);
  });
});
