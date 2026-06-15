// ============================================================
// src/domain/types.ts
//
// Domain type definitions for the Trading Process Application.
// Derived from DOMAIN_MODEL.md and WORKFLOW_SPEC.md.
//
// This is the single source of truth for all domain types.
// No other file may redefine these types.
//
// IMPORTANT: Workflow ORDERING is NOT encoded in this file.
// Workflow ordering exists ONLY in workflow.ts.
// ============================================================

// ============================================================
// 0. Import Instrument Type
// ============================================================

import type { InstrumentType } from '../instruments';

// ============================================================
// 1. Branded ID Types
// ============================================================

/** Unique identifier for an AnalysisSession aggregate. */
export type SessionId = string & { readonly __brand: 'SessionId' };

/** Unique identifier for a WorkflowStep entity instance within a session. */
export type StepEntityId = string & { readonly __brand: 'StepEntityId' };

/** Unique identifier for a JournalEntry entity. */
export type JournalId = string & { readonly __brand: 'JournalId' };

/** Unique identifier for a ValidationResult. */
export type ValidationId = string & { readonly __brand: 'ValidationId' };

// ============================================================
// 2. Workflow Step Identifiers
//
// WorkflowStepId is a string-literal union of all 13 mentor
// workflow step identifiers. It identifies WHAT step this is,
// not its position in the workflow sequence.
//
// The ORDER of workflow steps is defined EXCLUSIVELY in
// workflow.ts. This type definition does not encode order.
// ============================================================

export type WorkflowStepId =
  | 'break_confirmation'
  | 'drop_to_m15_m30'
  | 'floors_and_ceilings'
  | 'htf_bias'
  | 'htf_poi'
  | 'journal_and_score'
  | 'opposing_move'
  | 'poi_contact'
  | 'rejection_confirmation'
  | 'retest_confirmation'
  | 'scalp_vs_hold'
  | 'structural_shift'
  | 'trade_entry';

// ============================================================
// 3. Enums
// ============================================================

/** Valid states for a single WorkflowStep. */
export enum StepStatus {
  LOCKED = 'LOCKED',
  AVAILABLE = 'AVAILABLE',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  INVALIDATED = 'INVALIDATED',
}

/** Valid states for an AnalysisSession. */
export enum SessionStatus {
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  ABANDONED = 'ABANDONED',
}

/**
 * Process-focused session outcomes.
 * These are NOT PnL outcomes. No profit/loss values are permitted.
 */
export enum SessionOutcome {
  SETUP_PLAYED_OUT_AS_PLANNED = 'SETUP_PLAYED_OUT_AS_PLANNED',
  SETUP_DID_NOT_PLAY_OUT_AS_PLANNED = 'SETUP_DID_NOT_PLAY_OUT_AS_PLANNED',
  PROCESS_FOLLOWED_NO_TRADE_TAKEN = 'PROCESS_FOLLOWED_NO_TRADE_TAKEN',
  SESSION_ABANDONED = 'SESSION_ABANDONED',
  EARLY_EXIT = 'EARLY_EXIT',
}

export enum ValidationSeverity {
  ERROR = 'ERROR',
  WARNING = 'WARNING',
  INFO = 'INFO',
}

export enum BiasDirection {
  BULLISH = 'BULLISH',
  BEARISH = 'BEARISH',
  NEUTRAL = 'NEUTRAL',
}

export enum ConfidenceLevel {
  HIGH = 'HIGH',
  MEDIUM = 'MEDIUM',
  LOW = 'LOW',
}

export enum ContactStatus {
  CONTACTED = 'CONTACTED',
  APPROACHING = 'APPROACHING',
  NOT_YET = 'NOT_YET',
  INVALIDATION = 'INVALIDATION',
}

export enum OpposingMoveDirection {
  UP = 'UP',
  DOWN = 'DOWN',
  SIDEWAYS = 'SIDEWAYS',
}

export enum AlignmentStatus {
  YES = 'YES',
  NO = 'NO',
  PARTIAL = 'PARTIAL',
}

export enum ShiftType {
  BOS = 'BOS',
  CHOCH = 'CHoCH',
  MSS = 'MSS',
}

