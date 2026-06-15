// ============================================================
// src/ui/reality/RealityAppShell.tsx
//
// Phase 4: Root component for the Reality-driven UI.
//
// Wraps the phase views and PhaseDashboard:
//   1. Creates a session (or receives one)
//   2. Provides the RealitySession via useRealitySession hook
//   3. Routes between Dashboard ↔ Phase Views
//   4. No step-based logic — only phase-based routing
//
// This shell replaces the old WorkflowWorkspace root for
// users who opt into Reality. It renders alongside, not
// on top of, the existing V1 UI.
// ============================================================

import React, { useState, useCallback, useEffect } from 'react';

import {
  SessionPhase,
  RealitySession,
  RealitySessionId,
  MonthlyAnalysis,
  WeeklyAnalysis,
  DailyAnalysis,
  KeyPointOfInterest,
  EntrySequence,
  EntrySequenceStatus,
  RealityComponentId,
} from '../../domain/reality-types';

import {
  createSession,
  addWaitingObservation,
  advanceEntrySequence,
} from '../../domain/reality-transitions';

import { computeComponentStatuses } from '../../domain/reality-component-status-manager';

import { useRealitySession } from './useRealitySession';

import { PhaseDashboard } from './PhaseDashboard';
import { PlanningView } from './PlanningView';
import { WaitingMonitorView } from './WaitingMonitorView';
import { ExecutionView } from './ExecutionView';
import { ManagementView } from './ManagementView';
import { ReviewView } from './ReviewView';

import {
  computePhaseRouting,
  phaseViewLabel,
} from './phase-router';

// ============================================================
// Props
// ============================================================

export interface RealityAppShellProps {
  /** Optional initial session — if omitted, creates a new one. */
  initialSession?: RealitySession;
  /** Callback when session changes (for persistence). */
  onSessionChange?: (session: RealitySession) => void;
  /** VIX label for display. */
  vixLabel?: string;
}

// ============================================================
// Styles
// ============================================================

const styles = {
  shell: {
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    minHeight: '100vh',
    background: '#f8fafc',
  },
  topBar: {
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '12px 24px',
    background: '#ffffff',
    borderBottom: '1px solid #e2e8f0',
  },
  backBtn: {
    padding: '6px 12px',
    background: '#f1f5f9',
    color: '#475569',
    border: '1px solid #e2e8f0',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '0.8rem',
    fontWeight: 500,
  },
  viewLabel: {
    fontSize: '0.95rem',
    fontWeight: 600,
    color: '#1e293b',
  },
};

// ============================================================
// Component
// ============================================================

// Simple ID generator for new sessions
function makeId(): RealitySessionId {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 8);
  return `reality_${ts}_${rand}` as RealitySessionId;
}

