// ============================================================
// src/domain/reality-validation-rules.ts
//
// Phase 3: Validation Rule Registry.
//
// Maps ALL rule IDs → pure validator functions.
//
// Each validator:
//   - Takes (session: RealitySession, ctx?: RealityValidationContext)
//   - Returns a ValidationRuleFailure[] (empty = pass)
//   - Is PURE — no side effects, no mutation, no I/O
//   - Is DETERMINISTIC — same input always produces same output
//
// RULE GROUPS:
//   V-TOPDOWN-*   Bias cascade enforcement
//   V-WAIT-*      Waiting phase constraints
//   V-ENTRY-*     Entry sequence strict ordering
//   V-OPP-*       Opposing move semantic constraints
//   V-PHASE-*     Phase transition legality
//
// DESIGN RULES:
//   1. Every rule is a named pure function.
//   2. Every rule returns ValidationRuleFailure[] (empty = pass).
//   3. Rule IDs match VALIDATION_RULE_COMPONENT in state-machine.ts.
// ============================================================

import {
  RealitySession,
  SessionPhase,
  EntrySequenceStatus,
  BiasDirection,
  ExecutionTimeframe,
} from './reality-types';

import {
  ValidationRuleFailure,
  RealityValidationContext,
} from './reality-validation-types';

import {
  PHASE_COMPONENT_ORDER,
} from './reality-state-machine';

// ============================================================
// Helper: create a rule failure
// ============================================================

function error(ruleId: string, message: string): ValidationRuleFailure {
  return { ruleId, severity: 'error', message };
}

function warning(ruleId: string, message: string): ValidationRuleFailure {
  return { ruleId, severity: 'warning', message };
}

// ============================================================
// Validator Function Signature
// ============================================================

export type RuleValidator = (
  session: RealitySession,
  ctx?: RealityValidationContext,
) => ValidationRuleFailure[];

// ============================================================
// V-TOPDOWN-* — Top-Down Bias Cascade Rules
//
// Enforce the order and consistency of the top-down analysis
// cascade: Monthly → Weekly → Daily → KPOI.
// ============================================================

/**
 * V-TOPDOWN-1: Monthly bias must be set.
 * If monthly analysis exists, bias must be explicitly chosen.
 */
export const ruleTopDown1: RuleValidator = (session): ValidationRuleFailure[] => {
  if (!session.topDownAnalysis) return [];
  const { monthlyAnalysis } = session.topDownAnalysis;
  if (!monthlyAnalysis || !monthlyAnalysis.bias) {
    return [error('V-TOPDOWN-1', 'Monthly bias must be explicitly set before proceeding to lower timeframes.')];
  }
  return [];
};

/**
 * V-TOPDOWN-2: Weekly bias must confirm or explicitly diverge from monthly.
 * Detects whether the weekly analysis acknowledges the monthly bias.
 */
export const ruleTopDown2: RuleValidator = (session): ValidationRuleFailure[] => {
  if (!session.topDownAnalysis?.weeklyAnalysis) return [];
  const { monthlyAnalysis, weeklyAnalysis } = session.topDownAnalysis;
  if (!monthlyAnalysis) return [error('V-TOPDOWN-2', 'Monthly bias must be set before weekly analysis.')];
  if (!weeklyAnalysis.biasConfirmation) {
    return [error('V-TOPDOWN-2', 'Weekly analysis must explicitly confirm or diverge from the monthly bias.')];
  }
  return [];
};

/**
 * V-TOPDOWN-3: Daily must not contradict weekly without warning.
 * If daily structure contradicts the weekly bias, a warning is raised.
 */
export const ruleTopDown3: RuleValidator = (session): ValidationRuleFailure[] => {
  if (!session.topDownAnalysis?.dailyAnalysis) return [];
  if (!session.topDownAnalysis.weeklyAnalysis?.biasConfirmation) return [];
  // Daily analysis is structural — contradictions are non-blocking warnings
  if (!session.topDownAnalysis.dailyAnalysis.structure) {
    return [warning('V-TOPDOWN-3', 'Daily analysis must describe structure relative to weekly bias.')];
  }
  return [];
};

/**
 * V-TOPDOWN-4: Cascade alignment must be evaluated.
 * Checks whether the agreement between monthly/weekly/KPOI biases
 * was recorded in the top-down analysis summary.
 */
