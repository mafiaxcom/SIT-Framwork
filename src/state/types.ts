// ============================================================
// src/state/types.ts
//
// Application State and Presentation State type definitions.
//
// Architecture reference: APPLICATION_STATE_SPEC.md
//
// Application State:
//   Owned by the Application Layer — tracks session lifecycle,
//   processing status, work area, invalidation, and scoring.
//
// Presentation State:
//   Owned by the Presentation Layer — tracks UI state including
//   navigation, step panels, journal panel, and score display.
//
// Per §6.1 State Ownership Map:
//   - ApplicationState is read by the StateManager internally
//   - PresentationState is read by the presentation layer only
//   - Neither is persisted (in-memory only, transient)
// ============================================================

import type {
  SessionDTO,
  SessionSummaryDTO,
  ScoreDTO,
  ValidationResultDTO,
} from '../application';

// ============================================================
// Application State
// ============================================================

/**
 * Outcome of the most recently completed operation.
 *
 * 'success' — The operation completed without error.
 * 'error'   — The operation failed with an ApplicationError.
 */
export interface LastOperation {
  status: 'success' | 'error';
  error?: {
    code: string;
    message: string;
    displayMessage: string;
  };
}

/**
 * Tracks which step the user is currently working on and the
 * validation state for that step.
 */
export interface WorkAreaState {
  /** The step ID the user is currently on, or null. */
  stepId: string | null;

  /** True while validation is in flight. */
  isValidating: boolean;

  /** Validation results for the current step, if any. */
  validationResults: ValidationResultDTO[];

  /** The most recently completed step sequence ID, or null. */
  lastCompletedStepId: string | null;
}

/**
 * Tracks an in-progress invalidation cascade (UC-W3).
 *
 * When the user triggers an edit on a completed step, all
 * downstream steps must be invalidated. This state tracks
 * the cascade until it is resolved.
 */
export interface InvalidationState {
  /** True while the invalidation cascade is pending resolution. */
  isPending: boolean;

  /** Step IDs that have been invalidated by the cascade. */
  invalidatedStepIds: string[];

  /** The step ID that triggered the invalidation, or null. */
  sourceStepId: string | null;
}

/**
 * Tracks scoring computation state.
 */
export interface ScoringState {
  /** True while score computation is in flight. */
  isComputing: boolean;

  /** The most recently computed score, or null. */
  currentScore: ScoreDTO | null;
}

/**
 * Root application state — tracks runtime state for the
 * Trading Process Application.
 *
 * Per §6.1: Owned by the Application Layer, stored in-memory
 * (transient).
 */
export interface ApplicationState {
  /** The ID of the session currently loaded, or null. */
  activeSessionId: string | null;

  /** The full session DTO for the active session, or null. */
  activeSession: SessionDTO | null;

  /** Cached session list populated from UC-S4 (ListSessions). */
  sessionList: SessionSummaryDTO[];

  /** True while a command is being processed (acts as a mutex). */
  isProcessing: boolean;

  /** Outcome of the most recent operation, or null. */
  lastOperation: LastOperation | null;

  /** Tracks the current step work area. */
  workArea: WorkAreaState;

  /** Tracks an in-progress invalidation cascade. */
  invalidation: InvalidationState;

  /** Tracks scoring computation state. */
  scoring: ScoringState;
}

// ============================================================
// Presentation State
// ============================================================

/** Allowed top-level navigation views. */
export type NavigationView = 'session-selector' | 'workflow' | 'session-review' | 'analytics' | 'advanced-analytics' | 'reality';

/** Navigation state for the presentation layer. */
export interface NavigationState {
  /** The currently active top-level view. */
  currentView: NavigationView;

  /** Whether the sidebar is visible. */
  sidebarVisible: boolean;
}

/**
 * Per-step panel state in the presentation layer.
 *
 * Per §3.2 Form State Management:
 *   - Form state is LOCAL (Rule F1)
 *   - Form state is EPHEMERAL (Rule F2)
 *   - Form state SURVIVES navigation within the same step (Rule F3)
 *   - Form state is CLEARED on completion (Rule F4)
 *   - Form state is CLEARED on invalidation (Rule F5)
 */
export interface StepPanelState {
  /** Current unsaved input values for the step form. */
  formData: Record<string, unknown>;

  /** True if the form has unsaved changes. */
  isDirty: boolean;

  /** True while form submission is in flight. */
  isSubmitting: boolean;

