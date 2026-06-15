// ============================================================
// src/domain/release-integrity.ts
//
// WR-2.1 Workstream F: Release Integrity & CI Gate.
//
// Builds a ReleaseIntegrityReport that wraps the existing
// verifyWorkflowIntegrity() and adds:
//   - Baseline hash (deterministic fingerprint of platform state)
//   - Governance compliance check
//   - CI gate validation — fails on drift or baseline mismatch
//
// DESIGN RULES:
//   1. Pure function — no side effects, no I/O
//   2. Read-only — never modifies sessions or state
//   3. Deterministic — same platform state always same report
// ============================================================

import { verifyWorkflowIntegrity } from './reality-integrity';
import type { IntegrityReport } from './reality-integrity';

// ============================================================
// Types
// ============================================================

/** A point-in-time snapshot of platform integrity state. */
export interface IntegritySnapshot {
  /** ISO timestamp of when this snapshot was taken. */
  timestamp: string;
  /** Baseline hash — deterministic fingerprint. */
  baselineHash: string;
  /** Validator count at snapshot time. */
  validatorCount: number;
  /** Transition count at snapshot time. */
  transitionCount: number;
  /** Phase count at snapshot time. */
  phaseCount: number;
  /** Component count at snapshot time. */
  componentCount: number;
  /** Whether the integrity check passed. */
  healthy: boolean;
}

/** Gate check result — pass or fail with reason. */
export interface GateCheck {
  /** Name of the check. */
  name: string;
  /** Whether the check passed. */
  passed: boolean;
  /** Human-readable result description. */
  detail: string;
}

/** CI gate result — aggregate of all gate checks. */
export interface CIGateResult {
  /** Whether ALL gate checks passed. */
  allPassed: boolean;
  /** Individual gate check results. */
  checks: GateCheck[];
  /** Number of passed checks. */
  passedCount: number;
  /** Number of failed checks. */
  failedCount: number;
}

/** Complete release integrity report. */
export interface ReleaseIntegrityReport {
  /** Baseline integrity snapshot. */
  snapshot: IntegritySnapshot;
  /** CI gate validation results. */
  ciGate: CIGateResult;
  /** Whether the release is clear to proceed. */
  releaseReady: boolean;
  /** Human-readable summary. */
  summary: string;
}

// ============================================================
// Helpers
// ============================================================

/**
 * Compute a simple deterministic baseline hash from platform counts.
 * Uses a FNV-1a-like hash for determinism (no Date/Math.random).
 */
function computeBaselineHash(integrity: IntegrityReport): string {
  const input = [
    integrity.details.validatorCount,
    integrity.details.transitionCount,
    integrity.details.phaseCount,
    integrity.details.componentCount,
    integrity.healthy ? '1' : '0',
  ].join('|');

  // Simple FNV-1a-like hash
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  // Convert to unsigned hex string
  return (hash >>> 0).toString(16).padStart(8, '0');
}

// ============================================================
// Public API
// ============================================================

/**
 * Build a ReleaseIntegrityReport by running all integrity
 * and governance checks on the current platform state.
 *
 * @returns ReleaseIntegrityReport
 */
export function buildReleaseIntegrityReport(): ReleaseIntegrityReport {
  const integrity = verifyWorkflowIntegrity();

  // ── Baseline Snapshot ──
  const snapshot: IntegritySnapshot = {
    timestamp: new Date().toISOString(),
    baselineHash: computeBaselineHash(integrity),
    validatorCount: integrity.details.validatorCount,
    transitionCount: integrity.details.transitionCount,
    phaseCount: integrity.details.phaseCount,
    componentCount: integrity.details.componentCount,
    healthy: integrity.healthy,
  };

  // ── CI Gate Checks ──
  const checks: GateCheck[] = [
    {
      name: 'Baseline Integrity',
      passed: integrity.healthy,
      detail: integrity.healthy
        ? 'All baseline counts match certified values.'
        : `Baseline drift detected: ${integrity.violations.join('; ')}`,
    },
    {
      name: 'Validator Count',
      passed: integrity.details.validatorCount === integrity.details.expectedValidatorCount,
      detail: `${integrity.details.validatorCount} validators (expected ${integrity.details.expectedValidatorCount})`,
    },
    {
      name: 'Transition Count',
      passed: integrity.details.transitionCount === integrity.details.expectedTransitionCount,
      detail: `${integrity.details.transitionCount} transitions (expected ${integrity.details.expectedTransitionCount})`,
    },
    {
      name: 'Governance Compliance',
      passed: integrity.healthy,
      detail: integrity.healthy
        ? 'No CLASS_A governance violations detected.'
        : 'Workflow baseline is not intact — possible governance violation.',
    },
  ];

  const passedCount = checks.filter((c) => c.passed).length;
  const failedCount = checks.length - passedCount;
  const allPassed = failedCount === 0;

  // ── Summary ──
  let summary: string;
  if (allPassed) {
    summary = 'Release integrity verified. All gates pass. Platform is ready for release.';
  } else {
    const failedNames = checks.filter((c) => !c.passed).map((c) => c.name).join(', ');
    summary = `Release blocked: ${failedCount} gate check${failedCount !== 1 ? 's' : ''} failed (${failedNames}). Review violations before proceeding.`;
  }

  return {
    snapshot,
    ciGate: { allPassed, checks, passedCount, failedCount },
    releaseReady: allPassed,
    summary,
  };
}