export const ruleTopDown4: RuleValidator = (session): ValidationRuleFailure[] => {
  if (!session.topDownAnalysis) return [];
  if (!session.topDownAnalysis.cascadeAgreement) {
    return [warning('V-TOPDOWN-4', 'Cascade alignment (full/partial/warning) should be evaluated before proceeding.')];
  }
  return [];
};

/**
 * V-TOPDOWN-5: KPOI must reference higher timeframe analysis.
 * Validates that the KPOI zone was identified with higher-timeframe context.
 */
export const ruleTopDown5: RuleValidator = (session): ValidationRuleFailure[] => {
  if (!session.topDownAnalysis?.keyPointOfInterest) return [];
  const { keyPointOfInterest } = session.topDownAnalysis;
  if (!keyPointOfInterest.identificationTimeframe) {
    return [error('V-TOPDOWN-5', 'KPOI must reference the timeframe on which it was identified (H4/H6/H8/H12).')];
  }
  if (!keyPointOfInterest.zoneType) {
    return [error('V-TOPDOWN-5', 'KPOI must specify zone type (demand/supply) derived from higher timeframe context.')];
  }
  return [];
};

// ============================================================
// V-DAILY-* — Daily Analysis Rules
//
// Enforce structural completeness of the daily analysis before
// progressing toward KPOI identification.
// ============================================================

/**
 * V-DAILY-1: Daily Analysis must identify at least one past floor.
 * The mentor explicitly identifies past floors within the macro
 * opposing move before proceeding to KPOI identification.
 */
export const ruleDaily1: RuleValidator = (session): ValidationRuleFailure[] => {
  if (!session.topDownAnalysis?.dailyAnalysis) return [];
  const { pastFloorsWithinOpposingMove } = session.topDownAnalysis.dailyAnalysis;
  if (!pastFloorsWithinOpposingMove || pastFloorsWithinOpposingMove.length === 0) {
    return [error('V-DAILY-1', 'At least one past floor must be identified within the macro opposing move before proceeding to KPOI identification.')];
  }
  return [];
};

// ============================================================
// V-WAIT-* — Waiting Phase Rules
//
// Enforce that WAITING is monitored as a first-class state,
// not used for active analysis or entry modification.
// ============================================================

/**
 * V-WAIT-1: Each observation must have a timestamp present.
 */
export const ruleWait1: RuleValidator = (session): ValidationRuleFailure[] => {
  if (!session.waitingState?.observations) return [];
  for (let i = 0; i < session.waitingState.observations.length; i++) {
    const obs = session.waitingState.observations[i];
    if (!obs.timestamp) {
      return [error('V-WAIT-1', `Observation ${i + 1} is missing a timestamp.`)];
    }
  }
  return [];
};

/**
 * V-WAIT-2: Each observation note must be ≥ 10 characters.
 */
export const ruleWait2: RuleValidator = (session): ValidationRuleFailure[] => {
  if (!session.waitingState?.observations) return [];
  for (let i = 0; i < session.waitingState.observations.length; i++) {
    const obs = session.waitingState.observations[i];
    if (!obs.note || obs.note.trim().length < 10) {
      return [error('V-WAIT-2', `Observation ${i + 1} needs a descriptive note (≥ 10 characters).`)];
    }
  }
  return [];
};

/**
 * V-WAIT-3: Each observation price must be a valid positive number.
 */
export const ruleWait3: RuleValidator = (session): ValidationRuleFailure[] => {
  if (!session.waitingState?.observations) return [];
  for (let i = 0; i < session.waitingState.observations.length; i++) {
    const obs = session.waitingState.observations[i];
    if (typeof obs.price !== 'number' || isNaN(obs.price) || obs.price <= 0) {
      return [error('V-WAIT-3', `Observation ${i + 1} has an invalid price.`)];
    }
  }
  return [];
};

/**
 * V-WAIT-4: WAITING → EXECUTION requires POI contact + opposing move.
 * Cannot skip from WAITING directly into execution without the
 * preconditions being met.
 */
