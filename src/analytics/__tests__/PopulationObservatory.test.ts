import { describe, it, expect } from 'vitest';
import { PopulationObservatory } from '../PopulationObservatory';
import type { RealitySession, PhaseTransition } from '../../domain/reality-types';
import { SessionPhase, SessionStatus } from '../../domain/reality-types';

describe('PopulationObservatory', () => {
  const observatory = new PopulationObservatory();

  function makeSession(overrides?: Partial<RealitySession>): RealitySession {
    return {
      id: 's1' as any,
      status: SessionStatus.COMPLETED,
      currentPhase: SessionPhase.REVIEW,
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
      createdAt: new Date('2025-01-01'),
      updatedAt: new Date('2025-01-02'),
      completedAt: new Date('2025-01-02'),
      phaseTransitions: [],
      ...overrides,
    };
  }

  it('returns empty metrics for empty dataset', () => {
    const report = observatory.observe([]);
    expect(report.populationSize).toBe(0);
    expect(report.workflowHealth.totalSessions).toBe(0);
    expect(report.workflowHealth.phaseCompletion).toEqual([]);
    expect(report.validatorHealth.totalFailures).toBe(0);
    expect(report.practitionerHealth.totalSessions).toBe(0);
    expect(report.practitionerHealth.averageAdherenceScore).toBeNull();
  });

  it('computes phase completion for a single session', () => {
    const session = makeSession({
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Start' },
        { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Proceed' },
      ],
    });
    const report = observatory.observe([session]);
    expect(report.populationSize).toBe(1);
    expect(report.workflowHealth.phaseCompletion.length).toBe(5);
    expect(report.workflowHealth.sessionCompletionRate).toBe(100); // completedAt set
  });

  it('computes invalidation metrics', () => {
    const session1 = makeSession({
      id: 's1' as any,
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Start' },
        { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Invalidation: missed KPOI' },
      ],
    });
    const session2 = makeSession({
      id: 's2' as any,
      completedAt: null,
      phaseTransitions: [],
    });

    const report = observatory.observe([session1, session2]);
    expect(report.workflowHealth.invalidationMetrics.totalInvalidations).toBe(1);
    expect(report.workflowHealth.invalidationMetrics.sessionsWithInvalidationRate).toBe(50);
    expect(report.workflowHealth.invalidationMetrics.averageInvalidationsPerSession).toBe(0.5);
  });

  it('computes recovery metrics', () => {
    const session = makeSession({
      id: 's1' as any,
      completedAt: new Date('2025-01-02'),
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Start' },
        { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Invalidation: wrong zone' },
        { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Re-analysis' },
        { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.EXECUTION, transitionedAt: new Date(), reason: 'Proceed' },
      ],
    });

    const report = observatory.observe([session]);
    expect(report.workflowHealth.recoveryMetrics.sessionsWithInvalidation).toBe(1);
    expect(report.workflowHealth.recoveryMetrics.sessionsRecovered).toBe(1);
    expect(report.workflowHealth.recoveryMetrics.recoveryRate).toBe(100);
  });

  it('computes validator health for invalidation events', () => {
    const session = makeSession({
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Start' },
        { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Invalidation: missed KPOI entry' },
        { fromPhase: SessionPhase.WAITING, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Invalidation: V-ENTRY-3 violation' },
      ],
    });

    const report = observatory.observe([session]);
    expect(report.validatorHealth.totalFailures).toBe(2);
    expect(report.validatorHealth.topFailures.length).toBeGreaterThanOrEqual(1);
    expect(report.validatorHealth.uniqueFailedRuleGroups).toBeGreaterThanOrEqual(1);
  });

  it('computes practitioner health metrics', () => {
    const session1 = makeSession({
      id: 's1' as any,
      waitingState: { enteredAt: new Date('2025-01-01T10:00:00'), kpoiReference: null, observations: [], status: 'WAITING' as any },
      poiContact: { contactPrice: 100, contactStatus: 'CONTACT_MADE' as any, contactObservedAt: new Date(), initialReaction: 'BOUNCE' as any, rejectionObserved: false },
      sessionReview: { outcome: 'POSITIVE' as any, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 85, completedAt: new Date() },
    });
    const session2 = makeSession({
      id: 's2' as any,
      completedAt: null,
      sessionReview: { outcome: 'NEUTRAL' as any, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 45, completedAt: new Date() },
    });

    const report = observatory.observe([session1, session2]);
    expect(report.practitionerHealth.totalSessions).toBe(2);
    expect(report.practitionerHealth.averageAdherenceScore).toBe(65);
    expect(report.practitionerHealth.archetypeDistribution.length).toBeGreaterThanOrEqual(1);
    expect(report.practitionerHealth.adherenceDistribution.length).toBe(4); // 4 ranges
  });

  it('computes adherence distribution across ranges', () => {
    const sessions = [
      makeSession({ id: 's1' as any, sessionReview: { outcome: 'POSITIVE' as any, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 30, completedAt: new Date() } }),
      makeSession({ id: 's2' as any, sessionReview: { outcome: 'POSITIVE' as any, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 55, completedAt: new Date() } }),
      makeSession({ id: 's3' as any, sessionReview: { outcome: 'POSITIVE' as any, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 75, completedAt: new Date() } }),
      makeSession({ id: 's4' as any, sessionReview: { outcome: 'POSITIVE' as any, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 95, completedAt: new Date() } }),
    ];

    const report = observatory.observe(sessions);
    const dist = report.practitionerHealth.adherenceDistribution;
    expect(dist.find((d) => d.range === '0-49')?.count).toBe(1);
    expect(dist.find((d) => d.range === '50-69')?.count).toBe(1);
    expect(dist.find((d) => d.range === '70-89')?.count).toBe(1);
    expect(dist.find((d) => d.range === '90-100')?.count).toBe(1);
  });

  it('handles large dataset without error', () => {
    const sessions: RealitySession[] = [];
    for (let i = 0; i < 100; i++) {
      sessions.push(makeSession({
        id: `s${i}` as any,
        phaseTransitions: i % 2 === 0
          ? [{ fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: i % 3 === 0 ? 'Invalidation' : 'Start' }]
          : [],
        sessionReview: i % 2 === 0
          ? { outcome: 'POSITIVE' as any, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: (i * 10) % 100, completedAt: new Date() }
          : null,
      }));
    }

    const report = observatory.observe(sessions);
    expect(report.populationSize).toBe(100);
    expect(report.workflowHealth.totalSessions).toBe(100);
    expect(report.validatorHealth.totalFailures).toBeGreaterThanOrEqual(0);
    expect(report.practitionerHealth.averageAdherenceScore).toBeGreaterThanOrEqual(0);
  });

  it('handles mixed dataset — some complete, some partial', () => {
    const sessions = [
      makeSession({ id: 's1' as any, completedAt: new Date('2025-01-02'), sessionReview: { outcome: 'POSITIVE' as any, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 80, completedAt: new Date() } }),
      makeSession({ id: 's2' as any, completedAt: null, sessionReview: null }),
      makeSession({ id: 's3' as any, completedAt: null, sessionReview: null }),
    ];

    const report = observatory.observe(sessions);
    expect(report.populationSize).toBe(3);
    expect(report.workflowHealth.sessionCompletionRate).toBeCloseTo(33, -1);
    expect(report.practitionerHealth.averageAdherenceScore).toBe(80);
  });

  it('is deterministic — same input produces same report', () => {
    const sessions = [
      makeSession({ id: 's1' as any, sessionReview: { outcome: 'POSITIVE' as any, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 70, completedAt: new Date() } }),
    ];

    const report1 = observatory.observe(sessions);
    const report2 = observatory.observe(sessions);

    expect(report1.populationSize).toBe(report2.populationSize);
    expect(report1.workflowHealth.sessionCompletionRate).toBe(report2.workflowHealth.sessionCompletionRate);
    expect(report1.practitionerHealth.averageAdherenceScore).toBe(report2.practitionerHealth.averageAdherenceScore);
  });

  it('is read-only — does not mutate inputs', () => {
    const sessions = [makeSession()];
    const originalLen = sessions.length;
    const originalId = sessions[0].id;

    observatory.observe(sessions);

    expect(sessions.length).toBe(originalLen);
    expect(sessions[0].id).toBe(originalId);
  });

  it('observes at current timestamp', () => {
    const before = new Date(Date.now() - 1000);
    const report = observatory.observe([makeSession()]);
    const after = new Date(Date.now() + 1000);

    expect(report.observedAt.getTime()).toBeGreaterThanOrEqual(before.getTime());
    expect(report.observedAt.getTime()).toBeLessThanOrEqual(after.getTime());
  });
});
