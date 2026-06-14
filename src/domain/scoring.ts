// ============================================================
// src/domain/scoring.ts
//
// Session scoring module for the Trading Process Application.
//
// Implements the scoring formulas defined in SCORING_SPEC.md.
// Measures process adherence only — no PnL, no trade outcomes.
//
// Pure functions — no side effects, no storage.
// Deterministic — same session data always produces the same score.
// ============================================================

import {
  type AnalysisSession,
  type SessionScore,
  type WorkflowStep,
  type WorkflowStepId,
  type StepInputs,
  type JournalEntry,
  StepStatus,
  SessionStatus,
  type Timeframe,
} from './types';

// ============================================================
// Constants (from SCORING_SPEC.md §5.1)
// ============================================================

const TOTAL_STEPS = 13;
const OUT_OF_SEQUENCE_PENALTY = 10;
const INVALIDATION_PENALTY = 25;
const INCONSISTENCY_PENALTY = 15;
const MINIMUM_TIME_MULTIPLIER = 0.50;

// Weight of each scoring component (SCORING_SPEC.md §3.2)
const WORKFLOW_COMPLIANCE_WEIGHT = 0.30;
const STEP_COMPLETION_QUALITY_WEIGHT = 0.35;
const PROCESS_ADHERENCE_WEIGHT = 0.35;

// Sub-category weights for Workflow Compliance (§2.1)
const STEP_COVERAGE_WEIGHT = 0.50;
const SEQUENTIAL_COMPLETION_WEIGHT = 0.30;
const SESSION_COMPLETION_WEIGHT = 0.20;

// Dimension weights for per-step quality (§2.2)
const INPUT_COMPLETENESS_WEIGHT = 0.40;
const VALIDATION_PASS_RATE_WEIGHT = 0.30;
const TIME_APPROPRIATENESS_WEIGHT = 0.15;
const DEPTH_OF_ANALYSIS_WEIGHT = 0.15;

// Sub-category weights for Process Adherence (§2.3)
const INVALIDATION_FREQUENCY_WEIGHT = 0.40;
const JOURNAL_COMPLETENESS_WEIGHT = 0.30;
const CONSISTENCY_WEIGHT = 0.30;

// Default minimum time per step type (seconds), from §2.2
const DEFAULT_MINIMUM_TIME_SECONDS: Record<WorkflowStepId, number> = {
  htf_bias: 30,
  htf_poi: 60,
  poi_contact: 10,
  opposing_move: 30,
  drop_to_m15_m30: 30,
  floors_and_ceilings: 60,
  structural_shift: 30,
  break_confirmation: 30,
  retest_confirmation: 30,
  rejection_confirmation: 30,
  trade_entry: 30,
  scalp_vs_hold: 15,
  journal_and_score: 120,
};

// Fields to exclude from input-completeness counting.
// `priorStepEntityId` is system-managed, not a trader analytical input.
const SYSTEM_FIELDS = new Set(['priorStepEntityId']);

// Minimum character count for "substantive content" in free-text fields.
const SUBSTANTIVE_MIN_CHARS = 3;

// ============================================================
// Helpers
// ============================================================

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function countCompletedSteps(steps: WorkflowStep[]): number {
  return steps.filter((s) => s.status === StepStatus.COMPLETED).length;
}

function countStepsInStatus(steps: WorkflowStep[], status: StepStatus): number {
  return steps.filter((s) => s.status === status).length;
}

/**
 * Check whether a value is "substantive" — non-null, non-empty
 * and for strings, above a minimum character threshold.
 */
function isSubstantive(value: unknown): boolean {
  if (value === null || value === undefined) {
    return false;
  }
  if (typeof value === 'string') {
    return value.trim().length >= SUBSTANTIVE_MIN_CHARS;
  }
  if (typeof value === 'number' && !Number.isNaN(value)) {
    return true;
  }
  if (Array.isArray(value)) {
    return value.length > 0;
  }
  if (typeof value === 'boolean') {
    return true;
  }
  // Date objects
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return true;
  }
  // Enum values (already strings at runtime)
  if (typeof value === 'string') {
    return value.length > 0;
  }
  return true;
}

/**
 * Count the substantive fields in a step's input data object,
 * excluding system-managed fields.
 */
function countSubstantiveFields(inputs: StepInputs): {
  filled: number;
  total: number;
} {
  const data = inputs.data as unknown as Record<string, unknown>;
  const keys = Object.keys(data).filter((k) => !SYSTEM_FIELDS.has(k));
  const total = keys.length;
  const filled = keys.filter((k) => isSubstantive(data[k])).length;
  return { filled, total };
}

