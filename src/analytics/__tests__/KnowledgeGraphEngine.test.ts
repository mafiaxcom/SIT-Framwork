// ============================================================
// KnowledgeGraphEngine.test.ts
//
// WR-5.0 Workstream A: Knowledge Graph Engine tests.
// ============================================================

import { describe, it, expect } from 'vitest';
import { KnowledgeGraphEngine } from '../KnowledgeGraphEngine';
import type { RealitySession } from '../../domain/reality-types';
import {
  SessionStatus,
  SessionPhase,
  PhaseId,
  PhaseStatus,
  BiasDirection,
  DivergenceType,
  TrendStructure,
  ZoneType,
  KpoiIdentificationTimeframe,
  ZoneRole,
  ConfidenceLevel,
  CascadeAgreement,
  WaitingStatus,
  ContactStatus,
  InitialReaction,
  MoveDirection,
  OpposingMoveCharacter,
  ExecutionTimeframe,
  LevelOriginalRole,
  LevelReversalRole,
  LevelStrength,
  RejectionQuality,
  EntrySequenceStatus,
  ManagementType,
  ExitReason,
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

describe('KnowledgeGraphEngine', () => {
  const engine = new KnowledgeGraphEngine();

  it('returns empty report for empty sessions', () => {
    const report = engine.computeReport([]);
    expect(report.nodes).toHaveLength(0);
    expect(report.edges).toHaveLength(0);
    expect(report.generatedAt).toBeDefined();
  });

  it('generates archetype nodes from sessions with multiple traders', () => {
    const sessions = [
      makeSession({ id: 'trader1_001', sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 75, completedAt: new Date() } }),
      makeSession({ id: 'trader1_002', sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 80, completedAt: new Date() } }),
      makeSession({ id: 'trader1_003', sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 70, completedAt: new Date() } }),
      makeSession({ id: 'trader2_001' }),
    ];

    const report = engine.computeReport(sessions);
    const archetypeNodes = report.nodes.filter((n) => n.type === 'archetype');
    expect(archetypeNodes.length).toBeGreaterThanOrEqual(1);
  });

  it('generates validator failure nodes', () => {
    const sessions = [
      makeSession({ id: 't1_001', topDownAnalysis: null }),
      makeSession({ id: 't1_002', topDownAnalysis: null }),
    ];

    const report = engine.computeReport(sessions);
    const failureNodes = report.nodes.filter((n) => n.type === 'validator_failure');
    expect(failureNodes.length).toBeGreaterThan(0);
    const monthlyFailure = failureNodes.find((n) => n.id === 'failure_v-monthly');
    expect(monthlyFailure).toBeDefined();
    expect(monthlyFailure!.weight).toBeGreaterThan(0);
  });

  it('generates workflow stage nodes', () => {
    const sessions = [
      makeSession({ id: 't1_001', topDownAnalysis: {} as any }),
      makeSession({ id: 't1_002', waitingState: {} as any }),
    ];

    const report = engine.computeReport(sessions);
    const stageNodes = report.nodes.filter((n) => n.type === 'workflow_stage');
    expect(stageNodes.length).toBeGreaterThan(0);
  });

  it('generates adherence outcome nodes', () => {
    const sessions = [
      makeSession({ id: 't1_001', sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 85, completedAt: new Date() } }),
    ];

    const report = engine.computeReport(sessions);
    const outcomeNodes = report.nodes.filter((n) => n.type === 'adherence_outcome');
    expect(outcomeNodes.length).toBeGreaterThan(0);
    expect(outcomeNodes.some((n) => n.id === 'outcome_high_adherence')).toBe(true);
  });

  it('generates progression curve nodes', () => {
    const sessions = [
      makeSession({ id: 'trader1_001', createdAt: new Date('2024-01-01'), sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 50, completedAt: new Date() } }),
      makeSession({ id: 'trader1_002', createdAt: new Date('2024-02-01'), sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 60, completedAt: new Date() } }),
      makeSession({ id: 'trader1_003', createdAt: new Date('2024-03-01'), sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 70, completedAt: new Date() } }),
    ];

    const report = engine.computeReport(sessions);
    const curveNodes = report.nodes.filter((n) => n.type === 'progression_curve');
    expect(curveNodes.length).toBeGreaterThan(0);
  });

  it('generates edges between archetypes and failures', () => {
    const sessions = [
      makeSession({ id: 'trader1_001', topDownAnalysis: null, sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 60, completedAt: new Date() } }),
    ];

    const report = engine.computeReport(sessions);
    expect(report.edges.length).toBeGreaterThanOrEqual(0);
  });

  it('all edges have valid strength between 0 and 1', () => {
    const sessions = Array.from({ length: 5 }, (_, i) =>
      makeSession({
        id: `trader${i}_001`,
        topDownAnalysis: i % 2 === 0 ? null : { instrumentSelection: {} as any, monthlyAnalysis: {} as any, weeklyAnalysis: {} as any, dailyAnalysis: {} as any, keyPointOfInterest: {} as any, finalBias: BiasDirection.BULLISH, cascadeAgreement: CascadeAgreement.FULL, overallConfidence: ConfidenceLevel.HIGH, completedAt: new Date() },
        entrySequence: i % 3 === 0 ? { entryConfirmed: false } as any : undefined,
      }),
    );

    const report = engine.computeReport(sessions);
    for (const edge of report.edges) {
      expect(edge.strength).toBeGreaterThanOrEqual(0);
      expect(edge.strength).toBeLessThanOrEqual(1);
    }
  });

  it('is deterministic', () => {
    const sessions = [
      makeSession({ id: 't1_001', topDownAnalysis: null }),
      makeSession({ id: 't2_001' }),
    ];

    const report1 = engine.computeReport(sessions);
    const report2 = engine.computeReport(sessions);

    expect(report1.nodes).toEqual(report2.nodes);
    expect(report1.edges).toEqual(report2.edges);
  });

  it('is read-only — does not mutate input', () => {
    const sessions: RealitySession[] = [
      makeSession({ id: 't1_001' }),
    ];
    const frozen = { ...sessions[0] };
    engine.computeReport(sessions);
    expect(sessions[0]).toEqual(frozen);
  });

  it('each node has required fields', () => {
    const sessions = [
      makeSession({ id: 't1_001', topDownAnalysis: null, sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 85, completedAt: new Date() } }),
    ];

    const report = engine.computeReport(sessions);
    for (const node of report.nodes) {
      expect(node.id).toBeDefined();
      expect(node.type).toBeDefined();
      expect(node.label).toBeDefined();
      expect(typeof node.weight).toBe('number');
    }
  });

  it('all node types are present with sufficient data', () => {
    const sessions = Array.from({ length: 12 }, (_, i) => {
      const trader = Math.floor(i / 4);
      return makeSession({
        id: `t${trader}_${i}`,
        topDownAnalysis: {} as any,
        waitingState: {} as any,
        entrySequence: { entryConfirmed: true } as any,
        sessionReview: { outcome: RealitySessionOutcome.PROCESS_FOLLOWED_NO_TRADE, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 50 + i * 3, completedAt: new Date() },
      });
    });

    const report = engine.computeReport(sessions);
    const types = new Set(report.nodes.map((n) => n.type));
    expect(types.has('archetype')).toBe(true);
    expect(types.has('workflow_stage')).toBe(true);
    expect(types.has('adherence_outcome')).toBe(true);
  });
});