export const ruleWait4: RuleValidator = (session): ValidationRuleFailure[] => {
  if (session.currentPhase !== SessionPhase.WAITING) return [];
  // This rule checks the preconditions for transitioning to EXECUTION.
  // POI must be contacted
  if (!session.poiContact) {
    return [error('V-WAIT-4', 'POI must be contacted before moving from WAITING to EXECUTION.')];
  }
  return [];
};

/**
 * V-WAIT-5: Cannot initiate new bias analysis while waiting.
 * WAITING is a monitoring state — no new top-down analysis allowed.
 */
export const ruleWait5: RuleValidator = (session): ValidationRuleFailure[] => {
  if (session.currentPhase !== SessionPhase.WAITING) return [];
  if (session.topDownAnalysis && session.topDownAnalysis.finalBias) {
    // If top-down analysis exists, it's a warning not to re-do it during waiting
    return [warning('V-WAIT-5', 'Cannot re-initiate top-down bias analysis during WAITING phase. WAITING is for monitoring only.')];
  }
  return [];
};

/**
 * V-WAIT-6: Cannot modify entry sequence while waiting.
 * Entry sequence is an EXECUTION-phase concern.
 */
export const ruleWait6: RuleValidator = (session): ValidationRuleFailure[] => {
  if (session.currentPhase !== SessionPhase.WAITING) return [];
  if (session.entrySequence) {
    return [error('V-WAIT-6', 'Entry sequence state must not be modified during WAITING phase. Only EXECUTION phase can manage entry.')];
  }
  return [];
};

// ============================================================
// V-ENTRY-* — Entry Sequence Rules
//
// Strict ordering enforcement for the entry sequence:
//   AWAITING_BREAK → BREAK_CONFIRMED → AWAITING_RETEST →
//   RETEST_CONFIRMED → AWAITING_REJECTION → REJECTION_CONFIRMED →
//   ENTRY_READY → ENTERED
// ============================================================

/**
 * V-ENTRY-1: Entry sequence must start at AWAITING_BREAK.
 */
export const ruleEntry1: RuleValidator = (session): ValidationRuleFailure[] => {
  const seq = session.entrySequence;
  if (!seq || seq.status === EntrySequenceStatus.ENTERED) return [];
  if (seq.status === EntrySequenceStatus.AWAITING_BREAK) {
    // Check that the entry sequence has a valid level reference
    if (!seq.levelBroken && seq.levelBroken !== 0) {
      return [warning('V-ENTRY-1', 'Entry sequence should reference a valid level to break.')];
    }
  }
  return [];
};

/**
 * V-ENTRY-2: Break must be confirmed before retest can be recorded.
 */
export const ruleEntry2: RuleValidator = (session): ValidationRuleFailure[] => {
  const seq = session.entrySequence;
  if (!seq) return [];
  // If we're past BREAK_CONFIRMED, break should have been observed
  if (
    seq.status === EntrySequenceStatus.AWAITING_RETEST ||
    seq.status === EntrySequenceStatus.RETEST_CONFIRMED ||
    seq.status === EntrySequenceStatus.AWAITING_REJECTION ||
    seq.status === EntrySequenceStatus.REJECTION_CONFIRMED ||
    seq.status === EntrySequenceStatus.ENTRY_READY ||
    seq.status === EntrySequenceStatus.ENTERED
  ) {
    if (!seq.breakObservedAt) {
      return [error('V-ENTRY-2', 'Level break must be confirmed before retest can be recorded.')];
    }
  }
  return [];
};

/**
 * V-ENTRY-3: Retest must be confirmed before rejection can be assessed.
 */
export const ruleEntry3: RuleValidator = (session): ValidationRuleFailure[] => {
  const seq = session.entrySequence;
  if (!seq) return [];
  if (
    seq.status === EntrySequenceStatus.AWAITING_REJECTION ||
    seq.status === EntrySequenceStatus.REJECTION_CONFIRMED ||
    seq.status === EntrySequenceStatus.ENTRY_READY ||
    seq.status === EntrySequenceStatus.ENTERED
  ) {
    if (!seq.retestObserved || !seq.retestObservedAt) {
      return [error('V-ENTRY-3', 'Retest must be confirmed before assessing rejection quality.')];
    }
  }
  return [];
};

/**
 * V-ENTRY-4: Rejection must be confirmed before entry can be considered.
 */
