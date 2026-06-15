// ============================================================
// KnowledgeConflictEngine.test.ts
//
// WR-6.0 Workstream D: Knowledge Conflict Engine tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { KnowledgeConflictEngine } from '../KnowledgeConflictEngine';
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

function hc(overrides: Partial<any>): any {
  return { instrumentSelection: {} as any, monthlyAnalysis: {} as any, weeklyAnalysis: {} as any, dailyAnalysis: {} as any, keyPointOfInterest: {} as any, finalBias: 'BULLISH', cascadeAgreement: 'FULL', overallConfidence: ConfidenceLevel.HIGH, completedAt: new Date(), ...overrides };
}

function lc(overrides: Partial<any>): any {
  return { instrumentSelection: {} as any, monthlyAnalysis: {} as any, weeklyAnalysis: {} as any, dailyAnalysis: {} as any, keyPointOfInterest: {} as any, finalBias: 'BEARISH', cascadeAgreement: 'PARTIAL', overallConfidence: ConfidenceLevel.LOW, completedAt: new Date(), ...overrides };
}

describe('KnowledgeConflictEngine', () => {
  const engine = new KnowledgeConflictEngine();

  it('returns empty report for empty sessions', () => {
    const report = engine.detectConflicts([]);
    expect(report.conflicts).toHaveLength(0);
    expect(report.unresolvedCount).toBe(0);
    expect(report.conflictDensity).toBe(0);
    expect(report.generatedAt).toBeDefined();
  });

  it('detects conflicting findings from confidence vs outcome mismatch', () => {
    const sessions = [
      // Low confidence with good outcome
      makeSession({ id: 's1', topDownAnalysis: lc({ overallConfidence: ConfidenceLevel.LOW }), sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 75, completedAt: new Date() } }),
      makeSession({ id: 's2', topDownAnalysis: lc({ overallConfidence: ConfidenceLevel.LOW }), sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 80, completedAt: new Date() } }),
      // High confidence with poor outcome
      makeSession({ id: 's3', topDownAnalysis: hc({ overallConfidence: ConfidenceLevel.HIGH }), sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 40, completedAt: new Date() } }),
      makeSession({ id: 's4', topDownAnalysis: hc({ overallConfidence: ConfidenceLevel.HIGH }), sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 30, completedAt: new Date() } }),
    ];
    const report = engine.detectConflicts(sessions);
    const findings = report.conflicts.find((c) => c.category === 'conflicting_findings');
    expect(findings).toBeDefined();
    expect(findings!.severity).toBeDefined();
    expect(findings!.sideASessionIds.length).toBeGreaterThan(0);
    expect(findings!.sideBSessionIds.length).toBeGreaterThan(0);
  });

  it('detects competing patterns from extended waiting outcomes', () => {
    const sessions = [
      makeSession({ id: 's1', waitingState: { kpoiReference: {} as any, enteredAt: new Date(), durationMs: 0, observations: Array.from({ length: 6 }, (_, i) => ({ timestamp: new Date(), note: `o${i}`, price: 100 + i })), priceRelativeToKpoi: 'above' as any, relatedInstruments: [] }, sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 70, completedAt: new Date() } }),
      makeSession({ id: 's2', waitingState: { kpoiReference: {} as any, enteredAt: new Date(), durationMs: 0, observations: Array.from({ length: 6 }, (_, i) => ({ timestamp: new Date(), note: `o${i}`, price: 100 + i })), priceRelativeToKpoi: 'above' as any, relatedInstruments: [] }, sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 40, completedAt: new Date() } }),
    ];
    const report = engine.detectConflicts(sessions);
    const patterns = report.conflicts.find((c) => c.category === 'competing_patterns');
    expect(patterns).toBeDefined();
    expect(patterns!.resolutionSuggestion).toBeDefined();
  });

  it('detects inconsistent outcomes from entry confirmation', () => {
    const sessions = [
      // Entry confirmed but score low
      makeSession({ id: 's1', entrySequence: { levelsReference: {} as any, levelBroken: 0, breakObservedAt: null, retestObserved: false, retestObservedAt: null, retestDescription: '', rejectionObserved: false, rejectionQuality: null, rejectionObservedAt: null, entryConfirmed: true, entryPrice: null, direction: null, positionSize: null, stopLoss: null, stopLossLevelReference: null, entryRationale: '', enteredAt: null, status: 'ENTRY_READY' as any }, sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 40, completedAt: new Date() } }),
      // Entry failed but score high
      makeSession({ id: 's2', entrySequence: { levelsReference: {} as any, levelBroken: 0, breakObservedAt: null, retestObserved: false, retestObservedAt: null, retestDescription: '', rejectionObserved: false, rejectionQuality: null, rejectionObservedAt: null, entryConfirmed: false, entryPrice: null, direction: null, positionSize: null, stopLoss: null, stopLossLevelReference: null, entryRationale: '', enteredAt: null, status: 'AWAITING_BREAK' as any }, sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 75, completedAt: new Date() } }),
    ];
    const report = engine.detectConflicts(sessions);
    const outcomes = report.conflicts.find((c) => c.category === 'inconsistent_outcomes');
    expect(outcomes).toBeDefined();
    expect(outcomes!.severity).toBe('medium');
  });

  it('detects opposing memories from planning phase value', () => {
    const sessions = [
      // No analysis but high score
      makeSession({ id: 's1', topDownAnalysis: null, sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 75, completedAt: new Date() } }),
      makeSession({ id: 's2', topDownAnalysis: null, sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 80, completedAt: new Date() } }),
      // With analysis but low score
      makeSession({ id: 's3', topDownAnalysis: hc({ overallConfidence: ConfidenceLevel.HIGH }), sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 30, completedAt: new Date() } }),
    ];
    const report = engine.detectConflicts(sessions);
    const memories = report.conflicts.find((c) => c.category === 'opposing_memories');
    expect(memories).toBeDefined();
    expect(memories!.resolutionSuggestion).toContain('planning');
  });

  it('counts unresolved conflicts based on severity', () => {
    const sessions = [
      makeSession({ id: 's1', topDownAnalysis: lc({ overallConfidence: ConfidenceLevel.LOW }), sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 75, completedAt: new Date() } }),
      makeSession({ id: 's2', topDownAnalysis: hc({ overallConfidence: ConfidenceLevel.HIGH }), sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 40, completedAt: new Date() } }),
      makeSession({ id: 's3', waitingState: { kpoiReference: {} as any, enteredAt: new Date(), durationMs: 0, observations: Array.from({ length: 6 }, (_, i) => ({ timestamp: new Date(), note: `o${i}`, price: 100 + i })), priceRelativeToKpoi: 'above' as any, relatedInstruments: [] }, sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 70, completedAt: new Date() } }),
      makeSession({ id: 's4', waitingState: { kpoiReference: {} as any, enteredAt: new Date(), durationMs: 0, observations: Array.from({ length: 6 }, (_, i) => ({ timestamp: new Date(), note: `o${i}`, price: 100 + i })), priceRelativeToKpoi: 'above' as any, relatedInstruments: [] }, sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 40, completedAt: new Date() } }),
    ];
    const report = engine.detectConflicts(sessions);
    expect(report.conflicts.length).toBeGreaterThanOrEqual(2);
  });

  it('calculates conflict density', () => {
    const sessions = [
      makeSession({ id: 's1', topDownAnalysis: lc({ overallConfidence: ConfidenceLevel.LOW }), sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 75, completedAt: new Date() } }),
      makeSession({ id: 's2', topDownAnalysis: hc({ overallConfidence: ConfidenceLevel.HIGH }), sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 40, completedAt: new Date() } }),
    ];
    const report = engine.detectConflicts(sessions);
    expect(report.conflictDensity).toBeGreaterThan(0);
  });

  it('handles sessions with no conflicts gracefully', () => {
    // Sessions without triggering data should produce empty conflicts
    const sessions = [
      makeSession({ id: 's1' }),
      makeSession({ id: 's2' }),
    ];
    const report = engine.detectConflicts(sessions);
    expect(report.conflicts).toHaveLength(0);
    expect(report.unresolvedCount).toBe(0);
  });

  it('is deterministic', () => {
    const sessions = [
      makeSession({ id: 's1', topDownAnalysis: lc({ overallConfidence: ConfidenceLevel.LOW }), sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 75, completedAt: new Date() } }),
      makeSession({ id: 's2', topDownAnalysis: hc({ overallConfidence: ConfidenceLevel.HIGH }), sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 40, completedAt: new Date() } }),
    ];
    const report1 = engine.detectConflicts(sessions);
    const report2 = engine.detectConflicts(sessions);
    expect(report1.conflicts).toEqual(report2.conflicts);
    expect(report1.unresolvedCount).toBe(report2.unresolvedCount);
  });

  it('is read-only — does not mutate input', () => {
    const sessions: RealitySession[] = [
      makeSession({ id: 's1' }),
    ];
    const frozen = { ...sessions[0] };
    engine.detectConflicts(sessions);
    expect(sessions[0]).toEqual(frozen);
  });

  it('populates resolution suggestions for all conflicts', () => {
    const sessions = [
      makeSession({ id: 's1', topDownAnalysis: lc({ overallConfidence: ConfidenceLevel.LOW }), sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 75, completedAt: new Date() } }),
      makeSession({ id: 's2', topDownAnalysis: hc({ overallConfidence: ConfidenceLevel.HIGH }), sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 40, completedAt: new Date() } }),
    ];
    const report = engine.detectConflicts(sessions);
    for (const conflict of report.conflicts) {
      expect(conflict.resolutionSuggestion).toBeTruthy();
    }
  });
});
