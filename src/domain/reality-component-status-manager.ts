// ============================================================
// src/domain/reality-component-status-manager.ts
//
// Phase 3: Component Lifecycle Status Manager.
//
// Derives ComponentLifecycleStatus for each component from
// the current session state. This is a PURE projection —
// no mutable state, no persistence, no side effects.
//
// The ComponentLifecycleStatus 5-state lifecycle:
//   NOT_STARTED → ACTIVE → WAITING → COMPLETE
//   COMPLETE → INVALIDATED → ACTIVE (rework cycle)
//
// "NOT_STARTED"  — component is in a future phase, not yet relevant
// "ACTIVE"       — component is currently actionable for the user
// "WAITING"      — component is blocked on a prior component
// "COMPLETE"     — component data has been fully populated
// "INVALIDATED"  — component was complete but needs rework
//
// DESIGN RULES:
//   1. Derivation is purely from session data — no extra tracking.
//   2. Phase awareness: components not in the current phase have
//      derived status based on whether their phase is past/future.
//   3. Status is computed on every call — always reflects current
//      session state.
// ============================================================

import {
  RealitySession,
  SessionPhase,
  RealityComponentId,
} from './reality-types';

import {
  ComponentLifecycleStatus,
} from './reality-validation-types';

import {
  PHASE_COMPONENT_ORDER,
} from './reality-state-machine';

// ============================================================
// Phase ordering — determines which phase is before/after
// ============================================================

const PHASE_ORDER: readonly SessionPhase[] = [
  SessionPhase.PLANNING,
  SessionPhase.WAITING,
  SessionPhase.EXECUTION,
  SessionPhase.MANAGEMENT,
  SessionPhase.REVIEW,
];

/**
 * Get the index of a phase in the workflow order.
 */
function phaseIndex(phase: SessionPhase): number {
  return PHASE_ORDER.indexOf(phase);
}

// ============================================================
// Component Data Presence Detectors
//
// Each detector inspects the session object to determine if
// a component's data is present (populated) or absent (null).
//
// A component is "present" if the relevant field on the session
// is non-null. A component is "fully complete" if the field
// content satisfies the component's completion criteria.
// ============================================================

/** Component data presence map — does each component have data? */
type ComponentPresence = {
  [componentId in RealityComponentId]: boolean;
};

/**
 * Build a presence map for all 14 components from session data.
 *
 * Each component maps to one or more session fields. A component
 * is "present" when its primary field is non-null.
 */
function detectComponentPresence(session: RealitySession): ComponentPresence {
  return {
    // Planning Phase (Phase A)
    [RealityComponentId.INSTRUMENT_SELECTION]:
      session.topDownAnalysis?.monthlyAnalysis != null,
    [RealityComponentId.MONTHLY_ANALYSIS]:
      session.topDownAnalysis?.monthlyAnalysis != null,
    [RealityComponentId.WEEKLY_ANALYSIS]:
      session.topDownAnalysis?.weeklyAnalysis != null,
    [RealityComponentId.DAILY_ANALYSIS]:
      session.topDownAnalysis?.dailyAnalysis != null,
    [RealityComponentId.KPOI_IDENTIFICATION]:
      session.topDownAnalysis?.keyPointOfInterest != null,

    // Waiting Phase (Phase B1)
    [RealityComponentId.WAITING_STATE]:
      session.waitingState != null,
    [RealityComponentId.POI_CONTACT]:
      session.poiContact != null,

    // Execution Phase (Phase B2)
    [RealityComponentId.EXECUTION_OPPOSING_MOVE]:
      session.executionOpposingMove != null,
    [RealityComponentId.DROP_TO_EXECUTION_TIMEFRAME]:
      session.executionTimeframe != null,
    [RealityComponentId.DERIVED_FLOORS_CEILINGS]:
      session.derivedFloorsCeilings != null,
    [RealityComponentId.ENTRY_SEQUENCE]:
      session.entrySequence != null,

    // Management Phase (Phase C)
    [RealityComponentId.TRADE_MANAGEMENT_DECISION]:
      session.tradeManagement != null,
    [RealityComponentId.EXIT_RECORD]:
      session.exitRecord != null,

    // Review Phase (Phase D)
    [RealityComponentId.SESSION_REVIEW]:
      session.sessionReview != null,
  };
}

// ============================================================
// Invalidation Detection
//
// Checks if component data has been invalidated (the component
// was complete but is now being reworked).
//
// Invalidation is detected when a component was previously
// completed (its data exists) but the current phase is at or
// before the component's phase, suggesting a rollback.
// ============================================================