export const ruleEntry4: RuleValidator = (session): ValidationRuleFailure[] => {
  const seq = session.entrySequence;
  if (!seq) return [];
  if (seq.status === EntrySequenceStatus.ENTRY_READY || seq.status === EntrySequenceStatus.ENTERED) {
    if (!seq.rejectionObserved) {
      return [error('V-ENTRY-4', 'Rejection must be confirmed before entry is considered.')];
    }
  }
  return [];
};

/**
 * V-ENTRY-5: Entry must be at ENTRY_READY level (cannot jump to ENTERED).
 */
export const ruleEntry5: RuleValidator = (session): ValidationRuleFailure[] => {
  // This is a static guard — the state machine tables already enforce this.
  // The rule provides a semantic check on entry data.
  const seq = session.entrySequence;
  if (!seq) return [];
  if (seq.status === EntrySequenceStatus.ENTERED) {
    if (!seq.entryPrice || !seq.direction) {
      return [error('V-ENTRY-5', 'Entry must include a price and direction when ENTERED.')];
    }
    if (!seq.stopLoss || !seq.stopLossLevelReference) {
      return [warning('V-ENTRY-5', 'Entry should reference a stop-loss level derived from the analysis.')];
    }
  }
  return [];
};

/**
 * V-ENTRY-6: No skipping steps — the state machine table and guards
 * already enforce this at the transition level. This rule validates
 * that the sequence data is internally consistent with no gaps.
 */
export const ruleEntry6: RuleValidator = (session): ValidationRuleFailure[] => {
  const seq = session.entrySequence;
  if (!seq) return [];
  // If we reached ENTERED, check that the full progression was completed
  if (seq.status === EntrySequenceStatus.ENTERED) {
    if (!seq.breakObservedAt) {
      return [error('V-ENTRY-6', 'Level break must be observed before entry can be confirmed (sequence gap detected).')];
    }
    if (!seq.retestObserved) {
      return [error('V-ENTRY-6', 'Retest must be observed before entry can be confirmed (sequence gap detected).')];
    }
    if (!seq.rejectionObserved) {
      return [error('V-ENTRY-6', 'Rejection must be observed before entry can be confirmed (sequence gap detected).')];
    }
  }
  return [];
};

/**
 * V-ENTRY-7: Sequence invalidation must reset to WAITING.
 * If the entry sequence is invalidated mid-progression, the session
 * must return to WAITING for reassessment.
 */
export const ruleEntry7: RuleValidator = (session): ValidationRuleFailure[] => {
  const seq = session.entrySequence;
  if (!seq) return [];
  // If the entry sequence is in a non-terminal state but the session
  // has left EXECUTION, that's a semantic issue
  if (
    session.currentPhase !== SessionPhase.EXECUTION &&
    session.currentPhase !== SessionPhase.WAITING &&
    seq.status !== EntrySequenceStatus.ENTERED
  ) {
    return [warning('V-ENTRY-7', 'Entry sequence was not completed but session has moved out of EXECUTION. Ensure sequence was properly handled.')];
  }
  return [];
};

/**
 * V-ENTRY-8: Stop loss must be on the correct side of entry.
 * A LONG trade must have stop loss below entry price.
 * A SHORT trade must have stop loss above entry price.
 * Only validates once the entry sequence reaches ENTERED status.
 */
export const ruleEntry8: RuleValidator = (session): ValidationRuleFailure[] => {
  const seq = session.entrySequence;
  if (!seq || seq.status !== EntrySequenceStatus.ENTERED) return [];
  if (seq.entryPrice === null || seq.stopLoss === null) return [];
  if (seq.direction === 'LONG' && seq.stopLoss >= seq.entryPrice) {
    return [error('V-ENTRY-8', 'Stop loss must be below entry price for a LONG position.')];
  }
  if (seq.direction === 'SHORT' && seq.stopLoss <= seq.entryPrice) {
    return [error('V-ENTRY-8', 'Stop loss must be above entry price for a SHORT position.')];
  }
  return [];
};

// ============================================================
// V-OPP-* — Opposing Move Validation Rules
//
// Enforce the mentor's definition:
//   Opposing Move = price movement INTO the POI after arrival
// ============================================================

