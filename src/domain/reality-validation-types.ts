// ============================================================
// src/domain/reality-validation-types.ts
//
// Phase 3: Validation Result Model and state representation.
//
// These types define the output of the validation engine and
// the state snapshot used for rule evaluation.
//
// DESIGN RULES:
//   1. Pure data — no methods, no business logic.
//   2. Additive — does NOT modify Phase 2 types.
//   3. Reusable by Component Status Manager.
// ============================================================

import {
  SessionPhase,
  SessionStatus,
  WaitingStatus,
  EntrySequenceStatus,
  RealityComponentId,
} from './reality-types';

// ============================================================
// 1. Validation Rule Failure / Warning
// ============================================================

/** A single validation failure with severity and message. */
export interface ValidationRuleFailure {
  ruleId: string;
  severity: 'error' | 'warning';
  message: string;
}

/** Alias — a warning is a failure with severity 'warning'. */
export type ValidationWarning = ValidationRuleFailure;

// ============================================================
// 2. Validation Result
// ============================================================

/**
 * Result of a transition validation.
 *
 * - `valid`: true when ALL error-severity rules pass (warnings allowed)
 * - `ruleFailures`: all error-severity failures that blocked the transition
 * - `warnings`: all warning-severity issues (non-blocking)
 */
export interface ValidationResult {
  valid: boolean;
  ruleFailures: ValidationRuleFailure[];
  warnings: ValidationWarning[];
}

/** Convenience: a fully passing validation. */
export const VALIDATION_PASS: ValidationResult = {
  valid: true,
  ruleFailures: [],
  warnings: [],
};

/** Convenience: create a validation result with failures. */
export function validationFail(failures: ValidationRuleFailure[]): ValidationResult {
  return {
    valid: failures.every((f) => f.severity === 'warning'),
    ruleFailures: failures.filter((f) => f.severity === 'error'),
    warnings: failures.filter((f) => f.severity === 'warning'),
  };
}

// ============================================================
// 3. RealityState — State Snapshot
//
// A lightweight value type representing the current state
// node of the Reality state machine. Used as the `from` and
// `to` parameters in validateTransition().
// ============================================================

/**
 * A snapshot of the state machine's current position.
 * This is a projection — the full session object carries
 * the actual data; RealityState is a lightweight discriminator.
 */
export interface RealityState {
  phase: SessionPhase;
  sessionStatus: SessionStatus;
  waitingStatus?: WaitingStatus;
  entrySequenceStatus?: EntrySequenceStatus;
}

// ============================================================
// 4. RealityValidationContext — Optional Validation Context
//
// Provides additional context for validation that is not
// derived from the session itself (e.g., user overrides,
// environment flags).
// ============================================================

/**
 * Optional context for a validation call.
 * All fields are optional — validation must work without context.
 */
export interface RealityValidationContext {
  /** If true, severity-downgrade warnings to info (non-blocking). */
  lenientMode?: boolean;
  /** If true, bypass cascade failure for divergence warnings. */
  allowDivergentBias?: boolean;
}

// ============================================================
// 5. Component Lifecycle Status (for Component Status Manager)
//
// Mirrors the 5-state lifecycle used by the Component Status
// Manager. Distinct from Phase 2's ComponentStatus enum to
// avoid coupling and to use the exact naming per spec:
//   NOT_STARTED, ACTIVE, WAITING, COMPLETE, INVALIDATED
// ============================================================

/**
 * Lifecycle status of a workflow component.
 * NOT_STARTED → ACTIVE → WAITING → COMPLETE
 * COMPLETE → INVALIDATED → ACTIVE (rework)
 */
export enum ComponentLifecycleStatus {
  NOT_STARTED = 'NOT_STARTED',
  ACTIVE = 'ACTIVE',
  WAITING = 'WAITING',
  COMPLETE = 'COMPLETE',
  INVALIDATED = 'INVALIDATED',
}
