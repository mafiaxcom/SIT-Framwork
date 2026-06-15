// ============================================================
// src/domain/reality-index.ts
//
// Barrel exports for all Reality Workflow domain types.
//
// DESIGN RULE: This file exports ONLY Reality Workflow types.
// V1 types from types.ts are NEVER re-exported here.
// ============================================================

export {
  // Branded IDs
  RealitySessionId,
  PhaseEntityId,
  ComponentEntityId,
  ObservationId,
  RealityValidationId,
  TransitionId,
} from './reality-types';

export {
  // Enums — Workflow Structure
  PhaseId,
  PhaseStatus,
  ComponentStatus,
  WaitingStatus,
  EntrySequenceStatus,
  RealityComponentId,

  // Enums — Analysis
  BiasDirection,
  TrendStructure,
  DivergenceType,
  ConfidenceLevel,
  ZoneType,
  KpoiIdentificationTimeframe,
  ZoneRole,
  CascadeAgreement,
  LevelStrength,

  // Enums — Execution
  ContactStatus,
  InitialReaction,
  MoveDirection,
  OpposingMoveCharacter,
  ExecutionTimeframe,
  LevelOriginalRole,
  LevelReversalRole,
  RoleFlipRule,
  RejectionQuality,
  TradeDirection,

  // Enums — Management
  ManagementType,
  ExitReason,

  // Enums — Review
  RealitySessionOutcome,

  // Enums — Session Aggregates
  SessionPhase,
  SessionStatus,

  // Enums — Validation
  RealityValidationSeverity,
} from './reality-types';

export {
  // Shared Value Types
  PriceRange,

  // Phase A — Top-Down Analysis
  InstrumentSelection,
  MonthlyAnalysis,
  MacroOpposingMove,
  PastFloor,
  WeeklyAnalysis,
  DailyAnalysis,
  KeyPointOfInterest,
  TopDownAnalysis,

  // Phase B — Waiting & Execution
  WaitingState,
  WaitingObservation,
  PoiContact,
  ExecutionOpposingMove,
  ExecutionTimeframeSwitch,
  DerivedLevel,
  DerivedFloorsCeilings,
  EntrySequence,

  // Phase C — Trade Management
  TradeManagementDecision,
  ExitRecord,

  // Phase D — Review
  SessionReview,

  // Session Aggregate
  PhaseTransition,
  RealitySession,

  // Discriminated Unions
  RealityWorkflowComponent,
  RealityPhase,
  RealityValidationResult,
  RealityValidationRuleId,

  // Error Types
  RealityDomainError,
} from './reality-types';
