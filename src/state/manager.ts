// ============================================================
// src/state/manager.ts
//
// StateManager — orchestration layer that coordinates command
// execution, query dispatch, and state updates.
//
// Architecture reference: APPLICATION_STATE_SPEC.md §4
//
// Responsibility:
//   1. Accept a command dispatcher + query dispatcher at
//      construction (or via setDeps).
//   2. Provide typed methods for every use case that:
//      a. Set isProcessing = true
//      b. Dispatch the command via the application layer
//      c. On success: update ApplicationState with the result
//      d. On failure: set lastOperation error
//      e. Notify listeners
//   3. Expose getState() for reading and subscribe() for
//      change notifications.
//
// Per §6.1 State Ownership:
//   - ApplicationState is owned by the Application Layer.
//   - PresentationState is owned by the Presentation Layer.
//   - The StateManager only manages ApplicationState.
//   - PresentationState is managed by the Presentation Layer
//     via presentationReducer.
//
// Per §7.1 Single-Thread Assumption:
//   - Commands are processed sequentially.
//   - While isProcessing is true, no new commands are dispatched.
//   - The StateManager enforces this mutex.
// ============================================================

import type {
  Command,
  Query,
  QueryResult,
  HandlerDeps,
  Result,
  SessionDTO,
  StepDTO,
  JournalDTO,
  ScoreDTO,
  SessionSummaryDTO,
  CreateSessionCommand,
  AbandonSessionCommand,
  StartStepCommand,
  CompleteStepCommand,
  EditStepCommand,
  AbandonStepCommand,
  CreateJournalEntryCommand,
} from '../application';

import type { Timeframe, WorkflowStepId, SessionOutcome } from '../domain';
import type { InstrumentType } from '../instruments';

import {
  createDispatcher,
  dispatchQuery,
  createQueryDispatcher,
} from '../application';

import {
  ApplicationError,
  ErrorCategory,
  ErrorSeverity,
  getErrorCode,
} from '../application/errors';

import type { SessionRepository } from '../application/ports';

import type { ApplicationState, PresentationState } from './types';

import {
  createInitialApplicationState,
  createInitialPresentationState,
  applicationReducer,
  presentationReducer,
  createInitialStepPanelState,
} from './reducers';

import {
  SET_PROCESSING,
  SET_ERROR,
  CLEAR_ERROR,
  CREATE_SESSION,
  ABANDON_SESSION,
  LOAD_SESSION,
  START_STEP,
  COMPLETE_STEP,
  EDIT_STEP,
  ABANDON_STEP,
  CREATE_JOURNAL_ENTRY,
  RESET_APPLICATION_STATE,
  SET_VIEW,
  TOGGLE_SIDEBAR,
  SET_STEP_PANEL_STATE,
  SET_EXPANDED_STEPS,
  SET_SHOW_VALIDATION_ERRORS,
  SET_LAST_SUBMISSION_STATUS,
  SET_ACTIVE_TAB,
  OPEN_JOURNAL,
  CLOSE_JOURNAL,
  SET_JOURNAL_ACTIVE_TAB,
  TOGGLE_SCORE_BREAKDOWN,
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
  UPDATE_WORK_AREA,
  UPDATE_INVALIDATION,
  UPDATE_SCORING,
  RESET_WORK_AREA,
} from './types';

import type {
  ApplicationAction,
  PresentationAction,
  NavigationView,
  StepPanelState,
  WorkAreaState,
  InvalidationState,
  ScoringState,
  ErrorLogEntry,
  AutoSaveState,
} from './types';

// ============================================================
// Dependencies
// ============================================================

/**
 * Dependencies required by the StateManager.
 *
 * Both dispatchers MUST be pre-bound to their dependencies
 * (HandlerDeps for commands, SessionRepository for queries).
 *
 * Usage:
 *   const deps: StateManagerDeps = {
 *     commandDispatcher: createDispatcher(handlerDeps),
 *     queryDispatcher: createQueryDispatcher(sessionRepo),
 *   };
 *   const manager = new StateManager(deps);
 */
export interface StateManagerDeps {
  /** Pre-bound command dispatcher. */
  commandDispatcher: (command: Command) => Result<unknown, ApplicationError>;
  /** Pre-bound query dispatcher. */
  queryDispatcher: (query: Query) => QueryResult;
}

