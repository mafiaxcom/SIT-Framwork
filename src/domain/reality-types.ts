// ============================================================
// src/domain/reality-types.ts
//
// Reality Workflow domain type definitions — Phase 1 of the
// Workflow Reality migration.
//
// SOURCE: WORKFLOW_REALITY_DOMAIN.md (canonical type definitions)
//         WORKFLOW_REALITY_SPEC.md (canonical workflow specification)
//         WORKFLOW_REALITY_GLOSSARY.md (mentor terminology mapping)
//
// DESIGN RULES:
//   1. Additive only — V1 types in types.ts are NEVER modified.
//   2. No business logic — pure data structures only.
//   3. No methods — interfaces, types, enums, and branded IDs only.
//   4. Mentor terminology — names match the certified glossary.
//   5. No PnL — process-only types.
// ============================================================

// ============================================================
// 1. Branded ID Types
// ============================================================

/** Unique identifier for a RealitySession aggregate. */
export type RealitySessionId = string & { readonly __brand: 'RealitySessionId' };

/** Unique identifier for a workflow phase instance. */
export type PhaseEntityId = string & { readonly __brand: 'PhaseEntityId' };

/** Unique identifier for a workflow component instance within a phase. */
export type ComponentEntityId = string & { readonly __brand: 'ComponentEntityId' };

/** Unique identifier for a waiting observation record. */
export type ObservationId = string & { readonly __brand: 'ObservationId' };

/** Unique identifier for a validation result in the Reality workflow. */
export type RealityValidationId = string & { readonly __brand: 'RealityValidationId' };

/** Unique identifier for a phase transition event. */
export type TransitionId = string & { readonly __brand: 'TransitionId' };

// ============================================================
// 2. Enums
// ============================================================

/** The 5 workflow phases of the mentor process. */
export enum PhaseId {
  PLANNING = 'PLANNING',
  WAITING = 'WAITING',
  EXECUTION = 'EXECUTION',
  MANAGEMENT = 'MANAGEMENT',
  REVIEW = 'REVIEW',
}

/**
 * Phase-level lifecycle status.
 * Each phase progresses through LOCKED → AVAILABLE → IN_PROGRESS → COMPLETED,
 * with INVALIDATED as a rollback state.
 */
export enum PhaseStatus {
  LOCKED = 'LOCKED',
  AVAILABLE = 'AVAILABLE',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  INVALIDATED = 'INVALIDATED',
}

/**
 * Component-level lifecycle status within a phase.
 * Mirrors PhaseStatus — each component goes through the same lifecycle.
 */
export enum ComponentStatus {
  LOCKED = 'LOCKED',
  AVAILABLE = 'AVAILABLE',
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  INVALIDATED = 'INVALIDATED',
}

/** Status of the waiting/monitoring phase. */
export enum WaitingStatus {
  WAITING_FOR_PRICE = 'WAITING_FOR_PRICE',
  PRICE_APPROACHING = 'PRICE_APPROACHING',
  AT_KPOI = 'AT_KPOI',
  REACTION_STARTED = 'REACTION_STARTED',
}

/** Internal progression status of the entry sequence component. */
export enum EntrySequenceStatus {
  AWAITING_BREAK = 'AWAITING_BREAK',
  BREAK_CONFIRMED = 'BREAK_CONFIRMED',
  AWAITING_RETEST = 'AWAITING_RETEST',
  RETEST_CONFIRMED = 'RETEST_CONFIRMED',
  AWAITING_REJECTION = 'AWAITING_REJECTION',
  REJECTION_CONFIRMED = 'REJECTION_CONFIRMED',
  ENTRY_READY = 'ENTRY_READY',
  ENTERED = 'ENTERED',
}

/** Contact status between price and the KPOI zone. */
export enum ContactStatus {
  CONTACTED = 'CONTACTED',
  NOT_YET = 'NOT_YET',
  INVALIDATED = 'INVALIDATED',
}

/** Initial reaction of price at the KPOI zone. */
export enum InitialReaction {
  REJECTION = 'REJECTION',
  ABSORPTION = 'ABSORPTION',
  SLICING_THROUGH = 'SLICING_THROUGH',
  HOVERING = 'HOVERING',
}

/** Direction of an opposing move (macro or execution). */
export enum MoveDirection {
  BULLISH = 'BULLISH',
  BEARISH = 'BEARISH',
}

/** Character of the execution opposing move's price action. */
export enum OpposingMoveCharacter {
  MOMENTUM = 'MOMENTUM',
  GRINDING = 'GRINDING',
  ERRATIC = 'ERRATIC',
  ABSORPTION = 'ABSORPTION',
}

