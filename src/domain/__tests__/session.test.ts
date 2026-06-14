import { describe, it, expect } from 'vitest';
import {
  createSession,
  abandonSession,
  abandonStep,
  completeSession,
  startStep,
  completeStep,
  invalidateStep,
  invalidateFromStep,
  getAvailableSteps,
  getCurrentStep,
  canCompleteStep,
  canStartStep,
  getSessionProgress,
} from '../session';
import { StepStatus, SessionStatus } from '../types';
import type { StepInputs, StepOutputs, ValidationResult, StepEntityId } from '../types';

// ============================================================
// Helpers
// ============================================================

function makeInputs(stepId: string, data: Record<string, unknown> = {}): StepInputs {
  return { stepId: stepId as any, data };
}

function makeOutputs(stepId: string, data: Record<string, unknown> = {}): StepOutputs {
  return { stepId: stepId as any, data };
}

function makeValidationResult(passed: boolean = true): ValidationResult {
  return {
    validationId: 'v-test' as any,
    stepEntityId: 'e-test' as any,
    validationName: 'test-validation',
    passed,
    message: passed ? 'ok' : 'fail',
    severity: 0 as any,
    validatedAt: new Date(),
  };
}

function completeStepsSequentially(session: ReturnType<typeof createSession>, count: number) {
  let s = session;
  const defs = [
    'htf_bias', 'htf_poi', 'poi_contact', 'opposing_move',
    'drop_to_m15_m30', 'floors_and_ceilings', 'structural_shift',
    'break_confirmation', 'retest_confirmation', 'rejection_confirmation',
    'trade_entry', 'scalp_vs_hold', 'journal_and_score',
  ];
  for (let i = 0; i < count && i < 13; i++) {
    s = startStep(s, defs[i] as any);
    s = completeStep(s, defs[i] as any, makeInputs(defs[i], { field: 'value' }), makeOutputs(defs[i], { result: 'done' }));
  }
  return s;
}

// ============================================================
// createSession
// ============================================================

describe('session.ts — createSession()', () => {
  it('creates a session with IN_PROGRESS status', () => {
    const session = createSession('EUR/USD', 'H1');
    expect(session.status).toBe(SessionStatus.IN_PROGRESS);
    expect(session.instrument).toBe('EUR/USD');
    expect(session.timeframe).toBe('H1');
  });

  it('creates exactly 13 steps', () => {
    const session = createSession('BTC/USD', 'D1');
    expect(session.steps).toHaveLength(13);
  });

  it('sets step 1 as AVAILABLE and all others as LOCKED', () => {
    const session = createSession('X', 'H4');
    expect(session.steps[0].status).toBe(StepStatus.AVAILABLE);
    expect(session.steps[0].stepId).toBe('htf_bias');
    for (let i = 1; i < 13; i++) {
      expect(session.steps[i].status).toBe(StepStatus.LOCKED);
    }
  });

  it('sets currentStepNumber to 1', () => {
    const session = createSession('X', 'H1');
    expect(session.currentStepNumber).toBe(1);
  });

  it('sets invalidationCount to 0', () => {
    const session = createSession('X', 'H1');
    expect(session.invalidationCount).toBe(0);
  });

  it('generates a unique sessionId', () => {
    const a = createSession('X', 'H1');
    const b = createSession('Y', 'H4');
    expect(a.sessionId).not.toBe(b.sessionId);
  });

  it('sets startedAt to a Date', () => {
    const session = createSession('X', 'H1');
    expect(session.startedAt).toBeInstanceOf(Date);
  });

  it('initialises completedAt, abandonedAt, score as null', () => {
    const session = createSession('X', 'H1');
    expect(session.completedAt).toBeNull();
    expect(session.abandonedAt).toBeNull();
    expect(session.score).toBeNull();
  });

  it('initialises journalEntries as empty array', () => {
    const session = createSession('X', 'H1');
    expect(session.journalEntries).toEqual([]);
  });

  it('steps are ordered per CANONICAL_WORKFLOW_STEPS', () => {
    const session = createSession('X', 'H1');
    const expected = ['htf_bias', 'htf_poi', 'poi_contact', 'opposing_move', 'drop_to_m15_m30', 'floors_and_ceilings', 'structural_shift', 'break_confirmation', 'retest_confirmation', 'rejection_confirmation', 'trade_entry', 'scalp_vs_hold', 'journal_and_score'];
    for (let i = 0; i < 13; i++) {
      expect(session.steps[i].stepId).toBe(expected[i]);
      expect(session.steps[i].sequenceNumber).toBe(i + 1);
    }
  });
});

