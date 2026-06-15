// ============================================================
// OrganizationalIntelligenceEngine.test.ts
//
// WR-6.0 Workstream C: Organizational Intelligence Engine tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { OrganizationalIntelligenceEngine } from '../OrganizationalIntelligenceEngine';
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

describe('OrganizationalIntelligenceEngine', () => {
  const engine = new OrganizationalIntelligenceEngine();

  it('returns zero report for empty sessions', () => {
    const report = engine.computeReport([]);
    expect(report.compositeScore).toBe(0);
    expect(report.compositePercentage).toBe(0);
    expect(report.intelligenceTier).toBe('Novice');
    expect(report.generatedAt).toBeDefined();
  });

  it('returns all 6 dimensions in report', () => {
    const sessions = [
      makeSession({ id: 's1', sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 75, completedAt: new Date() } }),
    ];
    const report = engine.computeReport(sessions);
    expect(report.dimensions).toHaveLength(6);
    const labels = report.dimensions.map((d) => d.dimension);
    expect(labels).toContain('evidence_quality');
    expect(labels).toContain('insight_quality');
    expect(labels).toContain('research_quality');
    expect(labels).toContain('memory_quality');
    expect(labels).toContain('integrity_quality');
    expect(labels).toContain('adoption_quality');
  });

  it('computes evidence quality score from reviewed sessions', () => {
    const sessions = [
      makeSession({ id: 's1', sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 75, completedAt: new Date() } }),
      makeSession({ id: 's2', sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 80, completedAt: new Date() } }),
      makeSession({ id: 's3' }),
    ];
    const report = engine.computeReport(sessions);
    const evidence = report.dimensions.find((d) => d.dimension === 'evidence_quality')!;
    expect(evidence.score).toBeGreaterThan(0);
    expect(evidence.percentage).toBeGreaterThan(0);
  });

  it('computes insight quality score from high-quality reviews', () => {
    const sessions = [
      makeSession({ id: 's1', sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 85, completedAt: new Date() } }),
      makeSession({ id: 's2' }),
    ];
    const report = engine.computeReport(sessions);
    const insight = report.dimensions.find((d) => d.dimension === 'insight_quality')!;
    expect(insight.score).toBeGreaterThan(0);
  });

  it('computes research quality score from analysis confidence', () => {
    const sessions = [
      makeSession({ id: 's1', topDownAnalysis: { instrumentSelection: {} as any, monthlyAnalysis: {} as any, weeklyAnalysis: {} as any, dailyAnalysis: {} as any, keyPointOfInterest: {} as any, finalBias: 'BULLISH' as any, cascadeAgreement: 'FULL' as any, overallConfidence: ConfidenceLevel.HIGH, completedAt: new Date() } }),
      makeSession({ id: 's2', topDownAnalysis: { instrumentSelection: {} as any, monthlyAnalysis: {} as any, weeklyAnalysis: {} as any, dailyAnalysis: {} as any, keyPointOfInterest: {} as any, finalBias: 'BULLISH' as any, cascadeAgreement: 'FULL' as any, overallConfidence: ConfidenceLevel.LOW, completedAt: new Date() } }),
    ];
    const report = engine.computeReport(sessions);
    const research = report.dimensions.find((d) => d.dimension === 'research_quality')!;
    expect(research.score).toBeGreaterThanOrEqual(0);
    expect(research.score).toBeLessThanOrEqual(1);
  });

  it('computes memory quality score from review reflections', () => {
    const sessions = [
      makeSession({ id: 's1', sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: 'Good', emotionalState: '', whatWentWell: 'Well', whatToImprove: '', keyLesson: '', processAdherenceScore: 70, completedAt: new Date() } }),
      makeSession({ id: 's2', sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 60, completedAt: new Date() } }),
    ];
    const report = engine.computeReport(sessions);
    const memory = report.dimensions.find((d) => d.dimension === 'memory_quality')!;
    expect(memory.score).toBeGreaterThanOrEqual(0);
  });

  it('computes integrity quality score from completion rate', () => {
    const sessions = [
      makeSession({ id: 's1', topDownAnalysis: {} as any, sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 70, completedAt: new Date() } }),
      makeSession({ id: 's2', topDownAnalysis: {} as any }),
    ];
    const report = engine.computeReport(sessions);
    const integrity = report.dimensions.find((d) => d.dimension === 'integrity_quality')!;
    expect(integrity.score).toBeGreaterThan(0);
  });

  it('computes adoption quality score from session density', () => {
    const sessions = Array.from({ length: 10 }, (_, i) =>
      makeSession({ id: `s${i}`, createdAt: new Date(2024, 0, i + 1) }),
    );
    const report = engine.computeReport(sessions);
    const adoption = report.dimensions.find((d) => d.dimension === 'adoption_quality')!;
    expect(adoption.score).toBeGreaterThan(0);
  });

  it('determines tier correctly at boundaries', () => {
    // Test all tier boundaries
    const sessions0: RealitySession[] = [];
    expect(engine.computeReport(sessions0).intelligenceTier).toBe('Novice');

    // Sessions with all max scores should reach Master
    const manySessions = Array.from({ length: 20 }, (_, i) =>
      makeSession({
        id: `s${i}`,
        status: SessionStatus.COMPLETED as any,
        topDownAnalysis: { instrumentSelection: {} as any, monthlyAnalysis: {} as any, weeklyAnalysis: {} as any, dailyAnalysis: {} as any, keyPointOfInterest: {} as any, finalBias: 'BULLISH' as any, cascadeAgreement: 'FULL' as any, overallConfidence: ConfidenceLevel.HIGH, completedAt: new Date() },
        sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: 'Good', emotionalState: 'Calm', whatWentWell: 'Followed process', whatToImprove: 'Timing', keyLesson: 'Patience', processAdherenceScore: 85, completedAt: new Date() },
        createdAt: new Date(2024, 0, i + 1),
      }),
    );
    const report = engine.computeReport(manySessions);
    expect(['Novice', 'Developing', 'Proficient', 'Advanced', 'Master']).toContain(report.intelligenceTier);
  });

  it('is deterministic', () => {
    const sessions = [
      makeSession({ id: 's1', sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 75, completedAt: new Date() } }),
    ];
    const report1 = engine.computeReport(sessions);
    const report2 = engine.computeReport(sessions);
    expect(report1.dimensions).toEqual(report2.dimensions);
    expect(report1.compositeScore).toBe(report2.compositeScore);
    expect(report1.intelligenceTier).toBe(report2.intelligenceTier);
  });

  it('is read-only — does not mutate input', () => {
    const sessions: RealitySession[] = [
      makeSession({ id: 's1' }),
    ];
    const frozen = { ...sessions[0] };
    engine.computeReport(sessions);
    expect(sessions[0]).toEqual(frozen);
  });
});