/**
 * Count the substantive fields in a journal entry's text fields.
 */
function countJournalFields(entry: JournalEntry): Record<string, number> {
  const fields: Record<string, string | null> = {
    processReflection: entry.processReflection,
    emotionalState: entry.emotionalState,
    whatWentWell: entry.whatWentWell,
    whatToImprove: entry.whatToImprove,
    keyLesson: entry.keyLesson,
  };

  const result: Record<string, number> = {};
  for (const [field, value] of Object.entries(fields)) {
    if (value && value.trim().length > 0) {
      // Base 100 for non-empty
      result[field] = 100;
      // Bonus for substantive content (>= 100 chars)
      // whatWentWell, whatToImprove: +10 if >= 100 chars
      // keyLesson: bonus already handled, but we add +10 for substance
      // per spec: What Went Well Substantive (≥100 chars): +10 bonus
      // What To Improve Substantive (≥100 chars): +10 bonus
      // Key Lesson Specific (names specific step/behavior): +10 bonus
      if (
        (field === 'whatWentWell' || field === 'whatToImprove') &&
        value.trim().length >= 100
      ) {
        result[field] = 110;
      }
      if (field === 'keyLesson' && value.trim().length >= 50) {
        // Heuristic: 50+ chars likely names a specific step/behavior
        result[field] = 110;
      }
    } else {
      result[field] = 0;
    }
  }
  return result;
}

/**
 * Get the completed step entity for a given WorkflowStepId,
 * returning the outputs for cross-step consistency checks.
 * Returns undefined if the step is not completed.
 */
function getCompletedStepData(
  steps: WorkflowStep[],
  stepId: WorkflowStepId,
): WorkflowStep | undefined {
  return steps.find(
    (s) => s.stepId === stepId && s.status === StepStatus.COMPLETED,
  );
}

// ============================================================
// Component 1: Workflow Compliance (SCORING_SPEC.md §2.1)
// ============================================================

interface WorkflowComplianceResult {
  score: number;
  stepCoverage: number;
  sequentialCompletion: number;
  sessionCompletion: number;
}

function calculateWorkflowCompliance(
  session: AnalysisSession,
): WorkflowComplianceResult {
  const completedSteps = countCompletedSteps(session.steps);

  // stepCoverage = (completedSteps / 13) × 100
  const stepCoverage = (completedSteps / TOTAL_STEPS) * 100;

  // sequentialCompletion — in a properly functioning state machine,
  // out-of-sequence attempts cannot happen. We check anyway:
  // look for any step in AVAILABLE or IN_PROGRESS that has a prior
  // step not yet completed.
  let outOfSequenceCount = 0;
  for (let i = 0; i < session.steps.length; i++) {
    if (session.steps[i].status !== StepStatus.COMPLETED &&
        session.steps[i].status !== StepStatus.LOCKED) {
      // This step is or was active. Check that all prior are completed.
      for (let j = 0; j < i; j++) {
        if (session.steps[j].status !== StepStatus.COMPLETED) {
          outOfSequenceCount++;
          break; // Count at most one per step
        }
      }
    }
  }
  const sequentialCompletion = Math.max(
    0,
    100 - outOfSequenceCount * OUT_OF_SEQUENCE_PENALTY,
  );

  // sessionCompletion = 100 if COMPLETED, 0 otherwise
  const sessionCompletion =
    session.status === SessionStatus.COMPLETED ? 100 : 0;

  // workflowComplianceScore = (stepCoverage × 0.50) + (sequentialCompletion × 0.30) + (sessionCompletion × 0.20)
  const score =
    stepCoverage * STEP_COVERAGE_WEIGHT +
    sequentialCompletion * SEQUENTIAL_COMPLETION_WEIGHT +
    sessionCompletion * SESSION_COMPLETION_WEIGHT;

  return {
    score: clamp(score, 0, 100),
    stepCoverage,
    sequentialCompletion,
    sessionCompletion,
  };
}

// ============================================================
// Component 2: Step Completion Quality (SCORING_SPEC.md §2.2)
// ============================================================

interface StepCompletionQualityResult {
  score: number;
  perStepScores: Partial<Record<WorkflowStepId, number>>;
}

/**
 * Compute the time-appropriateness score for a step.
 */