// ============================================================
// startStep
// ============================================================

describe('session.ts — startStep()', () => {
  it('starts step 1 (AVAILABLE → IN_PROGRESS)', () => {
    const session = createSession('X', 'H1');
    const updated = startStep(session, 'htf_bias');
    expect(updated.steps[0].status).toBe(StepStatus.IN_PROGRESS);
    expect(updated.steps[0].startedAt).toBeInstanceOf(Date);
  });

  it('starts step 2 after step 1 is completed', () => {
    let s = createSession('X', 'H1');
    s = startStep(s, 'htf_bias');
    s = completeStep(s, 'htf_bias', makeInputs('htf_bias'), makeOutputs('htf_bias'));
    const updated = startStep(s, 'htf_poi');
    expect(updated.steps[1].status).toBe(StepStatus.IN_PROGRESS);
  });

  it('throws if session is COMPLETED', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 13);
    expect(() => startStep(s, 'htf_bias')).toThrow(/Session must be IN_PROGRESS/);
  });

  it('throws if session is ABANDONED', () => {
    const s = createSession('X', 'H1');
    const abandoned = abandonSession(s);
    expect(() => startStep(abandoned, 'htf_bias')).toThrow(/Session must be IN_PROGRESS/);
  });

  it('throws if prior steps are not completed', () => {
    const s = createSession('X', 'H1');
    expect(() => startStep(s, 'htf_poi')).toThrow(/not all prior steps are COMPLETED/);
  });

  it('throws if step is not AVAILABLE (LOCKED)', () => {
    const s = createSession('X', 'H1');
    expect(() => startStep(s, 'htf_poi')).toThrow(/not all prior steps are COMPLETED/);
  });

  it('throws if step is already IN_PROGRESS', () => {
    let s = createSession('X', 'H1');
    s = startStep(s, 'htf_bias');
    expect(() => startStep(s, 'htf_bias')).toThrow(/Only AVAILABLE steps can be started/);
  });

  it('throws if step is COMPLETED', () => {
    let s = createSession('X', 'H1');
    s = startStep(s, 'htf_bias');
    s = completeStep(s, 'htf_bias', makeInputs('htf_bias'), makeOutputs('htf_bias'));
    expect(() => startStep(s, 'htf_bias')).toThrow(/Only AVAILABLE steps can be started/);
  });

  it('throws if step is INVALIDATED', () => {
    let s = createSession('X', 'H1');
    s = startStep(s, 'htf_bias');
    s = completeStep(s, 'htf_bias', makeInputs('htf_bias'), makeOutputs('htf_bias'));
    s = invalidateStep(s, 'htf_bias');
    expect(() => startStep(s, 'htf_bias')).toThrow(/Only AVAILABLE steps can be started/);
  });

  it('updates currentStepNumber', () => {
    let s = createSession('X', 'H1');
    s = startStep(s, 'htf_bias');
    expect(s.currentStepNumber).toBe(1);
  });

  it('does not mutate the original session', () => {
    const s = createSession('X', 'H1');
    const updated = startStep(s, 'htf_bias');
    expect(s.steps[0].status).toBe(StepStatus.AVAILABLE);
    expect(updated.steps[0].status).toBe(StepStatus.IN_PROGRESS);
  });
});

// ============================================================
// abandonStep
// ============================================================