export enum ShiftDirection {
  BULLISH = 'BULLISH',
  BEARISH = 'BEARISH',
}

export enum BreakQuality {
  CLEAN = 'CLEAN',
  MESSY = 'MESSY',
  INDECISIVE = 'INDECISIVE',
}

export enum CandleCloseStatus {
  YES = 'YES',
  NO = 'NO',
  PARTIAL = 'PARTIAL',
}

export enum ObservationDuration {
  SHORT = 'SHORT',
  MODERATE = 'MODERATE',
  EXTENDED = 'EXTENDED',
}

export enum RetestStatus {
  YES = 'YES',
  NO = 'NO',
  IN_PROGRESS = 'IN_PROGRESS',
}

export enum RetestQuality {
  CLEAN = 'CLEAN',
  MESSY = 'MESSY',
  NO_CLEAR_RETEST = 'NO_CLEAR_RETEST',
}

export enum LevelRoleFlipped {
  YES = 'YES',
  NO = 'NO',
  PARTIAL = 'PARTIAL',
}

export enum RejectionStatus {
  YES = 'YES',
  NO = 'NO',
  IN_PROGRESS = 'IN_PROGRESS',
}

export enum RejectionQuality {
  CLEAR = 'CLEAR',
  MODERATE = 'MODERATE',
  UNCLEAR = 'UNCLEAR',
}

export enum TradeDirection {
  LONG = 'LONG',
  SHORT = 'SHORT',
}

export enum ManagementDecision {
  SCALP = 'SCALP',
  HOLD = 'HOLD',
}

export enum PoiLevelType {
  ORDER_BLOCK = 'ORDER_BLOCK',
  SUPPLY_ZONE = 'SUPPLY_ZONE',
  DEMAND_ZONE = 'DEMAND_ZONE',
  FAIR_VALUE_GAP = 'FAIR_VALUE_GAP',
  SUPPORT = 'SUPPORT',
  RESISTANCE = 'RESISTANCE',
  LIQUIDITY_LEVEL = 'LIQUIDITY_LEVEL',
}

export enum LevelStrength {
  STRONG = 'STRONG',
  MODERATE = 'MODERATE',
  WEAK = 'WEAK',
}

export enum FloorCeilingType {
  SWING_LOW = 'SWING_LOW',
  SWING_HIGH = 'SWING_HIGH',
  ORDER_BLOCK = 'ORDER_BLOCK',
  LIQUIDITY_LEVEL = 'LIQUIDITY_LEVEL',
}

export enum StepDirection {
  BULLISH = 'BULLISH',
  BEARISH = 'BEARISH',
  SIDEWAYS = 'SIDEWAYS',
}

// ============================================================
// 4. Supporting Value Types
// ============================================================

export type Timeframe = 'M1' | 'M5' | 'M15' | 'M30' | 'H1' | 'H4' | 'D1' | 'W1' | 'MN';

export const VALID_TIMEFRAMES: readonly Timeframe[] = [
  'M1', 'M5', 'M15', 'M30', 'H1', 'H4', 'D1', 'W1', 'MN',
] as const;

export interface PoiLevel {
  levelType: PoiLevelType;
  priceUpper: number;
  priceLower: number;
  description: string;
}

export interface FloorCeilingLevel {
  price: number;
  strength: LevelStrength;
  type: FloorCeilingType;
  description: string;
}

// ============================================================
// 5. Step-Specific Input Types
// ============================================================

// --- 'htf_bias' ---
export interface HtfBiasInputs {
  instrument: InstrumentType;
  higherTimeframe: Timeframe;
  biasDirection: BiasDirection;
  basisFromPriceAction: string;
  confidenceLevel: ConfidenceLevel;
  timestamp: Date;
}

// --- 'htf_poi' ---
export interface HtfPoiInputs {
  priorStepEntityId: StepEntityId;
  poiLevels: PoiLevel[];
  timeframeOfPOIIdentification: Timeframe;
  poiIdentificationNotes: string;
}

// --- 'poi_contact' ---
export interface PoiContactInputs {
  priorStepEntityId: StepEntityId;
  contactStatus: ContactStatus;
  contactPriceLevel: number | null;
  priceActionAtContact: string | null;
  contactTimestamp: Date | null;
  postContactObservation: string | null;
}

