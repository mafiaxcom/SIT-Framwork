// ============================================================
// src/domain/workflow.ts
//
// SINGLE SOURCE OF TRUTH for the 13-step mentor workflow.
//
// This file is the ONLY runtime definition of the workflow.
// No other file may define step order, membership, sequence
// numbers, dependencies, or validation names.
//
// CANONICAL_WORKFLOW_STEPS is the exclusive registry.
// All helper functions derive from it.
//
// Startup guard: verifyWorkflowSequence() runs at module init.
// If the workflow definition is invalid, the application MUST
// fail to start — no partial or inconsistent workflow is
// acceptable.
// ============================================================

import { type WorkflowStepId } from './types';

// ============================================================
// Workflow Step Definition
// ============================================================

export interface WorkflowStepDefinition {
  /** Unique step identifier (string-literal, no ordering encoded). */
  id: WorkflowStepId;

  /** Ordinal position in the workflow (1-13). Defines the exact order. */
  sequenceNumber: number;

  /** Human-readable title. */
  title: string;

  /** Step IDs that must be completed before this step can be worked on. */
  dependencies: WorkflowStepId[];

  /** Names of validation rules defined for this step (implemented in validation.ts). */
  validations: string[];
}

// ============================================================
// CANONICAL_WORKFLOW_STEPS
//
// THE single source of truth.
// Order is authoritative — index 0 = step 1, index 12 = step 13.
// No other workflow registry may exist at runtime.
// ============================================================

const CANONICAL_WORKFLOW_STEPS: readonly WorkflowStepDefinition[] = [
  // ─────────────────────────────────────────────────────────
  // Step 1 — HTF Bias
  // ─────────────────────────────────────────────────────────
  {
    id: 'htf_bias',
    sequenceNumber: 1,
    title: 'HTF Bias',
    dependencies: [],
    validations: [
      'instrument_not_empty',
      'timeframe_valid',
      'bias_direction_selected',
      'basis_from_price_action_minimum_length',
      'confidence_level_selected',
      'timestamp_not_future',
    ],
  },

  // ─────────────────────────────────────────────────────────
  // Step 2 — HTF POI
  // ─────────────────────────────────────────────────────────
  {
    id: 'htf_poi',
    sequenceNumber: 2,
    title: 'HTF POI',
    dependencies: ['htf_bias'],
    validations: [
      'prior_step_completed',
      'at_least_one_poi_level',
      'poi_level_type_valid',
      'poi_level_price_bounds_valid',
      'poi_level_description_non_empty',
    ],
  },

  // ─────────────────────────────────────────────────────────
  // Step 3 — POI Contact
  // ─────────────────────────────────────────────────────────
  {
    id: 'poi_contact',
    sequenceNumber: 3,
    title: 'POI Contact',
    dependencies: ['htf_poi'],
    validations: [
      'prior_step_completed',
      'contact_status_valid',
      'contact_price_level_provided_when_contacted',
      'price_action_provided_when_contacted',
    ],
  },

  // ─────────────────────────────────────────────────────────
  // Step 4 — Opposing Move
  // ─────────────────────────────────────────────────────────
  {
    id: 'opposing_move',
    sequenceNumber: 4,
    title: 'Opposing Move',
    dependencies: ['poi_contact'],
    validations: [
      'prior_step_completed',
      'opposing_move_direction_valid',
      'opposing_move_magnitude_non_empty',
      'opposing_move_price_action_non_empty',
      'opposing_move_confirmed_explicit',
    ],
  },

  // ─────────────────────────────────────────────────────────
  // Step 5 — Drop To M15/M30
  // ─────────────────────────────────────────────────────────
  {
    id: 'drop_to_m15_m30',
    sequenceNumber: 5,
    title: 'Drop To M15/M30',
    dependencies: ['opposing_move'],
    validations: [
      'prior_step_completed',
      'lower_timeframe_is_m15_or_m30',
      'lower_timeframe_structure_non_empty',
      'alignment_check_selected',
      'executable_level_declared',
    ],
  },

  // ─────────────────────────────────────────────────────────
  // Step 6 — Floors & Ceilings
  // ─────────────────────────────────────────────────────────
  {
    id: 'floors_and_ceilings',
    sequenceNumber: 6,
    title: 'Floors & Ceilings',
    dependencies: ['drop_to_m15_m30'],
    validations: [
      'prior_step_completed',
      'at_least_one_floor',
      'at_least_one_ceiling',
      'floor_below_ceiling',
      'level_strength_assigned',
      'level_type_valid',
      'current_position_described',
    ],
  },

  // ─────────────────────────────────────────────────────────
  // Step 7 — Structural Shift
  // ─────────────────────────────────────────────────────────
  {
    id: 'structural_shift',
    sequenceNumber: 7,
    title: 'Structural Shift',
    dependencies: ['floors_and_ceilings'],
    validations: [
      'prior_step_completed',
      'pre_shift_structure_non_empty',
      'shift_type_valid',
      'level_broken_referenced',
      'shift_direction_valid',
    ],
  },

  // ─────────────────────────────────────────────────────────
  // Step 8 — Break Confirmation
  // ─────────────────────────────────────────────────────────
  {
    id: 'break_confirmation',
    sequenceNumber: 8,
    title: 'Break Confirmation',
    dependencies: ['structural_shift'],
    validations: [
      'prior_step_completed',
      'break_confirmation_explicit',
      'break_evidence_provided_when_confirmed',
      'break_quality_selected',
      'candle_close_status_selected',
    ],
  },

  // ─────────────────────────────────────────────────────────
  // Step 9 — Retest Confirmation
  // ─────────────────────────────────────────────────────────
  {
    id: 'retest_confirmation',
    sequenceNumber: 9,
    title: 'Retest Confirmation',
    dependencies: ['break_confirmation'],
    validations: [
      'prior_step_completed',
      'retest_status_determined',
      'level_retested_referenced_when_occurred',
      'retest_price_action_provided_when_occurred',
      'retest_quality_selected_when_occurred',
      'level_role_flip_assessed',
    ],
  },

  // ─────────────────────────────────────────────────────────
  // Step 10 — Rejection Confirmation
  // ─────────────────────────────────────────────────────────
  {
    id: 'rejection_confirmation',
    sequenceNumber: 10,
    title: 'Rejection Confirmation',
    dependencies: ['retest_confirmation'],
    validations: [
      'prior_step_completed',
      'rejection_status_determined',
      'rejection_evidence_provided_when_observed',
      'rejection_quality_selected_when_observed',
      'rejection_direction_valid',
      'entry_readiness_declared',
    ],
  },

  // ─────────────────────────────────────────────────────────
  // Step 11 — Trade Entry
  // ─────────────────────────────────────────────────────────
  {
    id: 'trade_entry',
    sequenceNumber: 11,
    title: 'Trade Entry',
    dependencies: ['rejection_confirmation'],
    validations: [
      'prior_step_completed',
      'entry_price_valid',
      'position_direction_valid',
      'position_size_non_empty',
      'stop_loss_on_correct_side_of_entry',
      'stop_loss_references_floor_or_ceiling',
      'entry_rationale_non_empty',
    ],
  },

  // ─────────────────────────────────────────────────────────
  // Step 12 — Scalp vs Hold
  // ─────────────────────────────────────────────────────────
  {
    id: 'scalp_vs_hold',
    sequenceNumber: 12,
    title: 'Scalp vs Hold',
    dependencies: ['trade_entry'],
    validations: [
      'prior_step_completed',
      'management_decision_explicit',
      'decision_rationale_non_empty',
      'target_defined_for_selected_approach',
      'exit_criteria_non_empty',
    ],
  },

  // ─────────────────────────────────────────────────────────
  // Step 13 — Journal & Score
  // ─────────────────────────────────────────────────────────
  {
    id: 'journal_and_score',
    sequenceNumber: 13,
    title: 'Journal & Score',
    dependencies: ['scalp_vs_hold'],
    validations: [
      'prior_step_completed',
      'session_outcome_valid',
      'process_reflection_non_empty',
      'what_went_well_non_empty',
      'what_to_improve_non_empty',
      'key_lesson_non_empty',
    ],
  },
] as const;

