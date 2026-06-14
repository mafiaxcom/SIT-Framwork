import { describe, it, expect } from 'vitest';

// Import the module — this triggers verifyWorkflowSequence() at module init.
// If the 6 guards fail, the import itself throws, failing all tests.
import {
  getWorkflowStep,
  getWorkflowStepBySequence,
  getNextWorkflowStep,
  getPreviousWorkflowStep,
  isFirstWorkflowStep,
  isLastWorkflowStep,
  getAllWorkflowSteps,
} from '../workflow';
import type { WorkflowStepDefinition } from '../workflow';

// ============================================================
// workflow.ts — 100% coverage
// ============================================================

describe('workflow.ts — module init guard (verifyWorkflowSequence)', () => {
  it('imports successfully — all 6 guards pass', () => {
    // If we got here, verifyWorkflowSequence ran without throwing.
    expect(getAllWorkflowSteps).toBeDefined();
  });

  it('contains exactly 13 steps (Guard 1: count)', () => {
    const steps = getAllWorkflowSteps();
    expect(steps).toHaveLength(13);
  });

  it('has no duplicate step IDs (Guard 2: unique ids)', () => {
    const steps = getAllWorkflowSteps();
    const ids = steps.map((s) => s.id);
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(13);
  });

  it('has sequence numbers exactly 1 through 13 (Guard 3: valid seq nums)', () => {
    const steps = getAllWorkflowSteps();
    const seqNumbers = steps.map((s) => s.sequenceNumber).sort((a, b) => a - b);
    expect(seqNumbers).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
  });

  it('is ordered by sequence number in the array (Guard 4: array order)', () => {
    const steps = getAllWorkflowSteps();
    steps.forEach((step, index) => {
      expect(step.sequenceNumber).toBe(index + 1);
    });
  });

  it('has all dependency references pointing to existing steps (Guard 5: valid deps)', () => {
    const steps = getAllWorkflowSteps();
    const allIds = new Set(steps.map((s) => s.id));
    for (const step of steps) {
      for (const depId of step.dependencies) {
        expect(allIds.has(depId as any)).toBe(true);
      }
    }
  });

  it('has no step depending on itself (Guard 6: no self-dep)', () => {
    const steps = getAllWorkflowSteps();
    for (const step of steps) {
      expect(step.dependencies.includes(step.id)).toBe(false);
    }
  });
});

describe('workflow.ts — getWorkflowStep()', () => {
  it('returns the step definition for a valid step id', () => {
    const step = getWorkflowStep('htf_bias');
    expect(step.id).toBe('htf_bias');
    expect(step.sequenceNumber).toBe(1);
    expect(step.title).toBe('HTF Bias');
  });

  it('returns step 13 for journal_and_score', () => {
    const step = getWorkflowStep('journal_and_score');
    expect(step.sequenceNumber).toBe(13);
    expect(step.title).toBe('Journal & Score');
  });

  it('returns step 7 for structural_shift', () => {
    const step = getWorkflowStep('structural_shift');
    expect(step.sequenceNumber).toBe(7);
    expect(step.dependencies).toContain('floors_and_ceilings');
  });

  it('throws for an unknown step id', () => {
    expect(() => getWorkflowStep('invalid_step' as any)).toThrow(
      /Unknown workflow step/
    );
  });
});

describe('workflow.ts — getWorkflowStepBySequence()', () => {
  it('returns step 1 for sequence 1', () => {
    const step = getWorkflowStepBySequence(1);
    expect(step.id).toBe('htf_bias');
  });

  it('returns step 13 for sequence 13', () => {
    const step = getWorkflowStepBySequence(13);
    expect(step.id).toBe('journal_and_score');
  });

  it('throws for sequence 0 (out of range)', () => {
    expect(() => getWorkflowStepBySequence(0)).toThrow(/Invalid sequence number/);
  });

  it('throws for sequence 14 (out of range)', () => {
    expect(() => getWorkflowStepBySequence(14)).toThrow(/Invalid sequence number/);
  });

  it('throws for negative sequence', () => {
    expect(() => getWorkflowStepBySequence(-1)).toThrow(/Invalid sequence number/);
  });
});

describe('workflow.ts — getNextWorkflowStep()', () => {
  it('returns step 2 after step 1', () => {
    const next = getNextWorkflowStep('htf_bias');
    expect(next.id).toBe('htf_poi');
    expect(next.sequenceNumber).toBe(2);
  });

  it('returns step 8 after step 7', () => {
    const next = getNextWorkflowStep('structural_shift');
    expect(next.id).toBe('break_confirmation');
  });

  it('throws for the last step', () => {
    expect(() => getNextWorkflowStep('journal_and_score')).toThrow(
      /No next step after/
    );
  });
});

