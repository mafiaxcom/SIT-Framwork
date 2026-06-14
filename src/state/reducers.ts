// ============================================================
// src/state/reducers.ts
//
// Pure reducer functions for ApplicationState and
// PresentationState.
//
// Architecture reference: APPLICATION_STATE_SPEC.md
//
// Reducers are pure functions:
//   (state, action) → newState
//
// They do NOT:
//   - Mutate the incoming state
//   - Perform side effects (no dispatching, no I/O)
//   - Access external state
// ============================================================

import type {
  ApplicationState,
  PresentationState,
  StepPanelState,
  ApplicationAction,
  PresentationAction,
} from './types';

import {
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
  PUSH_ERROR,
  DISMISS_ERROR,
  DISMISS_ALL_ERRORS,
  CLEAR_ERROR_LOG,
  RESET_PRESENTATION_STATE,
  CLEAR_FORM,
  CLEAR_FORMS,
  INIT_STEP_PANEL,
  SET_AUTO_SAVE_STATE,
} from './types';

// ============================================================
// Initial State Factories
// ============================================================

/**
 * Create a fresh ApplicationState with default values.
 *
 * Per §4.2 Initialization Flow:
 *   - activeSession = null (no session loaded)
 *   - sessionList = [] (empty until queried)
 *   - isProcessing = false (no command in flight)
 *   - lastOperation = null (no prior operation)
 *   - workArea = default (no step, no validation)
 *   - invalidation = default (no cascade)
 *   - scoring = default (no score)
 */
export function createInitialApplicationState(): ApplicationState {
  return {
    activeSessionId: null,
    activeSession: null,
    sessionList: [],
    isProcessing: false,
    lastOperation: null,
    workArea: {
      stepId: null,
      isValidating: false,
      validationResults: [],
      lastCompletedStepId: null,
    },
    invalidation: {
      isPending: false,
      invalidatedStepIds: [],
      sourceStepId: null,
    },
    scoring: {
      isComputing: false,
      currentScore: null,
    },
  };
}

/**
 * Create a fresh PresentationState with default values.
 *
 * Per §4.2:
 *   - Default view is 'session-selector'
 *   - Sidebar visible
 *   - No step panels initialized
 *   - Journal panel closed
 *   - Score breakdown hidden
 */
export function createInitialPresentationState(): PresentationState {
  return {
    navigation: {
      currentView: 'session-selector',
      sidebarVisible: true,
    },
    stepPanels: {},
    journalPanel: {
      isOpen: false,
      activeTab: 'reflection',
    },
    scoreDisplay: {
      showBreakdown: false,
      highlightedStepId: null,
    },
    errors: [],
    autoSave: {
      lastSavedAt: null,
      isSaving: false,
      saveError: null,
      unsavedChanges: false,
    },
  };
}

/**
 * Create a fresh StepPanelState with default values.
 *
 * @param activeTab  Optional initial active tab value.
 */
export function createInitialStepPanelState(activeTab?: string): StepPanelState {
  return {
    formData: {},
    isDirty: false,
    isSubmitting: false,
    showValidationErrors: false,
    lastSubmissionStatus: 'none',
    isExpanded: false,
    activeTab: activeTab ?? '',
  };
}

// ============================================================
// Application Reducer
// ============================================================

/**
 * Pure reducer for ApplicationState.
 *
 * Processes application-scoped actions that affect session
 * lifecycle, processing status, work area, invalidation, and
 * scoring state.
 *
 * @param state   The current ApplicationState.
 * @param action  The application action to process.
 * @returns       The new ApplicationState.
 */
