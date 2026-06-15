// ============================================================
// src/ui/context/StateContext.tsx
//
// React context that wraps StateManager and provides typed
// access to ApplicationState, PresentationState, and all
// StateManager methods.
//
// Architectural compliance:
//   - Consumes StateManager (NOT domain directly)
//   - Consumes CommandDispatcher indirectly via StateManager
//   - Consumes QueryDispatcher indirectly via StateManager
//   - Consumes DTOs (SessionDTO, StepDTO, ScoreDTO, etc.)
//   - Does NOT define workflow order, dependencies, scoring,
//     validation, or step availability rules.
// ============================================================

import React, { createContext, useContext, useCallback, useEffect, useSyncExternalStore } from 'react';
import type { StateManager } from '../../state';
import type { ApplicationState, PresentationState, ErrorLogEntry, AutoSaveState } from '../../state';
import type { SessionDTO, StepDTO, ScoreDTO, SessionSummaryDTO, ValidationResultDTO } from '../../application';
import type { NavigationView } from '../../state';
import type { InstrumentType } from '../../instruments';

// ============================================================
// Context Value Type
// ============================================================

export interface ApplicationContextValue {
  // ── State ───────────────────────────────────────────────
  applicationState: ApplicationState;
  presentationState: PresentationState;

  // ── Derived State ───────────────────────────────────────
  activeSession: SessionDTO | null;
  sessionList: SessionSummaryDTO[];
  sessionSteps: StepDTO[];
  currentSessionScore: ScoreDTO | null;
  currentStep: StepDTO | null;
  selectedStepId: string | null;
  workflowProgress: { completedSteps: number; totalSteps: number; progressPercent: number } | null;
  scoreSummary: { totalScore: number | null; bucketLabel: string | null; isFinal: boolean; isComputing: boolean };
  hasError: boolean;
  errorMessage: string | null;
  isProcessing: boolean;
  hasPendingInvalidation: boolean;
  invalidatedStepIds: string[];
  validationResults: ValidationResultDTO[];

  // ── Session Commands ────────────────────────────────────
  createSession: (instrument: InstrumentType, timeframe: string) => ReturnType<StateManager['createSession']>;
  abandonSession: (sessionId: string, reason?: string | null) => ReturnType<StateManager['abandonSession']>;
  loadSession: (sessionId: string) => boolean;

  // ── Workflow Commands (sessionId derived from activeSession) ──
  startStep: (stepId: string) => ReturnType<StateManager['startStep']>;
  completeStep: (stepId: string, inputs: Record<string, unknown>, outputs: Record<string, unknown>) => ReturnType<StateManager['completeStep']>;
  editStep: (stepId: string) => ReturnType<StateManager['editStep']>;
  abandonStep: (stepId: string) => ReturnType<StateManager['abandonStep']>;

  // ── Navigation ──────────────────────────────────────────
  navigateToStep: (stepId: string) => void;
  setView: (view: NavigationView) => void;

  // ── Journal Commands ────────────────────────────────────
  createJournalEntry: (
    sessionId: string,
    sessionOutcome: string,
    processReflection: string,
    emotionalState: string | null,
    whatWentWell: string,
    whatToImprove: string,
    keyLesson: string,
  ) => ReturnType<StateManager['createJournalEntry']>;

  // ── Query Methods ───────────────────────────────────────
  fetchSessionScore: (sessionId: string) => void;
  refreshSessions: () => void;

  // ── Auto-Save State ─────────────────────────────────────
  autoSave: AutoSaveState;
  setAutoSaveState: (patch: Partial<AutoSaveState>) => void;
  markDirty: () => void;
  markSaved: () => void;
  setSaveError: (errorMessage: string) => void;

  // ── Error Log Queue ─────────────────────────────────────
  errors: ErrorLogEntry[];
  pushError: (code: string, displayMessage: string) => void;
  dismissError: (id: string) => void;
  dismissAllErrors: () => void;
  clearErrorLog: () => void;

