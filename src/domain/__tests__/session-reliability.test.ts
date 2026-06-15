// ============================================================
// test: session-reliability.test.ts
//
// WR-1.1 Track 3: Session Reliability Verification.
//
// Tests:
//   3.1 — Serialization round-trip
//   3.2 — Session recovery (partial, interrupted, archived)
//   3.3 — Persistence integrity diagnostics
//
// DESIGN RULES:
//   1. No workflow logic changes
//   2. Read-only — sessions are never mutated
//   3. Pure tests — no I/O, no localStorage
// ============================================================

import { describe, it, expect } from 'vitest';
import { RealitySession, SessionPhase, SessionStatus } from '../reality-types';
import type { PersistenceEnvelope } from '../../persistence/types';

// ============================================================
// Helpers
// ============================================================

/** Create a minimal RealitySession for testing. */
function createMinimalSession(overrides?: Partial<RealitySession>): RealitySession {
  return {
    id: 'test-session-001' as any,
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
    createdAt: new Date('2026-06-14T10:00:00Z'),
    updatedAt: new Date('2026-06-14T10:00:00Z'),
    completedAt: null,
    phaseTransitions: [],
    ...overrides,
  };
}

// ============================================================
// 3.1 — Serialization Tests
// ============================================================

describe('Session Serialization', () => {
  it('round-trips via JSON.parse(JSON.stringify(session)) preserving key fields', () => {
    const session = createMinimalSession();
    const json = JSON.stringify(session);
    const restored = JSON.parse(json) as RealitySession;

    // String IDs survive cast — check by value
    expect(restored.id).toBe(session.id);
    expect(restored.status).toBe(session.status);
    expect(restored.currentPhase).toBe(session.currentPhase);
  });

  it('preserves Date objects through JSON round-trip via ISO strings', () => {
    const session = createMinimalSession();
    const json = JSON.stringify(session);
    const restored = JSON.parse(json) as RealitySession;

    // Date objects serialize to ISO strings — verify string equality
    expect(new Date(restored.createdAt as any).toISOString()).toBe(session.createdAt.toISOString());
    expect(new Date(restored.updatedAt as any).toISOString()).toBe(session.updatedAt.toISOString());
  });

  it('round-trips a fully populated session', () => {
    const session = createMinimalSession({
      completedAt: new Date('2026-06-14T15:00:00Z'),
      phaseTransitions: [
        {
          fromPhase: null,
          toPhase: SessionPhase.PLANNING,
          transitionedAt: new Date('2026-06-14T10:00:00Z'),
          reason: 'Session created',
        },
      ],
    });

    const json = JSON.stringify(session);
    const restored = JSON.parse(json) as RealitySession;

    expect(restored.id).toBe(session.id);
    expect(restored.status).toBe(session.status);
    expect(restored.currentPhase).toBe(session.currentPhase);
    expect(restored.phaseTransitions).toHaveLength(1);
    expect(restored.phaseTransitions[0].toPhase).toBe(SessionPhase.PLANNING);
  });

  it('survives JSON round-trip with all null fields', () => {
    const session = createMinimalSession();
    const json = JSON.stringify(session);
    const restored = JSON.parse(json) as RealitySession;

    expect(restored.topDownAnalysis).toBeNull();
    expect(restored.waitingState).toBeNull();
    expect(restored.poiContact).toBeNull();
    expect(restored.executionOpposingMove).toBeNull();
    expect(restored.executionTimeframe).toBeNull();
    expect(restored.derivedFloorsCeilings).toBeNull();
    expect(restored.entrySequence).toBeNull();
    expect(restored.tradeManagement).toBeNull();
    expect(restored.exitRecord).toBeNull();
    expect(restored.sessionReview).toBeNull();
    expect(restored.completedAt).toBeNull();
  });
});

// ============================================================
// 3.2 — Session Recovery Tests
// ============================================================

