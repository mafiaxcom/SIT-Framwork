import { describe, it, expect } from 'vitest';
import { ArchetypeStabilityEngine } from '../ArchetypeStabilityEngine';
import type { PractitionerArchetypeHistory, ArchetypeSnapshot } from '../ArchetypeStabilityEngine';

describe('ArchetypeStabilityEngine', () => {
  const engine = new ArchetypeStabilityEngine();

  function snapshot(
    sessionId: string,
    archetypes: string[],
    overrides?: Partial<ArchetypeSnapshot>,
  ): ArchetypeSnapshot {
    return {
      sessionId,
      assignedArchetypes: archetypes as any,
      evidenceCount: 2,
      adherenceScore: 80,
      ...overrides,
    };
  }

  it('returns empty metrics for empty practitioners', () => {
    const report = engine.computeReport([]);
    expect(report.totalPractitioners).toBe(0);
    expect(report.totalSessions).toBe(0);
    expect(report.transitions.totalTransitions).toBe(0);
    expect(report.transitions.persistenceRate).toBe(0);
    expect(report.transitions.volatilityRate).toBe(0);
    expect(report.consistency.consistencyRate).toBe(0);
  });

  it('detects stable archetype persistence across sessions', () => {
    const practitioners: PractitionerArchetypeHistory[] = [
      {
        practitionerId: 'p1',
        snapshots: [
          snapshot('s1', ['DISCIPLINED_WAITER', 'HIGH_ADHERENCE_PRACTITIONER']),
          snapshot('s2', ['DISCIPLINED_WAITER', 'HIGH_ADHERENCE_PRACTITIONER']),
          snapshot('s3', ['DISCIPLINED_WAITER', 'HIGH_ADHERENCE_PRACTITIONER']),
        ],
      },
    ];

    const report = engine.computeReport(practitioners);
    expect(report.totalSessions).toBe(3);
    expect(report.transitions.totalTransitions).toBe(2);
    expect(report.transitions.stableCount).toBe(2);
    expect(report.transitions.changedCount).toBe(0);
    expect(report.transitions.persistenceRate).toBe(100);
    expect(report.transitions.volatilityRate).toBe(0);
  });

  it('detects archetype volatility when archetypes change', () => {
    const practitioners: PractitionerArchetypeHistory[] = [
      {
        practitionerId: 'p1',
        snapshots: [
          snapshot('s1', ['DISCIPLINED_WAITER']),
          snapshot('s2', ['PREMATURE_EXECUTOR']),
          snapshot('s3', ['DISCIPLINED_WAITER']),
        ],
      },
    ];

    const report = engine.computeReport(practitioners);
    expect(report.transitions.totalTransitions).toBe(2);
    expect(report.transitions.stableCount).toBe(0);
    expect(report.transitions.changedCount).toBe(2);
    expect(report.transitions.volatilityRate).toBe(100);
  });

  it('handles practitioners with a single session (no transitions)', () => {
    const practitioners: PractitionerArchetypeHistory[] = [
      {
        practitionerId: 'p1',
        snapshots: [
          snapshot('s1', ['STRONG_PLANNER']),
        ],
      },
    ];

    const report = engine.computeReport(practitioners);
    expect(report.totalSessions).toBe(1);
    expect(report.transitions.totalTransitions).toBe(0);
    expect(report.transitions.stableCount).toBe(0);
    expect(report.transitions.changedCount).toBe(0);
  });

  it('computes per-archetype persistence rates', () => {
    const practitioners: PractitionerArchetypeHistory[] = [
      {
        practitionerId: 'p1',
        snapshots: [
          snapshot('s1', ['DISCIPLINED_WAITER']),
          snapshot('s2', ['DISCIPLINED_WAITER']),
          snapshot('s3', ['PREMATURE_EXECUTOR']),
        ],
      },
    ];

    const report = engine.computeReport(practitioners);
    const dw = report.transitions.perArchetypePersistence.find(
      (a) => a.archetypeId === 'DISCIPLINED_WAITER',
    );
    const pe = report.transitions.perArchetypePersistence.find(
      (a) => a.archetypeId === 'PREMATURE_EXECUTOR',
    );
    // DISCIPLINED_WAITER appeared in 2 sessions (s1, s2), persisted to next in 1 (s1→s2)
    expect(dw?.persistenceRate).toBeGreaterThan(0);
    // PREMATURE_EXECUTOR appeared in 1 session (s3, last), no next session
    expect(pe?.persistenceRate).toBe(0);
  });

  it('computes consistency metrics', () => {
    const practitioners: PractitionerArchetypeHistory[] = [
      {
        practitionerId: 'p1',
        snapshots: [
          snapshot('s1', ['CONSISTENT_EXECUTOR'], { evidenceCount: 3 }),
          snapshot('s2', ['CONSISTENT_EXECUTOR'], { evidenceCount: 3 }),
        ],
      },
    ];

    const report = engine.computeReport(practitioners);
    expect(report.consistency.consistentClassifications).toBe(2);
    expect(report.consistency.totalClassifications).toBe(2);
    expect(report.consistency.consistencyRate).toBe(100);
    expect(report.consistency.averageEvidencePerClassification).toBe(3);
  });

  it('handles multiple practitioners independently', () => {
    const practitioners: PractitionerArchetypeHistory[] = [
      {
        practitionerId: 'p1',
        snapshots: [
          snapshot('s1', ['DISCIPLINED_WAITER']),
          snapshot('s2', ['DISCIPLINED_WAITER']),
        ],
      },
      {
        practitionerId: 'p2',
        snapshots: [
          snapshot('s3', ['DISCIPLINED_WAITER']),
          snapshot('s4', ['PREMATURE_EXECUTOR']),
        ],
      },
    ];

    const report = engine.computeReport(practitioners);
    expect(report.totalPractitioners).toBe(2);
    expect(report.totalSessions).toBe(4);
    expect(report.transitions.totalTransitions).toBe(2);
    expect(report.transitions.stableCount).toBe(1);
    expect(report.transitions.changedCount).toBe(1);
    expect(report.transitions.persistenceRate).toBe(50);
  });

  it('handles sessions with no archetypes assigned', () => {
    const practitioners: PractitionerArchetypeHistory[] = [
      {
        practitionerId: 'p1',
        snapshots: [
          snapshot('s1', []),
          snapshot('s2', []),
        ],
      },
    ];

    const report = engine.computeReport(practitioners);
    expect(report.totalSessions).toBe(2);
    expect(report.transitions.stableCount).toBe(1); // empty = empty, same
  });

  it('is deterministic — same input produces same report', () => {
    const practitioners: PractitionerArchetypeHistory[] = [
      {
        practitionerId: 'p1',
        snapshots: [
          snapshot('s1', ['DISCIPLINED_WAITER']),
          snapshot('s2', ['PREMATURE_EXECUTOR']),
        ],
      },
    ];

    const report1 = engine.computeReport(practitioners);
    const report2 = engine.computeReport(practitioners);
    expect(report1.transitions.persistenceRate).toBe(report2.transitions.persistenceRate);
    expect(report1.consistency.consistencyRate).toBe(report2.consistency.consistencyRate);
  });

  it('is read-only — does not mutate input', () => {
    const practitioners: PractitionerArchetypeHistory[] = [
      {
        practitionerId: 'p1',
        snapshots: [snapshot('s1', ['DISCIPLINED_WAITER'])],
      },
    ];
    const originalLen = practitioners[0].snapshots.length;
    engine.computeReport(practitioners);
    expect(practitioners[0].snapshots.length).toBe(originalLen);
  });
});