// ============================================================
// StateManager
// ============================================================

/**
 * Orchestrator that coordinates command execution, query
 * dispatch, and ApplicationState updates.
 *
 * Listener Pattern:
 *   subscribe(listener) registers a callback fired on every
 *   state change. Returns an unsubscribe function.
 *
 * Threading (§7.1):
 *   All operations are synchronous. isProcessing acts as a
 *   mutex — command methods return early with an error if
 *   a command is already in flight.
 */
export class StateManager {
  private appState: ApplicationState;
  private presState: PresentationState;
  private listeners: Set<() => void>;
  private deps: StateManagerDeps;

  constructor(deps: StateManagerDeps) {
    this.deps = deps;
    this.appState = createInitialApplicationState();
    this.presState = createInitialPresentationState();
    this.listeners = new Set();
  }

  // ==========================================================
  // Public Accessors
  // ==========================================================

  /** Get a snapshot of the current ApplicationState. */
  getApplicationState(): ApplicationState {
    return this.appState;
  }

  /** Get a snapshot of the current PresentationState. */
  getPresentationState(): PresentationState {
    return this.presState;
  }

  /**
   * Subscribe to state changes.
   *
   * @param listener  Callback invoked after every state change.
   * @returns         Unsubscribe function.
   */
  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  // ==========================================================
  // Internal Helpers
  // ==========================================================

  /** Dispatch an application action and notify listeners. */
  private dispatchAppAction(action: ApplicationAction): void {
    this.appState = applicationReducer(this.appState, action);
    this.notify();
  }

  /** Dispatch a presentation action and notify listeners. */
  private dispatchPresAction(action: PresentationAction): void {
    this.presState = presentationReducer(this.presState, action);
    this.notify();
  }

  /** Notify all subscribed listeners. */
  private notify(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }

  /**
   * Create an "already processing" error for the mutex check.
   * Prevents duplicate command dispatch while a command is in flight.
   */
  private processingError(): ApplicationError {
    return new ApplicationError(
      'ALREADY_PROCESSING',
      'A command is already being processed.',
      'Please wait for the current operation to complete.',
      409,
      ErrorCategory.WORKFLOW_ERROR,
      ErrorSeverity.WARNING,
      false,
    );
  }

  /**
   * Refresh the session list from the query dispatcher and
   * update state with the result.
   *
   * Used after commands that may change session status.
   */
  private refreshSessionList(): SessionSummaryDTO[] {
    const result = this.deps.queryDispatcher({
      type: 'LIST_SESSIONS',
      payload: {},
    });
    if (result.success) {
      return result.data as SessionSummaryDTO[];
    }
    return this.appState.sessionList;
  }

  // ==========================================================
  // Use Case Methods — Session Commands
  // ==========================================================

  /**
   * Create a new trading session (UC-S1).
   *
   * @param instrument  The trading instrument.
   * @param timeframe   The higher timeframe (e.g. "H1").
   * @returns           Result containing the new SessionDTO on
   *                    success, or an ApplicationError.
   */
  createSession(
    instrument: InstrumentType,
    timeframe: string,
  ): Result<SessionDTO, ApplicationError> {
    // Mutex check
    if (this.appState.isProcessing) {
      return { success: false, error: this.processingError() };
    }

    this.dispatchAppAction({ type: SET_PROCESSING, payload: { isProcessing: true } });

    const result = this.deps.commandDispatcher({
      type: 'CREATE_SESSION',
      payload: { instrument, timeframe: timeframe as Timeframe },
    }) as Result<SessionDTO, ApplicationError>;

    if (result.success) {
      // Refresh the session list to include the new session
      const sessionList = this.refreshSessionList();
      this.dispatchAppAction({
        type: CREATE_SESSION,
        payload: { session: result.data, sessionList },
      });
    } else {
      this.dispatchAppAction({
        type: SET_ERROR,
        payload: {
          code: result.error.code,
          message: result.error.message,
          displayMessage: result.error.displayMessage,
        },
      });
    }

    return result;
  }