function calculateTimeScore(
  step: WorkflowStep,
  stepId: WorkflowStepId,
): number {
  if (!step.startedAt || !step.completedAt) {
    return 0;
  }

  const actualTimeSeconds =
    (step.completedAt.getTime() - step.startedAt.getTime()) / 1000;
  const minimumTime = DEFAULT_MINIMUM_TIME_SECONDS[stepId];

  if (actualTimeSeconds < minimumTime) {
    // Penalty — completed too fast
    return (actualTimeSeconds / minimumTime) * 50;
  }

  return 100;
}

/**
 * Compute the validation pass rate for a step.
 * The step's validationResults track individual validation checks.
 * We count those that passed on first attempt divisively.
 *
 * Without explicit first-attempt tracking, we use a heuristic:
 * passed-on-first = validations where every prior validation in the
 * same step also passed (monotonic). For simplicity, we count the
 * ratio of passed / total.
 */
function calculateValidationPassRate(step: WorkflowStep): number {
  const total = step.validationResults.length;
  if (total === 0) {
    // No validations recorded — assume all passed (neutral scoring)
    return 100;
  }

  const passed = step.validationResults.filter((v) => v.passed).length;
  return (passed / total) * 100;
}

/**
 * Compute the depth-of-analysis score for a step.
 *
 * Uses a heuristic based on free-text field content:
 * - Baseline score of 70 for meeting all minimum requirements.
 * - Increments of 5-10 for indicators of above-minimum depth.
 * - Maximum of 100.
 */
function calculateDepthScore(
  step: WorkflowStep,
  stepId: WorkflowStepId,
): number {
  if (!step.inputs) {
    return 0;
  }

  const data = step.inputs.data as unknown as Record<string, unknown>;
  const textFields = Object.entries(data).filter(
    ([key, value]) =>
      !SYSTEM_FIELDS.has(key) &&
      typeof value === 'string' &&
      value.trim().length > 0,
  );

  if (textFields.length === 0) {
    return 0;
  }

  // Baseline: at least one non-empty text field beyond minimum
  let score = 70;

  // +10 if any field exceeds 50 characters
  if (textFields.some(([, value]) => (value as string).length > 50)) {
    score += 10;
  }

  // +10 if any field exceeds 150 characters (detailed description)
  if (textFields.some(([, value]) => (value as string).length > 150)) {
    score += 10;
  }

  // +10 if there are 3+ text fields with content
  if (textFields.length >= 3) {
    score += 10;
  }

  return clamp(score, 0, 100);
}

/**
 * Compute the per-step quality score for a single step.
 */
function calculatePerStepQuality(step: WorkflowStep): number {
  if (step.status !== StepStatus.COMPLETED) {
    return 0;
  }

  const stepId = step.stepId;

  // Input completeness
  const { filled, total } = step.inputs
    ? countSubstantiveFields(step.inputs)
    : { filled: 0, total: 0 };
  const inputCompleteness = total > 0 ? (filled / total) * 100 : 0;

  // Validation pass rate
  const firstAttemptPassRate = calculateValidationPassRate(step);

  // Time appropriateness
  const timeScore = calculateTimeScore(step, stepId);

  // Depth of analysis
  const depthScore = calculateDepthScore(step, stepId);

  // Per-step quality
  const score =
    inputCompleteness * INPUT_COMPLETENESS_WEIGHT +
    firstAttemptPassRate * VALIDATION_PASS_RATE_WEIGHT +
    timeScore * TIME_APPROPRIATENESS_WEIGHT +
    depthScore * DEPTH_OF_ANALYSIS_WEIGHT;

  return clamp(score, 0, 100);
}

function calculateStepCompletionQuality(
  session: AnalysisSession,
): StepCompletionQualityResult {
  const perStepScores: Partial<Record<WorkflowStepId, number>> = {};

  for (const step of session.steps) {
    const quality = calculatePerStepQuality(step);
    perStepScores[step.stepId] = round2(quality);
  }

  // Average across all 13 steps.
  // For abandoned sessions, only completed steps contribute (§4.1).
  if (session.status === SessionStatus.ABANDONED) {
    const completedSteps = session.steps.filter(
      (s) => s.status === StepStatus.COMPLETED,
    );
    const average =
      completedSteps.length > 0
        ? completedSteps.reduce(
            (sum, s) => sum + (perStepScores[s.stepId] ?? 0),
            0,
          ) / completedSteps.length
        : 0;
    return { score: round2(clamp(average, 0, 100)), perStepScores };
  }

  const sum = session.steps.reduce(
    (acc, s) => acc + (perStepScores[s.stepId] ?? 0),
    0,
  );
  const average = sum / TOTAL_STEPS;
  return { score: round2(clamp(average, 0, 100)), perStepScores };
}