// --- 'opposing_move' ---
export interface OpposingMoveInputs {
  priorStepEntityId: StepEntityId;
  opposingMoveDirection: OpposingMoveDirection;
  opposingMoveMagnitude: string;
  opposingMovePriceAction: string;
  opposingMoveConfirmed: boolean;
  movingToLowerTimeframe: boolean;
}

// --- 'drop_to_m15_m30' ---
export interface DropToLowerTimeframeInputs {
  priorStepEntityId: StepEntityId;
  lowerTimeframe: Timeframe;
  lowerTimeframeStructure: string;
  alignmentCheck: AlignmentStatus;
  executableLevelIdentified: boolean;
}

// --- 'floors_and_ceilings' ---
export interface FloorsAndCeilingsInputs {
  priorStepEntityId: StepEntityId;
  floors: FloorCeilingLevel[];
  ceilings: FloorCeilingLevel[];
  currentPositionRelativeToLevels: string;
}

// --- 'structural_shift' ---
export interface StructuralShiftInputs {
  priorStepEntityId: StepEntityId;
  marketStructurePriorToShift: string;
  shiftIdentification: string;
  shiftType: ShiftType;
  levelBroken: string;
  shiftDescription: string;
  directionOfShift: ShiftDirection;
}

// --- 'break_confirmation' ---
export interface BreakConfirmationInputs {
  priorStepEntityId: StepEntityId;
  breakConfirmed: boolean;
  breakEvidence: string | null;
  breakQuality: BreakQuality;
  candleCloseBeyondLevel: CandleCloseStatus;
  timeSinceBreak: ObservationDuration;
}

// --- 'retest_confirmation' ---
export interface RetestConfirmationInputs {
  priorStepEntityId: StepEntityId;
  retestOccurred: RetestStatus;
  levelRetested: string | null;
  retestPriceAction: string | null;
  retestQuality: RetestQuality | null;
  levelRoleFlipped: LevelRoleFlipped;
  confirmation: boolean;
}

// --- 'rejection_confirmation' ---
export interface RejectionConfirmationInputs {
  priorStepEntityId: StepEntityId;
  rejectionObserved: RejectionStatus;
  rejectionEvidence: string | null;
  rejectionQuality: RejectionQuality | null;
  rejectionDirection: StepDirection;
  rejectionConfirmation: boolean;
  readyForEntry: boolean;
}

// --- 'trade_entry' ---
export interface TradeEntryInputs {
  priorStepEntityId: StepEntityId;
  entryPrice: number;
  positionDirection: TradeDirection;
  positionSize: string;
  stopLossPrice: number;
  stopLossBasis: string;
  takeProfitPrice: number | null;
  takeProfitBasis: string | null;
  entryTimestamp: Date;
  entryRationale: string;
}

// --- 'scalp_vs_hold' ---
export interface ScalpVsHoldInputs {
  priorStepEntityId: StepEntityId;
  managementDecision: ManagementDecision;
  decisionRationale: string;
  scalpTarget: number | null;
  holdTargetRange: string | null;
  primaryExitCriteria: string;
  adjustmentPlan: string | null;
}

// --- 'journal_and_score' ---
export interface JournalAndScoreInputs {
  priorStepEntityId: StepEntityId;
  sessionOutcome: SessionOutcome;
  processReflection: string;
  emotionalState: string | null;
  whatWentWell: string;
  whatToImprove: string;
  keyLesson: string;
}

// ============================================================
// 6. Step-Specific Output Types
// ============================================================

export interface HtfBiasOutputs {
  biasDirection: BiasDirection;
  basisFromPriceAction: string;
  confidenceLevel: ConfidenceLevel;
}

export interface HtfPoiOutputs {
  poiLevels: PoiLevel[];
  timeframeOfPOIIdentification: Timeframe;
}

export interface PoiContactOutputs {
  contactStatus: ContactStatus;
  contactPriceLevel: number | null;
  priceActionAtContact: string | null;
}

