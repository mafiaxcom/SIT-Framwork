// ============================================================
// src/domain/reality-state-machine.ts
//
// Reality Workflow state machine — transition definitions,
// legal transition tables, and lifecycle progression rules.
//
// SOURCE: WORKFLOW_REALITY_STATEMACHINE.md (canonical)
//         WORKFLOW_REALITY_SPEC.md (workflow semantics)
//
// DESIGN RULES:
//   1. Immutable data — all maps are readonly.
//   2. Centralized — every legal transition lives here.
//   3. No side effects — pure data only.
//   4. No persistence — domain-level only.
// ============================================================

import {
  SessionStatus,
  SessionPhase,
  PhaseStatus,
  ComponentStatus,
  WaitingStatus,
  EntrySequenceStatus,
  RealityComponentId,
} from './reality-types';

// ============================================================
// 1. Session Lifecycle Transitions
//
// Session-level progression:
//   CREATED (virtual start)
//     → IN_PLANNING → WAITING → EXECUTING → IN_TRADE → COMPLETED
//
// Alternate path (skipped entry):
//   WAITING → EXECUTING → (skip) → REVIEW → COMPLETED
//
// Invalidation:
//   WAITING → IN_PLANNING  (setup invalidated during waiting)
//   EXECUTING → WAITING    (price leaves, resume monitoring)
// ============================================================

/**
 * Legal transitions between SessionStatus values.
 * Each entry maps a current status → array of allowed next statuses.
 */
export const LEGAL_SESSION_TRANSITIONS: ReadonlyMap<SessionStatus, readonly SessionStatus[]> =
  new Map([
    // Initial: session created → planning begins
    [SessionStatus.IN_PLANNING, [SessionStatus.WAITING, SessionStatus.COMPLETED]],

    // Waiting: can move to executing (price arrives) or back to planning (invalidated)
    [SessionStatus.WAITING, [SessionStatus.EXECUTING, SessionStatus.IN_PLANNING, SessionStatus.COMPLETED]],

    // Executing: can move to in-trade (entered) or back to waiting (round-trip)
    [SessionStatus.EXECUTING, [SessionStatus.IN_TRADE, SessionStatus.WAITING, SessionStatus.REVIEWING, SessionStatus.COMPLETED]],

    // In trade: management phase, exits to review
    [SessionStatus.IN_TRADE, [SessionStatus.REVIEWING]],

    // Reviewing: can complete session
    [SessionStatus.REVIEWING, [SessionStatus.COMPLETED]],
  ]);

// ============================================================
// 2. Phase Lifecycle Transitions
//
// Each phase progresses:
//   LOCKED → AVAILABLE → IN_PROGRESS → COMPLETED
//   COMPLETED → INVALIDATED → AVAILABLE  (rollback)
//
// Phase-level state scope per WORKFLOW_REALITY_STATEMACHINE.md §2:
//   Phase | LOCKED, ACTIVE, COMPLETED, INVALIDATED
//   Component | LOCKED, AVAILABLE, IN_PROGRESS, COMPLETED, INVALIDATED
//
// Note: The spec uses "ACTIVE" for phase-level. In our enum PhaseStatus
// this maps as PhaseStatus.AVAILABLE (the phase becomes actionable).
// ============================================================

/**
 * Legal transitions between PhaseStatus (and ComponentStatus) values.
 */
export const LEGAL_PHASE_TRANSITIONS: ReadonlyMap<PhaseStatus, readonly PhaseStatus[]> =
  new Map([
    [PhaseStatus.LOCKED, [PhaseStatus.AVAILABLE]],
    [PhaseStatus.AVAILABLE, [PhaseStatus.IN_PROGRESS, PhaseStatus.COMPLETED, PhaseStatus.LOCKED]],
    [PhaseStatus.IN_PROGRESS, [PhaseStatus.COMPLETED, PhaseStatus.AVAILABLE]],
    [PhaseStatus.COMPLETED, [PhaseStatus.INVALIDATED, PhaseStatus.AVAILABLE]],
    [PhaseStatus.INVALIDATED, [PhaseStatus.AVAILABLE]],
  ]);

/**
 * Legal transitions for ComponentStatus (same lifecycle as PhaseStatus).
 */