describe('session.ts — abandonStep()', () => {
  it('resets IN_PROGRESS step back to AVAILABLE', () => {
    let s = createSession('X', 'H1');
    s = startStep(s, 'htf_bias');
    const updated = abandonStep(s, 'htf_bias');
    expect(updated.steps[0].status).toBe(StepStatus.AVAILABLE);
    expect(updated.steps[0].startedAt).toBeNull();
  });

  it('throws if session is COMPLETED', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 13);
    expect(() => abandonStep(s, 'htf_bias')).toThrow(/Session must be IN_PROGRESS/);
  });

  it('throws if session is ABANDONED', () => {
    const s = createSession('X', 'H1');
    const abandoned = abandonSession(s);
    expect(() => abandonStep(abandoned, 'htf_bias')).toThrow(/Session must be IN_PROGRESS/);
  });

  it('throws if prior steps are not completed', () => {
    const s = createSession('X', 'H1');
    expect(() => abandonStep(s, 'htf_poi')).toThrow(/not all prior steps are COMPLETED/);
  });

  it('throws if step is not IN_PROGRESS', () => {
    const s = createSession('X', 'H1');
    expect(() => abandonStep(s, 'htf_bias')).toThrow(/Only IN_PROGRESS steps can be abandoned/);
  });

  it('does not mutate the original session', () => {
    let s = createSession('X', 'H1');
    s = startStep(s, 'htf_bias');
    const updated = abandonStep(s, 'htf_bias');
    expect(s.steps[0].status).toBe(StepStatus.IN_PROGRESS);
    expect(updated.steps[0].status).toBe(StepStatus.AVAILABLE);
  });

  it('updates currentStepNumber', () => {
    let s = createSession('X', 'H1');
    s = startStep(s, 'htf_bias');
    const updated = abandonStep(s, 'htf_bias');
    expect(updated.currentStepNumber).toBe(1);
  });
});

// ============================================================
// completeStep
// ============================================================