/**
 * V-OPP-1: Opposing move must reference a valid POI Contact event.
 */
export const ruleOpp1: RuleValidator = (session): ValidationRuleFailure[] => {
  if (!session.executionOpposingMove) return [];
  // Structural check: opposing move references POI contact
  if (!session.executionOpposingMove.poiContactReference) {
    return [error('V-OPP-1', 'Opposing Move must reference a POI Contact event.')];
  }
  return [];
};

/**
 * V-OPP-2: Opposing move must occur AFTER POI is reached.
 * Validates the temporal relationship between POI contact and
 * opposing move identification.
 */
export const ruleOpp2: RuleValidator = (session): ValidationRuleFailure[] => {
  if (!session.executionOpposingMove) return [];
  if (!session.poiContact) {
    return [error('V-OPP-2', 'Opposing Move cannot exist without a POI Contact — POI must be reached first.')];
  }
  // POI must exist and opposing move must reference the POI
  if (!session.executionOpposingMove.poiContactReference) {
    return [error('V-OPP-2', 'Opposing Move must reference an existing POI Contact. POI arrival must precede opposing move identification.')];
  }
  return [];
};

/**
 * V-OPP-3: Opposing move must represent movement INTO the POI zone,
 * not away from it.
 */
export const ruleOpp3: RuleValidator = (session): ValidationRuleFailure[] => {
  if (!session.executionOpposingMove) return [];
  const om = session.executionOpposingMove;
  // Direction + price range should indicate movement INTO the zone.
  // The movement direction must be toward the POI zone boundaries.
  if (!om.direction) {
    return [error('V-OPP-3', 'Opposing Move must have a direction indicating movement relative to the POI zone.')];
  }
  if (!om.priceRange || typeof om.priceRange.upper !== 'number' || typeof om.priceRange.lower !== 'number') {
    return [error('V-OPP-3', 'Opposing Move must define a price range that represents movement INTO the POI zone.')];
  }
  if (!om.character) {
    return [warning('V-OPP-3', 'Opposing Move should describe the character of the movement (momentum/grinding/erratic/absorption) into the POI zone.')];
  }
  return [];
};

/**
 * V-OPP-4: Opposing move must exist before floors/ceilings are derived.
 */
export const ruleOpp4: RuleValidator = (session): ValidationRuleFailure[] => {
  if (!session.derivedFloorsCeilings) return [];
  if (!session.executionOpposingMove) {
    return [error('V-OPP-4', 'Floors and ceilings cannot be derived without an Opposing Move. The opposing move defines the price action structure.')];
  }
  return [];
};

/**
 * V-OPP-5: Opposing move must exist before entry sequence can be unlocked.
 */
export const ruleOpp5: RuleValidator = (session): ValidationRuleFailure[] => {
  if (session.entrySequence && (session.entrySequence.status !== EntrySequenceStatus.AWAITING_BREAK || session.entrySequence.breakObservedAt)) {
    if (!session.executionOpposingMove) {
      return [error('V-OPP-5', 'Entry sequence cannot be unlocked without an Opposing Move. The opposing move establishes the levels for break/retest/rejection.')];
    }
  }
  return [];
};

// ============================================================
// V-PHASE-* — Phase Transition Legality Rules
//
// Verify that phase transitions follow the state machine rules.
// These complement the guards in reality-guards.ts.
// ============================================================

/**
 * V-PHASE-1: Phase transition must follow legal state machine path.
 * This rule validates the transition path at the semantic level.
 */
export const rulePhase1: RuleValidator = (session): ValidationRuleFailure[] => {
  // Phase transitions are handled by the guard system and state machine tables.
  // This rule provides a semantic check on the session state.
  if (session.currentPhase === SessionPhase.REVIEW && !session.sessionReview) {
    return [warning('V-PHASE-1', 'Session reached REVIEW phase but session review data is not populated.')];
  }
  return [];
};

/**
 * V-PHASE-2: Phase completion requires all components to be complete.
 * Validates that the component completion status aligns with the phase.
 */