export const LEGAL_COMPONENT_TRANSITIONS: ReadonlyMap<ComponentStatus, readonly ComponentStatus[]> =
  new Map([
    [ComponentStatus.LOCKED, [ComponentStatus.AVAILABLE]],
    [ComponentStatus.AVAILABLE, [ComponentStatus.IN_PROGRESS, ComponentStatus.COMPLETED, ComponentStatus.LOCKED]],
    [ComponentStatus.IN_PROGRESS, [ComponentStatus.COMPLETED, ComponentStatus.AVAILABLE]],
    [ComponentStatus.COMPLETED, [ComponentStatus.INVALIDATED, ComponentStatus.AVAILABLE]],
    [ComponentStatus.INVALIDATED, [ComponentStatus.AVAILABLE]],
  ]);

// ============================================================
// 3. Waiting Phase Transitions
//
// Per WORKFLOW_REALITY_STATEMACHINE.md §4:
//   WAITING_FOR_PRICE → PRICE_APPROACHING → AT_KPOI → REACTION_STARTED
//   REACTION_STARTED → back to WAITING (round-trip)
// ============================================================

/**
 * Legal transitions for WaitingStatus.
 * The waiting phase is a first-class monitoring state.
 */
export const LEGAL_WAITING_TRANSITIONS: ReadonlyMap<WaitingStatus, readonly WaitingStatus[]> =
  new Map([
    [WaitingStatus.WAITING_FOR_PRICE, [WaitingStatus.PRICE_APPROACHING]],
    [WaitingStatus.PRICE_APPROACHING, [WaitingStatus.AT_KPOI, WaitingStatus.WAITING_FOR_PRICE]],
    [WaitingStatus.AT_KPOI, [WaitingStatus.REACTION_STARTED, WaitingStatus.WAITING_FOR_PRICE, WaitingStatus.PRICE_APPROACHING]],
    [WaitingStatus.REACTION_STARTED, [WaitingStatus.WAITING_FOR_PRICE]],
  ]);

// ============================================================
// 4. Entry Sequence Transitions
//
// Per WORKFLOW_REALITY_STATEMACHINE.md §4 (Entry Sequence):
//   AWAITING_BREAK → BREAK_CONFIRMED → AWAITING_RETEST → RETEST_CONFIRMED
//   → AWAITING_REJECTION → REJECTION_CONFIRMED → ENTRY_READY
//   → ENTERED (terminal — invalidated setups return to WAITING)
//
// All guards must enforce order. Skipping steps is illegal.
// ============================================================

/**
 * Legal internal progression for the entry sequence.
 * The sequence is strictly ordered — each step unlocks the next.
 * ENTERED is only reachable from ENTRY_READY.
 * All statuses can step back by one for re-observation.
 */
export const LEGAL_ENTRY_TRANSITIONS: ReadonlyMap<EntrySequenceStatus, readonly EntrySequenceStatus[]> =
  new Map([
    [EntrySequenceStatus.AWAITING_BREAK, [EntrySequenceStatus.BREAK_CONFIRMED]],
    [EntrySequenceStatus.BREAK_CONFIRMED, [EntrySequenceStatus.AWAITING_RETEST, EntrySequenceStatus.AWAITING_BREAK]],
    [EntrySequenceStatus.AWAITING_RETEST, [EntrySequenceStatus.RETEST_CONFIRMED, EntrySequenceStatus.BREAK_CONFIRMED]],
    [EntrySequenceStatus.RETEST_CONFIRMED, [EntrySequenceStatus.AWAITING_REJECTION, EntrySequenceStatus.AWAITING_RETEST]],
    [EntrySequenceStatus.AWAITING_REJECTION, [EntrySequenceStatus.REJECTION_CONFIRMED, EntrySequenceStatus.RETEST_CONFIRMED]],
    [EntrySequenceStatus.REJECTION_CONFIRMED, [EntrySequenceStatus.ENTRY_READY, EntrySequenceStatus.AWAITING_REJECTION]],
    [EntrySequenceStatus.ENTRY_READY, [EntrySequenceStatus.ENTERED, EntrySequenceStatus.REJECTION_CONFIRMED]],
    [EntrySequenceStatus.ENTERED, []],
  ]);