  /**
   * Abandon the active session (UC-S2).
   *
   * @param sessionId  The ID of the session to abandon.
   * @param reason     Optional reason for abandonment.
   * @returns          Result indicating success or failure.
   */
  abandonSession(
    sessionId: string,
    reason: string | null,
  ): Result<void, ApplicationError> {
    if (this.appState.isProcessing) {
      return { success: false, error: this.processingError() };
    }

    this.dispatchAppAction({ type: SET_PROCESSING, payload: { isProcessing: true } });

    const result = this.deps.commandDispatcher({
      type: 'ABANDON_SESSION',
      payload: { sessionId: sessionId as any, reason },
    }) as Result<void, ApplicationError>;

    if (result.success) {
      // Refresh the session list (abandoned session status changed)
      const sessionList = this.refreshSessionList();
      this.dispatchAppAction({ type: ABANDON_SESSION, payload: { sessionId } });
      // Update sessionList to reflect the change
      this.dispatchAppAction({
        type: LOAD_SESSION,
        payload: { session: null, sessionList },
      });
    } else {
      this.dispatchAppAction({
        type: SET_ERROR,
        payload: {
          code: result.error.code,
          message: result.error.message,
          displayMessage: result.error.displayMessage,
        },
      });
    }

    return result;
  }

  // ==========================================================
  // Use Case Methods — Workflow Commands
  // ==========================================================

  /**
   * Start a workflow step (UC-W1).
   *
   * @param sessionId  The session ID.
   * @param stepId     The workflow step ID to start.
   * @returns          Result containing the updated StepDTO.
   */
  startStep(
    sessionId: string,
    stepId: string,
  ): Result<StepDTO, ApplicationError> {
    if (this.appState.isProcessing) {
      return { success: false, error: this.processingError() };
    }

    this.dispatchAppAction({ type: SET_PROCESSING, payload: { isProcessing: true } });

    const result = this.deps.commandDispatcher({
      type: 'START_STEP',
      payload: { sessionId: sessionId as any, stepId: stepId as any },
    }) as Result<unknown, ApplicationError>;

    if (result.success) {
      // Re-fetch the full session to get updated state
      const sessionResult = this.deps.queryDispatcher({
        type: 'GET_SESSION',
        payload: { sessionId: sessionId as any },
      }) as Result<SessionDTO, ApplicationError>;

      if (sessionResult.success) {
        this.dispatchAppAction({
          type: START_STEP,
          payload: { session: sessionResult.data, stepId },
        });
      }
    } else {
      this.dispatchAppAction({
        type: SET_ERROR,
        payload: {
          code: result.error.code,
          message: result.error.message,
          displayMessage: result.error.displayMessage,
        },
      });
    }

    return result as Result<StepDTO, ApplicationError>;
  }

  /**
   * Complete a workflow step (UC-W2).
   *
   * @param sessionId  The session ID.
   * @param stepId     The workflow step ID to complete.
   * @param inputs     The step input data.
   * @param outputs    The step output data.
   * @returns          Result containing the updated StepDTO.
   */
  completeStep(
    sessionId: string,
    stepId: string,
    inputs: Record<string, unknown>,
    outputs: Record<string, unknown>,
  ): Result<StepDTO, ApplicationError> {
    if (this.appState.isProcessing) {
      return { success: false, error: this.processingError() };
    }

    this.dispatchAppAction({ type: SET_PROCESSING, payload: { isProcessing: true } });

    const result = this.deps.commandDispatcher({
      type: 'COMPLETE_STEP',
      payload: {
        sessionId: sessionId as any,
        stepId: stepId as any,
        inputs: inputs as any,
        outputs: outputs as any,
      },
    }) as Result<unknown, ApplicationError>;

    if (result.success) {
      // Re-fetch the full session to get updated state
      const sessionResult = this.deps.queryDispatcher({
        type: 'GET_SESSION',
        payload: { sessionId: sessionId as any },
      }) as Result<SessionDTO, ApplicationError>;

      if (sessionResult.success) {
        // Clear form data for the completed step
        this.dispatchPresAction({
          type: CLEAR_FORM,
          payload: { stepId },
        });

        this.dispatchAppAction({
          type: COMPLETE_STEP,
          payload: {
            session: sessionResult.data,
            completedStepId: stepId,
          },
        });
      }
    } else {
      this.dispatchAppAction({
        type: SET_ERROR,
        payload: {
          code: result.error.code,
          message: result.error.message,
          displayMessage: result.error.displayMessage,
        },
      });
    }

    return result as Result<StepDTO, ApplicationError>;
  }