/** Allowed execution timeframes. */
export enum ExecutionTimeframe {
  M15 = 'M15',
  M30 = 'M30',
}

/** Original role of a level within the opposing move. */
export enum LevelOriginalRole {
  CEILING = 'CEILING',
  FLOOR = 'FLOOR',
}

/** Role a level BECOMES after the reversal. */
export enum LevelReversalRole {
  FLOOR = 'FLOOR',
  CEILING = 'CEILING',
}

/** Role-flip rule connecting original and reversal roles. */
export enum RoleFlipRule {
  CEILINGS_BECOME_FLOORS = 'CEILINGS_BECOME_FLOORS',
  FLOORS_BECOME_CEILINGS = 'FLOORS_BECOME_CEILINGS',
}

/** Quality assessment of a rejection at a retested level. */
export enum RejectionQuality {
  CLEAR = 'CLEAR',
  MODERATE = 'MODERATE',
  UNCLEAR = 'UNCLEAR',
}

/** Level strength assessment. */
export enum LevelStrength {
  STRONG = 'STRONG',
  MODERATE = 'MODERATE',
  WEAK = 'WEAK',
}

/** Bias direction on any timeframe. */
export enum BiasDirection {
  BULLISH = 'BULLISH',
  BEARISH = 'BEARISH',
  SIDEWAYS = 'SIDEWAYS',
}

/** Confidence level for analysis outputs. */
export enum ConfidenceLevel {
  HIGH = 'HIGH',
  MEDIUM = 'MEDIUM',
  LOW = 'LOW',
}

/** Trade direction after entry. */
export enum TradeDirection {
  LONG = 'LONG',
  SHORT = 'SHORT',
}

/** Trade management decision type. */
export enum ManagementType {
  SCALP = 'SCALP',
  HOLD = 'HOLD',
}

/** Reason for trade exit. */
export enum ExitReason {
  TARGET_HIT = 'TARGET_HIT',
  STOP_LOSS_HIT = 'STOP_LOSS_HIT',
  MANUAL_EXIT = 'MANUAL_EXIT',
  TIME_EXIT = 'TIME_EXIT',
}

/** Process-based session outcome (no PnL). */
export enum RealitySessionOutcome {
  SETUP_PLAYED_OUT_AS_PLANNED = 'SETUP_PLAYED_OUT_AS_PLANNED',
  SETUP_DID_NOT_PLAY_OUT = 'SETUP_DID_NOT_PLAY_OUT',
  PROCESS_FOLLOWED_NO_TRADE = 'PROCESS_FOLLOWED_NO_TRADE',
  SESSION_ABANDONED = 'SESSION_ABANDONED',
  EARLY_EXIT = 'EARLY_EXIT',
}

/** Trend structure assessment. */
export enum TrendStructure {
  UPTREND = 'UPTREND',
  DOWNTREND = 'DOWNTREND',
  RANGING = 'RANGING',
}

/** Divergence type between monthly and weekly bias. */
export enum DivergenceType {
  NONE = 'NONE',
  PARTIAL = 'PARTIAL',
  FULL = 'FULL',
}

/** Zone type for a Key Point of Interest. */
export enum ZoneType {
  DEMAND = 'DEMAND',
  SUPPLY = 'SUPPLY',
}

/** Timeframe on which the KPOI was identified. */
export enum KpoiIdentificationTimeframe {
  H4 = 'H4',
  H6 = 'H6',
  H8 = 'H8',
  H12 = 'H12',
}

/** Role of a KPOI zone in market structure. */
export enum ZoneRole {
  REVERSAL = 'REVERSAL',
  CONTINUATION = 'CONTINUATION',
  BREAK_AWAY = 'BREAK_AWAY',
}

/** Cascade agreement status from top-down analysis. */
export enum CascadeAgreement {
  FULL = 'FULL',
  PARTIAL = 'PARTIAL',
  WARNING = 'WARNING',
}

// ============================================================
// 3. Shared Value Types
// ============================================================

/** Price range with explicit upper and lower boundaries. */
export interface PriceRange {
  upper: number;
  lower: number;
}

// ============================================================
// 4. Phase A — Top-Down Analysis Types
// ============================================================

/** Instrument selection record — first action in every session. */
export interface InstrumentSelection {
  instrument: string;
  selectedAt: Date;
}

