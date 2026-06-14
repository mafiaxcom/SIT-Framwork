// ============================================================
// src/domain/validation.ts
//
// Validation primitives for the Trading Process Application.
//
// Provides:
//   - ValidationResult factory (createValidationResult)
//   - Step-specific input validators
//   - Cross-step dependency validation
//
// Pure functions — no side effects, no storage.
// ============================================================

import {
  type ValidationResult,
  type StepEntityId,
  type StepInputs,
  type StepOutputs,
  type WorkflowStepId,
  type WorkflowStep,
  ValidationSeverity,
  StepStatus,
} from './types';

import { getWorkflowStep } from './workflow';

// ============================================================
// Helpers
// ============================================================

function createId(): string {
  return crypto.randomUUID();
}

/**
 * Check whether a required string field has substantive content.
 */
function isFieldFilled(value: string | null | undefined): boolean {
  return value !== null && value !== undefined && value.trim().length > 0;
}

/**
 * Check whether an optional field is either null or has substantive content.
 */
function isOptionalFieldValid(value: string | null | undefined): boolean {
  if (value === null || value === undefined) {
    return true;
  }
  return value.trim().length > 0;
}

// ============================================================
// ValidationResult Factory
// ============================================================

/**
 * Create a single ValidationResult.
 *
 * @param stepEntityId  The entity id of the step being validated.
 * @param validationName  A short, kebab-case name identifying the rule.
 * @param passed  Whether the validation check passed.
 * @param message  Human-readable result message.
 * @param severity  Severity level (default ERROR).
 * @returns  A new ValidationResult value object.
 */
export function createValidationResult(
  stepEntityId: StepEntityId,
  validationName: string,
  passed: boolean,
  message: string,
  severity: ValidationSeverity = ValidationSeverity.ERROR,
): ValidationResult {
  return {
    validationId: createId() as string & { readonly __brand: 'ValidationId' },
    stepEntityId,
    validationName,
    passed,
    message,
    severity,
    validatedAt: new Date(),
  };
}

/**
 * Create a passing validation result (convenience wrapper).
 */
export function passValidation(
  stepEntityId: StepEntityId,
  validationName: string,
  message: string,
): ValidationResult {
  return createValidationResult(
    stepEntityId,
    validationName,
    true,
    message,
    ValidationSeverity.INFO,
  );
}

/**
 * Create a failing validation result (convenience wrapper).
 */
export function failValidation(
  stepEntityId: StepEntityId,
  validationName: string,
  message: string,
  severity: ValidationSeverity = ValidationSeverity.ERROR,
): ValidationResult {
  return createValidationResult(
    stepEntityId,
    validationName,
    false,
    message,
    severity,
  );
}

// ============================================================
// Step-Specific Input Validators
// ============================================================

/**
 * Validate the inputs for an HTF Bias step.
 */
function validateHtfBiasInputs(
  stepEntityId: StepEntityId,
  inputs: StepInputs,
): ValidationResult[] {
  const results: ValidationResult[] = [];
  if (inputs.stepId !== 'htf_bias') {
    results.push(
      failValidation(
        stepEntityId,
        'step-id-mismatch',
        `Expected stepId 'htf_bias', got '${inputs.stepId}'`,
        ValidationSeverity.ERROR,
      ),
    );
    return results;
  }

  const data = inputs.data;

  if (!data.instrument || data.instrument.trim().length === 0) {
    results.push(
      failValidation(
        stepEntityId,
        'instrument-required',
        'Instrument must be specified.',
      ),
    );
  }

  if (!data.biasDirection) {
    results.push(
      failValidation(
        stepEntityId,
        'bias-direction-required',
        'Bias direction must be selected (BULLISH, BEARISH, or NEUTRAL).',
      ),
    );
  }

  if (!isFieldFilled(data.basisFromPriceAction)) {
    results.push(
      failValidation(
        stepEntityId,
        'basis-from-price-action-required',
        'Basis from price action must be provided. Describe the price action that supports your bias.',
      ),
    );
  }

  if (!data.higherTimeframe) {
    results.push(
      failValidation(
        stepEntityId,
        'higher-timeframe-required',
        'Higher timeframe must be selected.',
      ),
    );
  }

  if (!data.confidenceLevel) {
    results.push(
      failValidation(
        stepEntityId,
        'confidence-level-required',
        'Confidence level must be selected (HIGH, MEDIUM, or LOW).',
      ),
    );
  }

  return results;
}