  /**
   * Trigger an edit on a completed step (UC-W3).
   *
   * This invalidates all downstream steps.
   *
   * @param sessionId  The session ID.
   * @param stepId     The workflow step ID to edit.
   * @returns          Result indicating success or failure.
   */
  editStep(
    sessionId: string,
    stepId: string,
  ): Result<void, ApplicationError> {
    if (this.appState.isProcessing) {
      return { success: false, error: this.processingError() };
    }

    this.dispatchAppAction({ type: SET_PROCESSING, payload: { isProcessing: true } });

    const result = this.deps.commandDispatcher({
      type: 'EDIT_STEP',
      payload: { sessionId: sessionId as any, stepId: stepId as any },
    }) as Result<void, ApplicationError>;

    if (result.success) {
      // Re-fetch the session to get invalidated step IDs
      const sessionResult = this.deps.queryDispatcher({
        type: 'GET_SESSION',
        payload: { sessionId: sessionId as any },
      }) as Result<SessionDTO, ApplicationError>;

      if (sessionResult.success) {
        // Determine which steps were invalidated (downstream of edited step)
        const editedIndex = sessionResult.data.steps.findIndex(
          (s) => s.stepId === stepId,
        );
        const invalidatedStepIds =
          editedIndex >= 0
            ? sessionResult.data.steps
                .slice(editedIndex)
                .filter((s) => s.status === 'INVALIDATED')
                .map((s) => s.stepId)
            : [];

        // Clear forms for invalidated steps and the source step
        const allCleared = [stepId, ...invalidatedStepIds];
        this.dispatchPresAction({
          type: CLEAR_FORMS,
          payload: { stepIds: allCleared },
        });

        this.dispatchAppAction({
          type: EDIT_STEP,
          payload: {
            session: sessionResult.data,
            sourceStepId: stepId,
            invalidatedStepIds,
          },
        });
      }
    } else {
      this.dispatchAppAction({
        type: SET_ERROR,
        payload: {
          code: result.error.code,
          message: result.error.message,
          displayMessage: result.error.displayMessage,
        },
      });
    }

    return result;
  }

  /**
   * Abandon a workflow step (UC-W4).
   *
   * @param sessionId  The session ID.
   * @param stepId     The workflow step ID to abandon.
   * @returns          Result indicating success or failure.
   */
  abandonStep(
    sessionId: string,
    stepId: string,
  ): Result<void, ApplicationError> {
    if (this.appState.isProcessing) {
      return { success: false, error: this.processingError() };
    }

    this.dispatchAppAction({ type: SET_PROCESSING, payload: { isProcessing: true } });

    const result = this.deps.commandDispatcher({
      type: 'ABANDON_STEP',
      payload: { sessionId: sessionId as any, stepId: stepId as any },
    }) as Result<void, ApplicationError>;

    if (result.success) {
      const sessionResult = this.deps.queryDispatcher({
        type: 'GET_SESSION',
        payload: { sessionId: sessionId as any },
      }) as Result<SessionDTO, ApplicationError>;

      if (sessionResult.success) {
        // Clear form data for the abandoned step
        this.dispatchPresAction({
          type: CLEAR_FORM,
          payload: { stepId },
        });

        this.dispatchAppAction({
          type: ABANDON_STEP,
          payload: { session: sessionResult.data, stepId },
        });
      }
    } else {
      this.dispatchAppAction({
        type: SET_ERROR,
        payload: {
          code: result.error.code,
          message: result.error.message,
          displayMessage: result.error.displayMessage,
        },
      });
    }

    return result;
  }

  // ==========================================================
  // Use Case Methods — Journal Commands
  // ==========================================================

