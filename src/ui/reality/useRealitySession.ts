// ============================================================
// src/ui/reality/useRealitySession.ts
//
// Phase 4: React hook that provides Reality Engine state to UI.
//
// This hook is the single point of contact between React
// components and the Reality domain. It:
//   - Stores the current RealitySession
//   - Provides transition functions (wrapping domain)
//   - Provides validation results (from validation engine)
//   - Provides component lifecycle statuses
//   - Provides UI-adapted state (phase summaries, etc.)
//
// DESIGN RULES:
//   1. UI calls this hook — NOT domain functions directly
//   2. Hook calls domain — NOT the other way around
//   3. All state is derived from a single RealitySession
//   4. No step-based logic in this hook
// ============================================================

import { useState, useCallback, useMemo } from 'react';

import {
  RealitySession,
  RealitySessionId,
  SessionPhase,
  EntrySequenceStatus,
  EntrySequence,
  WaitingObservation,
  TopDownAnalysis,
  ExecutionOpposingMove,
  PoiContact,
  ExecutionTimeframeSwitch,
  DerivedFloorsCeilings,
  TradeManagementDecision,
  ExitRecord,
  SessionReview,
} from '../../domain/reality-types';

import {
  ValidationResult,
  RealityState,
  ComponentLifecycleStatus,
} from '../../domain/reality-validation-types';

import {
  createSession,
  transitionPhase,
  startWaiting,
  startExecution,
  advanceEntrySequence,
  addWaitingObservation,
  returnToWaiting,
  completeSession,
  TransitionResult,
} from '../../domain/reality-transitions';

import {
  isTransitionValid,
  validateComponent,
} from '../../domain/reality-validation-engine';

import {
  computeComponentStatuses,
  areAllCurrentPhaseComponentsComplete,
  getComponentStatus,
} from '../../domain/reality-component-status-manager';

import {
  buildPhaseSummaries,
  buildEntrySequenceDisplay,
  PhaseProgressSummary,
} from './reality-ui-adapter';

import {
  RealityComponentId,
} from '../../domain/reality-types';

// ============================================================
// Hook Return Type
// ============================================================

export interface UseRealitySessionReturn {
  /** The current session (read-only from UI perspective). */
  session: RealitySession;

  /** Phase summaries for navigation. */
  phaseSummaries: PhaseProgressSummary[];

  /** Component lifecycle statuses for the current phase. */
  componentStatuses: Map<RealityComponentId, ComponentLifecycleStatus>;

  /** All components in current phase — sorted by lifecycle. */
  activeComponents: RealityComponentId[];
  waitingComponents: RealityComponentId[];
  completedComponents: RealityComponentId[];
  notStartedComponents: RealityComponentId[];

  /** Whether all current phase components are complete. */
  currentPhaseComplete: boolean;

  /** Entry sequence display data (null if not in execution). */
  entrySequenceDisplay: ReturnType<typeof buildEntrySequenceDisplay>;

  // ── Transition Actions ──

  /** Transition to a new phase. Returns result. */
  goToPhase: (target: SessionPhase, reason: string) => TransitionResult;

  /** Start waiting (PLANNING → WAITING). */
  beginWaiting: () => TransitionResult;

  /** Start execution (WAITING → EXECUTION) with optional entry sequence. */
  beginExecution: (entrySequence?: EntrySequence) => TransitionResult;

  /** Advance entry sequence. */
  advanceEntry: (nextStatus: EntrySequenceStatus) => TransitionResult;

  /** Add waiting observation. */
  recordObservation: (obs: WaitingObservation) => TransitionResult;

  /** Return to waiting from execution. */
  fallbackToWaiting: () => TransitionResult;

  /** Complete the session. */
  finishSession: () => TransitionResult;
}

// ============================================================
// Hook
// ============================================================

/**
 * useRealitySession — single hook for all Reality UI state.
 *
 * @param initialSession — the current RealitySession
 * @returns session state + action functions
 */
export function useRealitySession(
  initialSession: RealitySession,
): UseRealitySessionReturn {
  const [session, setSession] = useState<RealitySession>(initialSession);

  // ── Derived State ──

  const phaseSummaries = useMemo(
    () => buildPhaseSummaries(session),
    [session],
  );

  const componentStatuses = useMemo(
    () => computeComponentStatuses(session),
    [session],
  );

  const activeComponents = useMemo(
    () => getComponentsByStatus(session, ComponentLifecycleStatus.ACTIVE),
    [session],
  );

  const waitingComponents = useMemo(
    () => getComponentsByStatus(session, ComponentLifecycleStatus.WAITING),
    [session],
  );

  const completedComponents = useMemo(
    () => getComponentsByStatus(session, ComponentLifecycleStatus.COMPLETE),
    [session],
  );

  const notStartedComponents = useMemo(
    () => getComponentsByStatus(session, ComponentLifecycleStatus.NOT_STARTED),
    [session],
  );

  const currentPhaseComplete = useMemo(
    () => areAllCurrentPhaseComponentsComplete(session),
    [session],
  );

  const entrySequenceDisplay = useMemo(
    () => buildEntrySequenceDisplay(session.entrySequence?.status),
    [session.entrySequence?.status],
  );

  // ── Action Functions ──

  const goToPhase = useCallback(
    (target: SessionPhase, reason: string): TransitionResult => {
      const result = transitionPhase(session, target, reason);
      if (result.ok) setSession(result.session);
      return result;
    },
    [session],
  );

  const beginWaiting = useCallback((): TransitionResult => {
    const result = startWaiting(session);
    if (result.ok) setSession(result.session);
    return result;
  }, [session]);

  const beginExecution = useCallback(
    (entrySequence?: EntrySequence): TransitionResult => {
      const result = startExecution(session, entrySequence);
      if (result.ok) setSession(result.session);
      return result;
    },
    [session],
  );

  const advanceEntry = useCallback(
    (nextStatus: EntrySequenceStatus): TransitionResult => {
      const result = advanceEntrySequence(session, nextStatus);
      if (result.ok) setSession(result.session);
      return result;
    },
    [session],
  );

  const recordObservation = useCallback(
    (obs: WaitingObservation): TransitionResult => {
      const result = addWaitingObservation(session, obs);
      if (result.ok) setSession(result.session);
      return result;
    },
    [session],
  );

  const fallbackToWaiting = useCallback((): TransitionResult => {
    const result = returnToWaiting(session);
    if (result.ok) setSession(result.session);
    return result;
  }, [session]);

  const finishSession = useCallback((): TransitionResult => {
    const result = completeSession(session);
    if (result.ok) setSession(result.session);
    return result;
  }, [session]);

  return {
    session,
    phaseSummaries,
    componentStatuses,
    activeComponents,
    waitingComponents,
    completedComponents,
    notStartedComponents,
    currentPhaseComplete,
    entrySequenceDisplay,

    goToPhase,
    beginWaiting,
    beginExecution,
    advanceEntry,
    recordObservation,
    fallbackToWaiting,
    finishSession,
  };
}

// ============================================================
// Internal Helpers
// ============================================================

function getComponentsByStatus(
  session: RealitySession,
  status: ComponentLifecycleStatus,
): RealityComponentId[] {
  const statuses = computeComponentStatuses(session);
  const result: RealityComponentId[] = [];
  for (const [comp, compStatus] of statuses) {
    if (compStatus === status) result.push(comp);
  }
  return result;
}