// ============================================================
// Component 3: Process Adherence (SCORING_SPEC.md §2.3)
// ============================================================

interface ProcessAdherenceResult {
  score: number;
  invalidationScore: number;
  journalScore: number;
  consistencyScore: number;
}

/**
 * Calculate the journal completeness score.
 */
function calculateJournalScore(session: AnalysisSession): number {
  if (session.journalEntries.length === 0) {
    return 0;
  }

  // Use the latest journal entry
  const entry = session.journalEntries[session.journalEntries.length - 1];
  const fieldScores = countJournalFields(entry);

  // Weights per §2.3 Journal Completeness table
  const weights: Record<string, number> = {
    processReflection: 0.25,
    emotionalState: 0.20,
    whatWentWell: 0.25,
    whatToImprove: 0.25,
    keyLesson: 0.25,
  };

  let totalWeight = 0;
  let weightedSum = 0;

  for (const [field, weight] of Object.entries(weights)) {
    const score = fieldScores[field] ?? 0;
    weightedSum += score * weight;
    totalWeight += weight;
  }

  // Normalize by total weight and cap at 100
  return clamp(
    totalWeight > 0 ? weightedSum / totalWeight : 0,
    0,
    100,
  );
}

/**
 * Run cross-step consistency checks.
 *
 * Each inconsistency found subtracts INCONSISTENCY_PENALTY from a
 * base of 100, with a minimum of 0.
 */
function calculateConsistencyScore(session: AnalysisSession): number {
  const steps = session.steps;
  let inconsistencies = 0;

  // Check 1: HTF Bias direction consistent with POI level types.
  const biasStep = getCompletedStepData(steps, 'htf_bias');
  const poiStep = getCompletedStepData(steps, 'htf_poi');
  if (biasStep?.outputs && poiStep?.outputs) {
    // Basic check: bias direction should semantically align with POI
    // level identification. We check that POI levels were identified
    // (non-empty) when bias is non-NEUTRAL.
    const biasOutput = biasStep.outputs.data as { biasDirection?: string };
    const poiOutput = poiStep.outputs.data as {
      poiLevels?: Array<unknown>;
    };
    if (
      biasOutput.biasDirection === 'NEUTRAL' &&
      poiOutput.poiLevels &&
      poiOutput.poiLevels.length > 0
    ) {
      // NEUTRAL bias with identified POI levels is inconsistent
      inconsistencies++;
    }
  }

  // Check 2: Break direction (Step 8) aligns with structural shift (Step 7).
  const shiftStep = getCompletedStepData(steps, 'structural_shift');
  const breakStep = getCompletedStepData(steps, 'break_confirmation');
  if (shiftStep?.outputs && breakStep?.outputs) {
    const shiftOutput = shiftStep.outputs.data as {
      directionOfShift?: string;
    };
    const breakOutput = breakStep.outputs.data as {
      breakConfirmed?: boolean;
    };
    if (
      shiftOutput.directionOfShift &&
      breakOutput.breakConfirmed === false
    ) {
      // Structural shift identified but break not confirmed — potential inconsistency
      inconsistencies++;
    }
  }

  // Check 3: Rejection direction aligns with HTF Bias.
  const rejectionStep = getCompletedStepData(steps, 'rejection_confirmation');
  if (biasStep?.outputs && rejectionStep?.outputs) {
    const biasOutput = biasStep.outputs.data as { biasDirection?: string };
    const rejectionOutput = rejectionStep.outputs.data as {
      rejectionDirection?: string;
    };
    if (
      biasOutput.biasDirection &&
      rejectionOutput.rejectionDirection &&
      biasOutput.biasDirection !== 'NEUTRAL' &&
      rejectionOutput.rejectionDirection !== 'SIDEWAYS'
    ) {
      // Both have directional values — they should be the same.
      // BULLISH bias → rejectionDirection should also be BULLISH
      // BEARISH bias → rejectionDirection should also be BEARISH
      // If mismatch, that's an inconsistency
      if (
        (biasOutput.biasDirection === 'BULLISH' &&
          rejectionOutput.rejectionDirection !== 'BULLISH') ||
        (biasOutput.biasDirection === 'BEARISH' &&
          rejectionOutput.rejectionDirection !== 'BEARISH')
      ) {
        inconsistencies++;
      }
    }
  }

  // Check 4: Trade direction consistent with overall bias.
  const tradeStep = getCompletedStepData(steps, 'trade_entry');
  if (biasStep?.outputs && tradeStep?.inputs) {
    const biasOutput = biasStep.outputs.data as { biasDirection?: string };
    const tradeInput = tradeStep.inputs.data as {
      positionDirection?: string;
    };
    if (
      biasOutput.biasDirection &&
      tradeInput.positionDirection &&
      biasOutput.biasDirection !== 'NEUTRAL'
    ) {
      if (
        (biasOutput.biasDirection === 'BULLISH' &&
          tradeInput.positionDirection === 'SHORT') ||
        (biasOutput.biasDirection === 'BEARISH' &&
          tradeInput.positionDirection === 'LONG')
      ) {
        inconsistencies++;
      }
    }
  }

  // Check 5: Stop loss placement references a valid level from floors_and_ceilings.
  const floorsStep = getCompletedStepData(steps, 'floors_and_ceilings');
  if (floorsStep?.outputs && tradeStep?.inputs) {
    const tradeInput = tradeStep.inputs.data as {
      stopLossBasis?: string;
    };
    if (
      tradeInput.stopLossBasis &&
      tradeInput.stopLossBasis.trim().length < 10
    ) {
      // Stop loss basis is too vague to reference a real level
      inconsistencies++;
    }
  }

  const score = Math.max(0, 100 - inconsistencies * INCONSISTENCY_PENALTY);
  return score;
}