  /**
   * Create a journal entry for the active session (UC-J1) and
   * trigger score calculation.
   *
   * @param sessionId         The session ID.
   * @param sessionOutcome    The session outcome selection.
   * @param processReflection Reflection on the process.
   * @param emotionalState    Optional emotional state.
   * @param whatWentWell      What went well.
   * @param whatToImprove     What to improve.
   * @param keyLesson         Key lesson learned.
   * @returns                 Result containing the JournalDTO.
   */
  createJournalEntry(
    sessionId: string,
    sessionOutcome: string,
    processReflection: string,
    emotionalState: string | null,
    whatWentWell: string,
    whatToImprove: string,
    keyLesson: string,
  ): Result<JournalDTO, ApplicationError> {
    if (this.appState.isProcessing) {
      return { success: false, error: this.processingError() };
    }

    this.dispatchAppAction({ type: SET_PROCESSING, payload: { isProcessing: true } });

    const result = this.deps.commandDispatcher({
      type: 'CREATE_JOURNAL_ENTRY',
      payload: {
        sessionId: sessionId as any,
        sessionOutcome: sessionOutcome as SessionOutcome,
        processReflection,
        emotionalState,
        whatWentWell,
        whatToImprove,
        keyLesson,
      },
    }) as Result<JournalDTO, ApplicationError>;

    if (result.success) {
      // Re-fetch the session to get updated state (score + journal)
      const sessionResult = this.deps.queryDispatcher({
        type: 'GET_SESSION',
        payload: { sessionId: sessionId as any },
      }) as Result<SessionDTO, ApplicationError>;

      if (sessionResult.success) {
        this.dispatchAppAction({
          type: CREATE_JOURNAL_ENTRY,
          payload: { session: sessionResult.data },
        });

        // Also fetch the score
        const scoreResult = this.deps.queryDispatcher({
          type: 'GET_SESSION_SCORE',
          payload: { sessionId: sessionId as any },
        }) as Result<ScoreDTO, ApplicationError>;

        if (scoreResult.success) {
          this.dispatchAppAction({
            type: UPDATE_SCORING,
            payload: { currentScore: scoreResult.data, isComputing: false },
          });
        }
      }
    } else {
      this.dispatchAppAction({
        type: SET_ERROR,
        payload: {
          code: result.error.code,
          message: result.error.message,
          displayMessage: result.error.displayMessage,
        },
      });
    }

    return result;
  }

  // ==========================================================
  // Query Methods — Read Operations
  // ==========================================================

  /**
   * Load a session by ID and set it as the active session.
   *
   * Per §4.2 step 5: User picks a session → set activeSession
   * → navigate to workflow view.
   *
   * This is a read-only operation — it does not dispatch a
   * command and does not set isProcessing.
   *
   * @param sessionId  The session ID to load.
   * @returns          True if the session was found and loaded.
   */
  loadSession(sessionId: string): boolean {
    const result = this.deps.queryDispatcher({
      type: 'GET_SESSION',
      payload: { sessionId: sessionId as any },
    }) as Result<SessionDTO, ApplicationError>;

    const sessionList = this.refreshSessionList();

    if (result.success) {
      this.dispatchAppAction({
        type: LOAD_SESSION,
        payload: { session: result.data, sessionList },
      });
      return true;
    }

    this.dispatchAppAction({
      type: LOAD_SESSION,
      payload: { session: null, sessionList },
    });
    return false;
  }

  /**
   * Refresh the session list from the query dispatcher.
   *
   * Used after commands that may change session status.
   */
  refreshSessions(): void {
    const sessionList = this.refreshSessionList();
    this.dispatchAppAction({
      type: LOAD_SESSION,
      payload: { session: this.appState.activeSession, sessionList },
    });
  }

  /**
   * Fetch the score for a session and update state.
   *
   * @param sessionId  The session ID to fetch the score for.
   */
  fetchSessionScore(sessionId: string): void {
    this.dispatchAppAction({
      type: UPDATE_SCORING,
      payload: { isComputing: true },
    });

    const result = this.deps.queryDispatcher({
      type: 'GET_SESSION_SCORE',
      payload: { sessionId: sessionId as any },
    }) as Result<ScoreDTO, ApplicationError>;

    if (result.success) {
      this.dispatchAppAction({
        type: UPDATE_SCORING,
        payload: { currentScore: result.data, isComputing: false },
      });
    } else {
      this.dispatchAppAction({
        type: UPDATE_SCORING,
        payload: { isComputing: false },
      });
      this.dispatchAppAction({
        type: SET_ERROR,
        payload: {
          code: result.error.code,
          message: result.error.message,
          displayMessage: result.error.displayMessage,
        },
      });
    }
  }

  // ==========================================================
  // Presentation State Methods
  // ==========================================================

  /**
   * Set the current navigation view.
   */
  setView(view: NavigationView): void {
    this.dispatchPresAction({ type: SET_VIEW, payload: { view } });
  }

