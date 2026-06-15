// ============================================================
// test: validation-registry.snapshot.test.ts
//
// WR-1.1 Track 1.2: Certified baseline snapshot test.
//
// Verifies RULE_REGISTRY has exactly 31 rules and all
// required V-* rule group IDs are present.
//
// Fail build if registry drifts from certified baseline.
// ============================================================

import { describe, it, expect } from 'vitest';
import { RULE_REGISTRY } from '../reality-validation-rules';

describe('Validation Registry Snapshot', () => {
  it('has exactly 31 rules', () => {
    expect(Object.keys(RULE_REGISTRY).length).toBe(31);
  });

  it('has all V-TOPDOWN-* rule IDs', () => {
    for (const id of ['V-TOPDOWN-1', 'V-TOPDOWN-2', 'V-TOPDOWN-3', 'V-TOPDOWN-4', 'V-TOPDOWN-5']) {
      expect(id in RULE_REGISTRY).toBe(true);
    }
  });

  it('has V-DAILY-1 rule ID', () => {
    expect('V-DAILY-1' in RULE_REGISTRY).toBe(true);
  });

  it('has all V-WAIT-* rule IDs', () => {
    for (const id of ['V-WAIT-1', 'V-WAIT-2', 'V-WAIT-3', 'V-WAIT-4', 'V-WAIT-5', 'V-WAIT-6']) {
      expect(id in RULE_REGISTRY).toBe(true);
    }
  });

  it('has all V-ENTRY-* rule IDs', () => {
    for (const id of ['V-ENTRY-1', 'V-ENTRY-2', 'V-ENTRY-3', 'V-ENTRY-4', 'V-ENTRY-5', 'V-ENTRY-6', 'V-ENTRY-7', 'V-ENTRY-8']) {
      expect(id in RULE_REGISTRY).toBe(true);
    }
  });

  it('has all V-OPP-* rule IDs', () => {
    for (const id of ['V-OPP-1', 'V-OPP-2', 'V-OPP-3', 'V-OPP-4', 'V-OPP-5']) {
      expect(id in RULE_REGISTRY).toBe(true);
    }
  });

  it('has all V-PHASE-* rule IDs', () => {
    for (const id of ['V-PHASE-1', 'V-PHASE-2']) {
      expect(id in RULE_REGISTRY).toBe(true);
    }
  });

  it('has V-MGMT-1 rule ID', () => {
    expect('V-MGMT-1' in RULE_REGISTRY).toBe(true);
  });

  it('has V-DROP-1 rule ID', () => {
    expect('V-DROP-1' in RULE_REGISTRY).toBe(true);
  });

  it('has V-EXIT-1 rule ID', () => {
    expect('V-EXIT-1' in RULE_REGISTRY).toBe(true);
  });

  it('has V-REVIEW-1 rule ID', () => {
    expect('V-REVIEW-1' in RULE_REGISTRY).toBe(true);
  });
});