/**
 * Validate the inputs for an HTF POI step.
 */
function validateHtfPoiInputs(
  stepEntityId: StepEntityId,
  inputs: StepInputs,
): ValidationResult[] {
  const results: ValidationResult[] = [];
  if (inputs.stepId !== 'htf_poi') {
    results.push(
      failValidation(
        stepEntityId,
        'step-id-mismatch',
        `Expected stepId 'htf_poi', got '${inputs.stepId}'`,
      ),
    );
    return results;
  }

  const data = inputs.data;

  if (!data.poiLevels || data.poiLevels.length === 0) {
    results.push(
      failValidation(
        stepEntityId,
        'poi-levels-required',
        'At least one POI level must be identified.',
      ),
    );
  }

  if (!data.timeframeOfPOIIdentification) {
    results.push(
      failValidation(
        stepEntityId,
        'poi-timeframe-required',
        'Timeframe of POI identification must be specified.',
      ),
    );
  }

  if (!isFieldFilled(data.poiIdentificationNotes)) {
    results.push(
      failValidation(
        stepEntityId,
        'poi-notes-required',
        'POI identification notes must be provided.',
      ),
    );
  }

  return results;
}

/**
 * Validate the inputs for a POI Contact step.
 */
function validatePoiContactInputs(
  stepEntityId: StepEntityId,
  inputs: StepInputs,
): ValidationResult[] {
  const results: ValidationResult[] = [];
  if (inputs.stepId !== 'poi_contact') {
    results.push(
      failValidation(
        stepEntityId,
        'step-id-mismatch',
        `Expected stepId 'poi_contact', got '${inputs.stepId}'`,
      ),
    );
    return results;
  }

  const data = inputs.data;

  if (!data.contactStatus) {
    results.push(
      failValidation(
        stepEntityId,
        'contact-status-required',
        'Contact status must be specified.',
      ),
    );
  }

  return results;
}

/**
 * Validate the inputs for an Opposing Move step.
 */
function validateOpposingMoveInputs(
  stepEntityId: StepEntityId,
  inputs: StepInputs,
): ValidationResult[] {
  const results: ValidationResult[] = [];
  if (inputs.stepId !== 'opposing_move') {
    results.push(
      failValidation(
        stepEntityId,
        'step-id-mismatch',
        `Expected stepId 'opposing_move', got '${inputs.stepId}'`,
      ),
    );
    return results;
  }

  const data = inputs.data;

  if (!data.opposingMoveDirection) {
    results.push(
      failValidation(
        stepEntityId,
        'opposing-move-direction-required',
        'Opposing move direction must be specified.',
      ),
    );
  }

  if (!isFieldFilled(data.opposingMovePriceAction)) {
    results.push(
      failValidation(
        stepEntityId,
        'opposing-move-price-action-required',
        'Price action during opposing move must be described.',
      ),
    );
  }

  return results;
}

/**
 * Validate the inputs for a Drop to M15/M30 step.
 */
function validateDropToLowerTimeframeInputs(
  stepEntityId: StepEntityId,
  inputs: StepInputs,
): ValidationResult[] {
  const results: ValidationResult[] = [];
  if (inputs.stepId !== 'drop_to_m15_m30') {
    results.push(
      failValidation(
        stepEntityId,
        'step-id-mismatch',
        `Expected stepId 'drop_to_m15_m30', got '${inputs.stepId}'`,
      ),
    );
    return results;
  }

  const data = inputs.data;

  if (!data.lowerTimeframe) {
    results.push(
      failValidation(
        stepEntityId,
        'lower-timeframe-required',
        'Lower timeframe must be selected.',
      ),
    );
  }

  if (!data.alignmentCheck) {
    results.push(
      failValidation(
        stepEntityId,
        'alignment-check-required',
        'Alignment check result must be specified.',
      ),
    );
  }

  return results;
}

/**
 * Validate the inputs for a Floors and Ceilings step.
 */
function validateFloorsAndCeilingsInputs(
  stepEntityId: StepEntityId,
  inputs: StepInputs,
): ValidationResult[] {
  const results: ValidationResult[] = [];
  if (inputs.stepId !== 'floors_and_ceilings') {
    results.push(
      failValidation(
        stepEntityId,
        'step-id-mismatch',
        `Expected stepId 'floors_and_ceilings', got '${inputs.stepId}'`,
      ),
    );
    return results;
  }

  const data = inputs.data;

  if (
    (!data.floors || data.floors.length === 0) &&
    (!data.ceilings || data.ceilings.length === 0)
  ) {
    results.push(
      failValidation(
        stepEntityId,
        'floors-or-ceilings-required',
        'At least one floor or ceiling level must be identified.',
      ),
    );
  }

  return results;
}