// ============================================================
// verifyWorkflowSequence — startup guard
//
// Runs at module load. If any check fails, application startup
// MUST fail. A corrupted workflow MUST NOT reach production.
// ============================================================

function verifyWorkflowSequence(): void {
  const steps = CANONICAL_WORKFLOW_STEPS;

  // ── Check 1: Exactly 13 steps ──────────────────────────
  if (steps.length !== 13) {
    throw new Error(
      `Workflow validation failed: expected 13 steps, got ${steps.length}. ` +
      'The mentor workflow has exactly 13 steps. No additions or removals are permitted.'
    );
  }

  // ── Check 2: No duplicate step IDs ──────────────────────
  const seenIds = new Set<WorkflowStepId>();
  for (const step of steps) {
    if (seenIds.has(step.id)) {
      throw new Error(
        `Workflow validation failed: duplicate step id '${step.id}'. ` +
        'Every step must have a unique WorkflowStepId.'
      );
    }
    seenIds.add(step.id);
  }

  // ── Check 3: Sequence numbers are exactly 1-13 ─────────
  const expectedSequenceNumbers = new Set([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]);
  const actualSequenceNumbers = new Set(steps.map((s) => s.sequenceNumber));

  if (actualSequenceNumbers.size !== 13) {
    throw new Error(
      'Workflow validation failed: sequence numbers are not unique. ' +
      'Each step must have a unique sequence number 1-13.'
    );
  }

  for (const n of actualSequenceNumbers) {
    if (!expectedSequenceNumbers.has(n)) {
      throw new Error(
        `Workflow validation failed: invalid sequence number ${n}. ` +
        'Sequence numbers must be exactly 1 through 13.'
      );
    }
  }

  // ── Check 4: Array is ordered by sequence number ────────
  for (let i = 0; i < steps.length; i++) {
    if (steps[i].sequenceNumber !== i + 1) {
      throw new Error(
        `Workflow validation failed: step at index ${i} has sequenceNumber ${steps[i].sequenceNumber}, expected ${i + 1}. ` +
        `Step '${steps[i].id}' is out of order. The array must be ordered 1-13 matching WORKFLOW_SPEC.md.`
      );
    }
  }

  // ── Check 5: All dependency references point to existing steps ──
  const allIds = new Set(steps.map((s) => s.id));
  for (const step of steps) {
    for (const depId of step.dependencies) {
      if (!allIds.has(depId as WorkflowStepId)) {
        throw new Error(
          `Workflow validation failed: step '${step.id}' depends on '${depId}', ` +
          `but '${depId}' is not a valid step id.`
        );
      }
    }
  }

  // ── Check 6: No step depends on itself ─────────────────
  for (const step of steps) {
    if (step.dependencies.includes(step.id)) {
      throw new Error(
        `Workflow validation failed: step '${step.id}' depends on itself. ` +
        'A step cannot be a dependency of itself.'
      );
    }
  }
}