  /** Whether to show inline validation errors. */
  showValidationErrors: boolean;

  /** Status of the last form submission attempt. */
  lastSubmissionStatus: 'none' | 'success' | 'validation-error' | 'server-error';

  /** Whether the step detail panel is expanded. */
  isExpanded: boolean;

  /** The currently active tab within the step panel. */
  activeTab: string;
}

/**
 * An entry in the error log queue maintained by the presentation
 * layer for UI-level error display.
 */
export interface ErrorLogEntry {
  /** Unique error instance ID. */
  id: string;
  /** Error code from the application error framework. */
  code: string;
  /** User-safe display message. */
  displayMessage: string;
  /** Severity — controls grouping and auto-dismiss behaviour. */
  severity: string;
  /** Whether the failed operation can be retried. */
  recoverable: boolean;
  /** Timestamp (ms) when the error occurred. */
  timestamp: number;
}

/** Journal panel UI state. */
export interface JournalPanelState {
  /** Whether the journal panel is open. */
  isOpen: boolean;

  /** The currently active tab within the journal panel. */
  activeTab: 'reflection' | 'outcome';
}

/** Score display UI state. */
export interface ScoreDisplayState {
  /** Whether to show the score breakdown view. */
  showBreakdown: boolean;

  /** A specific step ID to highlight in the score view, or null. */
  highlightedStepId: string | null;
}

/**
 * Tracks auto-save status for the persistence layer.
 */
export interface AutoSaveState {
  /** ISO timestamp of the last successful save, or null. */
  lastSavedAt: string | null;
  /** True while a save is in progress. */
  isSaving: boolean;
  /** Error message from the last failed save, or null. */
  saveError: string | null;
  /** True if there are unsaved changes since the last save. */
  unsavedChanges: boolean;
}

/**
 * Root presentation state — tracks all UI-specific state.
 *
 * Per §6.1: Owned by the Presentation Layer, stored in-memory
 * (transient). NEVER written to the Application Layer or
 * Persistence Layer.
 */
export interface PresentationState {
  /** Navigation state (current view, sidebar). */
  navigation: NavigationState;

  /** Per-step panel states, keyed by stepId. */
  stepPanels: Record<string, StepPanelState>;

  /** Journal panel state. */
  journalPanel: JournalPanelState;

  /** Score display state. */
  scoreDisplay: ScoreDisplayState;

  /** Error log queue for UI-level error display. */
  errors: ErrorLogEntry[];

  /** Auto-save status for the persistence layer. */
  autoSave: AutoSaveState;
}

// ============================================================
// Action Type Constants
// ============================================================

// ── Session Actions ──────────────────────────────────────

export const CREATE_SESSION = 'CREATE_SESSION' as const;
export const ABANDON_SESSION = 'ABANDON_SESSION' as const;
export const LOAD_SESSION = 'LOAD_SESSION' as const;

// ── Workflow Actions ─────────────────────────────────────

export const START_STEP = 'START_STEP' as const;
export const COMPLETE_STEP = 'COMPLETE_STEP' as const;
export const EDIT_STEP = 'EDIT_STEP' as const;
export const ABANDON_STEP = 'ABANDON_STEP' as const;
export const CREATE_JOURNAL_ENTRY = 'CREATE_JOURNAL_ENTRY' as const;

// ── Processing Actions ───────────────────────────────────

export const SET_PROCESSING = 'SET_PROCESSING' as const;
export const SET_ERROR = 'SET_ERROR' as const;
export const CLEAR_ERROR = 'CLEAR_ERROR' as const;

// ── Work Area Actions ────────────────────────────────────

export const UPDATE_WORK_AREA = 'UPDATE_WORK_AREA' as const;
export const UPDATE_INVALIDATION = 'UPDATE_INVALIDATION' as const;
export const UPDATE_SCORING = 'UPDATE_SCORING' as const;
export const RESET_WORK_AREA = 'RESET_WORK_AREA' as const;

// ── Global Reset ─────────────────────────────────────────

export const RESET_APPLICATION_STATE = 'RESET_APPLICATION_STATE' as const;

// ── Presentation Actions ─────────────────────────────────