/**
 * Validate the inputs for a Structural Shift step.
 */
function validateStructuralShiftInputs(
  stepEntityId: StepEntityId,
  inputs: StepInputs,
): ValidationResult[] {
  const results: ValidationResult[] = [];
  if (inputs.stepId !== 'structural_shift') {
    results.push(
      failValidation(
        stepEntityId,
        'step-id-mismatch',
        `Expected stepId 'structural_shift', got '${inputs.stepId}'`,
      ),
    );
    return results;
  }

  const data = inputs.data;

  if (!data.shiftType) {
    results.push(
      failValidation(
        stepEntityId,
        'shift-type-required',
        'Structural shift type must be specified (BOS, CHoCH, or MSS).',
      ),
    );
  }

  if (!data.directionOfShift) {
    results.push(
      failValidation(
        stepEntityId,
        'shift-direction-required',
        'Direction of shift must be specified.',
      ),
    );
  }

  if (!isFieldFilled(data.shiftDescription)) {
    results.push(
      failValidation(
        stepEntityId,
        'shift-description-required',
        'Shift description must be provided.',
      ),
    );
  }

  return results;
}

/**
 * Validate the inputs for a Break Confirmation step.
 */
function validateBreakConfirmationInputs(
  stepEntityId: StepEntityId,
  inputs: StepInputs,
): ValidationResult[] {
  const results: ValidationResult[] = [];
  if (inputs.stepId !== 'break_confirmation') {
    results.push(
      failValidation(
        stepEntityId,
        'step-id-mismatch',
        `Expected stepId 'break_confirmation', got '${inputs.stepId}'`,
      ),
    );
    return results;
  }

  const data = inputs.data;

  if (data.breakConfirmed === undefined || data.breakConfirmed === null) {
    results.push(
      failValidation(
        stepEntityId,
        'break-confirmed-required',
        'Break confirmation status must be specified.',
      ),
    );
  }

  if (!data.breakQuality) {
    results.push(
      failValidation(
        stepEntityId,
        'break-quality-required',
        'Break quality must be specified.',
      ),
    );
  }

  if (!data.candleCloseBeyondLevel) {
    results.push(
      failValidation(
        stepEntityId,
        'candle-close-required',
        'Candle close status beyond the level must be specified.',
      ),
    );
  }

  if (!data.timeSinceBreak) {
    results.push(
      failValidation(
        stepEntityId,
        'time-since-break-required',
        'Time since break must be specified.',
      ),
    );
  }

  return results;
}

/**
 * Validate the inputs for a Retest Confirmation step.
 */
function validateRetestConfirmationInputs(
  stepEntityId: StepEntityId,
  inputs: StepInputs,
): ValidationResult[] {
  const results: ValidationResult[] = [];
  if (inputs.stepId !== 'retest_confirmation') {
    results.push(
      failValidation(
        stepEntityId,
        'step-id-mismatch',
        `Expected stepId 'retest_confirmation', got '${inputs.stepId}'`,
      ),
    );
    return results;
  }

  const data = inputs.data;

  if (!data.retestOccurred) {
    results.push(
      failValidation(
        stepEntityId,
        'retest-status-required',
        'Retest status must be specified.',
      ),
    );
  }

  if (!data.levelRoleFlipped) {
    results.push(
      failValidation(
        stepEntityId,
        'level-role-flipped-required',
        'Level role flipped status must be specified.',
      ),
    );
  }

  return results;
}

/**
 * Validate the inputs for a Rejection Confirmation step.
 */
function validateRejectionConfirmationInputs(
  stepEntityId: StepEntityId,
  inputs: StepInputs,
): ValidationResult[] {
  const results: ValidationResult[] = [];
  if (inputs.stepId !== 'rejection_confirmation') {
    results.push(
      failValidation(
        stepEntityId,
        'step-id-mismatch',
        `Expected stepId 'rejection_confirmation', got '${inputs.stepId}'`,
      ),
    );
    return results;
  }

  const data = inputs.data;

  if (!data.rejectionObserved) {
    results.push(
      failValidation(
        stepEntityId,
        'rejection-status-required',
        'Rejection observation status must be specified.',
      ),
    );
  }

  if (!data.rejectionDirection) {
    results.push(
      failValidation(
        stepEntityId,
        'rejection-direction-required',
        'Rejection direction must be specified.',
      ),
    );
  }

  return results;
}