export interface OpposingMoveOutputs {
  opposingMoveDirection: OpposingMoveDirection;
  opposingMoveMagnitude: string;
  opposingMoveConfirmed: boolean;
  movingToLowerTimeframe: boolean;
}

export interface DropToLowerTimeframeOutputs {
  lowerTimeframe: Timeframe;
  lowerTimeframeStructure: string;
  alignmentCheck: AlignmentStatus;
  executableLevelIdentified: boolean;
}

export interface FloorsAndCeilingsOutputs {
  floors: FloorCeilingLevel[];
  ceilings: FloorCeilingLevel[];
  currentPositionRelativeToLevels: string;
}

export interface StructuralShiftOutputs {
  shiftType: ShiftType;
  levelBroken: string;
  shiftDescription: string;
  directionOfShift: ShiftDirection;
}

export interface BreakConfirmationOutputs {
  breakConfirmed: boolean;
  breakQuality: BreakQuality;
  candleCloseBeyondLevel: CandleCloseStatus;
}

export interface RetestConfirmationOutputs {
  retestOccurred: RetestStatus;
  levelRetested: string | null;
  retestQuality: RetestQuality | null;
  levelRoleFlipped: LevelRoleFlipped;
  confirmation: boolean;
}

export interface RejectionConfirmationOutputs {
  rejectionObserved: RejectionStatus;
  rejectionQuality: RejectionQuality | null;
  rejectionDirection: StepDirection;
  rejectionConfirmation: boolean;
  readyForEntry: boolean;
}

export interface TradeEntryOutputs {
  entryPrice: number;
  positionDirection: TradeDirection;
  positionSize: string;
  stopLossPrice: number;
  stopLossBasis: string;
  takeProfitPrice: number | null;
  takeProfitBasis: string | null;
  entryTimestamp: Date;
  entryRationale: string;
}

export interface ScalpVsHoldOutputs {
  managementDecision: ManagementDecision;
  decisionRationale: string;
  scalpTarget: number | null;
  holdTargetRange: string | null;
  primaryExitCriteria: string;
}

export interface JournalAndScoreOutputs {
  sessionOutcome: SessionOutcome;
  processReflection: string;
  emotionalState: string | null;
  whatWentWell: string;
  whatToImprove: string;
  keyLesson: string;
}

// ============================================================
// 7. Polymorphic Input/Output Union Types
// ============================================================

export type StepInputs =
  | { stepId: 'htf_bias'; data: HtfBiasInputs }
  | { stepId: 'htf_poi'; data: HtfPoiInputs }
  | { stepId: 'poi_contact'; data: PoiContactInputs }
  | { stepId: 'opposing_move'; data: OpposingMoveInputs }
  | { stepId: 'drop_to_m15_m30'; data: DropToLowerTimeframeInputs }
  | { stepId: 'floors_and_ceilings'; data: FloorsAndCeilingsInputs }
  | { stepId: 'structural_shift'; data: StructuralShiftInputs }
  | { stepId: 'break_confirmation'; data: BreakConfirmationInputs }
  | { stepId: 'retest_confirmation'; data: RetestConfirmationInputs }
  | { stepId: 'rejection_confirmation'; data: RejectionConfirmationInputs }
  | { stepId: 'trade_entry'; data: TradeEntryInputs }
  | { stepId: 'scalp_vs_hold'; data: ScalpVsHoldInputs }
  | { stepId: 'journal_and_score'; data: JournalAndScoreInputs };

export type StepOutputs =
  | { stepId: 'htf_bias'; data: HtfBiasOutputs }
  | { stepId: 'htf_poi'; data: HtfPoiOutputs }
  | { stepId: 'poi_contact'; data: PoiContactOutputs }
  | { stepId: 'opposing_move'; data: OpposingMoveOutputs }
  | { stepId: 'drop_to_m15_m30'; data: DropToLowerTimeframeOutputs }
  | { stepId: 'floors_and_ceilings'; data: FloorsAndCeilingsOutputs }
  | { stepId: 'structural_shift'; data: StructuralShiftOutputs }
  | { stepId: 'break_confirmation'; data: BreakConfirmationOutputs }
  | { stepId: 'retest_confirmation'; data: RetestConfirmationOutputs }
  | { stepId: 'rejection_confirmation'; data: RejectionConfirmationOutputs }
  | { stepId: 'trade_entry'; data: TradeEntryOutputs }
  | { stepId: 'scalp_vs_hold'; data: ScalpVsHoldOutputs }
  | { stepId: 'journal_and_score'; data: JournalAndScoreOutputs };