/** Monthly timeframe analysis establishing primary bias. */
export interface MonthlyAnalysis {
  instrument: string;
  bias: BiasDirection;
  channel: PriceRange;
  channelPosition: 'top' | 'middle' | 'bottom';
  evidence: string;
  completedAt: Date;
}

/** Macro-level opposing move — the previous swing against current bias. */
export interface MacroOpposingMove {
  direction: MoveDirection;
  boundaries: PriceRange;
  rationale: string;
}

/** Weekly timeframe analysis confirming monthly bias. */
export interface WeeklyAnalysis {
  biasConfirmation: BiasDirection;
  divergence: DivergenceType;
  structure: TrendStructure;
  channel: PriceRange | null;
  macroOpposingMove: MacroOpposingMove;
  pastFloors: PastFloor[];
  evidence: string;
  completedAt: Date;
}

/** A past floor — a level where price rejected in the past but eventually broke. */
export interface PastFloor {
  price: number;
  evidence: string;
  identifiedOnTimeframe: 'weekly' | 'daily';
  strength: LevelStrength;
}

/** Daily timeframe analysis refining structure within the opposing move. */
export interface DailyAnalysis {
  structure: string;
  pastFloorsWithinOpposingMove: PastFloor[];
  observations: string;
  completedAt: Date;
}

/** Key Point of Interest — the specific zone where price is expected to arrive. */
export interface KeyPointOfInterest {
  zoneType: ZoneType;
  zonePriceRange: PriceRange;
  identificationTimeframe: KpoiIdentificationTimeframe;
  orderBlock: PriceRange | null;
  responsibleForBreakingPastFloor: string;
  zoneRole: ZoneRole;
  rationale: string;
  confidence: ConfidenceLevel;
  completedAt: Date;
}

/** Aggregate of the complete top-down analysis cascade. */
export interface TopDownAnalysis {
  instrumentSelection: InstrumentSelection;
  monthlyAnalysis: MonthlyAnalysis;
  weeklyAnalysis: WeeklyAnalysis;
  dailyAnalysis: DailyAnalysis;
  keyPointOfInterest: KeyPointOfInterest;
  finalBias: BiasDirection;
  cascadeAgreement: CascadeAgreement;
  overallConfidence: ConfidenceLevel;
  completedAt: Date;
}

// ============================================================
// 5. Phase B — Waiting & Execution Types
// ============================================================

/** Waiting/monitoring state — not a component with completion. */
export interface WaitingState {
  kpoiReference: KeyPointOfInterest;
  enteredAt: Date;
  durationMs: number;
  observations: WaitingObservation[];
  priceRelativeToKpoi: 'above' | 'within' | 'below';
  relatedInstruments: string[];
}

/** A single observation recorded during the waiting phase. */
export interface WaitingObservation {
  timestamp: Date;
  note: string;
  price: number;
  /** Price position relative to KPOI at time of observation (replaces APPROACHING enum). */
  priceRelativeToKpoiAtObservation?: 'not_yet' | 'approaching' | 'at_kpoi';
}

/** POI Contact — triggered when price arrives at the KPOI. */
export interface PoiContact {
  kpoiReference: KeyPointOfInterest;
  contactStatus: ContactStatus;
  contactPrice: number;
  initialReaction: InitialReaction;
  priceActionDescription: string;
  contactObservedAt: Date;
}

/** Execution-level opposing move — the price movement INTO the KPOI. */
export interface ExecutionOpposingMove {
  poiContactReference: PoiContact;
  direction: MoveDirection;
  relativeToPoi: 'toward' | 'away';
  priceRange: PriceRange;
  swingCount: number;
  character: OpposingMoveCharacter;
  timeframe: ExecutionTimeframe;
  description: string;
  identifiedAt: Date;
}

/** Drop to execution timeframe (M15 or M30). */
export interface ExecutionTimeframeSwitch {
  opposingMoveReference: ExecutionOpposingMove;
  selectedTimeframe: ExecutionTimeframe;
  rationale: string;
  switchedAt: Date;
}

/** A single derived level from the execution opposing move's price action. */
export interface DerivedLevel {
  price: number;
  originalRole: LevelOriginalRole;
  reversalRole: LevelReversalRole;
  strength: LevelStrength;
  isBroken: boolean;
  notes: string;
}

/** All derived floors & ceilings from the opposing move. */
export interface DerivedFloorsCeilings {
  timeframeReference: ExecutionTimeframeSwitch;
  levels: DerivedLevel[];
  reversalDirection: MoveDirection;
  roleFlipRule: RoleFlipRule;
  completedAt: Date;
}