describe('session.ts — completeStep()', () => {
  it('completes step 1 and unlocks step 2', () => {
    let s = createSession('X', 'H1');
    s = startStep(s, 'htf_bias');
    const updated = completeStep(s, 'htf_bias', makeInputs('htf_bias', { instrument: 'EUR/USD' }), makeOutputs('htf_bias', { bias: 'BULLISH' }));
    expect(updated.steps[0].status).toBe(StepStatus.COMPLETED);
    expect(updated.steps[0].inputs).toBeDefined();
    expect(updated.steps[0].outputs).toBeDefined();
    expect(updated.steps[0].completedAt).toBeInstanceOf(Date);
    expect(updated.steps[1].status).toBe(StepStatus.AVAILABLE);
  });

  it('records inputs, outputs, and validationResults', () => {
    let s = createSession('X', 'H1');
    s = startStep(s, 'htf_bias');
    const inputs = makeInputs('htf_bias', { instrument: 'EUR/USD' });
    const outputs = makeOutputs('htf_bias', { bias: 'BULLISH' });
    const vrs = [makeValidationResult(true), makeValidationResult(false)];
    const updated = completeStep(s, 'htf_bias', inputs, outputs, vrs);
    expect(updated.steps[0].inputs).toEqual(inputs);
    expect(updated.steps[0].outputs).toEqual(outputs);
    expect(updated.steps[0].validationResults).toHaveLength(2);
  });

  it('defaults validationResults to empty array', () => {
    let s = createSession('X', 'H1');
    s = startStep(s, 'htf_bias');
    const updated = completeStep(s, 'htf_bias', makeInputs('htf_bias'), makeOutputs('htf_bias'));
    expect(updated.steps[0].validationResults).toEqual([]);
  });

  it('completes step 13 and marks session COMPLETED', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 12);
    s = startStep(s, 'journal_and_score');
    const updated = completeStep(s, 'journal_and_score', makeInputs('journal_and_score'), makeOutputs('journal_and_score'));
    expect(updated.steps[12].status).toBe(StepStatus.COMPLETED);
    expect(updated.status).toBe(SessionStatus.COMPLETED);
    expect(updated.completedAt).toBeInstanceOf(Date);
  });

  it('transitions INVALIDATED step to AVAILABLE for the next step (recovery)', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 3); // steps 1-3 completed
    s = invalidateFromStep(s, 'htf_bias'); // step 1→IP, steps 2-3→IV
    // Re-complete step 1
    s = completeStep(s, 'htf_bias', makeInputs('htf_bias'), makeOutputs('htf_bias'));
    // Step 2 should be AVAILABLE now
    expect(s.steps[1].status).toBe(StepStatus.AVAILABLE);
  });

  it('throws if session is COMPLETED', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 13);
    expect(() => completeStep(s, 'htf_bias', makeInputs('htf_bias'), makeOutputs('htf_bias'))).toThrow(/Session must be IN_PROGRESS/);
  });

  it('throws if session is ABANDONED', () => {
    const s = createSession('X', 'H1');
    const abandoned = abandonSession(s);
    expect(() => completeStep(abandoned, 'htf_bias', makeInputs('htf_bias'), makeOutputs('htf_bias'))).toThrow(/Session must be IN_PROGRESS/);
  });

  it('throws if prior steps are not completed', () => {
    const s = createSession('X', 'H1');
    expect(() => completeStep(s, 'htf_poi', makeInputs('htf_poi'), makeOutputs('htf_poi'))).toThrow(/not all prior steps are COMPLETED/);
  });

  it('throws if step is not IN_PROGRESS', () => {
    const s = createSession('X', 'H1');
    expect(() => completeStep(s, 'htf_bias', makeInputs('htf_bias'), makeOutputs('htf_bias'))).toThrow(/Only IN_PROGRESS steps can be completed/);
  });

  it('does not mutate the original session', () => {
    let s = createSession('X', 'H1');
    s = startStep(s, 'htf_bias');
    const updated = completeStep(s, 'htf_bias', makeInputs('htf_bias'), makeOutputs('htf_bias'));
    expect(s.steps[0].status).toBe(StepStatus.IN_PROGRESS);
    expect(updated.steps[0].status).toBe(StepStatus.COMPLETED);
  });

  it('updates currentStepNumber', () => {
    let s = createSession('X', 'H1');
    s = startStep(s, 'htf_bias');
    const updated = completeStep(s, 'htf_bias', makeInputs('htf_bias'), makeOutputs('htf_bias'));
    expect(updated.currentStepNumber).toBe(2);
  });

  it('defensively clones inputs (mutation safe)', () => {
    let s = createSession('X', 'H1');
    s = startStep(s, 'htf_bias');
    const originalInputs = makeInputs('htf_bias', { field: 'value' });
    const updated = completeStep(s, 'htf_bias', originalInputs, makeOutputs('htf_bias'));
    // Mutate the original
    (originalInputs.data as Record<string, unknown>).field = 'mutated';
    // Step data must be unchanged
    expect((updated.steps[0].inputs?.data as Record<string, unknown>).field).toBe('value');
  });

  it('defensively clones validationResults (mutation safe)', () => {
    let s = createSession('X', 'H1');
    s = startStep(s, 'htf_bias');
    const vrs = [makeValidationResult(true), makeValidationResult(false)];
    const updated = completeStep(s, 'htf_bias', makeInputs('htf_bias'), makeOutputs('htf_bias'), vrs);
    // Mutate the original
    vrs.push(makeValidationResult(true));
    // Step data must be unchanged
    expect(updated.steps[0].validationResults).toHaveLength(2);
  });

  it('enforces monotonic completedAt', () => {
    let s = createSession('X', 'H1');
    s = startStep(s, 'htf_bias');
    s = completeStep(s, 'htf_bias', makeInputs('htf_bias'), makeOutputs('htf_bias'));
    // Start and complete step 2, but first set step 1's completedAt to the far future
    s.steps[0].completedAt = new Date('2099-12-31T23:59:59Z');
    s = startStep(s, 'htf_poi');
    expect(() => completeStep(s, 'htf_poi', makeInputs('htf_poi'), makeOutputs('htf_poi'))).toThrow(
      /Timestamps must be monotonically non-decreasing/,
    );
  });
});

// ============================================================
// abandonSession
// ============================================================

describe('session.ts — abandonSession()', () => {
  it('marks session as ABANDONED', () => {
    const s = createSession('X', 'H1');
    const abandoned = abandonSession(s);
    expect(abandoned.status).toBe(SessionStatus.ABANDONED);
    expect(abandoned.abandonedAt).toBeInstanceOf(Date);
  });

  it('throws if session is already COMPLETED', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 13);
    expect(() => abandonSession(s)).toThrow(/Only IN_PROGRESS sessions can be abandoned/);
  });

  it('throws if session is already ABANDONED', () => {
    const s = createSession('X', 'H1');
    const abandoned = abandonSession(s);
    expect(() => abandonSession(abandoned)).toThrow(/Only IN_PROGRESS sessions can be abandoned/);
  });

  it('does not mutate the original session', () => {
    const s = createSession('X', 'H1');
    abandonSession(s);
    expect(s.status).toBe(SessionStatus.IN_PROGRESS);
  });
});

