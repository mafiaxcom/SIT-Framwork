// ============================================================
// test: reality-integrity.test.ts
//
// WR-1.1 Track 2.1: Workflow Integrity Check tests.
//
// Verifies that verifyWorkflowIntegrity() correctly reports
// whether the certified baseline is intact.
// ============================================================

import { describe, it, expect } from 'vitest';
import { verifyWorkflowIntegrity } from '../reality-integrity';
import { RULE_REGISTRY } from '../reality-validation-rules';
import {
  LEGAL_SESSION_TRANSITIONS,
  LEGAL_PHASE_TRANSITIONS,
  LEGAL_COMPONENT_TRANSITIONS,
  LEGAL_WAITING_TRANSITIONS,
  LEGAL_ENTRY_TRANSITIONS,
  LEGAL_PHASE_TO_PHASE_TRANSITIONS,
  PHASE_COMPONENT_ORDER,
} from '../reality-state-machine';
import { RealityComponentId } from '../reality-types';

describe('verifyWorkflowIntegrity', () => {
  it('returns healthy: true against certified baseline', () => {
    const report = verifyWorkflowIntegrity();
    expect(report.healthy).toBe(true);
  });

  it('reports correct validator count', () => {
    const report = verifyWorkflowIntegrity();
    expect(report.details.validatorCount).toBe(31);
    expect(report.details.expectedValidatorCount).toBe(31);
  });

  it('reports correct transition count', () => {
    const report = verifyWorkflowIntegrity();
    // Sum all transitions across all tables
    const expected = countAllTransitions();
    expect(report.details.transitionCount).toBe(expected);
    expect(report.details.expectedTransitionCount).toBe(57);
  });

  it('reports correct phase count', () => {
    const report = verifyWorkflowIntegrity();
    expect(report.details.phaseCount).toBe(4);
    expect(report.details.expectedPhaseCount).toBe(4);
  });

  it('reports correct component count', () => {
    const report = verifyWorkflowIntegrity();
    expect(report.details.componentCount).toBe(14);
    expect(report.details.expectedComponentCount).toBe(14);
  });

  it('returns no violations when healthy', () => {
    const report = verifyWorkflowIntegrity();
    expect(report.violations).toHaveLength(0);
  });

  it('is read-only — no side effects', () => {
    const sizeBefore = RULE_REGISTRY.size;
    verifyWorkflowIntegrity();
    expect(RULE_REGISTRY.size).toBe(sizeBefore);
  });
});

function countAllTransitions(): number {
  function count(map: ReadonlyMap<string | number | symbol, readonly unknown[]>): number {
    let total = 0;
    for (const tos of map.values()) total += tos.length;
    return total;
  }
  return (
    count(LEGAL_SESSION_TRANSITIONS) +
    count(LEGAL_PHASE_TRANSITIONS) +
    count(LEGAL_COMPONENT_TRANSITIONS) +
    count(LEGAL_WAITING_TRANSITIONS) +
    count(LEGAL_ENTRY_TRANSITIONS) +
    count(LEGAL_PHASE_TO_PHASE_TRANSITIONS)
  );
}