export const SET_VIEW = 'SET_VIEW' as const;
export const SET_STEP_PANEL_STATE = 'SET_STEP_PANEL_STATE' as const;
export const SET_EXPANDED_STEPS = 'SET_EXPANDED_STEPS' as const;
export const TOGGLE_SIDEBAR = 'TOGGLE_SIDEBAR' as const;
export const TOGGLE_SCORE_BREAKDOWN = 'TOGGLE_SCORE_BREAKDOWN' as const;
export const SET_SHOW_VALIDATION_ERRORS = 'SET_SHOW_VALIDATION_ERRORS' as const;
export const SET_LAST_SUBMISSION_STATUS = 'SET_LAST_SUBMISSION_STATUS' as const;
export const SET_ACTIVE_TAB = 'SET_ACTIVE_TAB' as const;
export const OPEN_JOURNAL = 'OPEN_JOURNAL' as const;
export const CLOSE_JOURNAL = 'CLOSE_JOURNAL' as const;
export const SET_JOURNAL_ACTIVE_TAB = 'SET_JOURNAL_ACTIVE_TAB' as const;
export const SET_HIGHLIGHTED_STEP = 'SET_HIGHLIGHTED_STEP' as const;
export const PUSH_ERROR = 'PUSH_ERROR' as const;
export const DISMISS_ERROR = 'DISMISS_ERROR' as const;
export const DISMISS_ALL_ERRORS = 'DISMISS_ALL_ERRORS' as const;
export const CLEAR_ERROR_LOG = 'CLEAR_ERROR_LOG' as const;
export const RESET_PRESENTATION_STATE = 'RESET_PRESENTATION_STATE' as const;
export const CLEAR_FORM = 'CLEAR_FORM' as const;
export const CLEAR_FORMS = 'CLEAR_FORMS' as const;
export const INIT_STEP_PANEL = 'INIT_STEP_PANEL' as const;

// ── Auto-Save Actions ──────────────────────────────────

export const SET_AUTO_SAVE_STATE = 'SET_AUTO_SAVE_STATE' as const;

// ============================================================
// Application Action Creators & Interfaces
// ============================================================

// ── Session Actions ──────────────────────────────────────

export interface CreateSessionAction {
  type: typeof CREATE_SESSION;
  payload: {
    session: SessionDTO;
    sessionList: SessionSummaryDTO[];
  };
}

export interface AbandonSessionAction {
  type: typeof ABANDON_SESSION;
  payload: {
    sessionId: string;
  };
}

export interface LoadSessionAction {
  type: typeof LOAD_SESSION;
  payload: {
    session: SessionDTO | null;
    sessionList: SessionSummaryDTO[];
  };
}

// ── Workflow Actions ─────────────────────────────────────

export interface StartStepAction {
  type: typeof START_STEP;
  payload: {
    session: SessionDTO;
    stepId: string;
  };
}

export interface CompleteStepAction {
  type: typeof COMPLETE_STEP;
  payload: {
    session: SessionDTO;
    completedStepId: string;
  };
}

export interface EditStepAction {
  type: typeof EDIT_STEP;
  payload: {
    session: SessionDTO;
    sourceStepId: string;
    invalidatedStepIds: string[];
  };
}

export interface AbandonStepAction {
  type: typeof ABANDON_STEP;
  payload: {
    session: SessionDTO;
    stepId: string;
  };
}

export interface CreateJournalEntryAction {
  type: typeof CREATE_JOURNAL_ENTRY;
  payload: {
    session: SessionDTO;
  };
}

// ── Processing Actions ───────────────────────────────────

export interface SetProcessingAction {
  type: typeof SET_PROCESSING;
  payload: {
    isProcessing: boolean;
  };
}

export interface SetErrorAction {
  type: typeof SET_ERROR;
  payload: {
    code: string;
    message: string;
    displayMessage: string;
  };
}

export interface ClearErrorAction {
  type: typeof CLEAR_ERROR;
}

// ── Work Area Actions ────────────────────────────────────

export interface UpdateWorkAreaAction {
  type: typeof UPDATE_WORK_AREA;
  payload: Partial<WorkAreaState>;
}

export interface UpdateInvalidationAction {
  type: typeof UPDATE_INVALIDATION;
  payload: Partial<InvalidationState>;
}

export interface UpdateScoringAction {
  type: typeof UPDATE_SCORING;
  payload: Partial<ScoringState>;
}

export interface ResetWorkAreaAction {
  type: typeof RESET_WORK_AREA;
}

// ── Global Reset ─────────────────────────────────────────

export interface ResetApplicationStateAction {
  type: typeof RESET_APPLICATION_STATE;
}