/**
 * Validate the inputs for a Trade Entry step.
 */
function validateTradeEntryInputs(
  stepEntityId: StepEntityId,
  inputs: StepInputs,
): ValidationResult[] {
  const results: ValidationResult[] = [];
  if (inputs.stepId !== 'trade_entry') {
    results.push(
      failValidation(
        stepEntityId,
        'step-id-mismatch',
        `Expected stepId 'trade_entry', got '${inputs.stepId}'`,
      ),
    );
    return results;
  }

  const data = inputs.data;

  if (data.entryPrice === undefined || data.entryPrice === null) {
    results.push(
      failValidation(
        stepEntityId,
        'entry-price-required',
        'Entry price must be specified.',
      ),
    );
  }

  if (!data.positionDirection) {
    results.push(
      failValidation(
        stepEntityId,
        'position-direction-required',
        'Position direction (LONG/SHORT) must be specified.',
      ),
    );
  }

  if (!isFieldFilled(data.positionSize)) {
    results.push(
      failValidation(
        stepEntityId,
        'position-size-required',
        'Position size must be specified.',
      ),
    );
  }

  if (data.stopLossPrice === undefined || data.stopLossPrice === null) {
    results.push(
      failValidation(
        stepEntityId,
        'stop-loss-price-required',
        'Stop loss price must be specified.',
      ),
    );
  }

  if (!isFieldFilled(data.stopLossBasis)) {
    results.push(
      failValidation(
        stepEntityId,
        'stop-loss-basis-required',
        'Stop loss basis must be provided. Reference the specific level that justifies your stop placement.',
      ),
    );
  }

  return results;
}

/**
 * Validate the inputs for a Scalp vs Hold step.
 */
function validateScalpVsHoldInputs(
  stepEntityId: StepEntityId,
  inputs: StepInputs,
): ValidationResult[] {
  const results: ValidationResult[] = [];
  if (inputs.stepId !== 'scalp_vs_hold') {
    results.push(
      failValidation(
        stepEntityId,
        'step-id-mismatch',
        `Expected stepId 'scalp_vs_hold', got '${inputs.stepId}'`,
      ),
    );
    return results;
  }

  const data = inputs.data;

  if (!data.managementDecision) {
    results.push(
      failValidation(
        stepEntityId,
        'management-decision-required',
        'Management decision (SCALP/HOLD) must be specified.',
      ),
    );
  }

  if (!isFieldFilled(data.primaryExitCriteria)) {
    results.push(
      failValidation(
        stepEntityId,
        'exit-criteria-required',
        'Primary exit criteria must be specified.',
      ),
    );
  }

  return results;
}

/**
 * Validate the inputs for a Journal and Score step.
 */
function validateJournalAndScoreInputs(
  stepEntityId: StepEntityId,
  inputs: StepInputs,
): ValidationResult[] {
  const results: ValidationResult[] = [];
  if (inputs.stepId !== 'journal_and_score') {
    results.push(
      failValidation(
        stepEntityId,
        'step-id-mismatch',
        `Expected stepId 'journal_and_score', got '${inputs.stepId}'`,
      ),
    );
    return results;
  }

  const data = inputs.data;

  if (!data.sessionOutcome) {
    results.push(
      failValidation(
        stepEntityId,
        'session-outcome-required',
        'Session outcome must be selected.',
      ),
    );
  }

  if (!isFieldFilled(data.processReflection)) {
    results.push(
      failValidation(
        stepEntityId,
        'process-reflection-required',
        'Process reflection must be provided.',
      ),
    );
  }

  if (!isFieldFilled(data.whatWentWell)) {
    results.push(
      failValidation(
        stepEntityId,
        'what-went-well-required',
        'Description of what went well must be provided.',
      ),
    );
  }

  if (!isFieldFilled(data.whatToImprove)) {
    results.push(
      failValidation(
        stepEntityId,
        'what-to-improve-required',
        'Description of what to improve must be provided.',
      ),
    );
  }

  if (!isFieldFilled(data.keyLesson)) {
    results.push(
      failValidation(
        stepEntityId,
        'key-lesson-required',
        'Key lesson must be provided.',
      ),
    );
  }

  return results;
}