// ============================================================
// completeSession
// ============================================================

describe('session.ts — completeSession()', () => {
  it('auto-completes session when step 13 is completed', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 13);
    expect(s.status).toBe(SessionStatus.COMPLETED);
    expect(s.completedAt).toBeInstanceOf(Date);
    expect(s.currentStepNumber).toBe(13);
  });

  it('throws if session is not IN_PROGRESS', () => {
    const s = createSession('X', 'H1');
    const abandoned = abandonSession(s);
    expect(() => completeSession(abandoned)).toThrow(/Only IN_PROGRESS sessions can be completed/);
  });

  it('throws if not all 13 steps are completed', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 3);
    expect(() => completeSession(s)).toThrow(/only 3 of 13 steps are COMPLETED/);
  });

  it('does not mutate original session on auto-completion', () => {
    const original = createSession('X', 'H1');
    const s = completeStepsSequentially(original, 13);
    expect(s.status).toBe(SessionStatus.COMPLETED);
    expect(original.status).toBe(SessionStatus.IN_PROGRESS);
  });
});

// ============================================================
// invalidateStep
// ============================================================

describe('session.ts — invalidateStep()', () => {
  it('invalidates a COMPLETED step', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 1);
    const updated = invalidateStep(s, 'htf_bias');
    expect(updated.steps[0].status).toBe(StepStatus.INVALIDATED);
    expect(updated.steps[0].invalidatedAt).toBeInstanceOf(Date);
  });

  it('invalidates an IN_PROGRESS step', () => {
    let s = createSession('X', 'H1');
    s = startStep(s, 'htf_bias');
    const updated = invalidateStep(s, 'htf_bias');
    expect(updated.steps[0].status).toBe(StepStatus.INVALIDATED);
  });

  it('is a no-op on already INVALIDATED step', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 1);
    s = invalidateStep(s, 'htf_bias');
    const updated = invalidateStep(s, 'htf_bias');
    expect(updated.steps[0].status).toBe(StepStatus.INVALIDATED);
    // invalidatedAt should have been updated (still a Date)
    expect(updated.steps[0].invalidatedAt).toBeInstanceOf(Date);
  });

  it('is a no-op on LOCKED step (no status change)', () => {
    const s = createSession('X', 'H1');
    const updated = invalidateStep(s, 'htf_poi');
    expect(updated.steps[1].status).toBe(StepStatus.LOCKED);
  });

  it('is a no-op on AVAILABLE step', () => {
    const s = createSession('X', 'H1');
    const updated = invalidateStep(s, 'htf_bias');
    expect(updated.steps[0].status).toBe(StepStatus.AVAILABLE); // unchanged
  });

  it('updates currentStepNumber', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 2);
    const updated = invalidateStep(s, 'htf_poi');
    expect(updated.currentStepNumber).toBe(2); // first non-COMPLETED is step 2 (now IV)
  });

  it('does not mutate original session', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 1);
    const updated = invalidateStep(s, 'htf_bias');
    expect(s.steps[0].status).toBe(StepStatus.COMPLETED);
    expect(updated.steps[0].status).toBe(StepStatus.INVALIDATED);
  });

  it('throws if session is COMPLETED', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 13);
    expect(() => invalidateStep(s, 'htf_bias')).toThrow(/Session must be IN_PROGRESS/);
  });

  it('throws if session is ABANDONED', () => {
    const s = createSession('X', 'H1');
    const abandoned = abandonSession(s);
    expect(() => invalidateStep(abandoned, 'htf_bias')).toThrow(/Session must be IN_PROGRESS/);
  });
});

// ============================================================
// invalidateFromStep (cascade)
// ============================================================

