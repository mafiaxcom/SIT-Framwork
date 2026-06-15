// ============================================================
// src/ui/reality/phase-router.ts
//
// Phase 4: Phase routing logic — determines which view to
// render based on the current session phase.
//
// This is a PURE mapping function, not a router library.
// It returns the component to render for the current phase.
// ============================================================

import React from 'react';
import { SessionPhase } from '../../domain/reality-types';

/**
 * View labels for each phase — used for navigation display.
 */
export function phaseViewLabel(phase: SessionPhase | 'dashboard'): string {
  const labels: Record<string, string> = {
    dashboard: 'Dashboard',
    [SessionPhase.PLANNING]: 'Planning',
    [SessionPhase.WAITING]: 'Waiting Monitor',
    [SessionPhase.EXECUTION]: 'Execution',
    [SessionPhase.MANAGEMENT]: 'Management',
    [SessionPhase.REVIEW]: 'Review',
  };
  return labels[phase] ?? 'Unknown';
}

/**
 * Phase routing config — determines which view is active.
 */
export interface PhaseRoutingState {
  /** The current effective view. */
  activeView: SessionPhase | 'dashboard';
  /** Whether the dashboard is shown instead of a phase view. */
  showDashboard: boolean;
  /** Previous non-dashboard view (for back navigation). */
  previousView: SessionPhase | 'dashboard' | null;
}

/**
 * Determine the routing state based on selected phase and current session phase.
 *
 * @param selectedPhase — the phase the user selected (or null for auto)
 * @param currentSessionPhase — the session's actual current phase
 * @returns Routing state
 */
export function computePhaseRouting(
  selectedPhase: SessionPhase | 'dashboard' | null,
  currentSessionPhase: SessionPhase,
): PhaseRoutingState {
  if (selectedPhase === 'dashboard' || selectedPhase === null) {
    return {
      activeView: 'dashboard',
      showDashboard: true,
      previousView: currentSessionPhase,
    };
  }

  return {
    activeView: selectedPhase,
    showDashboard: false,
    previousView: 'dashboard',
  };
}