/**
 * Detect which components are in INVALIDATED state.
 *
 * A component is INVALIDATED when data exists for it but the
 * session's current phase is at or before its owning phase,
 * AND the current phase has re-entered that phase after leaving it.
 *
 * For simplicity: if the current phase index ≤ component's phase
 * index, the component's phase has been re-entered — mark as
 * INVALIDATED if data exists.
 */
function detectInvalidatedComponents(
  session: RealitySession,
  presence: ComponentPresence,
): Set<RealityComponentId> {
  const invalidated = new Set<RealityComponentId>();
  const currentIdx = phaseIndex(session.currentPhase);

  for (const [phase, components] of PHASE_COMPONENT_ORDER.entries()) {
    const phaseIdx = phaseIndex(phase);

    // A component is INVALIDATED if:
    // 1. Its phase is COMPLETED (behind us in the order)
    // 2. But the session is now in the same or earlier phase
    //    (meaning we circled back)
    // 3. AND the component has data (was previously complete)
    if (phaseIdx < currentIdx) continue; // Phase is truly behind us
    if (phaseIdx === currentIdx) {
      // If we're in this phase, components are not INVALIDATED
      // unless specifically marked (future: add invalidation metadata)
      continue;
    }

    // For components in phases AHEAD of current: NOT_STARTED, not INVALIDATED
    // Invalidation only happens when we return to an earlier phase
  }

  // Edge case: WAITING → PLANNING rollback invalidates all planning components
  if (
    session.currentPhase === SessionPhase.PLANNING &&
    presence[RealityComponentId.MONTHLY_ANALYSIS]
  ) {
    const planningComponents = PHASE_COMPONENT_ORDER.get(SessionPhase.PLANNING) ?? [];
    for (const comp of planningComponents) {
      if (presence[comp]) {
        invalidated.add(comp);
      }
    }
  }

  // Edge case: EXECUTION → WAITING rollback invalidates execution components
  if (
    session.currentPhase === SessionPhase.WAITING &&
    presence[RealityComponentId.EXECUTION_OPPOSING_MOVE]
  ) {
    const executionComponents = PHASE_COMPONENT_ORDER.get(SessionPhase.EXECUTION) ?? [];
    for (const comp of executionComponents) {
      if (presence[comp]) {
        invalidated.add(comp);
      }
    }
  }

  return invalidated;
}

// ============================================================
// Phase Status Derivation
// ============================================================

/**
 * Determine the overall status of a phase based on its component statuses.
 *
 * - COMPLETE when ALL components are COMPLETE or INVALIDATED
 * - INVALIDATED when any component is INVALIDATED
 * - ACTIVE when any component is ACTIVE
 * - WAITING when all blocked (WAITING) and none ACTIVE
 * - NOT_STARTED when no components have data
 */
export function derivePhaseStatusFromComponents(
  componentStatuses: Map<RealityComponentId, ComponentLifecycleStatus>,
  phase: SessionPhase,
): ComponentLifecycleStatus {
  const components = PHASE_COMPONENT_ORDER.get(phase);
  if (!components || components.length === 0) {
    // WAITING phase has no components — derive from phase presence
    return ComponentLifecycleStatus.NOT_STARTED;
  }

  let hasCompleted = false;
  let hasInvalidated = false;
  let hasActive = false;
  let hasWaiting = false;
  let hasAny = false;

  for (const comp of components) {
    const status = componentStatuses.get(comp);
    if (status == null) continue;
    hasAny = true;

    switch (status) {
      case ComponentLifecycleStatus.COMPLETE:
        hasCompleted = true;
        break;
      case ComponentLifecycleStatus.INVALIDATED:
        hasInvalidated = true;
        break;
      case ComponentLifecycleStatus.ACTIVE:
        hasActive = true;
        break;
      case ComponentLifecycleStatus.WAITING:
        hasWaiting = true;
        break;
    }
  }

  if (!hasAny) return ComponentLifecycleStatus.NOT_STARTED;
  if (hasInvalidated) return ComponentLifecycleStatus.INVALIDATED;
  if (hasActive) return ComponentLifecycleStatus.ACTIVE;

  // All components are either COMPLETE or WAITING
  if (hasCompleted && !hasWaiting) return ComponentLifecycleStatus.COMPLETE;
  if (hasWaiting) return ComponentLifecycleStatus.WAITING;

  return ComponentLifecycleStatus.NOT_STARTED;
}