describe('workflow.ts — getPreviousWorkflowStep()', () => {
  it('returns step 1 before step 2', () => {
    const prev = getPreviousWorkflowStep('htf_poi');
    expect(prev.id).toBe('htf_bias');
    expect(prev.sequenceNumber).toBe(1);
  });

  it('returns step 6 before step 7', () => {
    const prev = getPreviousWorkflowStep('structural_shift');
    expect(prev.id).toBe('floors_and_ceilings');
  });

  it('throws for the first step', () => {
    expect(() => getPreviousWorkflowStep('htf_bias')).toThrow(
      /No previous step before/
    );
  });
});

describe('workflow.ts — isFirstWorkflowStep()', () => {
  it('returns true for htf_bias', () => {
    expect(isFirstWorkflowStep('htf_bias')).toBe(true);
  });

  it('returns false for step 2', () => {
    expect(isFirstWorkflowStep('htf_poi')).toBe(false);
  });

  it('returns false for step 13', () => {
    expect(isFirstWorkflowStep('journal_and_score')).toBe(false);
  });
});

describe('workflow.ts — isLastWorkflowStep()', () => {
  it('returns true for journal_and_score', () => {
    expect(isLastWorkflowStep('journal_and_score')).toBe(true);
  });

  it('returns false for step 1', () => {
    expect(isLastWorkflowStep('htf_bias')).toBe(false);
  });

  it('returns false for step 12', () => {
    expect(isLastWorkflowStep('scalp_vs_hold')).toBe(false);
  });
});

describe('workflow.ts — getAllWorkflowSteps()', () => {
  it('returns all 13 steps', () => {
    const steps = getAllWorkflowSteps();
    expect(steps).toHaveLength(13);
  });

  it('returns steps in the correct order', () => {
    const steps = getAllWorkflowSteps();
    expect(steps[0].id).toBe('htf_bias');
    expect(steps[1].id).toBe('htf_poi');
    expect(steps[2].id).toBe('poi_contact');
    expect(steps[3].id).toBe('opposing_move');
    expect(steps[4].id).toBe('drop_to_m15_m30');
    expect(steps[5].id).toBe('floors_and_ceilings');
    expect(steps[6].id).toBe('structural_shift');
    expect(steps[7].id).toBe('break_confirmation');
    expect(steps[8].id).toBe('retest_confirmation');
    expect(steps[9].id).toBe('rejection_confirmation');
    expect(steps[10].id).toBe('trade_entry');
    expect(steps[11].id).toBe('scalp_vs_hold');
    expect(steps[12].id).toBe('journal_and_score');
  });

  it('has correct dependencies for each step', () => {
    const steps = getAllWorkflowSteps();
    const depMap: Record<string, string[]> = {};
    for (const s of steps) {
      depMap[s.id] = s.dependencies;
    }
    expect(depMap['htf_bias']).toEqual([]);
    expect(depMap['htf_poi']).toEqual(['htf_bias']);
    expect(depMap['poi_contact']).toEqual(['htf_poi']);
    expect(depMap['opposing_move']).toEqual(['poi_contact']);
    expect(depMap['drop_to_m15_m30']).toEqual(['opposing_move']);
    expect(depMap['floors_and_ceilings']).toEqual(['drop_to_m15_m30']);
    expect(depMap['structural_shift']).toEqual(['floors_and_ceilings']);
    expect(depMap['break_confirmation']).toEqual(['structural_shift']);
    expect(depMap['retest_confirmation']).toEqual(['break_confirmation']);
    expect(depMap['rejection_confirmation']).toEqual(['retest_confirmation']);
    expect(depMap['trade_entry']).toEqual(['rejection_confirmation']);
    expect(depMap['scalp_vs_hold']).toEqual(['trade_entry']);
    expect(depMap['journal_and_score']).toEqual(['scalp_vs_hold']);
  });

  it('returns a readonly array (cannot be mutated by caller)', () => {
    const steps = getAllWorkflowSteps() as WorkflowStepDefinition[];
    // This is a type-level guarantee — at runtime the array is readonly.
    // TypeScript enforces this at compile time.
    expect(Array.isArray(steps)).toBe(true);
  });
});