  /**
   * Toggle sidebar visibility.
   */
  toggleSidebar(): void {
    this.dispatchPresAction({ type: TOGGLE_SIDEBAR });
  }

  /**
   * Initialize a step panel with default form state.
   *
   * Per Rule F3: Form state survives navigation within the same
   * step. If a panel already exists for this stepId, this is a
   * no-op.
   *
   * @param stepId     The step ID to initialize.
   * @param activeTab  Optional initial active tab.
   */
  initStepPanel(stepId: string, activeTab?: string): void {
    if (!this.presState.stepPanels[stepId]) {
      this.dispatchPresAction({
        type: INIT_STEP_PANEL,
        payload: { stepId, activeTab },
      });
    }
  }

  /**
   * Update form data for a step panel.
   *
   * Per Rule F1: Form state is local — stored only in
   * PresentationState, never in the Application Layer.
   *
   * @param stepId    The step ID.
   * @param formData  The updated form data.
   * @param isDirty   Whether the form has unsaved changes.
   */
  updateFormData(
    stepId: string,
    formData: Record<string, unknown>,
    isDirty: boolean,
  ): void {
    this.dispatchPresAction({
      type: SET_STEP_PANEL_STATE,
      payload: { stepId, state: { formData, isDirty } },
    });
  }

  /**
   * Set the expanded steps in the workflow view.
   *
   * All previously expanded steps are collapsed, then the
   * specified steps are expanded.
   *
   * @param stepIds  The step IDs to expand.
   */
  setExpandedSteps(stepIds: string[]): void {
    this.dispatchPresAction({
      type: SET_EXPANDED_STEPS,
      payload: { stepIds },
    });
  }

  /**
   * Set whether to show validation errors for a step panel.
   *
   * @param stepId  The step ID.
   * @param show    Whether to show validation errors.
   */
  setShowValidationErrors(stepId: string, show: boolean): void {
    this.dispatchPresAction({
      type: SET_SHOW_VALIDATION_ERRORS,
      payload: { stepId, show },
    });
  }

  /**
   * Set the last submission status for a step panel.
   *
   * @param stepId  The step ID.
   * @param status  The submission status.
   */
  setLastSubmissionStatus(
    stepId: string,
    status: StepPanelState['lastSubmissionStatus'],
  ): void {
    this.dispatchPresAction({
      type: SET_LAST_SUBMISSION_STATUS,
      payload: { stepId, status },
    });
  }

  /**
   * Set the active tab for a step panel.
   *
   * @param stepId  The step ID.
   * @param tab     The tab identifier.
   */
  setActiveTab(stepId: string, tab: string): void {
    this.dispatchPresAction({
      type: SET_ACTIVE_TAB,
      payload: { stepId, tab },
    });
  }

  /**
   * Open the journal panel.
   */
  openJournal(): void {
    this.dispatchPresAction({ type: OPEN_JOURNAL });
  }

  /**
   * Close the journal panel.
   */
  closeJournal(): void {
    this.dispatchPresAction({ type: CLOSE_JOURNAL });
  }

  /**
   * Set the active tab in the journal panel.
   *
   * @param tab  The journal tab to activate.
   */
  setJournalActiveTab(tab: 'reflection' | 'outcome'): void {
    this.dispatchPresAction({
      type: SET_JOURNAL_ACTIVE_TAB,
      payload: { tab },
    });
  }

  /**
   * Toggle the score breakdown display.
   */
  toggleScoreBreakdown(): void {
    this.dispatchPresAction({ type: TOGGLE_SCORE_BREAKDOWN });
  }

  /**
   * Highlight a specific step in the score breakdown view.
   *
   * @param stepId  The step ID to highlight, or null to clear.
   */
  setHighlightedStep(stepId: string | null): void {
    this.dispatchPresAction({
      type: SET_HIGHLIGHTED_STEP,
      payload: { stepId },
    });
  }

  // ==========================================================
  // Navigation
  // ==========================================================

  /**
   * Navigate to a specific step — updates the work area stepId
   * so the UI shows the selected step in the workspace.
   *
   * @param stepId  The step ID to navigate to.
   */
  selectStep(stepId: string): void {
    this.dispatchAppAction({
      type: UPDATE_WORK_AREA,
      payload: { stepId },
    });
  }

  // ==========================================================
  // Error Management
  // ==========================================================

