// ============================================================
// src/ui/reality/reality-ui-adapter.ts
//
// Phase 4: Pure adapter layer between the Reality Engine and UI.
//
// This file contains PURE transformation functions that:
//   - Take engine types (RealitySession, etc.) → UI-friendly types
//   - Extract phase summaries for the dashboard
//   - Compute display labels, status colors, phase order
//
// DESIGN RULES:
//   1. NO business logic — purely presentational transformations
//   2. NO React imports — framework-agnostic
//   3. NO side effects — all functions are pure
//   4. ALL logic lives in domain engine — UI only reads
// ============================================================

import {
  SessionPhase,
  SessionStatus,
  RealitySession,
  EntrySequenceStatus,
  WaitingStatus,
} from '../../domain/reality-types';

import {
  ComponentLifecycleStatus,
} from '../../domain/reality-validation-types';

import {
  computeComponentStatuses,
  getPhaseStatus,
} from '../../domain/reality-component-status-manager';

// ============================================================
// 1. Phase Display Metadata
// ============================================================

/** Human-readable label for a phase. */
export function phaseLabel(phase: SessionPhase): string {
  const labels: Record<SessionPhase, string> = {
    [SessionPhase.PLANNING]: 'Planning',
    [SessionPhase.WAITING]: 'Waiting',
    [SessionPhase.EXECUTION]: 'Execution',
    [SessionPhase.MANAGEMENT]: 'Management',
    [SessionPhase.REVIEW]: 'Review',
  };
  return labels[phase];
}

/** Phase order index (0-based). */
export function phaseOrder(phase: SessionPhase): number {
  const order: Record<SessionPhase, number> = {
    [SessionPhase.PLANNING]: 0,
    [SessionPhase.WAITING]: 1,
    [SessionPhase.EXECUTION]: 2,
    [SessionPhase.MANAGEMENT]: 3,
    [SessionPhase.REVIEW]: 4,
  };
  return order[phase];
}

/** Status color for phase lifecycle badges. */
export function lifecycleColor(status: ComponentLifecycleStatus): string {
  const colors: Record<ComponentLifecycleStatus, string> = {
    [ComponentLifecycleStatus.NOT_STARTED]: '#6b7280',
    [ComponentLifecycleStatus.ACTIVE]: '#3b82f6',
    [ComponentLifecycleStatus.WAITING]: '#f59e0b',
    [ComponentLifecycleStatus.COMPLETE]: '#22c55e',
    [ComponentLifecycleStatus.INVALIDATED]: '#ef4444',
  };
  return colors[status];
}

/** Status label for display. */
export function lifecycleLabel(status: ComponentLifecycleStatus): string {
  const labels: Record<ComponentLifecycleStatus, string> = {
    [ComponentLifecycleStatus.NOT_STARTED]: 'Not Started',
    [ComponentLifecycleStatus.ACTIVE]: 'Active',
    [ComponentLifecycleStatus.WAITING]: 'Waiting',
    [ComponentLifecycleStatus.COMPLETE]: 'Complete',
    [ComponentLifecycleStatus.INVALIDATED]: 'Invalidated',
  };
  return labels[status];
}

// ============================================================
// 2. Phase Progress Summary
// ============================================================

export interface PhaseProgressSummary {
  phase: SessionPhase;
  label: string;
  order: number;
  lifecycleStatus: ComponentLifecycleStatus;
  color: string;
  isCurrent: boolean;
  isAccessible: boolean;
}

/**
 * Build a summary of all phases for the dashboard.
 * Only PLANNING is always accessible; others unlock sequentially.
 */
export function buildPhaseSummaries(
  session: RealitySession,
): PhaseProgressSummary[] {
  const allPhases = [
    SessionPhase.PLANNING,
    SessionPhase.WAITING,
    SessionPhase.EXECUTION,
    SessionPhase.MANAGEMENT,
    SessionPhase.REVIEW,
  ];

  const currentIdx = phaseOrder(session.currentPhase);

  return allPhases.map((phase, idx) => {
    const status = getPhaseStatus(session, phase);
    return {
      phase,
      label: phaseLabel(phase),
      order: idx,
      lifecycleStatus: status,
      color: lifecycleColor(status),
      isCurrent: phase === session.currentPhase,
      isAccessible: idx <= currentIdx || status !== ComponentLifecycleStatus.NOT_STARTED,
    };
  });
}

// ============================================================
// 3. Entry Sequence Display Helpers
// ============================================================

export interface EntrySequenceDisplay {
  currentStatus: EntrySequenceStatus;
  steps: Array<{
    label: string;
    status: EntrySequenceStatus;
    isActive: boolean;
    isComplete: boolean;
    description: string;
  }>;
}