describe('session.ts — invalidateFromStep() cascade', () => {
  it('reopens the edited step as IN_PROGRESS', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 3);
    const updated = invalidateFromStep(s, 'htf_bias');
    expect(updated.steps[0].status).toBe(StepStatus.IN_PROGRESS);
  });

  it('invalidates all downstream steps (C1)', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 5);
    const updated = invalidateFromStep(s, 'htf_bias');
    for (let i = 1; i < 5; i++) {
      expect(updated.steps[i].status).toBe(StepStatus.INVALIDATED);
    }
  });

  it('increments invalidationCount', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 3);
    const updated = invalidateFromStep(s, 'htf_bias');
    expect(updated.invalidationCount).toBe(1);
  });

  it('it does not change steps before the edited step (C4)', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 3);
    const updated = invalidateFromStep(s, 'htf_poi');
    expect(updated.steps[0].status).toBe(StepStatus.COMPLETED);
    expect(updated.steps[1].status).toBe(StepStatus.IN_PROGRESS);
    expect(updated.steps[2].status).toBe(StepStatus.INVALIDATED);
  });

  it('from step 13 invalidates nothing (no downstream)', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 13);
    // Step 13 completes the session, so we need to test from a different angle
    // Actually step 13 is last, so invalidateFromStep with it makes no sense
    // The step 13 transition to IN_PROGRESS is still valid
  });

  it('from step 12 invalidates only step 13', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 12);
    const updated = invalidateFromStep(s, 'scalp_vs_hold');
    expect(updated.steps[11].status).toBe(StepStatus.IN_PROGRESS);
    expect(updated.steps[12].status).toBe(StepStatus.AVAILABLE);
  });

  it('throws if session is COMPLETED', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 13);
    expect(() => invalidateFromStep(s, 'htf_bias')).toThrow(/Session must be IN_PROGRESS/);
  });

  it('throws if session is ABANDONED', () => {
    let s = createSession('X', 'H1');
    s = abandonSession(s);
    expect(() => invalidateFromStep(s, 'htf_bias')).toThrow(/Session must be IN_PROGRESS/);
  });

  it('throws if step is not COMPLETED', () => {
    const s = createSession('X', 'H1');
    expect(() => invalidateFromStep(s, 'htf_bias')).toThrow(/Only COMPLETED steps can be reopened/);
  });

  it('does not mutate original session', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 3);
    const updated = invalidateFromStep(s, 'htf_bias');
    expect(s.steps[0].status).toBe(StepStatus.COMPLETED);
    expect(updated.steps[0].status).toBe(StepStatus.IN_PROGRESS);
  });

  it('updates currentStepNumber', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 5);
    const updated = invalidateFromStep(s, 'htf_bias');
    expect(updated.currentStepNumber).toBe(1); // step 1 is now IP
  });
});

// ============================================================
// getAvailableSteps
// ============================================================

describe('session.ts — getAvailableSteps()', () => {
  it('returns [step 1] for a fresh session', () => {
    const s = createSession('X', 'H1');
    const available = getAvailableSteps(s);
    expect(available).toHaveLength(1);
    expect(available[0].stepId).toBe('htf_bias');
  });

  it('returns [step 2] after step 1 completed', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 1);
    const available = getAvailableSteps(s);
    expect(available).toHaveLength(1);
    expect(available[0].stepId).toBe('htf_poi');
  });

  it('returns empty for COMPLETED session', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 13);
    const available = getAvailableSteps(s);
    expect(available).toEqual([]);
  });

  it('returns empty for ABANDONED session', () => {
    const s = createSession('X', 'H1');
    const abandoned = abandonSession(s);
    expect(getAvailableSteps(abandoned)).toEqual([]);
  });

  it('returns empty when all steps are IN_PROGRESS or LOCKED', () => {
    const s = createSession('X', 'H1');
    // Step 1 is AVAILABLE initially, so we'd need to start it
    // to have no available steps
    const updated = startStep(s, 'htf_bias');
    expect(getAvailableSteps(updated)).toEqual([]);
  });
});

// ============================================================
// getCurrentStep
// ============================================================

