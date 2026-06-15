// ============================================================
// src/domain/reality-integrity.ts
//
// WR-1.1 Track 2.1: Workflow Integrity Check.
//
// Verifies that the certified workflow baseline is intact
// by comparing current counts against expected values.
//
// DESIGN RULES:
//   1. Pure function — no side effects, no I/O
//   2. Read-only — never modifies sessions or state
//   3. Deterministic — same input always same output
// ============================================================

import { RULE_REGISTRY } from './reality-validation-rules';
import {
  LEGAL_SESSION_TRANSITIONS,
  LEGAL_PHASE_TRANSITIONS,
  LEGAL_COMPONENT_TRANSITIONS,
  LEGAL_WAITING_TRANSITIONS,
  LEGAL_ENTRY_TRANSITIONS,
  LEGAL_PHASE_TO_PHASE_TRANSITIONS,
  PHASE_COMPONENT_ORDER,
} from './reality-state-machine';
import { RealityComponentId } from './reality-types';

// ============================================================
// Types
// ============================================================

export interface IntegrityDetails {
  validatorCount: number;
  expectedValidatorCount: number;
  transitionCount: number;
  expectedTransitionCount: number;
  phaseCount: number;
  expectedPhaseCount: number;
  componentCount: number;
  expectedComponentCount: number;
}

export interface IntegrityReport {
  healthy: boolean;
  violations: string[];
  details: IntegrityDetails;
}

// ============================================================
// Expected Baselines (certified at v1.0)
// ============================================================

const EXPECTED_VALIDATOR_COUNT = 31;
const EXPECTED_PHASE_COUNT = 4;
const EXPECTED_COMPONENT_COUNT = 14; // RealityComponentId enum values

// ============================================================
// Public API
// ============================================================

/**
 * Verify the integrity of the Workflow Reality platform.
 *
 * Counts current validators, transitions, phases, and components
 * and compares them against the certified v1.0 baseline.
 *
 * @returns IntegrityReport — healthy=true if all counts match
 */
export function verifyWorkflowIntegrity(): IntegrityReport {
  const violations: string[] = [];

  // ── Validator count ──
  const validatorCount = Object.keys(RULE_REGISTRY).length;
  if (validatorCount !== EXPECTED_VALIDATOR_COUNT) {
    violations.push(
      `Validator count mismatch: expected ${EXPECTED_VALIDATOR_COUNT}, got ${validatorCount}`,
    );
  }

  // ── Transition count ──
  const transitionCount =
    countTransitions(LEGAL_SESSION_TRANSITIONS) +
    countTransitions(LEGAL_PHASE_TRANSITIONS) +
    countTransitions(LEGAL_COMPONENT_TRANSITIONS) +
    countTransitions(LEGAL_WAITING_TRANSITIONS) +
    countTransitions(LEGAL_ENTRY_TRANSITIONS) +
    countTransitions(LEGAL_PHASE_TO_PHASE_TRANSITIONS);
  const EXPECTED_TRANSITION_COUNT = 57;

  if (transitionCount !== EXPECTED_TRANSITION_COUNT) {
    violations.push(
      `Transition count mismatch: expected ${EXPECTED_TRANSITION_COUNT}, got ${transitionCount}`,
    );
  }

  // ── Phase count (PHASE_COMPONENT_ORDER excludes WAITING since it has no components) ──
  const phaseCount = PHASE_COMPONENT_ORDER.size;
  if (phaseCount !== EXPECTED_PHASE_COUNT) {
    violations.push(
      `Phase component group count mismatch: expected ${EXPECTED_PHASE_COUNT}, got ${phaseCount}`,
    );
  }

  // ── Component count ──
  const componentCount = Object.keys(RealityComponentId).length;
  if (componentCount !== EXPECTED_COMPONENT_COUNT) {
    violations.push(
      `Component count mismatch: expected ${EXPECTED_COMPONENT_COUNT}, got ${componentCount}`,
    );
  }

  return {
    healthy: violations.length === 0,
    violations,
    details: {
      validatorCount,
      expectedValidatorCount: EXPECTED_VALIDATOR_COUNT,
      transitionCount,
      expectedTransitionCount: EXPECTED_TRANSITION_COUNT,
      phaseCount,
      expectedPhaseCount: EXPECTED_PHASE_COUNT,
      componentCount,
      expectedComponentCount: EXPECTED_COMPONENT_COUNT,
    },
  };
}

// ============================================================
// Internal Helpers
// ============================================================

/**
 * Count total transitions across all from→to entries in a map.
 */
function countTransitions(
  map: ReadonlyMap<string | number | symbol, readonly (string | number | symbol | null)[]>,
): number {
  let count = 0;
  for (const tos of map.values()) {
    count += tos.length;
  }
  return count;
}