// ============================================================
// Core API: computeComponentStatuses
// ============================================================

/**
 * Compute the lifecycle status for every workflow component
 * based on the current session state.
 *
 * @param session The current session state
 * @returns A Map of component ID → lifecycle status
 */
export function computeComponentStatuses(
  session: RealitySession,
): Map<RealityComponentId, ComponentLifecycleStatus> {
  const presence = detectComponentPresence(session);
  const invalidated = detectInvalidatedComponents(session, presence);
  const currentIdx = phaseIndex(session.currentPhase);

  const result = new Map<RealityComponentId, ComponentLifecycleStatus>();

  for (const [phase, components] of PHASE_COMPONENT_ORDER.entries()) {
    const phaseIdx = phaseIndex(phase);

    for (const comp of components) {
      // 1. INVALIDATED takes priority
      if (invalidated.has(comp)) {
        result.set(comp, ComponentLifecycleStatus.INVALIDATED);
        continue;
      }

      // 2. Data present → COMPLETE
      if (presence[comp]) {
        result.set(comp, ComponentLifecycleStatus.COMPLETE);
        continue;
      }

      // 3. Phase ordering determines NOT_STARTED vs WAITING vs ACTIVE
      if (phaseIdx < currentIdx) {
        // Component in a fully-past phase — no data means NOT_STARTED
        result.set(comp, ComponentLifecycleStatus.NOT_STARTED);
      } else if (phaseIdx > currentIdx) {
        // Component in a future phase — NOT_STARTED
        result.set(comp, ComponentLifecycleStatus.NOT_STARTED);
      } else {
        // Component in the CURRENT phase
        // Determine if dependencies are met (all prior components COMPLETE)
        const priorSatisfied = arePriorComponentsComplete(
          phase,
          comp,
          presence,
          session.currentPhase,
        );
        result.set(
          comp,
          priorSatisfied
            ? ComponentLifecycleStatus.ACTIVE
            : ComponentLifecycleStatus.WAITING,
        );
      }
    }
  }

  return result;
}

// ============================================================
// Internal Helpers
// ============================================================

/**
 * Check whether all prior components in the same phase are complete.
 * A component is "prior" if it appears earlier in PHASE_COMPONENT_ORDER
 * for the given phase.
 */
function arePriorComponentsComplete(
  phase: SessionPhase,
  componentId: RealityComponentId,
  presence: ComponentPresence,
  currentPhase: SessionPhase,
): boolean {
  const order = PHASE_COMPONENT_ORDER.get(phase);
  if (!order) return true;

  const idx = order.indexOf(componentId);
  if (idx <= 0) return true; // First component — no dependencies

  for (let i = 0; i < idx; i++) {
    const prior = order[i];
    if (!presence[prior]) return false;
  }

  return true;
}

// ============================================================
// Convenience API
// ============================================================

/**
 * Check whether all components in the current phase are COMPLETE.
 * Uses the component order from the state machine spec.
 *
 * This is the Phase 3 replacement for the stub check in
 * reality-guards.ts → canCompletePhase().
 */
export function areAllCurrentPhaseComponentsComplete(
  session: RealitySession,
): boolean {
  const statuses = computeComponentStatuses(session);
  const components = PHASE_COMPONENT_ORDER.get(session.currentPhase);
  if (!components || components.length === 0) return true;

  for (const comp of components) {
    const status = statuses.get(comp);
    if (status !== ComponentLifecycleStatus.COMPLETE) return false;
  }

  return true;
}

/**
 * Get the lifecycle status for a single component.
 */
export function getComponentStatus(
  session: RealitySession,
  componentId: RealityComponentId,
): ComponentLifecycleStatus {
  return computeComponentStatuses(session).get(componentId) ?? ComponentLifecycleStatus.NOT_STARTED;
}

/**
 * Get all components with a specific status.
 */
export function getComponentsByStatus(
  session: RealitySession,
  status: ComponentLifecycleStatus,
): RealityComponentId[] {
  const statuses = computeComponentStatuses(session);
  const result: RealityComponentId[] = [];
  for (const [comp, compStatus] of statuses) {
    if (compStatus === status) {
      result.push(comp);
    }
  }
  return result;
}

/**
 * Get phase-level status derived from component statuses.
 */
export function getPhaseStatus(
  session: RealitySession,
  phase: SessionPhase,
): ComponentLifecycleStatus {
  const statuses = computeComponentStatuses(session);
  return derivePhaseStatusFromComponents(statuses, phase);
}