// ============================================================
// Presentation Action Interfaces
// ============================================================

export interface SetViewAction {
  type: typeof SET_VIEW;
  payload: { view: NavigationView };
}

export interface SetStepPanelStateAction {
  type: typeof SET_STEP_PANEL_STATE;
  payload: {
    stepId: string;
    state: Partial<StepPanelState>;
  };
}

export interface SetExpandedStepsAction {
  type: typeof SET_EXPANDED_STEPS;
  payload: {
    stepIds: string[];
  };
}

export interface ToggleSidebarAction {
  type: typeof TOGGLE_SIDEBAR;
}

export interface ToggleScoreBreakdownAction {
  type: typeof TOGGLE_SCORE_BREAKDOWN;
}

export interface SetShowValidationErrorsAction {
  type: typeof SET_SHOW_VALIDATION_ERRORS;
  payload: {
    stepId: string;
    show: boolean;
  };
}

export interface SetLastSubmissionStatusAction {
  type: typeof SET_LAST_SUBMISSION_STATUS;
  payload: {
    stepId: string;
    status: StepPanelState['lastSubmissionStatus'];
  };
}

export interface SetActiveTabAction {
  type: typeof SET_ACTIVE_TAB;
  payload: {
    stepId: string;
    tab: string;
  };
}

export interface OpenJournalAction {
  type: typeof OPEN_JOURNAL;
}

export interface CloseJournalAction {
  type: typeof CLOSE_JOURNAL;
}

export interface SetJournalActiveTabAction {
  type: typeof SET_JOURNAL_ACTIVE_TAB;
  payload: { tab: 'reflection' | 'outcome' };
}

export interface SetHighlightedStepAction {
  type: typeof SET_HIGHLIGHTED_STEP;
  payload: { stepId: string | null };
}

export interface PushErrorAction {
  type: typeof PUSH_ERROR;
  payload: { error: ErrorLogEntry };
}

export interface DismissErrorAction {
  type: typeof DISMISS_ERROR;
  payload: { id: string };
}

export interface DismissAllErrorsAction {
  type: typeof DISMISS_ALL_ERRORS;
}

export interface ClearErrorLogAction {
  type: typeof CLEAR_ERROR_LOG;
}

export interface ResetPresentationStateAction {
  type: typeof RESET_PRESENTATION_STATE;
}

export interface ClearFormAction {
  type: typeof CLEAR_FORM;
  payload: { stepId: string };
}

export interface ClearFormsAction {
  type: typeof CLEAR_FORMS;
  payload: { stepIds: string[] };
}

export interface InitStepPanelAction {
  type: typeof INIT_STEP_PANEL;
  payload: {
    stepId: string;
    activeTab?: string;
  };
}

export interface SetAutoSaveStateAction {
  type: typeof SET_AUTO_SAVE_STATE;
  payload: Partial<AutoSaveState>;
}

// ============================================================
// Action Union Types
// ============================================================

/**
 * Discriminated union of all application state actions.
 * These actions update the ApplicationState tree only.
 */
export type ApplicationAction =
  | CreateSessionAction
  | AbandonSessionAction
  | LoadSessionAction
  | StartStepAction
  | CompleteStepAction
  | EditStepAction
  | AbandonStepAction
  | CreateJournalEntryAction
  | SetProcessingAction
  | SetErrorAction
  | ClearErrorAction
  | UpdateWorkAreaAction
  | UpdateInvalidationAction
  | UpdateScoringAction
  | ResetWorkAreaAction
  | ResetApplicationStateAction;

/**
 * Discriminated union of all presentation state actions.
 * These actions update the PresentationState tree only.
 */
export type PresentationAction =
  | SetViewAction
  | SetStepPanelStateAction
  | SetExpandedStepsAction
  | ToggleSidebarAction
  | ToggleScoreBreakdownAction
  | SetShowValidationErrorsAction
  | SetLastSubmissionStatusAction
  | SetActiveTabAction
  | OpenJournalAction
  | CloseJournalAction
  | SetJournalActiveTabAction
  | SetHighlightedStepAction
  | PushErrorAction
  | DismissErrorAction
  | DismissAllErrorsAction
  | ClearErrorLogAction
  | ResetPresentationStateAction
  | ClearFormAction
  | ClearFormsAction
  | InitStepPanelAction
  | SetAutoSaveStateAction;

/**
 * Discriminated union of all state actions.
 */
export type Action = ApplicationAction | PresentationAction;