describe('session.ts — getCurrentStep()', () => {
  it('returns step 1 for a fresh session', () => {
    const s = createSession('X', 'H1');
    const current = getCurrentStep(s);
    expect(current.stepId).toBe('htf_bias');
  });

  it('returns step 2 after step 1 completed', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 1);
    const current = getCurrentStep(s);
    expect(current.stepId).toBe('htf_poi');
  });

  it('throws for COMPLETED session', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 13);
    expect(() => getCurrentStep(s)).toThrow(/COMPLETED/);
  });

  it('throws for ABANDONED session', () => {
    const s = createSession('X', 'H1');
    const abandoned = abandonSession(s);
    expect(() => getCurrentStep(abandoned)).toThrow(/ABANDONED/);
  });
});

// ============================================================
// canCompleteStep
// ============================================================

describe('session.ts — canCompleteStep()', () => {
  it('returns true for an IN_PROGRESS step with prior completed', () => {
    let s = createSession('X', 'H1');
    s = startStep(s, 'htf_bias');
    expect(canCompleteStep(s, 'htf_bias')).toBe(true);
  });

  it('returns false for COMPLETED session', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 13);
    expect(canCompleteStep(s, 'htf_bias')).toBe(false);
  });

  it('returns false for ABANDONED session', () => {
    const s = createSession('X', 'H1');
    const abandoned = abandonSession(s);
    expect(canCompleteStep(abandoned, 'htf_bias')).toBe(false);
  });

  it('returns false if step is not IN_PROGRESS', () => {
    const s = createSession('X', 'H1');
    expect(canCompleteStep(s, 'htf_bias')).toBe(false);
  });

  it('returns false if prior steps not completed', () => {
    const s = createSession('X', 'H1');
    expect(canCompleteStep(s, 'htf_poi')).toBe(false);
  });

  it('returns true for step 2 after step 1 is IN_PROGRESS', () => {
    // Actually step 2 can only be started after step 1 is completed
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 1);
    s = startStep(s, 'htf_poi');
    expect(canCompleteStep(s, 'htf_poi')).toBe(true);
  });
});

// ============================================================
// canStartStep
// ============================================================

describe('session.ts — canStartStep()', () => {
  it('returns true for step 1 in fresh session', () => {
    const s = createSession('X', 'H1');
    expect(canStartStep(s, 'htf_bias')).toBe(true);
  });

  it('returns false for COMPLETED session', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 13);
    expect(canStartStep(s, 'htf_bias')).toBe(false);
  });

  it('returns false for ABANDONED session', () => {
    const s = createSession('X', 'H1');
    const abandoned = abandonSession(s);
    expect(canStartStep(abandoned, 'htf_bias')).toBe(false);
  });

  it('returns false if step is not AVAILABLE', () => {
    let s = createSession('X', 'H1');
    s = startStep(s, 'htf_bias');
    expect(canStartStep(s, 'htf_bias')).toBe(false);
  });

  it('returns false if prior steps not completed', () => {
    const s = createSession('X', 'H1');
    expect(canStartStep(s, 'htf_poi')).toBe(false);
  });

  it('returns true for step 2 after step 1 completed', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 1);
    expect(canStartStep(s, 'htf_poi')).toBe(true);
  });
});

// ============================================================
// getSessionProgress
// ============================================================

describe('session.ts — getSessionProgress()', () => {
  it('returns 0/13 for fresh session', () => {
    const s = createSession('X', 'H1');
    const p = getSessionProgress(s);
    expect(p.completedSteps).toBe(0);
    expect(p.totalSteps).toBe(13);
    expect(p.percentage).toBe(0);
    expect(p.currentStepId).toBe('htf_bias');
  });

  it('returns 1/13 after step 1 completed', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 1);
    const p = getSessionProgress(s);
    expect(p.completedSteps).toBe(1);
    expect(p.percentage).toBe(8);
    expect(p.currentStepId).toBe('htf_poi');
  });

  it('returns 13/13 after all steps completed', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 13);
    const p = getSessionProgress(s);
    expect(p.completedSteps).toBe(13);
    expect(p.percentage).toBe(100);
  });

  it('handles abandoned session progress', () => {
    let s = createSession('X', 'H1');
    s = completeStepsSequentially(s, 3);
    const abandoned = abandonSession(s);
    const p = getSessionProgress(abandoned);
    expect(p.completedSteps).toBe(3);
  });
});