/** Unified entry sequence — break → retest → rejection → entry as one structure. */
export interface EntrySequence {
  levelsReference: DerivedFloorsCeilings;
  levelBroken: number;
  breakObservedAt: Date | null;
  retestObserved: boolean;
  retestObservedAt: Date | null;
  retestDescription: string;
  rejectionObserved: boolean;
  rejectionQuality: RejectionQuality | null;
  rejectionObservedAt: Date | null;
  entryConfirmed: boolean;
  entryPrice: number | null;
  direction: TradeDirection | null;
  positionSize: number | null;
  stopLoss: number | null;
  stopLossLevelReference: number | null;
  entryRationale: string;
  enteredAt: Date | null;
  status: EntrySequenceStatus;
}

// ============================================================
// 6. Phase C — Trade Management Types
// ============================================================

/** Trade management decision — scalp or hold, with decision-specific target. */
export interface TradeManagementDecision {
  entryReference: EntrySequence;
  decision: ManagementType;
  rationale: string;
  exitCriteria: string;
  targetPrice: number;
  /** Target level — the specific price level the trade is aiming for. */
  targetLevel: number;
  decidedAt: Date;
}

/** Record of trade exit. */
export interface ExitRecord {
  managementReference: TradeManagementDecision;
  exitPrice: number;
  exitReason: ExitReason;
  exitDescription: string;
  riskReward: number;
  exitedAt: Date;
}

// ============================================================
// 7. Phase D — Review Types
// ============================================================

/** Session review — process-based journal and score. */
export interface SessionReview {
  outcome: RealitySessionOutcome;
  processReflection: string;
  emotionalState: string;
  whatWentWell: string;
  whatToImprove: string;
  keyLesson: string;
  processAdherenceScore: number;
  completedAt: Date;
}

// ============================================================
// 8. Session Aggregate
// ============================================================

/** Current phase of a Reality session. */
export enum SessionPhase {
  PLANNING = 'PLANNING',
  WAITING = 'WAITING',
  EXECUTION = 'EXECUTION',
  MANAGEMENT = 'MANAGEMENT',
  REVIEW = 'REVIEW',
}

/** Status of a Reality session at the session level. */
export enum SessionStatus {
  IN_PLANNING = 'IN_PLANNING',
  WAITING = 'WAITING',
  EXECUTING = 'EXECUTING',
  IN_TRADE = 'IN_TRADE',
  REVIEWING = 'REVIEWING',
  COMPLETED = 'COMPLETED',
}

/** Record of a phase transition event. */
export interface PhaseTransition {
  fromPhase: SessionPhase | null;
  toPhase: SessionPhase;
  transitionedAt: Date;
  reason: string;
}

/**
 * RealitySession — aggregate root for the Reality Workflow.
 *
 * Pure data structure. No methods. No business logic.
 */
export interface RealitySession {
  id: RealitySessionId;
  status: SessionStatus;
  currentPhase: SessionPhase;

  // Phase A: Planning
  topDownAnalysis: TopDownAnalysis | null;

  // Phase B: Waiting
  waitingState: WaitingState | null;

  // Phase C: Execution
  poiContact: PoiContact | null;
  executionOpposingMove: ExecutionOpposingMove | null;
  executionTimeframe: ExecutionTimeframeSwitch | null;
  derivedFloorsCeilings: DerivedFloorsCeilings | null;
  entrySequence: EntrySequence | null;

  // Phase D: Management
  tradeManagement: TradeManagementDecision | null;
  exitRecord: ExitRecord | null;

  // Phase E: Review
  sessionReview: SessionReview | null;

  // Metadata
  createdAt: Date;
  updatedAt: Date;
  completedAt: Date | null;

  // Audit trail
  phaseTransitions: PhaseTransition[];
}

// ============================================================
// 9. Component Identifiers
// ============================================================

/** Identifier for each of the 14 workflow components. */
export enum RealityComponentId {
  INSTRUMENT_SELECTION = 'INSTRUMENT_SELECTION',
  MONTHLY_ANALYSIS = 'MONTHLY_ANALYSIS',
  WEEKLY_ANALYSIS = 'WEEKLY_ANALYSIS',
  DAILY_ANALYSIS = 'DAILY_ANALYSIS',
  KPOI_IDENTIFICATION = 'KPOI_IDENTIFICATION',
  WAITING_STATE = 'WAITING_STATE',
  POI_CONTACT = 'POI_CONTACT',
  EXECUTION_OPPOSING_MOVE = 'EXECUTION_OPPOSING_MOVE',
  DROP_TO_EXECUTION_TIMEFRAME = 'DROP_TO_EXECUTION_TIMEFRAME',
  DERIVED_FLOORS_CEILINGS = 'DERIVED_FLOORS_CEILINGS',
  ENTRY_SEQUENCE = 'ENTRY_SEQUENCE',
  TRADE_MANAGEMENT_DECISION = 'TRADE_MANAGEMENT_DECISION',
  EXIT_RECORD = 'EXIT_RECORD',
  SESSION_REVIEW = 'SESSION_REVIEW',
}