// ============================================================
// 5. Phase-Specific Component Ordering
//
// Per WORKFLOW_REALITY_STATEMACHINE.md:
//   Phase A components are strictly sequential.
//   Phase B2 execution components are strictly sequential.
//   Phase C components are strictly sequential.
//   Phase D has a single component.
// ============================================================

/**
 * Ordered component identifiers for each phase.
 * Components must be completed in this order.
 */
export const PHASE_COMPONENT_ORDER: ReadonlyMap<SessionPhase, readonly RealityComponentId[]> =
  new Map([
    [
      SessionPhase.PLANNING,
      [
        RealityComponentId.INSTRUMENT_SELECTION,
        RealityComponentId.MONTHLY_ANALYSIS,
        RealityComponentId.WEEKLY_ANALYSIS,
        RealityComponentId.DAILY_ANALYSIS,
        RealityComponentId.KPOI_IDENTIFICATION,
      ],
    ],
    [
      SessionPhase.EXECUTION,
      [
        RealityComponentId.POI_CONTACT,
        RealityComponentId.EXECUTION_OPPOSING_MOVE,
        RealityComponentId.DROP_TO_EXECUTION_TIMEFRAME,
        RealityComponentId.DERIVED_FLOORS_CEILINGS,
        RealityComponentId.ENTRY_SEQUENCE,
      ],
    ],
    [
      SessionPhase.MANAGEMENT,
      [
        RealityComponentId.TRADE_MANAGEMENT_DECISION,
        RealityComponentId.EXIT_RECORD,
      ],
    ],
    [
      SessionPhase.REVIEW,
      [
        RealityComponentId.SESSION_REVIEW,
      ],
    ],
  ]);

// ============================================================
// 6. Cross-Phase Transition Map
//
// Per WORKFLOW_REALITY_STATEMACHINE.md §7:
//   PLANNING → WAITING → EXECUTION → MANAGEMENT → REVIEW
// Alternates:
//   EXECUTION → REVIEW  (via skipped entry)
//   WAITING → PLANNING  (via invalidation)
//   EXECUTION → WAITING (via round-trip edge case)
// ============================================================

/**
 * Legal transitions between SessionPhase values.
 */
export const LEGAL_PHASE_TO_PHASE_TRANSITIONS: ReadonlyMap<SessionPhase, readonly (SessionPhase | null)[]> =
  new Map([
    [SessionPhase.PLANNING, [SessionPhase.WAITING]],
    [SessionPhase.WAITING, [SessionPhase.EXECUTION, SessionPhase.PLANNING]],
    [SessionPhase.EXECUTION, [SessionPhase.MANAGEMENT, SessionPhase.REVIEW, SessionPhase.WAITING]],
    [SessionPhase.MANAGEMENT, [SessionPhase.REVIEW]],
    [SessionPhase.REVIEW, [null]], // null = terminal (session completes)
  ]);

// ============================================================
// 7. Event-to-Transition Mapping
//
// Maps external events (user actions) to the resulting session
// status/phase transitions. Per WORKFLOW_REALITY_STATEMACHINE.md §8.
// ============================================================

/** Maps internal/external event names to the resulting session status transition. */
export const EVENT_SESSION_TRANSITIONS: Readonly<Record<string, { from: SessionStatus; to: SessionStatus }[]>> = {
  PLANNING_COMPLETE: [
    { from: SessionStatus.IN_PLANNING, to: SessionStatus.WAITING },
  ],
  PRICE_ARRIVED: [
    { from: SessionStatus.WAITING, to: SessionStatus.EXECUTING },
  ],
  TRADE_ENTERED: [
    { from: SessionStatus.EXECUTING, to: SessionStatus.IN_TRADE },
  ],
  TRADE_SKIPPED: [
    { from: SessionStatus.EXECUTING, to: SessionStatus.REVIEWING },
  ],
  TRADE_EXITED: [
    { from: SessionStatus.IN_TRADE, to: SessionStatus.REVIEWING },
  ],
  SESSION_REVIEWED: [
    { from: SessionStatus.REVIEWING, to: SessionStatus.COMPLETED },
  ],
  SESSION_INVALIDATED: [
    { from: SessionStatus.WAITING, to: SessionStatus.IN_PLANNING },
  ],
};

// ============================================================
// 8. Validation Rule → Component Mapping
//
// Associates each validation rule ID with its target component.
// This provides the hook points for Phase 3 validation engine.
// ============================================================