export function applicationReducer(
  state: ApplicationState,
  action: ApplicationAction,
): ApplicationState {
  switch (action.type) {
    // ── Session Actions ───────────────────────────────

    case CREATE_SESSION:
      return {
        ...state,
        activeSessionId: action.payload.session.sessionId,
        activeSession: action.payload.session,
        sessionList: action.payload.sessionList,
        isProcessing: false,
        lastOperation: { status: 'success' },
        workArea: {
          ...state.workArea,
          stepId: action.payload.session.steps[0]?.stepId ?? null,
          validationResults: [],
          lastCompletedStepId: null,
        },
        invalidation: {
          isPending: false,
          invalidatedStepIds: [],
          sourceStepId: null,
        },
        scoring: {
          isComputing: false,
          currentScore: null,
        },
      };

    case ABANDON_SESSION:
      return {
        ...state,
        activeSessionId: null,
        activeSession: null,
        isProcessing: false,
        lastOperation: { status: 'success' },
        workArea: {
          stepId: null,
          isValidating: false,
          validationResults: [],
          lastCompletedStepId: null,
        },
        invalidation: {
          isPending: false,
          invalidatedStepIds: [],
          sourceStepId: null,
        },
        scoring: {
          isComputing: false,
          currentScore: null,
        },
      };

    case LOAD_SESSION:
      return {
        ...state,
        activeSessionId: action.payload.session?.sessionId ?? null,
        activeSession: action.payload.session,
        sessionList: action.payload.sessionList,
        lastOperation: { status: 'success' },
      };

    // ── Workflow Actions ──────────────────────────────

    case START_STEP:
      return {
        ...state,
        activeSession: action.payload.session,
        isProcessing: false,
        lastOperation: { status: 'success' },
        workArea: {
          ...state.workArea,
          stepId: action.payload.stepId,
          validationResults: [],
          lastCompletedStepId: null,
        },
      };

    case COMPLETE_STEP: {
      // Determine if this triggers scoring (last step completed)
      const session = action.payload.session;
      const isLastStep = session.steps[session.steps.length - 1]?.stepId === action.payload.completedStepId;

      return {
        ...state,
        activeSession: session,
        isProcessing: false,
        lastOperation: { status: 'success' },
        workArea: {
          ...state.workArea,
          stepId: isLastStep ? null : session.steps
            .find(s => s.stepId === action.payload.completedStepId)
            ?.stepId ?? null,
          lastCompletedStepId: action.payload.completedStepId,
          validationResults: [],
        },
        invalidation: {
          isPending: false,
          invalidatedStepIds: [],
          sourceStepId: null,
        },
        scoring: isLastStep
          ? { ...state.scoring, isComputing: true }
          : state.scoring,
      };
    }

    case EDIT_STEP:
      return {
        ...state,
        activeSession: action.payload.session,
        isProcessing: false,
        lastOperation: { status: 'success' },
        invalidation: {
          isPending: true,
          invalidatedStepIds: action.payload.invalidatedStepIds,
          sourceStepId: action.payload.sourceStepId,
        },
      };

    case ABANDON_STEP:
      return {
        ...state,
        activeSession: action.payload.session,
        isProcessing: false,
        lastOperation: { status: 'success' },
        workArea: {
          ...state.workArea,
          stepId: null,
          validationResults: [],
        },
      };

    case CREATE_JOURNAL_ENTRY:
      return {
        ...state,
        activeSession: action.payload.session,
        isProcessing: false,
        lastOperation: { status: 'success' },
      };

    // ── Processing Actions ────────────────────────────

    case SET_PROCESSING:
      return {
        ...state,
        isProcessing: action.payload.isProcessing,
      };

    case SET_ERROR:
      return {
        ...state,
        isProcessing: false,
        lastOperation: {
          status: 'error',
          error: {
            code: action.payload.code,
            message: action.payload.message,
            displayMessage: action.payload.displayMessage,
          },
        },
      };

    case CLEAR_ERROR:
      return {
        ...state,
        lastOperation: null,
      };

    // ── Work Area Actions ─────────────────────────────

    case UPDATE_WORK_AREA:
      return {
        ...state,
        workArea: { ...state.workArea, ...action.payload },
      };

    case UPDATE_INVALIDATION:
      return {
        ...state,
        invalidation: { ...state.invalidation, ...action.payload },
      };

    case UPDATE_SCORING:
      return {
        ...state,
        scoring: { ...state.scoring, ...action.payload },
      };

    case RESET_WORK_AREA:
      return {
        ...state,
        workArea: createInitialApplicationState().workArea,
      };

    // ── Global Reset ──────────────────────────────────

    case RESET_APPLICATION_STATE:
      return createInitialApplicationState();

    default:
      return state;
  }
}

// ============================================================
// Presentation Reducer
// ============================================================

/**
 * Pure reducer for PresentationState.
 *
 * Processes presentation-scoped actions that affect navigation,
 * step panels, journal panel, and score display.
 *
 * @param state   The current PresentationState.
 * @param action  The presentation action to process.
 * @returns       The new PresentationState.
 */