// ============================================================
// 10. Discriminated Unions
// ============================================================

/** Union of all Reality workflow component data types, keyed by component ID. */
export type RealityWorkflowComponent =
  | { componentId: RealityComponentId.INSTRUMENT_SELECTION; data: InstrumentSelection }
  | { componentId: RealityComponentId.MONTHLY_ANALYSIS; data: MonthlyAnalysis }
  | { componentId: RealityComponentId.WEEKLY_ANALYSIS; data: WeeklyAnalysis }
  | { componentId: RealityComponentId.DAILY_ANALYSIS; data: DailyAnalysis }
  | { componentId: RealityComponentId.KPOI_IDENTIFICATION; data: KeyPointOfInterest }
  | { componentId: RealityComponentId.WAITING_STATE; data: WaitingState }
  | { componentId: RealityComponentId.POI_CONTACT; data: PoiContact }
  | { componentId: RealityComponentId.EXECUTION_OPPOSING_MOVE; data: ExecutionOpposingMove }
  | { componentId: RealityComponentId.DROP_TO_EXECUTION_TIMEFRAME; data: ExecutionTimeframeSwitch }
  | { componentId: RealityComponentId.DERIVED_FLOORS_CEILINGS; data: DerivedFloorsCeilings }
  | { componentId: RealityComponentId.ENTRY_SEQUENCE; data: EntrySequence }
  | { componentId: RealityComponentId.TRADE_MANAGEMENT_DECISION; data: TradeManagementDecision }
  | { componentId: RealityComponentId.EXIT_RECORD; data: ExitRecord }
  | { componentId: RealityComponentId.SESSION_REVIEW; data: SessionReview };

/** Union of all 5 phases with their status. */
export interface RealityPhase {
  phaseId: PhaseId;
  status: PhaseStatus;
  components: RealityWorkflowComponent[];
}

/** Validation result for the Reality workflow. */
export interface RealityValidationResult {
  validationId: RealityValidationId;
  componentId: RealityComponentId;
  ruleId: string;
  passed: boolean;
  message: string;
  validatedAt: Date;
}

/** Union of all validation rule identifiers from the Reality spec. */
export type RealityValidationRuleId =
  | 'V-MONTHLY-1'
  | 'V-MONTHLY-2'
  | 'V-MONTHLY-3'
  | 'V-WEEKLY-1'
  | 'V-WEEKLY-2'
  | 'V-WEEKLY-3'
  | 'V-DAILY-1'
  | 'V-DAILY-2'
  | 'V-KPOI-1'
  | 'V-KPOI-2'
  | 'V-KPOI-3'
  | 'V-KPOI-4'
  | 'V-WAIT-1'
  | 'V-WAIT-2'
  | 'V-WAIT-3'
  | 'V-OPMOVE-1'
  | 'V-OPMOVE-2'
  | 'V-DROP-1'
  | 'V-DROP-2'
  | 'V-FC-1'
  | 'V-FC-2'
  | 'V-FC-3'
  | 'V-ENTRY-1'
  | 'V-ENTRY-2'
  | 'V-ENTRY-3'
  | 'V-ENTRY-4'
  | 'V-ENTRY-5'
  | 'V-ENTRY-6'
  | 'V-ENTRY-7'
  | 'V-ENTRY-8'
  | 'V-MGMT-1'
  | 'V-MGMT-2'
  | 'V-MGMT-3'
  | 'V-EXIT-1'
  | 'V-EXIT-2'
  | 'V-REVIEW-1'
  | 'V-REVIEW-2';

// ============================================================
// 11. Error Types
// ============================================================

/** Severity of a validation error in the Reality workflow. */
export enum RealityValidationSeverity {
  ERROR = 'ERROR',
  WARNING = 'WARNING',
  INFO = 'INFO',
}

/** A domain error specific to the Reality workflow. */
export interface RealityDomainError {
  code: string;
  message: string;
  componentId: RealityComponentId | null;
  severity: RealityValidationSeverity;
  timestamp: Date;
}