function calculateProcessAdherence(
  session: AnalysisSession,
): ProcessAdherenceResult {
  // Invalidation frequency score
  const invalidationScore = Math.max(
    0,
    100 - session.invalidationCount * INVALIDATION_PENALTY,
  );

  // Journal completeness score
  const journalScore = calculateJournalScore(session);

  // Consistency score
  const consistencyScore = calculateConsistencyScore(session);

  // Process adherence score
  const score =
    invalidationScore * INVALIDATION_FREQUENCY_WEIGHT +
    journalScore * JOURNAL_COMPLETENESS_WEIGHT +
    consistencyScore * CONSISTENCY_WEIGHT;

  return {
    score: clamp(score, 0, 100),
    invalidationScore,
    journalScore,
    consistencyScore,
  };
}

// ============================================================
// Public API
// ============================================================

/**
 * Calculate the process-adherence score for a completed or
 * in-progress session.
 *
 * Implements all formulas from SCORING_SPEC.md Sections 2 and 3.
 *
 * The scoring algorithm is:
 *   1. Workflow Compliance (30%) — step coverage, sequential
 *      completion, session completion.
 *   2. Step Completion Quality (35%) — per-step quality averaged
 *      across all steps.
 *   3. Process Adherence (35%) — invalidation frequency, journal
 *      completeness, cross-step consistency.
 *
 * For abandoned sessions (§4.1):
 *   - Step coverage uses completed/total ratio.
 *   - Quality average uses only completed steps.
 *   - Journal score is 0 (no journal written).
 *   - Consistency checks use only completed steps.
 *
 * @param session  The session to score (must have at least one step).
 * @returns         A SessionScore value object.
 */
export function calculateScore(session: AnalysisSession): SessionScore {
  const wc = calculateWorkflowCompliance(session);
  const scq = calculateStepCompletionQuality(session);
  const pa = calculateProcessAdherence(session);

  // Total score formula (§3.1)
  const totalScore = clamp(
    wc.score * WORKFLOW_COMPLIANCE_WEIGHT +
      scq.score * STEP_COMPLETION_QUALITY_WEIGHT +
      pa.score * PROCESS_ADHERENCE_WEIGHT,
    0,
    100,
  );

  // Invalidation penalty for display (§2.3)
  const invalidationPenalty = Math.min(
    50,
    session.invalidationCount * INVALIDATION_PENALTY,
  );

  return {
    sessionId: session.sessionId,
    totalScore: round2(totalScore),
    workflowComplianceScore: round2(wc.score),
    stepCompletionQualityScore: round2(scq.score),
    processAdherenceScore: round2(pa.score),
    invalidationPenalty,
    perStepScores: scq.perStepScores,
    scoredAt: new Date(),
  };
}