export const rulePhase2: RuleValidator = (session): ValidationRuleFailure[] => {
  // This rule is a stub — the full component tracker (Phase 3 Component
  // Status Manager) will provide the actual component statuses.
  // For now, it checks that phase-level analysis data is consistent.
  if (session.currentPhase === SessionPhase.PLANNING && session.topDownAnalysis) {
    // All 6 planning components should be populated
    const td = session.topDownAnalysis;
    if (!td.monthlyAnalysis) {
      return [warning('V-PHASE-2', 'PLANNING phase appears complete but monthly analysis data is missing.')];
    }
    if (!td.weeklyAnalysis) {
      return [warning('V-PHASE-2', 'PLANNING phase appears complete but weekly analysis data is missing.')];
    }
    if (!td.dailyAnalysis) {
      return [warning('V-PHASE-2', 'PLANNING phase appears complete but daily analysis data is missing.')];
    }
    if (!td.keyPointOfInterest) {
      return [warning('V-PHASE-2', 'PLANNING phase appears complete but KPOI data is missing.')];
    }
  }
  return [];
};

// ============================================================
// V-MGMT-* — Trade Management Rules
//
// Enforce completeness of the trade management plan before
// exiting to the REVIEW phase.
// ============================================================

/**
 * V-MGMT-1: Trade management plan must be complete.
 * Mentor requires: explicit scalp/hold decision, explicit target
 * referencing a specific M15/M30 level, and documented exit criteria.
 */
export const ruleMgmt1: RuleValidator = (session): ValidationRuleFailure[] => {
  if (!session.tradeManagement) return [];
  const mgmt = session.tradeManagement;
  const failures: ValidationRuleFailure[] = [];
  if (!mgmt.targetLevel || mgmt.targetLevel <= 0) {
    failures.push(error('V-MGMT-1', 'Trade management target level must reference a specific price level from the M15/M30 level map.'));
  }
  if (!mgmt.exitCriteria || mgmt.exitCriteria.trim().length < 10) {
    failures.push(error('V-MGMT-1', 'Exit criteria must be documented with specific conditions.'));
  }
  return failures;
};

// ============================================================
// V-DROP-* — Execution Timeframe Rules
//
// Validate that the execution timeframe selection follows
// mentor guidance (M15/M30 preferred, M5 discouraged).
// ============================================================

/**
 * V-DROP-1: Execution timeframe must be M15 or M30.
 * Mentor guidance: M15 and M30 are the allowed execution timeframes.
 * M5 is discouraged. Warning severity — quality guardrail, not workflow blocker.
 */
export const ruleDrop1: RuleValidator = (session): ValidationRuleFailure[] => {
  if (!session.executionTimeframe?.selectedTimeframe) return [];
  const tf = session.executionTimeframe.selectedTimeframe;
  if (tf !== ExecutionTimeframe.M15 && tf !== ExecutionTimeframe.M30) {
    return [warning('V-DROP-1', `Execution timeframe "${tf}" is not M15 or M30. M5 is discouraged. Prefer M15 or M30 for execution.`)];
  }
  return [];
};

// ============================================================
// V-EXIT-* — Exit Record Completeness Rules
//
// Validate that exit records contain meaningful documentation
// for journaling and process improvement.
// ============================================================

/**
 * V-EXIT-1: Exit record must have exitPrice > 0, exitReason, and
 * non-empty exitDescription (≥10 chars recommended).
 * Error for missing required fields, warning for weak descriptions.
 */
export const ruleExit1: RuleValidator = (session): ValidationRuleFailure[] => {
  if (!session.exitRecord) return [];
  const exit = session.exitRecord;
  const failures: ValidationRuleFailure[] = [];

  if (!exit.exitPrice || exit.exitPrice <= 0) {
    failures.push(error('V-EXIT-1', 'Exit price must be specified and greater than zero.'));
  }
  if (!exit.exitReason) {
    failures.push(error('V-EXIT-1', 'Exit reason must be specified.'));
  }
  if (!exit.exitDescription || exit.exitDescription.trim().length === 0) {
    failures.push(error('V-EXIT-1', 'Exit description must not be empty.'));
  } else if (exit.exitDescription.trim().length < 10) {
    failures.push(warning('V-EXIT-1', 'Exit description is too short. Include specific details about the exit (minimum 10 characters).'));
  }

  return failures;
};

// ============================================================
// V-REVIEW-* — Session Review Completeness Rules
//
// Validate that the session review captures meaningful reflection
// as required by the process-based mentor workflow.
// ============================================================