  // ── Presentation Commands ───────────────────────────────
  toggleSidebar: () => void;
  initStepPanel: (stepId: string, activeTab?: string) => void;
  updateFormData: (stepId: string, formData: Record<string, unknown>, isDirty: boolean) => void;
  setExpandedSteps: (stepIds: string[]) => void;
  setShowValidationErrors: (stepId: string, show: boolean) => void;
  setActiveTab: (stepId: string, tab: string) => void;
  clearError: () => void;
  openJournal: () => void;
  closeJournal: () => void;
  setJournalActiveTab: (tab: 'reflection' | 'outcome') => void;
  toggleScoreBreakdown: () => void;
  setHighlightedStep: (stepId: string | null) => void;
  setLastSubmissionStatus: (stepId: string, status: 'none' | 'success' | 'validation-error' | 'server-error') => void;
}

// ============================================================
// Context Creation
// ============================================================

const StateContext = createContext<ApplicationContextValue | null>(null);

// ============================================================
// Provider Component
// ============================================================

interface StateProviderProps {
  manager: StateManager;
  children: React.ReactNode;
}

export function StateProvider({ manager, children }: StateProviderProps) {
  // Subscribe to store changes.  Must be a stable callback so React 19
  // does not tear down / re-create the subscription on every render.
  const subscribe = useCallback(
    (cb: () => void) => manager.subscribe(cb),
    [manager]
  );

  // Use separate useSyncExternalStore hooks for ApplicationState and
  // PresentationState.  Each getSnapshot returns the state field directly,
  // so Object.is comparison in React 19's notification handler correctly
  // detects when the store object reference changes.
  const appState: ApplicationState = useSyncExternalStore(
    subscribe,
    useCallback(() => manager.getApplicationState(), [manager]),
    useCallback(() => manager.getApplicationState(), [manager]),
  );

  const presState: PresentationState = useSyncExternalStore(
    subscribe,
    useCallback(() => manager.getPresentationState(), [manager]),
    useCallback(() => manager.getPresentationState(), [manager]),
  );

  // ── Auto-initialize on mount ────────────────────────────
  useEffect(() => {
    manager.initialize();
  }, [manager]);

  const activeSessionId = appState.activeSession?.sessionId ?? null;

  const value: ApplicationContextValue = {
    // State
    applicationState: appState,
    presentationState: presState,

    // Derived state from selectors
    activeSession: appState.activeSession,
    sessionList: appState.sessionList,
    sessionSteps: appState.activeSession?.steps ?? [],
    currentSessionScore: appState.scoring.currentScore ?? appState.activeSession?.score ?? null,
    selectedStepId: appState.workArea.stepId,
    currentStep: appState.activeSession && appState.workArea.stepId
      ? appState.activeSession.steps.find((s: StepDTO) => s.stepId === appState.workArea.stepId) ?? null
      : null,
    workflowProgress: appState.activeSession
      ? {
          completedSteps: appState.activeSession.completedSteps,
          totalSteps: appState.activeSession.totalSteps,
          progressPercent: appState.activeSession.progressPercent,
        }
      : null,
    scoreSummary: (() => {
      const score: ScoreDTO | null = appState.scoring.currentScore ?? appState.activeSession?.score ?? null;
      return {
        totalScore: score?.totalScore ?? null,
        bucketLabel: score?.bucketLabel ?? null,
        isFinal: score?.isFinal ?? false,
        isComputing: appState.scoring.isComputing,
      };
    })(),
    hasError: appState.lastOperation?.status === 'error',
    errorMessage: appState.lastOperation?.status === 'error'
      ? appState.lastOperation.error?.displayMessage ?? null
      : null,
    isProcessing: appState.isProcessing,
    hasPendingInvalidation: appState.invalidation.isPending,
    invalidatedStepIds: appState.invalidation.invalidatedStepIds,
    validationResults: appState.workArea.validationResults,

    // Auto-save state
    autoSave: presState.autoSave,
    setAutoSaveState: (patch: Partial<AutoSaveState>) => manager.setAutoSaveState(patch),
    markDirty: () => manager.markDirty(),
    markSaved: () => manager.markSaved(),
    setSaveError: (errorMessage: string) => manager.setSaveError(errorMessage),

    // Error log queue
    errors: presState.errors,
    pushError: (code: string, displayMessage: string) => manager.pushError(code, displayMessage),
    dismissError: (id: string) => manager.dismissError(id),
    dismissAllErrors: () => manager.dismissAllErrors(),
    clearErrorLog: () => manager.clearErrorLog(),

    // Session commands (require explicit sessionId)
    createSession: (instrument: InstrumentType, timeframe: string) => manager.createSession(instrument, timeframe),
    abandonSession: (sessionId: string, reason?: string | null) => manager.abandonSession(sessionId, reason ?? null),
    loadSession: (sessionId: string) => manager.loadSession(sessionId),

    // Workflow commands (derive sessionId from active session)
    startStep: (stepId: string) => manager.startStep(activeSessionId ?? '', stepId),
    completeStep: (stepId: string, inputs: Record<string, unknown>, outputs: Record<string, unknown>) =>
      manager.completeStep(activeSessionId ?? '', stepId, inputs, outputs),
    editStep: (stepId: string) => manager.editStep(activeSessionId ?? '', stepId),
    abandonStep: (stepId: string) => manager.abandonStep(activeSessionId ?? '', stepId),

    // Navigation — select step updates workArea.stepId so the
    // workspace reflects the chosen step.
    navigateToStep: (stepId: string) => {
      manager.selectStep(stepId);
      manager.initStepPanel(stepId);
      manager.setView('workflow');
    },

    // Journal commands
    createJournalEntry: (
      sessionId: string,
      sessionOutcome: string,
      processReflection: string,
      emotionalState: string | null,
      whatWentWell: string,
      whatToImprove: string,
      keyLesson: string,
    ) => manager.createJournalEntry(sessionId, sessionOutcome, processReflection, emotionalState, whatWentWell, whatToImprove, keyLesson),

    // Queries
    fetchSessionScore: (sessionId: string) => manager.fetchSessionScore(sessionId),
    refreshSessions: () => manager.refreshSessions(),

    // Presentation commands
    setView: (view: NavigationView) => manager.setView(view),
    toggleSidebar: () => manager.toggleSidebar(),
    initStepPanel: (stepId: string, activeTab?: string) => manager.initStepPanel(stepId, activeTab),
    updateFormData: (stepId: string, formData: Record<string, unknown>, isDirty: boolean) => manager.updateFormData(stepId, formData, isDirty),
    setExpandedSteps: (stepIds: string[]) => manager.setExpandedSteps(stepIds),
    setShowValidationErrors: (stepId: string, show: boolean) => manager.setShowValidationErrors(stepId, show),
    setActiveTab: (stepId: string, tab: string) => manager.setActiveTab(stepId, tab),
    clearError: () => manager.clearError(),
    openJournal: () => manager.openJournal(),
    closeJournal: () => manager.closeJournal(),
    setJournalActiveTab: (tab: 'reflection' | 'outcome') => manager.setJournalActiveTab(tab),
    toggleScoreBreakdown: () => manager.toggleScoreBreakdown(),
    setHighlightedStep: (stepId: string | null) => manager.setHighlightedStep(stepId),
    setLastSubmissionStatus: (stepId: string, status: 'none' | 'success' | 'validation-error' | 'server-error') =>
      manager.setLastSubmissionStatus(stepId, status),
  };

  return (
    <StateContext.Provider value={value}>
      {children}
    </StateContext.Provider>
  );
}

// ============================================================
// Hook
// ============================================================

export function useApp(): ApplicationContextValue {
  const ctx = useContext(StateContext);
  if (!ctx) {
    throw new Error('useApp must be used within a StateProvider');
  }
  return ctx;
}