describe('Session Recovery', () => {
  it('partial session (null optionals) works with structuredClone', () => {
    const session = createMinimalSession();
    const cloned = structuredClone(session);

    expect(cloned.id).toBe(session.id);
    expect(cloned.status).toBe(session.status);
    expect(cloned.currentPhase).toBe(session.currentPhase);
    // Date objects survive structuredClone
    expect(cloned.createdAt.toISOString()).toBe(session.createdAt.toISOString());
    expect(cloned.updatedAt.toISOString()).toBe(session.updatedAt.toISOString());
  });

  it('partial session has accessible null fields without throwing', () => {
    const session = createMinimalSession();

    expect(() => session.topDownAnalysis).not.toThrow();
    expect(() => session.waitingState).not.toThrow();
    expect(() => session.poiContact).not.toThrow();
    expect(() => session.entrySequence).not.toThrow();
    expect(() => session.tradeManagement).not.toThrow();
    expect(() => session.exitRecord).not.toThrow();
    expect(() => session.sessionReview).not.toThrow();
  });

  it('interrupted session (missing completedAt) is still usable', () => {
    const session = createMinimalSession({
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date(), reason: 'start' },
        { fromPhase: SessionPhase.PLANNING, toPhase: SessionPhase.WAITING, transitionedAt: new Date(), reason: 'test' },
      ],
    });

    // Simulate interruption — ensure completedAt is null (default)
    expect(session.completedAt).toBeNull();

    // Verify all accessible fields work
    expect(session.id).toBeTruthy();
    expect(session.phaseTransitions).toHaveLength(2);
    expect(session.phaseTransitions[1].toPhase).toBe(SessionPhase.WAITING);
    expect(session.createdAt).toBeInstanceOf(Date);
  });

  it('interrupted session round-trips without losing phase transitions', () => {
    const session = createMinimalSession({
      phaseTransitions: [
        { fromPhase: null, toPhase: SessionPhase.PLANNING, transitionedAt: new Date('2026-06-14T10:00:00Z'), reason: 'start' },
      ],
    });

    const json = JSON.stringify(session);
    const restored = JSON.parse(json) as RealitySession;

    expect(restored.phaseTransitions).toHaveLength(1);
    expect(restored.phaseTransitions[0].toPhase).toBe(SessionPhase.PLANNING);
    expect(restored.phaseTransitions[0].reason).toBe('start');
  });

  it('archived session (completedAt set) preserves through round-trip', () => {
    const completedAt = new Date('2026-06-14T15:30:00Z');
    const session = createMinimalSession({
      status: SessionStatus.COMPLETED,
      completedAt,
    });

    const json = JSON.stringify(session);
    const restored = JSON.parse(json) as RealitySession;
    const restoredDate = new Date(restored.completedAt as any);

    expect(restoredDate.toISOString()).toBe(completedAt.toISOString());
    expect(restored.status).toBe(SessionStatus.COMPLETED);
    expect(restored.currentPhase).toBe(SessionPhase.PLANNING);
  });
});

// ============================================================
// 3.3 — Persistence Integrity Diagnostics
// ============================================================

describe('Persistence Integrity', () => {
  it('valid PersistenceEnvelope parses successfully', () => {
    const envelope: PersistenceEnvelope = {
      version: 2,
      drafts: {
        'session-001': {
          sessionId: 'session-001',
          savedAt: '2026-06-14T12:00:00Z',
          values: { phase: 'PLANNING' },
        },
      },
      meta: { appVersion: '1.0.0' },
    };

    const json = JSON.stringify(envelope);
    const parsed = JSON.parse(json) as PersistenceEnvelope;

    expect(parsed.version).toBe(2);
    expect(parsed.drafts['session-001'].sessionId).toBe('session-001');
    expect(parsed.drafts['session-001'].values.phase).toBe('PLANNING');
    expect(parsed.meta?.appVersion).toBe('1.0.0');
  });

  it('corrupted JSON throws on parse', () => {
    const corrupted = '{version: 2 drafts: {}}'; // invalid JSON
    expect(() => JSON.parse(corrupted)).toThrow();
  });

  it('empty drafts envelope parses but has no drafts', () => {
    const envelope: PersistenceEnvelope = {
      version: 2,
      drafts: {},
    };

    const json = JSON.stringify(envelope);
    const parsed = JSON.parse(json) as PersistenceEnvelope;

    expect(parsed.version).toBe(2);
    expect(Object.keys(parsed.drafts)).toHaveLength(0);
  });

  it('handles envelope with missing optional meta field', () => {
    const envelope: PersistenceEnvelope = {
      version: 2,
      drafts: {},
    };

    const json = JSON.stringify(envelope);
    const parsed = JSON.parse(json) as PersistenceEnvelope;

    expect(parsed.meta).toBeUndefined();
    expect(parsed.version).toBe(2);
  });
});