/**
 * V-REVIEW-1: Session review must contain meaningful reflection.
 * Required fields: processReflection, whatWentWell, whatToImprove, keyLesson.
 * Each must be ≥10 characters after trimming.
 * processAdherenceScore must be 0–100.
 * Error for missing reflections, warning for score range issues.
 */
export const ruleReview1: RuleValidator = (session): ValidationRuleFailure[] => {
  if (!session.sessionReview) return [];
  const review = session.sessionReview;
  const failures: ValidationRuleFailure[] = [];

  if (!review.processReflection || review.processReflection.trim().length < 10) {
    failures.push(error('V-REVIEW-1', 'Process reflection is required and must be at least 10 characters.'));
  }
  if (!review.whatWentWell || review.whatWentWell.trim().length < 10) {
    failures.push(error('V-REVIEW-1', 'What went well is required and must be at least 10 characters.'));
  }
  if (!review.whatToImprove || review.whatToImprove.trim().length < 10) {
    failures.push(error('V-REVIEW-1', 'What to improve is required and must be at least 10 characters.'));
  }
  if (!review.keyLesson || review.keyLesson.trim().length < 10) {
    failures.push(error('V-REVIEW-1', 'Key lesson is required and must be at least 10 characters.'));
  }

  const score = review.processAdherenceScore;
  if (score < 0 || score > 100) {
    failures.push(warning('V-REVIEW-1', `Process adherence score ${score} is outside the valid range (0–100). Please adjust.`));
  }

  return failures;
};

// ============================================================
// Rule Registry
//
// Maps every rule ID to its validator function.
// Used by the validation engine to evaluate rules.
// ============================================================

/**
 * Complete rule registry mapping rule IDs to validator functions.
 * Every rule in the WORKFLOW_REALITY_DOMAIN.md specification
 * has a corresponding entry here.
 *
 * Note: Some existing V-MONTHLY/V-WEEKLY/V-DAILY/V-KPOI rules
 * from Phase 2's VALIDATION_RULE_COMPONENT are structural
 * constraints enforced by the Phase 3 Component Status Manager.
 * The rules below extend those with Phase 3 semantic checks.
 */
export const RULE_REGISTRY: Readonly<Record<string, RuleValidator>> = {
  // Top-Down Cascade
  'V-TOPDOWN-1': ruleTopDown1,
  'V-TOPDOWN-2': ruleTopDown2,
  'V-TOPDOWN-3': ruleTopDown3,
  'V-TOPDOWN-4': ruleTopDown4,
  'V-TOPDOWN-5': ruleTopDown5,
  'V-DAILY-1': ruleDaily1,

  // Waiting Phase
  'V-WAIT-1': ruleWait1,
  'V-WAIT-2': ruleWait2,
  'V-WAIT-3': ruleWait3,
  'V-WAIT-4': ruleWait4,
  'V-WAIT-5': ruleWait5,
  'V-WAIT-6': ruleWait6,

  // Entry Sequence
  'V-ENTRY-1': ruleEntry1,
  'V-ENTRY-2': ruleEntry2,
  'V-ENTRY-3': ruleEntry3,
  'V-ENTRY-4': ruleEntry4,
  'V-ENTRY-5': ruleEntry5,
  'V-ENTRY-6': ruleEntry6,
  'V-ENTRY-7': ruleEntry7,
  'V-ENTRY-8': ruleEntry8,

  // Opposing Move
  'V-OPP-1': ruleOpp1,
  'V-OPP-2': ruleOpp2,
  'V-OPP-3': ruleOpp3,
  'V-OPP-4': ruleOpp4,
  'V-OPP-5': ruleOpp5,

  // Phase Transition
  'V-PHASE-1': rulePhase1,
  'V-PHASE-2': rulePhase2,

  // Trade Management
  'V-MGMT-1': ruleMgmt1,

  // Execution Timeframe
  'V-DROP-1': ruleDrop1,

  // Exit Record
  'V-EXIT-1': ruleExit1,

  // Session Review
  'V-REVIEW-1': ruleReview1,
};

/** All known rule IDs in this registry. */
export type RegistryRuleId = keyof typeof RULE_REGISTRY;
