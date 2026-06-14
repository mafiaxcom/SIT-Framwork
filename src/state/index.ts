// ============================================================
// src/state/index.ts
//
// State module barrel export.
//
// Architecture reference: APPLICATION_STATE_SPEC.md
//
// Re-exports:
//   - Types: ApplicationState, PresentationState, StepPanelState
//   - Action types and constants
//   - Reducers: applicationReducer, presentationReducer
//   - Initial state factories
//   - Selectors
//   - StateManager class and its dependency type
// ============================================================

// ── Types ────────────────────────────────────────────────

export type {
  ApplicationState,
  PresentationState,
  StepPanelState,
  WorkAreaState,
  InvalidationState,
  ScoringState,
  NavigationView,
  NavigationState,
  JournalPanelState,
  ScoreDisplayState,
  ErrorLogEntry,
  LastOperation,
  Action,
  ApplicationAction,
  PresentationAction,
  AutoSaveState,
} from './types';

// ── Action Type Constants ────────────────────────────────

export {
  CREATE_SESSION,
  ABANDON_SESSION,
  LOAD_SESSION,
  START_STEP,
  COMPLETE_STEP,
  EDIT_STEP,
  ABANDON_STEP,
  CREATE_JOURNAL_ENTRY,
  SET_PROCESSING,
  SET_ERROR,
  CLEAR_ERROR,
  UPDATE_WORK_AREA,
  UPDATE_INVALIDATION,
  UPDATE_SCORING,
  RESET_WORK_AREA,
  RESET_APPLICATION_STATE,
  SET_VIEW,
  SET_STEP_PANEL_STATE,
  SET_EXPANDED_STEPS,
  TOGGLE_SIDEBAR,
  TOGGLE_SCORE_BREAKDOWN,
  SET_SHOW_VALIDATION_ERRORS,
  SET_LAST_SUBMISSION_STATUS,
  SET_ACTIVE_TAB,
  OPEN_JOURNAL,
  CLOSE_JOURNAL,
  SET_JOURNAL_ACTIVE_TAB,
  SET_HIGHLIGHTED_STEP,
  RESET_PRESENTATION_STATE,
  CLEAR_FORM,
  CLEAR_FORMS,
  INIT_STEP_PANEL,
  SET_AUTO_SAVE_STATE,
} from './types';

// ── Action Interfaces ────────────────────────────────────

export type {
  CreateSessionAction,
  AbandonSessionAction,
  LoadSessionAction,
  StartStepAction,
  CompleteStepAction,
  EditStepAction,
  AbandonStepAction,
  CreateJournalEntryAction,
  SetProcessingAction,
  SetErrorAction,
  ClearErrorAction,
  UpdateWorkAreaAction,
  UpdateInvalidationAction,
  UpdateScoringAction,
  ResetWorkAreaAction,
  ResetApplicationStateAction,
  SetViewAction,
  SetStepPanelStateAction,
  SetExpandedStepsAction,
  ToggleSidebarAction,
  ToggleScoreBreakdownAction,
  SetShowValidationErrorsAction,
  SetLastSubmissionStatusAction,
  SetActiveTabAction,
  OpenJournalAction,
  CloseJournalAction,
  SetJournalActiveTabAction,
  SetHighlightedStepAction,
  ResetPresentationStateAction,
  ClearFormAction,
  ClearFormsAction,
  InitStepPanelAction,
  SetAutoSaveStateAction,
} from './types';

// ── Reducers ─────────────────────────────────────────────

export {
  applicationReducer,
  presentationReducer,
  createInitialApplicationState,
  createInitialPresentationState,
  createInitialStepPanelState,
} from './reducers';

// ── Selectors ────────────────────────────────────────────

export {
  getActiveSession,
  getSessionList,
  getCurrentStep,
  getWorkflowProgress,
  getScoreSummary,
  isProcessing,
  getApplicationErrors,
  hasPendingInvalidation,
  getInvalidatedStepIds,
  getCurrentValidationResults,
  getStepPanel,
  isStepFormDirty,
  getStepFormData,
} from './selectors';

// ── StateManager ─────────────────────────────────────────

export {
  StateManager,
} from './manager';

export type {
  StateManagerDeps,
} from './manager';