export function RealityAppShell({
  initialSession,
  onSessionChange,
  vixLabel,
}: RealityAppShellProps) {
  const [session, setSession] = useState<RealitySession>(() => {
    return initialSession ?? createSession(makeId());
  });

  const reality = useRealitySession(session);

  const [selectedPhase, setSelectedPhase] = useState<
    SessionPhase | 'dashboard' | null
  >(null);

  const routing = computePhaseRouting(
    selectedPhase,
    reality.session.currentPhase,
  );

  const updateSession = useCallback(
    (updated: RealitySession) => {
      setSession(updated);
      onSessionChange?.(updated);
    },
    [onSessionChange],
  );

  // ── Planning Handlers ──

  const handleCompleteMonthlyAnalysis = useCallback(
    (analysis: MonthlyAnalysis) => {
      updateSession({
        ...reality.session,
        topDownAnalysis: reality.session.topDownAnalysis
          ? { ...reality.session.topDownAnalysis, monthlyAnalysis: analysis }
          : null,
      });
    },
    [reality.session, updateSession],
  );

  const handleCompleteWeeklyAnalysis = useCallback(
    (analysis: WeeklyAnalysis) => {
      updateSession({
        ...reality.session,
        topDownAnalysis: reality.session.topDownAnalysis
          ? { ...reality.session.topDownAnalysis, weeklyAnalysis: analysis }
          : null,
      });
    },
    [reality.session, updateSession],
  );

  const handleCompleteDailyAnalysis = useCallback(
    (analysis: DailyAnalysis) => {
      updateSession({
        ...reality.session,
        topDownAnalysis: reality.session.topDownAnalysis
          ? { ...reality.session.topDownAnalysis, dailyAnalysis: analysis }
          : null,
      });
    },
    [reality.session, updateSession],
  );

  const handleCompleteKpoi = useCallback(
    (kpoi: KeyPointOfInterest) => {
      updateSession({
        ...reality.session,
        topDownAnalysis: reality.session.topDownAnalysis
          ? { ...reality.session.topDownAnalysis, keyPointOfInterest: kpoi }
          : null,
      });
    },
    [reality.session, updateSession],
  );

  const handleCompleteComponent = useCallback(
    (_componentId: RealityComponentId) => {
      // Component completion tracked by status manager
    },
    [],
  );

  const handleBeginWaiting = useCallback(() => {
    const result = reality.beginWaiting();
    if (result.ok) {
      setSelectedPhase(SessionPhase.WAITING);
    }
  }, [reality]);

  // ── Waiting Handlers ──

  const handleAddObservation = useCallback(
    (obs: any) => {
      reality.recordObservation(obs);
    },
    [reality],
  );

  const handleStartExecution = useCallback(() => {
    const result = reality.beginExecution();
    if (result.ok) {
      setSelectedPhase(SessionPhase.EXECUTION);
    }
  }, [reality]);

  // ── Execution Handlers ──

  const handleAdvanceEntry = useCallback(
    (status: EntrySequenceStatus) => {
      reality.advanceEntry(status);
    },
    [reality],
  );

  const handleReturnToWaiting = useCallback(() => {
    const result = reality.fallbackToWaiting();
    if (result.ok) {
      setSelectedPhase(SessionPhase.WAITING);
    }
  }, [reality]);

  // ── Management Handlers ──

  const handleFinishSession = useCallback(() => {
    // If in MANAGEMENT (IN_TRADE), first transition to REVIEW so
    // session status becomes REVIEWING (IN_TRADE→COMPLETED is now illegal).
    if (reality.session.currentPhase === SessionPhase.MANAGEMENT) {
      const exitResult = reality.goToPhase(SessionPhase.REVIEW, 'Trade exited — entering REVIEW phase.');
      if (!exitResult.ok) return;
    }
    const result = reality.finishSession();
    if (result.ok) {
      setSelectedPhase(SessionPhase.REVIEW);
    }
  }, [reality]);

  // ── Navigation ──

  const handleSelectPhase = useCallback(
    (phase: SessionPhase) => {
      setSelectedPhase(phase);
    },
    [],
  );

  const handleBackToDashboard = useCallback(() => {
    setSelectedPhase('dashboard');
  }, []);

  const completedComponents = new Set<RealityComponentId>();
  if (reality.session.topDownAnalysis?.monthlyAnalysis) {
    completedComponents.add(RealityComponentId.MONTHLY_ANALYSIS);
  }
  if (reality.session.topDownAnalysis?.weeklyAnalysis) {
    completedComponents.add(RealityComponentId.WEEKLY_ANALYSIS);
  }
  if (reality.session.topDownAnalysis?.dailyAnalysis) {
    completedComponents.add(RealityComponentId.DAILY_ANALYSIS);
  }
  if (reality.session.topDownAnalysis?.keyPointOfInterest) {
    completedComponents.add(RealityComponentId.KPOI_IDENTIFICATION);
  }
  if (reality.session.topDownAnalysis?.instrumentSelection) {
    completedComponents.add(RealityComponentId.INSTRUMENT_SELECTION);
  }

  // ── Render ──

  const renderCurrentView = () => {
    if (routing.showDashboard) {
      return (
        <PhaseDashboard
          sessionId={reality.session.id}
          phases={reality.phaseSummaries}
          currentPhase={reality.session.currentPhase}
          onSelectPhase={handleSelectPhase}
          vixLabel={vixLabel}
        />
      );
    }

    switch (routing.activeView) {
      case SessionPhase.PLANNING:
        return (
          <PlanningView
            topDownAnalysis={reality.session.topDownAnalysis}
            onCompleteMonthlyAnalysis={handleCompleteMonthlyAnalysis}
            onCompleteWeeklyAnalysis={handleCompleteWeeklyAnalysis}
            onCompleteDailyAnalysis={handleCompleteDailyAnalysis}
            onCompleteKpoi={handleCompleteKpoi}
            onCompleteComponent={handleCompleteComponent}
            onBeginWaiting={handleBeginWaiting}
            completedComponents={completedComponents}
          />
        );

      case SessionPhase.WAITING:
        return (
          <WaitingMonitorView
            observations={reality.session.waitingState?.observations ?? []}
            canTransitionToExecution={
              reality.session.currentPhase === SessionPhase.WAITING ||
              reality.session.currentPhase === SessionPhase.EXECUTION
            }
            onAddObservation={handleAddObservation}
            onStartExecution={handleStartExecution}
            contactStatus={reality.session.poiContact?.contactStatus}
            priceRelativeToKpoi={reality.session.waitingState?.priceRelativeToKpoi}
          />
        );

      case SessionPhase.EXECUTION:
        return (
          <ExecutionView
            entrySequence={reality.session.entrySequence ?? undefined}
            opposingMove={reality.session.executionOpposingMove ?? undefined}
            onAdvanceEntry={handleAdvanceEntry}
            onReturnToWaiting={handleReturnToWaiting}
            canAdvanceEntry={
              reality.session.currentPhase === SessionPhase.EXECUTION ||
              reality.session.currentPhase === SessionPhase.MANAGEMENT
            }
          />
        );

      case SessionPhase.MANAGEMENT:
        return (
          <ManagementView
            tradeManagement={reality.session.tradeManagement ?? undefined}
            onFinishSession={handleFinishSession}
            canFinishSession={
              reality.session.currentPhase === SessionPhase.MANAGEMENT ||
              reality.session.currentPhase === SessionPhase.REVIEW
            }
          />
        );

      case SessionPhase.REVIEW:
        return (
          <ReviewView
            session={reality.session}
            componentStatuses={reality.componentStatuses}
          />
        );

      default:
        return <div>Unknown view</div>;
    }
  };

  return (
    <div style={styles.shell}>
      {/* Top bar */}
      <div style={styles.topBar}>
        {!routing.showDashboard && (
          <button
            style={styles.backBtn}
            onClick={handleBackToDashboard}
            aria-label="Back to dashboard"
          >
            ← Back
          </button>
        )}
        <span style={styles.viewLabel}>
          {routing.showDashboard
            ? 'Phase Dashboard'
            : phaseViewLabel(routing.activeView)}
        </span>
        {vixLabel && (
          <span
            style={{
              marginLeft: 'auto',
              fontSize: '0.75rem',
              color: '#94a3b8',
            }}
          >
            {vixLabel}
          </span>
        )}
      </div>

      {/* Body */}
      {renderCurrentView()}
    </div>
  );
}