export function presentationReducer(
  state: PresentationState,
  action: PresentationAction,
): PresentationState {
  switch (action.type) {
    // ── Navigation Actions ────────────────────────────

    case SET_VIEW:
      return {
        ...state,
        navigation: {
          ...state.navigation,
          currentView: action.payload.view,
        },
      };

    case TOGGLE_SIDEBAR:
      return {
        ...state,
        navigation: {
          ...state.navigation,
          sidebarVisible: !state.navigation.sidebarVisible,
        },
      };

    // ── Step Panel Actions ────────────────────────────

    case SET_STEP_PANEL_STATE: {
      const existing = state.stepPanels[action.payload.stepId];
      return {
        ...state,
        stepPanels: {
          ...state.stepPanels,
          [action.payload.stepId]: {
            ...(existing ?? createInitialStepPanelState()),
            ...action.payload.state,
          },
        },
      };
    }

    case SET_EXPANDED_STEPS: {
      // Collapse all, then expand the specified ones
      const updated: Record<string, StepPanelState> = {};
      for (const [id, panel] of Object.entries(state.stepPanels)) {
        updated[id] = { ...panel, isExpanded: false };
      }
      for (const stepId of action.payload.stepIds) {
        updated[stepId] = {
          ...(updated[stepId] ?? createInitialStepPanelState()),
          isExpanded: true,
        };
      }
      return {
        ...state,
        stepPanels: updated,
      };
    }

    case SET_SHOW_VALIDATION_ERRORS: {
      const panel = state.stepPanels[action.payload.stepId];
      return {
        ...state,
        stepPanels: {
          ...state.stepPanels,
          [action.payload.stepId]: {
            ...(panel ?? createInitialStepPanelState()),
            showValidationErrors: action.payload.show,
          },
        },
      };
    }

    case SET_LAST_SUBMISSION_STATUS: {
      const existingPanel = state.stepPanels[action.payload.stepId];
      return {
        ...state,
        stepPanels: {
          ...state.stepPanels,
          [action.payload.stepId]: {
            ...(existingPanel ?? createInitialStepPanelState()),
            lastSubmissionStatus: action.payload.status,
          },
        },
      };
    }

    case SET_ACTIVE_TAB: {
      const current = state.stepPanels[action.payload.stepId];
      return {
        ...state,
        stepPanels: {
          ...state.stepPanels,
          [action.payload.stepId]: {
            ...(current ?? createInitialStepPanelState()),
            activeTab: action.payload.tab,
          },
        },
      };
    }

    case INIT_STEP_PANEL:
      return {
        ...state,
        stepPanels: {
          ...state.stepPanels,
          [action.payload.stepId]: createInitialStepPanelState(action.payload.activeTab),
        },
      };

    case CLEAR_FORM: {
      // Remove the step panel entry (form data is lost)
      const { [action.payload.stepId]: _removed, ...remaining } = state.stepPanels;
      return {
        ...state,
        stepPanels: remaining,
      };
    }

    case CLEAR_FORMS: {
      const kept: Record<string, StepPanelState> = {};
      for (const [id, panel] of Object.entries(state.stepPanels)) {
        if (!action.payload.stepIds.includes(id)) {
          kept[id] = panel;
        }
      }
      return {
        ...state,
        stepPanels: kept,
      };
    }

    // ── Score Display Actions ─────────────────────────

    case TOGGLE_SCORE_BREAKDOWN:
      return {
        ...state,
        scoreDisplay: {
          ...state.scoreDisplay,
          showBreakdown: !state.scoreDisplay.showBreakdown,
        },
      };

    case SET_HIGHLIGHTED_STEP:
      return {
        ...state,
        scoreDisplay: {
          ...state.scoreDisplay,
          highlightedStepId: action.payload.stepId,
        },
      };

    // ── Error Log Actions ────────────────────────────

    case PUSH_ERROR:
      return {
        ...state,
        errors: [...state.errors, action.payload.error],
      };

    case DISMISS_ERROR:
      return {
        ...state,
        errors: state.errors.filter((e) => e.id !== action.payload.id),
      };

    case DISMISS_ALL_ERRORS:
      return {
        ...state,
        errors: [],
      };

    case CLEAR_ERROR_LOG:
      return {
        ...state,
        errors: [],
      };

    // ── Journal Panel Actions ─────────────────────────

    case OPEN_JOURNAL:
      return {
        ...state,
        journalPanel: {
          ...state.journalPanel,
          isOpen: true,
        },
      };

    case CLOSE_JOURNAL:
      return {
        ...state,
        journalPanel: {
          ...state.journalPanel,
          isOpen: false,
        },
      };

    case SET_JOURNAL_ACTIVE_TAB:
      return {
        ...state,
        journalPanel: {
          ...state.journalPanel,
          activeTab: action.payload.tab,
        },
      };

    // ── Global Reset ──────────────────────────────────

    // ── Auto-Save Actions ────────────────────────────

    case SET_AUTO_SAVE_STATE:
      return {
        ...state,
        autoSave: {
          ...state.autoSave,
          ...action.payload,
        },
      };

    case RESET_PRESENTATION_STATE:
      return createInitialPresentationState();

    default:
      return state;
  }
}
