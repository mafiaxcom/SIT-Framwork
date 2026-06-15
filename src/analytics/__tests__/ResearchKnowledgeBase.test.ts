// ============================================================
// ResearchKnowledgeBase.test.ts
//
// WR-5.0 Workstream D: Research Knowledge Base tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { ResearchKnowledgeBase } from '../ResearchKnowledgeBase';
import type { RealitySession } from '../../domain/reality-types';
import {
  SessionStatus,
  SessionPhase,
  BiasDirection,
  CascadeAgreement,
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

describe('ResearchKnowledgeBase', () => {
  const kb = new ResearchKnowledgeBase();

  it('returns empty report for empty sessions', () => {
    const report = kb.buildKnowledgeBase([]);
    expect(report.findings).toHaveLength(0);
    expect(report.generatedAt).toBeDefined();
  });

  it('generates findings for sessions', () => {
    const sessions = [
      makeSession({ id: 't1_001' }),
    ];

    const report = kb.buildKnowledgeBase(sessions);
    expect(report.findings.length).toBeGreaterThan(0);
  });

  it('generates adherence finding', () => {
    const sessions = [
      makeSession({ id: 't1_001', sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 80, completedAt: new Date() } }),
    ];

    const report = kb.buildKnowledgeBase(sessions);
    const adherenceFinding = report.findings.find((f) => f.id === 'finding_adherence');
    expect(adherenceFinding).toBeDefined();
    expect(adherenceFinding!.category).toBe('adherence');
  });

  it('generates validation finding', () => {
    const sessions = [
      makeSession({ id: 't1_001', topDownAnalysis: null }),
    ];

    const report = kb.buildKnowledgeBase(sessions);
    const validationFinding = report.findings.find((f) => f.id === 'finding_validation');
    expect(validationFinding).toBeDefined();
    expect(validationFinding!.category).toBe('validation');
  });

  it('generates progression finding with sufficient data', () => {
    const sessions = Array.from({ length: 5 }, (_, i) =>
      makeSession({
        id: `t1_${i}`,
        createdAt: new Date(2024, 0, i + 1),
        sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 50 + i * 5, completedAt: new Date() },
      }),
    );

    const report = kb.buildKnowledgeBase(sessions);
    const progressionFinding = report.findings.find((f) => f.id === 'finding_progression');
    expect(progressionFinding).toBeDefined();
    expect(progressionFinding!.evidenceCount).toBeGreaterThan(0);
  });

  it('search returns relevant findings by keyword', () => {
    const sessions = [
      makeSession({ id: 't1_001', sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 80, completedAt: new Date() } }),
    ];

    const report = kb.buildKnowledgeBase(sessions);
    const result = kb.search(report.findings, 'adherence');
    expect(result.totalCount).toBeGreaterThan(0);
    expect(result.relevanceScores).toBeDefined();
  });

  it('retrieveById returns correct finding', () => {
    const sessions = [
      makeSession({ id: 't1_001', sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 80, completedAt: new Date() } }),
    ];

    const report = kb.buildKnowledgeBase(sessions);
    const finding = kb.retrieveById(report.findings, 'finding_adherence');
    expect(finding).not.toBeNull();
    expect(finding!.id).toBe('finding_adherence');
  });

  it('retrieveByCategory filters correctly', () => {
    const sessions = [
      makeSession({ id: 't1_001' }),
    ];

    const report = kb.buildKnowledgeBase(sessions);
    const workflowFindings = kb.retrieveByCategory(report.findings, 'workflow');
    expect(workflowFindings.every((f) => f.category === 'workflow')).toBe(true);
  });

  it('retrieveEvidence returns evidence array', () => {
    const sessions = [
      makeSession({ id: 't1_001', sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 80, completedAt: new Date() } }),
    ];

    const report = kb.buildKnowledgeBase(sessions);
    const evidence = kb.retrieveEvidence(report.findings, 'finding_adherence');
    expect(evidence.length).toBeGreaterThan(0);
    expect(evidence[0].description).toBeDefined();
    expect(evidence[0].metric).toBeDefined();
  });

  it('retrieveConfidence returns valid number', () => {
    const sessions = [
      makeSession({ id: 't1_001', sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 80, completedAt: new Date() } }),
    ];

    const report = kb.buildKnowledgeBase(sessions);
    const confidence = kb.retrieveConfidence(report.findings, 'finding_adherence');
    expect(confidence).toBeGreaterThan(0);
    expect(confidence).toBeLessThanOrEqual(1);
  });

  it('is read-only — does not mutate input', () => {
    const sessions: RealitySession[] = [
      makeSession({ id: 't1_001' }),
    ];
    const frozen = { ...sessions[0] };
    kb.buildKnowledgeBase(sessions);
    expect(sessions[0]).toEqual(frozen);
  });

  it('produces confidence distribution', () => {
    const sessions = Array.from({ length: 10 }, (_, i) =>
      makeSession({
        id: `t1_${i}`,
        sessionReview: i < 5
          ? { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 80, completedAt: new Date() }
          : undefined,
        topDownAnalysis: i >= 5 ? {} as any : null,
      }),
    );

    const report = kb.buildKnowledgeBase(sessions);
    const distKeys = Object.keys(report.confidenceDistribution);
    expect(distKeys.length).toBeGreaterThan(0);
  });
});