const ENTRY_STEP_DEFS: Array<{
  status: EntrySequenceStatus;
  label: string;
  description: string;
}> = [
  { status: EntrySequenceStatus.AWAITING_BREAK, label: 'Break', description: 'Price breaks structure level' },
  { status: EntrySequenceStatus.BREAK_CONFIRMED, label: 'Break Confirmed', description: 'Break is confirmed on execution timeframe' },
  { status: EntrySequenceStatus.AWAITING_RETEST, label: 'Retest', description: 'Price retests the broken level' },
  { status: EntrySequenceStatus.RETEST_CONFIRMED, label: 'Retest Confirmed', description: 'Retest observed at the level' },
  { status: EntrySequenceStatus.AWAITING_REJECTION, label: 'Rejection', description: 'Price shows rejection at retested level' },
  { status: EntrySequenceStatus.REJECTION_CONFIRMED, label: 'Rejection Confirmed', description: 'Rejection confirmed with clear price action' },
  { status: EntrySequenceStatus.ENTRY_READY, label: 'Entry Ready', description: 'All conditions met; entry is ready' },
  { status: EntrySequenceStatus.ENTERED, label: 'Entered', description: 'Trade has been entered' },
];

const ENTRY_ORDER: EntrySequenceStatus[] = ENTRY_STEP_DEFS.map(s => s.status);

/**
 * Build a display-friendly entry sequence progression.
 */
export function buildEntrySequenceDisplay(
  entryStatus: EntrySequenceStatus | null | undefined,
): EntrySequenceDisplay | null {
  if (!entryStatus) return null;

  const currentIdx = ENTRY_ORDER.indexOf(entryStatus);

  const steps = ENTRY_STEP_DEFS.map((def, idx) => ({
    label: def.label,
    status: def.status,
    isComplete: idx < currentIdx,
    isActive: idx === currentIdx,
    description: def.description,
  }));

  return {
    currentStatus: entryStatus,
    steps,
  };
}

// ============================================================
// 4. Waiting Status Display
// ============================================================

export interface WaitingDisplayInfo {
  label: string;
  color: string;
  description: string;
}

/**
 * Human-readable waiting status for monitoring display.
 */
export function waitingStatusDisplay(
  waitingStatus?: WaitingStatus | null,
): WaitingDisplayInfo {
  const map: Record<WaitingStatus, WaitingDisplayInfo> = {
    [WaitingStatus.WAITING_FOR_PRICE]: {
      label: 'Waiting for Price',
      color: '#f59e0b',
      description: 'Monitoring price action. Waiting for price to approach the KPOI zone.',
    },
    [WaitingStatus.PRICE_APPROACHING]: {
      label: 'Price Approaching',
      color: '#3b82f6',
      description: 'Price is moving toward the KPOI zone. Prepare for contact assessment.',
    },
    [WaitingStatus.AT_KPOI]: {
      label: 'At KPOI',
      color: '#8b5cf6',
      description: 'Price has arrived at the KPOI zone. Observe initial reaction.',
    },
    [WaitingStatus.REACTION_STARTED]: {
      label: 'Reaction Detected',
      color: '#22c55e',
      description: 'Price has reacted at the KPOI zone. Assess reaction quality.',
    },
  };

  if (!waitingStatus) {
    return {
      label: 'Not Started',
      color: '#6b7280',
      description: 'Waiting phase has not been initialized.',
    };
  }

  return map[waitingStatus] ?? {
    label: waitingStatus,
    color: '#6b7280',
    description: 'Monitoring...',
  };
}

// ============================================================
// 5. Bias Consistency Indicator
// ============================================================

export interface BiasConsistencyInfo {
  monthlyBias: string | null;
  weeklyBias: string | null;
  isAligned: boolean;
  status: 'aligned' | 'partial' | 'divergent' | 'unknown';
}

/**
 * Compute bias consistency across timeframes for display.
 */
export function getBiasConsistency(session: RealitySession): BiasConsistencyInfo {
  const td = session.topDownAnalysis;
  if (!td || !td.monthlyAnalysis || !td.weeklyAnalysis) {
    return { monthlyBias: null, weeklyBias: null, isAligned: false, status: 'unknown' };
  }

  const monthlyBias = td.monthlyAnalysis.bias;
  const weeklyBias = td.weeklyAnalysis.biasConfirmation;

  if (monthlyBias === weeklyBias) {
    return { monthlyBias, weeklyBias, isAligned: true, status: 'aligned' };
  }

  if (monthlyBias === 'SIDEWAYS' || weeklyBias === 'SIDEWAYS') {
    return { monthlyBias, weeklyBias, isAligned: false, status: 'partial' };
  }

  return { monthlyBias, weeklyBias, isAligned: false, status: 'divergent' };
}

// ============================================================
// 6. VIX Context
// ============================================================

export type VixContext = 'VIX75' | 'VIX25' | 'unknown';

/**
 * Detect VIX context from instrument selection.
 */
export function detectVixContext(session: RealitySession): VixContext {
  const instrument = session.topDownAnalysis?.instrumentSelection?.instrument ?? '';
  if (instrument.includes('VIX 75') || instrument.includes('VIX75')) return 'VIX75';
  if (instrument.includes('VIX 25') || instrument.includes('VIX25')) return 'VIX25';
  return 'unknown';
}

/**
 * Display sensitivity adjustment label per VIX context.
 */
export function vixSensitivityLabel(vix: VixContext): string {
  switch (vix) {
    case 'VIX75': return 'Fast Volatility — shorter candle reactions expected';
    case 'VIX25': return 'Slower Structure — broader range breaks expected';
    default: return '';
  }
}