// ── Run verification at module initialization ─────────────
verifyWorkflowSequence();

// ============================================================
// Helper Functions — derive everything from CANONICAL_WORKFLOW_STEPS
//
// No duplicated arrays, no alternate registries, no hardcoded
// step names. Every function reads from the canonical source.
// ============================================================

/**
 * Get the canonical step definition by its WorkflowStepId.
 * Throws if the id is not found.
 */
export function getWorkflowStep(id: WorkflowStepId): WorkflowStepDefinition {
  const step = CANONICAL_WORKFLOW_STEPS.find((s) => s.id === id);
  if (!step) {
    throw new Error(`Unknown workflow step: '${id}'. This id is not part of the 13-step mentor workflow.`);
  }
  return step;
}

/**
 * Get the canonical step definition by its sequence number (1-13).
 * Throws if the sequence number is out of range.
 */
export function getWorkflowStepBySequence(sequenceNumber: number): WorkflowStepDefinition {
  if (sequenceNumber < 1 || sequenceNumber > 13) {
    throw new Error(
      `Invalid sequence number: ${sequenceNumber}. Sequence number must be between 1 and 13.`
    );
  }
  const step = CANONICAL_WORKFLOW_STEPS[sequenceNumber - 1];
  if (!step || step.sequenceNumber !== sequenceNumber) {
    // This is a defence-in-depth check. If verifyWorkflowSequence passed,
    // this should never happen — but we guard anyway.
    throw new Error(
      `Workflow inconsistency: sequence number ${sequenceNumber} not found. ` +
      'This indicates a corrupted CANONICAL_WORKFLOW_STEPS definition.'
    );
  }
  return step;
}

/**
 * Get the step definition that follows the given step.
 * Throws if the given step is the last step (no next step exists).
 */
export function getNextWorkflowStep(id: WorkflowStepId): WorkflowStepDefinition {
  const current = getWorkflowStep(id);
  const nextSequenceNumber = current.sequenceNumber + 1;

  if (nextSequenceNumber > 13) {
    throw new Error(
      `No next step after '${id}'. '${id}' is the last step in the 13-step mentor workflow.`
    );
  }

  return getWorkflowStepBySequence(nextSequenceNumber);
}

/**
 * Get the step definition that precedes the given step.
 * Throws if the given step is the first step (no previous step exists).
 */
export function getPreviousWorkflowStep(id: WorkflowStepId): WorkflowStepDefinition {
  const current = getWorkflowStep(id);
  const prevSequenceNumber = current.sequenceNumber - 1;

  if (prevSequenceNumber < 1) {
    throw new Error(
      `No previous step before '${id}'. '${id}' is the first step in the 13-step mentor workflow.`
    );
  }

  return getWorkflowStepBySequence(prevSequenceNumber);
}

/**
 * Returns true if the given step is the first step in the workflow (htf_bias).
 */
export function isFirstWorkflowStep(id: WorkflowStepId): boolean {
  return getWorkflowStep(id).sequenceNumber === 1;
}

/**
 * Returns true if the given step is the last step in the workflow (journal_and_score).
 */
export function isLastWorkflowStep(id: WorkflowStepId): boolean {
  return getWorkflowStep(id).sequenceNumber === 13;
}

// ============================================================
// Accessor — controlled read access to the canonical steps
// ============================================================

/**
 * Returns the complete, ordered canonical workflow definition.
 *
 * Every caller receives a copy to prevent mutation of the
 * canonical source. Downstream code must never modify steps.
 */
export function getAllWorkflowSteps(): readonly WorkflowStepDefinition[] {
  return CANONICAL_WORKFLOW_STEPS;
}