  /**
   * Clear the last operation error.
   */
  clearError(): void {
    this.dispatchAppAction({ type: CLEAR_ERROR });
  }

  // ==========================================================
  // Error Log Queue
  // ==========================================================

  /**
   * Push an error into the presentation error log. Looks up the
   * error code metadata (severity, recoverable) from the catalog.
   */
  pushError(code: string, displayMessage: string): void {
    const entry = getErrorCode(code);
    const errorEntry: ErrorLogEntry = {
      id: `err_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      code,
      displayMessage,
      severity: entry?.severity ?? ErrorSeverity.ERROR,
      recoverable: entry?.recoverable ?? false,
      timestamp: Date.now(),
    };
    this.dispatchPresAction({
      type: PUSH_ERROR,
      payload: { error: errorEntry },
    });
  }

  /**
   * Dismiss a specific error from the error log by ID.
   */
  dismissError(id: string): void {
    this.dispatchPresAction({
      type: DISMISS_ERROR,
      payload: { id },
    });
  }

  /**
   * Dismiss all errors from the error log.
   */
  dismissAllErrors(): void {
    this.dispatchPresAction({ type: DISMISS_ALL_ERRORS });
  }

  /**
   * Clear the error log entirely.
   */
  clearErrorLog(): void {
    this.dispatchPresAction({ type: CLEAR_ERROR_LOG });
  }

  // ==========================================================
  // Auto-Save State
  // ==========================================================

  /**
   * Update auto-save status in PresentationState.
   */
  setAutoSaveState(patch: Partial<AutoSaveState>): void {
    this.dispatchPresAction({
      type: SET_AUTO_SAVE_STATE,
      payload: patch,
    });
  }

  /**
   * Mark the state as having unsaved changes.
   */
  markDirty(): void {
    this.dispatchPresAction({
      type: SET_AUTO_SAVE_STATE,
      payload: { unsavedChanges: true },
    });
  }

  /**
   * Mark state as saved (called after successful persistence).
   */
  markSaved(): void {
    this.dispatchPresAction({
      type: SET_AUTO_SAVE_STATE,
      payload: {
        lastSavedAt: new Date().toISOString(),
        isSaving: false,
        saveError: null,
        unsavedChanges: false,
      },
    });
  }

  /**
   * Mark a save failure.
   */
  setSaveError(errorMessage: string): void {
    this.dispatchPresAction({
      type: SET_AUTO_SAVE_STATE,
      payload: {
        isSaving: false,
        saveError: errorMessage,
      },
    });
  }

  // ==========================================================
  // Global Reset
  // ==========================================================

  /**
   * Reset both ApplicationState and PresentationState to their
   * initial values.
   *
   * Per §4.2: On application start, initialize with default
   * values, then load session list.
   */
  resetAll(): void {
    this.dispatchAppAction({ type: RESET_APPLICATION_STATE });
    this.dispatchPresAction({ type: RESET_PRESENTATION_STATE });
  }

  /**
   * Initialize the application state on startup.
   *
   * Per §4.2 Initialization Flow:
   *   1. State is already at defaults (from constructor).
   *   2. Query UC-S4 (ListSessions) → populate sessionList.
   *   3. If exactly one IN_PROGRESS session exists, auto-load it.
   *   4. Otherwise, stay on session-selector.
   *
   * Call this after constructing the StateManager and wiring
   * it to the UI.
   */
  initialize(): void {
    const result = this.deps.queryDispatcher({
      type: 'LIST_SESSIONS',
      payload: {},
    });

    if (!result.success) {
      // State stays at defaults; user sees empty state.
      return;
    }

    const sessions = result.data as SessionSummaryDTO[];

    // Auto-load if exactly one IN_PROGRESS session exists
    const activeSessions = sessions.filter((s) => s.status === 'IN_PROGRESS');
    if (activeSessions.length === 1) {
      const autoLoadId = activeSessions[0].sessionId;
      this.dispatchAppAction({
        type: LOAD_SESSION,
        payload: { session: null, sessionList: sessions },
      });
      this.loadSession(autoLoadId);
      this.dispatchPresAction({
        type: SET_VIEW,
        payload: { view: 'workflow' },
      });
    } else {
      this.dispatchAppAction({
        type: LOAD_SESSION,
        payload: { session: null, sessionList: sessions },
      });
    }
  }
}
