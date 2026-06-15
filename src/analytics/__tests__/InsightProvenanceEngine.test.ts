import { describe, it, expect } from 'vitest';
import { InsightProvenanceEngine } from '../InsightProvenanceEngine';
import type { WorkflowInsight } from '../WorkflowInsightEngine';
import type { RealitySession } from '../../domain/reality-types';
import { SessionPhase, SessionStatus } from '../../domain/reality-types';

describe('InsightProvenanceEngine', () => {
  const engine = new InsightProvenanceEngine();

  function makeSession(overrides?: Partial<RealitySession>): RealitySession {
    return {
      id: 'session-1' as any,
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

  it('returns empty report for empty insights', () => {
    const report = engine.generateProvenance([], []);
    expect(report.totalInsights).toBe(0);
    expect(report.records).toEqual([]);
    expect(report.engineBreakdown).toEqual([]);
  });

  it('assigns source engine based on insight category', () => {
    const insights: WorkflowInsight[] = [
      { id: 'INSIGHT-ADHERENCE-1', category: 'ADHERENCE', severity: 'INFO', title: 'Overall Process Adherence', description: 'test' },
      { id: 'INSIGHT-VALIDATION-1', category: 'VALIDATION', severity: 'WARNING', title: 'Most Common Failure', description: 'test' },
      { id: 'INSIGHT-WAITING-1', category: 'WAITING', severity: 'NOTICE', title: 'KPOI Arrival Rate', description: 'test' },
      { id: 'INSIGHT-ENTRY-1', category: 'ENTRY', severity: 'INFO', title: 'Entry Rate', description: 'test' },
      { id: 'INSIGHT-OUTCOME-1', category: 'OUTCOME', severity: 'INFO', title: 'Most Common Outcome', description: 'test' },
      { id: 'INSIGHT-TREND-1', category: 'TREND', severity: 'INFO', title: 'Adherence Trend', description: 'test' },
    ];

    const report = engine.generateProvenance(insights, []);
    expect(report.totalInsights).toBe(6);
    expect(report.records.length).toBe(6);

    const adherenceProvenance = report.records.find((r) => r.insight.id === 'INSIGHT-ADHERENCE-1');
    expect(adherenceProvenance?.provenance.sourceEngine).toBe('ProcessAdherenceAnalytics');

    const validationProvenance = report.records.find((r) => r.insight.id === 'INSIGHT-VALIDATION-1');
    expect(validationProvenance?.provenance.sourceEngine).toBe('ValidationFailureAnalytics');
  });

  it('assigns rule paths based on insight title patterns', () => {
    const insights: WorkflowInsight[] = [
      { id: 'i1', category: 'ADHERENCE', severity: 'INFO', title: 'Overall Process Adherence', description: 'test' },
      { id: 'i2', category: 'ADHERENCE', severity: 'INFO', title: 'Adherence Trend', description: 'test' },
      { id: 'i3', category: 'VALIDATION', severity: 'WARNING', title: 'Validation Failure Summary', description: 'test' },
    ];

    const report = engine.generateProvenance(insights, []);
    expect(report.records.find((r) => r.insight.id === 'i1')?.provenance.rulePath).toBe('ADHERENCE::aggregate');
    expect(report.records.find((r) => r.insight.id === 'i2')?.provenance.rulePath).toBe('ADHERENCE::trend_analysis');
    expect(report.records.find((r) => r.insight.id === 'i3')?.provenance.rulePath).toBe('VALIDATION::failure_detection');
  });

  it('generates evidence inputs from sessions', () => {
    const session = makeSession({
      id: 's1' as any,
      completedAt: new Date('2025-01-02'),
      sessionReview: { outcome: 'POSITIVE' as any, processReflection: '', emotionalState: '', whatWentWell: '', whatToImprove: '', keyLesson: '', processAdherenceScore: 85, completedAt: new Date() },
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'Start' },
        { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'Invalidation: missed KPOI' },
      ],
    });

    const insights: WorkflowInsight[] = [
      { id: 'i1', category: 'ADHERENCE', severity: 'INFO', title: 'Average Adherence Score', description: 'test' },
      { id: 'i2', category: 'VALIDATION', severity: 'WARNING', title: 'Most Common Failure', description: 'test' },
    ];

    const report = engine.generateProvenance(insights, [session]);

    const adherenceInputs = report.records.find((r) => r.insight.id === 'i1')?.provenance.evidenceInputs;
    expect(adherenceInputs?.length).toBeGreaterThanOrEqual(1);
    expect(adherenceInputs?.some((i) => i.toLowerCase().includes('adherence scores'))).toBe(true);

    const validationInputs = report.records.find((r) => r.insight.id === 'i2')?.provenance.evidenceInputs;
    expect(validationInputs?.length).toBeGreaterThanOrEqual(1);
    expect(validationInputs?.some((i) => i.toLowerCase().includes('invalidation'))).toBe(true);
  });

  it('sets recordedAt timestamp on all provenance records', () => {
    const insights: WorkflowInsight[] = [
      { id: 'i1', category: 'ADHERENCE', severity: 'INFO', title: 'Test', description: 'test' },
    ];

    const report = engine.generateProvenance(insights, []);
    expect(report.records[0].provenance.recordedAt).toBeInstanceOf(Date);
  });

  it('generates engine breakdown', () => {
    const insights: WorkflowInsight[] = [
      { id: 'i1', category: 'ADHERENCE', severity: 'INFO', title: 'Test', description: 'test' },
      { id: 'i2', category: 'ADHERENCE', severity: 'INFO', title: 'Test2', description: 'test' },
      { id: 'i3', category: 'VALIDATION', severity: 'WARNING', title: 'Test3', description: 'test' },
    ];

    const report = engine.generateProvenance(insights, []);
    expect(report.engineBreakdown.length).toBe(2);

    const adherenceBreakdown = report.engineBreakdown.find((b) => b.engine === 'ProcessAdherenceAnalytics');
    expect(adherenceBreakdown?.count).toBe(2);
    expect(adherenceBreakdown?.percentage).toBe(67);
  });

  it('handles null-safe — empty sessions array does not crash', () => {
    const insights: WorkflowInsight[] = [
      { id: 'i1', category: 'OUTCOME', severity: 'INFO', title: 'Most Common Outcome', description: 'test' },
    ];

    const report = engine.generateProvenance(insights, []);
    expect(report.totalInsights).toBe(1);
    expect(report.records[0].provenance.evidenceInputs.length).toBeGreaterThanOrEqual(1);
  });

  it('is deterministic — same input produces same report', () => {
    const insights: WorkflowInsight[] = [
      { id: 'i1', category: 'ENTRY', severity: 'INFO', title: 'Entry Confirmation Rate', description: 'test' },
    ];

    const report1 = engine.generateProvenance(insights, []);
    const report2 = engine.generateProvenance(insights, []);

    expect(report1.totalInsights).toBe(report2.totalInsights);
    expect(report1.records.length).toBe(report2.records.length);
    expect(report1.records[0].provenance.sourceEngine).toBe(report2.records[0].provenance.sourceEngine);
    expect(report1.records[0].provenance.rulePath).toBe(report2.records[0].provenance.rulePath);
  });

  it('is read-only — does not mutate inputs', () => {
    const insights: WorkflowInsight[] = [
      { id: 'i1', category: 'ADHERENCE', severity: 'INFO', title: 'Test', description: 'test' },
    ];
    const sessions = [makeSession()];

    const originalInsightLen = insights.length;
    const originalSessionLen = sessions.length;

    engine.generateProvenance(insights, sessions);

    expect(insights.length).toBe(originalInsightLen);
    expect(sessions.length).toBe(originalSessionLen);
  });

  it('handles unknown category gracefully', () => {
    const insights: WorkflowInsight[] = [
      { id: 'i1', category: 'UNKNOWN' as any, severity: 'INFO' as any, title: 'Test', description: 'test' },
    ];

    const report = engine.generateProvenance(insights, []);
    expect(report.records[0].provenance.sourceEngine).toBe('UNKNOWN');
  });
});