// ============================================================
// 8. Core Domain Entities / Aggregates
// ============================================================

export interface WorkflowStep {
  stepEntityId: StepEntityId;
  sessionId: SessionId;
  /** Which of the 13 steps this is (identifies the step, not its position). */
  stepId: WorkflowStepId;
  /** Ordinal position in the workflow sequence (1-13). Assigned by workflow.ts. */
  sequenceNumber: number;
  status: StepStatus;
  inputs: StepInputs | null;
  outputs: StepOutputs | null;
  validationResults: ValidationResult[];
  startedAt: Date | null;
  completedAt: Date | null;
  invalidatedAt: Date | null;
  notes: string | null;
}

export interface AnalysisSession {
  sessionId: SessionId;
  instrument: InstrumentType;
  timeframe: Timeframe;
  status: SessionStatus;
  startedAt: Date;
  completedAt: Date | null;
  abandonedAt: Date | null;
  /** Exactly 13 steps, ordered by sequenceNumber matching workflow.ts order. */
  steps: WorkflowStep[];
  /** The current active step sequence number (1-13). */
  currentStepNumber: number;
  /** Count of invalidation events during this session. */
  invalidationCount: number;
  /** Journal entries for this session (at most 1, created at Step 13). */
  journalEntries: JournalEntry[];
  /** Process-adherence score, assigned at session completion. */
  score: SessionScore | null;
}

export interface JournalEntry {
  journalId: JournalId;
  sessionId: SessionId;
  sessionOutcome: SessionOutcome;
  processReflection: string;
  emotionalState: string | null;
  whatWentWell: string;
  whatToImprove: string;
  keyLesson: string;
  createdAt: Date;
}

// ============================================================
// 9. Validation Types
// ============================================================

export interface ValidationResult {
  validationId: ValidationId;
  stepEntityId: StepEntityId;
  validationName: string;
  passed: boolean;
  message: string;
  severity: ValidationSeverity;
  validatedAt: Date;
}

// ============================================================
// 10. Scoring Types
// ============================================================

export interface SessionScore {
  sessionId: SessionId;
  /** Total process-adherence score (0-100). */
  totalScore: number;
  /** Workflow compliance score component (0-100). */
  workflowComplianceScore: number;
  /** Step completion quality score component (0-100). */
  stepCompletionQualityScore: number;
  /** Process adherence score component (0-100). */
  processAdherenceScore: number;
  /** Invalidation penalty applied (0-50). */
  invalidationPenalty: number;
  /** Per-step quality scores keyed by WorkflowStepId. */
  perStepScores: Partial<Record<WorkflowStepId, number>>;
  /** When the score was calculated. */
  scoredAt: Date;
}

// ============================================================
// 11. Domain Invariants (documented — enforced in code)
// ============================================================

/**
 * D-I1: All 13 steps exist in every session.
 * D-I2: Steps are ordered and never reordered (order defined in workflow.ts).
 * D-I3: Step N cannot be COMPLETED unless steps 1..N-1 are COMPLETED.
 * D-I4: Editing step N invalidates all steps N+1..13.
 * D-I5: A COMPLETED step's inputs/outputs are immutable.
 * D-I6: A COMPLETED session is immutable.
 * D-I7: Score is deterministic.
 * D-I8: No PnL data exists anywhere in the domain.
 * D-I9: Session has exactly one instrument-timeframe pair.
 * D-I10: Step timestamps are monotonically non-decreasing.
 * D-I11: Validation results cannot be tampered with after step completion.
 * D-I12: Invalidation cascade is atomic (all or nothing).
 * D-I13: Current step number always reflects the first non-COMPLETED step.
 * D-I14: No two sessions for the same instrument-timeframe can be active simultaneously.
 * D-I15: Score components are weighted per SCORING_SPEC.md.
 */