// ============================================================
// Step Input Validator Dispatch
// ============================================================

/**
 * A map of stepId to its input validation function.
 */
type StepValidatorFn = (
  stepEntityId: StepEntityId,
  inputs: StepInputs,
) => ValidationResult[];

const STEP_VALIDATORS: Record<string, StepValidatorFn> = {
  htf_bias: validateHtfBiasInputs,
  htf_poi: validateHtfPoiInputs,
  poi_contact: validatePoiContactInputs,
  opposing_move: validateOpposingMoveInputs,
  drop_to_m15_m30: validateDropToLowerTimeframeInputs,
  floors_and_ceilings: validateFloorsAndCeilingsInputs,
  structural_shift: validateStructuralShiftInputs,
  break_confirmation: validateBreakConfirmationInputs,
  retest_confirmation: validateRetestConfirmationInputs,
  rejection_confirmation: validateRejectionConfirmationInputs,
  trade_entry: validateTradeEntryInputs,
  scalp_vs_hold: validateScalpVsHoldInputs,
  journal_and_score: validateJournalAndScoreInputs,
};

/**
 * Validate the inputs for a given step.
 *
 * Dispatches to the correct step-specific validator based on
 * the stepId carried inside the StepInputs discriminated union.
 *
 * @param stepEntityId  The entity id of the step being validated.
 * @param inputs  The step's input data.
 * @returns  An array of ValidationResult — one per validation rule.
 */
export function validateStepInputs(
  stepEntityId: StepEntityId,
  inputs: StepInputs,
): ValidationResult[] {
  const validator = STEP_VALIDATORS[inputs.stepId];
  if (!validator) {
    return [
      failValidation(
        stepEntityId,
        'unknown-step-id',
        `No validator found for step '${inputs.stepId}'.`,
        ValidationSeverity.ERROR,
      ),
    ];
  }
  return validator(stepEntityId, inputs);
}

// ============================================================
// Cross-Step Dependency Validation
// ============================================================

/**
 * Validate that all prerequisite steps for a given step are
 * completed, as declared by the dependency graph in the
 * WorkflowStepDefinition.
 *
 * @param steps  All 13 steps from the session.
 * @param stepId  The step whose dependencies to check.
 * @returns  Validation results — one per missing dependency.
 */
export function validateStepDependencies(
  steps: WorkflowStep[],
  stepId: WorkflowStepId,
): ValidationResult[] {
  const results: ValidationResult[] = [];
  const def = getWorkflowStep(stepId);

  const currentStep = steps.find((s) => s.stepId === stepId);
  if (!currentStep) {
    return results;
  }

  for (const depId of def.dependencies) {
    const depStep = steps.find((s) => s.stepId === depId);
    if (!depStep) {
      results.push(
        createValidationResult(
          currentStep.stepEntityId,
          `dependency-${depId}-missing`,
          false,
          `Required dependency step '${depId}' does not exist in the session.`,
          ValidationSeverity.ERROR,
        ),
      );
      continue;
    }

    if (depStep.status !== StepStatus.COMPLETED) {
      results.push(
        createValidationResult(
          currentStep.stepEntityId,
          `dependency-${depId}-not-completed`,
          false,
          `Prerequisite step '${depId}' must be COMPLETED before '${stepId}' can be started.`
          + ` Current status: ${depStep.status}.`,
          ValidationSeverity.ERROR,
        ),
      );
    }
  }

  return results;
}

/**
 * Validate a step's outputs for internal consistency.
 *
 * @param stepEntityId  The entity id of the step.
 * @param outputs  The step's output data.
 * @returns  Validation results for the output fields.
 */
export function validateStepOutputs(
  stepEntityId: StepEntityId,
  outputs: StepOutputs,
): ValidationResult[] {
  const results: ValidationResult[] = [];

  // Output consistency checks are cross-step and handled by the
  // consistency scoring in scoring.ts. Here we guard only the
  // basic structural invariants.

  if (!outputs.stepId) {
    results.push(
      failValidation(
        stepEntityId,
        'output-step-id-required',
        'Output must include a stepId.',
      ),
    );
  }

  if (!outputs.data) {
    results.push(
      failValidation(
        stepEntityId,
        'output-data-required',
        'Output data must be provided.',
      ),
    );
  }

  return results;
}
