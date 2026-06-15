import { describe, it, expect } from 'vitest';
import { EvidenceTraceEngine } from '../EvidenceTraceEngine';
import type { EvidenceRecord } from '../EvidenceWarehouse';
import type { ArchetypeEvidence } from '../SessionArchetypeEngine';
import type { RealitySession, PhaseTransition } from '../../domain/reality-types';
import { SessionPhase, SessionStatus } from '../../domain/reality-types';

describe('EvidenceTraceEngine', () => {
  const engine = new EvidenceTraceEngine();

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

  it('returns empty report for empty inputs', () => {
    const report = engine.buildReport([], [], []);
    expect(report.totalTraces).toBe(0);
    expect(report.tracesWithEvidence).toBe(0);
    expect(report.trails).toEqual([]);
    expect(report.uniqueSessionsReferenced).toBe(0);
  });

  it('traces archetype evidence back to source sessions', () => {
    const session = makeSession({
      id: 's1' as any,
      status: SessionStatus.COMPLETED,
      currentPhase: SessionPhase.REVIEW,
      completedAt: new Date('2025-01-02'),
    });
    const archetypeEvidence: ArchetypeEvidence[] = [
      { archetypeId: 'DISCIPLINED_WAITER', fact: 'Session has a waiting state', sessionId: 's1' },
    ];
    const evidenceRecords: EvidenceRecord[] = [
      { sessionId: 's1', category: 'WAITING', timestamp: new Date('2025-01-01T10:00:00'), description: 'Waiting phase entered' },
    ];

    const report = engine.buildReport([session], archetypeEvidence, evidenceRecords);
    expect(report.totalTraces).toBeGreaterThanOrEqual(1);
    expect(report.trails.length).toBeGreaterThanOrEqual(1);

    const archetypeTrail = report.trails.find(
      (t) => t.targetCategory === 'ARCHETYPE',
    );
    expect(archetypeTrail).toBeDefined();
    expect(archetypeTrail!.links.length).toBeGreaterThanOrEqual(3);
    expect(archetypeTrail!.links[0].sessionId).toBe('s1');
  });

  it('traces evidence records back to source sessions', () => {
    const session = makeSession({
      id: 's2' as any,
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date('2025-01-01T09:00:00'), reason: 'Start' },
      ],
    });
    const records: EvidenceRecord[] = [
      { sessionId: 's2', category: 'VALIDATION', timestamp: new Date('2025-01-01T10:00:00'), description: 'Validation: missed KPOI' },
    ];

    const report = engine.buildReport([session], [], records);
    expect(report.totalTraces).toBeGreaterThanOrEqual(1);

    const evidenceTrail = report.trails.find(
      (t) => t.targetCategory === 'EVIDENCE',
    );
    expect(evidenceTrail).toBeDefined();
    expect(evidenceTrail!.links.length).toBeGreaterThanOrEqual(1);
  });

  it('handles null-safe — missing session does not crash', () => {
    const archetypeEvidence: ArchetypeEvidence[] = [
      { archetypeId: 'STRONG_PLANNER', fact: 'All components present', sessionId: 'nonexistent' },
    ];

    const report = engine.buildReport([], archetypeEvidence, []);
    expect(report.totalTraces).toBeGreaterThanOrEqual(1);
    // Trail still created even when source session is absent
    const trail = report.trails.find(
      (t) => t.targetId.includes('STRONG_PLANNER'),
    );
    expect(trail).toBeDefined();
    expect(trail!.links.length).toBeGreaterThanOrEqual(1);
  });

  it('deduplicates trails by targetId', () => {
    const session = makeSession({ id: 's1' as any });
    const evidence: ArchetypeEvidence[] = [
      { archetypeId: 'DISCIPLINED_WAITER', fact: 'Same fact', sessionId: 's1' },
      { archetypeId: 'DISCIPLINED_WAITER', fact: 'Same fact', sessionId: 's1' },
    ];

    const report = engine.buildReport([session], evidence, []);
    const archetypeTrails = report.trails.filter(
      (t) => t.targetCategory === 'ARCHETYPE',
    );
    // Duplicate evidence items produce the same targetId → deduplicated
    expect(archetypeTrails.length).toBeGreaterThanOrEqual(1);
    // Should not have more than 1 trail for the same fact
    const targetIds = archetypeTrails.map((t) => t.targetId);
    expect(new Set(targetIds).size).toBe(targetIds.length);
  });

  it('reports unique sessions referenced across all trails', () => {
    const session1 = makeSession({ id: 's1' as any });
    const session2 = makeSession({ id: 's2' as any });
    const evidence1: ArchetypeEvidence[] = [
      { archetypeId: 'DISCIPLINED_WAITER', fact: 'Evidence 1', sessionId: 's1' },
    ];
    const evidence2: ArchetypeEvidence[] = [
      { archetypeId: 'PREMATURE_EXECUTOR', fact: 'Evidence 2', sessionId: 's2' },
    ];

    const report = engine.buildReport(
      [session1, session2],
      [...evidence1, ...evidence2],
      [],
    );
    expect(report.uniqueSessionsReferenced).toBe(2);
  });

  it('is deterministic — same input produces same report', () => {
    const session = makeSession({ id: 's1' as any });
    const evidence: ArchetypeEvidence[] = [
      { archetypeId: 'CONSISTENT_EXECUTOR', fact: 'Has entry sequence', sessionId: 's1' },
    ];
    const records: EvidenceRecord[] = [
      { sessionId: 's1', category: 'ENTRY', timestamp: new Date('2025-01-01'), description: 'Entry sequence created' },
    ];

    const report1 = engine.buildReport([session], evidence, records);
    const report2 = engine.buildReport([session], evidence, records);

    expect(report1.totalTraces).toBe(report2.totalTraces);
    expect(report1.tracesWithEvidence).toBe(report2.tracesWithEvidence);
    expect(report1.trails.length).toBe(report2.trails.length);
    expect(report1.uniqueSessionsReferenced).toBe(report2.uniqueSessionsReferenced);
  });

  it('is read-only — does not mutate inputs', () => {
    const session = makeSession({ id: 's1' as any });
    const evidence: ArchetypeEvidence[] = [
      { archetypeId: 'DISCIPLINED_WAITER', fact: 'Some fact', sessionId: 's1' },
    ];
    const records: EvidenceRecord[] = [
      { sessionId: 's1', category: 'MANAGEMENT', timestamp: new Date(), description: 'Management decision' },
    ];

    const originalSessionId = session.id;
    const originalEvidenceLen = evidence.length;
    const originalRecordsLen = records.length;

    engine.buildReport([session], evidence, records);

    expect(session.id).toBe(originalSessionId);
    expect(evidence.length).toBe(originalEvidenceLen);
    expect(records.length).toBe(originalRecordsLen);
  });

  it('reports tracesWithEvidence correctly', () => {
    const session = makeSession({ id: 's1' as any });
    const evidence: ArchetypeEvidence[] = [
      { archetypeId: 'WEAK_MANAGER', fact: 'Reached management without decision', sessionId: 's1' },
    ];
    const records: EvidenceRecord[] = [
      { sessionId: 's1', category: 'MANAGEMENT', timestamp: new Date(), description: 'No management decision' },
    ];

    const report = engine.buildReport([session], evidence, records);
    expect(report.tracesWithEvidence).toBeGreaterThan(0);
  });
});