/**
 * Maps each validation rule to its parent component.
 * Used to associate guards with the correct component during validation.
 */
export const VALIDATION_RULE_COMPONENT: Readonly<Record<string, RealityComponentId>> = {
  'V-MONTHLY-1': RealityComponentId.MONTHLY_ANALYSIS,
  'V-MONTHLY-2': RealityComponentId.MONTHLY_ANALYSIS,
  'V-MONTHLY-3': RealityComponentId.MONTHLY_ANALYSIS,
  'V-WEEKLY-1': RealityComponentId.WEEKLY_ANALYSIS,
  'V-WEEKLY-2': RealityComponentId.WEEKLY_ANALYSIS,
  'V-WEEKLY-3': RealityComponentId.WEEKLY_ANALYSIS,
  'V-DAILY-1': RealityComponentId.DAILY_ANALYSIS,
  'V-DAILY-2': RealityComponentId.DAILY_ANALYSIS,
  'V-KPOI-1': RealityComponentId.KPOI_IDENTIFICATION,
  'V-KPOI-2': RealityComponentId.KPOI_IDENTIFICATION,
  'V-KPOI-3': RealityComponentId.KPOI_IDENTIFICATION,
  'V-KPOI-4': RealityComponentId.KPOI_IDENTIFICATION,
  'V-WAIT-1': RealityComponentId.WAITING_STATE,
  'V-WAIT-2': RealityComponentId.WAITING_STATE,
  'V-WAIT-3': RealityComponentId.WAITING_STATE,
  'V-OPMOVE-1': RealityComponentId.EXECUTION_OPPOSING_MOVE,
  'V-OPMOVE-2': RealityComponentId.EXECUTION_OPPOSING_MOVE,
  'V-DROP-1': RealityComponentId.DROP_TO_EXECUTION_TIMEFRAME,
  'V-DROP-2': RealityComponentId.DROP_TO_EXECUTION_TIMEFRAME,
  'V-FC-1': RealityComponentId.DERIVED_FLOORS_CEILINGS,
  'V-FC-2': RealityComponentId.DERIVED_FLOORS_CEILINGS,
  'V-FC-3': RealityComponentId.DERIVED_FLOORS_CEILINGS,
  'V-ENTRY-1': RealityComponentId.ENTRY_SEQUENCE,
  'V-ENTRY-2': RealityComponentId.ENTRY_SEQUENCE,
  'V-ENTRY-3': RealityComponentId.ENTRY_SEQUENCE,
  'V-ENTRY-4': RealityComponentId.ENTRY_SEQUENCE,
  'V-ENTRY-5': RealityComponentId.ENTRY_SEQUENCE,
  'V-ENTRY-6': RealityComponentId.ENTRY_SEQUENCE,
  'V-ENTRY-7': RealityComponentId.ENTRY_SEQUENCE,
  'V-MGMT-1': RealityComponentId.TRADE_MANAGEMENT_DECISION,
  'V-MGMT-2': RealityComponentId.TRADE_MANAGEMENT_DECISION,
  'V-MGMT-3': RealityComponentId.TRADE_MANAGEMENT_DECISION,
  'V-EXIT-1': RealityComponentId.EXIT_RECORD,
  'V-EXIT-2': RealityComponentId.EXIT_RECORD,
  'V-REVIEW-1': RealityComponentId.SESSION_REVIEW,
  'V-REVIEW-2': RealityComponentId.SESSION_REVIEW,
};

// ============================================================
// 9. Phase-to-Session-Status Mapping
//
// Maps the current session phase to the corresponding
// session-level status value.
// ============================================================

/**
 * Maps each SessionPhase to the corresponding SessionStatus.
 * Used when transitioning between phases to keep both in sync.
 */
export const PHASE_TO_SESSION_STATUS: Readonly<Record<SessionPhase, SessionStatus>> = {
  [SessionPhase.PLANNING]: SessionStatus.IN_PLANNING,
  [SessionPhase.WAITING]: SessionStatus.WAITING,
  [SessionPhase.EXECUTION]: SessionStatus.EXECUTING,
  [SessionPhase.MANAGEMENT]: SessionStatus.IN_TRADE,
  [SessionPhase.REVIEW]: SessionStatus.REVIEWING,
};
