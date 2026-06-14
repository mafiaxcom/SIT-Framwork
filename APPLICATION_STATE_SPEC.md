# Application State Specification — Trading Process Application

## Overview

This document defines the application-level state architecture that manages runtime context, UI navigation, form state, and caching. It distinguishes between three categories of state:

1. **Domain State** — The `AnalysisSession` aggregate and its components. Owned by the Domain Layer, stored by the Persistence Layer.
2. **Application State** — Active session context, transient operation state, command in-flight tracking. Owned by the Application Layer.
3. **Presentation State** — Current view, active step panel, unsaved form inputs, scroll position, collapsed/expanded sections. Owned by the Presentation Layer.

This specification covers categories 2 and 3 — the runtime state that exists only while the application is running.

---

## Section 1 — State Architecture Principles

### S1 — State Separation

Domain state, application state, and presentation state are stored separately. They are never mixed in the same data structure.

### S2 — Domain State Is Authoritative

Application and presentation state are derived from or synchronized with domain state. Domain state is never modified through application or presentation state.

### S3 — Presentation State Is Ephemeral

All presentation state (unsaved inputs, scroll position, UI toggle state) is lost on application restart. It is never persisted. If it matters after restart, it should be domain state or persisted application state.

### S4 — Single Active Session

At most one session is "active" in the application at any time. This is the session the user is currently working on.

### S5 — State Consistency

Application state is updated AFTER domain operations succeed. If a domain operation fails, application state is NOT updated. This prevents the application from showing state that doesn't exist in the domain.

---

## Section 2 — Application State Model

### 2.1 ApplicationState Structure

```
ApplicationState {
  // ── Session Context ──────────────────────────────────────
  activeSessionId: string | null;
  activeSession: SessionDTO | null;
  sessionList: SessionSummaryDTO[];

  // ── Operation State ──────────────────────────────────────
  isProcessing: boolean;           // True while a command is executing
  lastOperation: {
    type: string;                  // Command type
    status: 'success' | 'error';
    error: ApplicationError | null;
    timestamp: string;
  } | null;

  // ── Step Work Area ───────────────────────────────────────
  workArea: {
    stepId: string | null;         // Which step the user is working on
    isValidating: boolean;         // True while validation is in progress
    validationResults: ValidationResultDTO[];
    lastCompletedStepId: string | null;  // For transition animations
  };

  // ── Invalidation State ───────────────────────────────────
  invalidation: {
    isPending: boolean;            // True while cascade is being saved
    invalidatedStepIds: string[];
    sourceStepId: string | null;
  };

  // ── Scoring ──────────────────────────────────────────────
  scoring: {
    isComputing: boolean;
    currentScore: ScoreDTO | null;
  };
}
```

### 2.2 State Lifecycle

| State Field | Created | Updated | Destroyed |
|------------|---------|---------|-----------|
| `activeSessionId` | Session selected/created | Session switch | Application exit |
| `activeSession` | After UC-S1 or UC-S3 success | After any command success | Session switch |
| `sessionList` | On application start | After UC-S4 | Application exit |
| `isProcessing` | Before command dispatch | After command completes | Never (always reset) |
| `lastOperation` | After command completes | Next command completes | Application exit |
| `workArea` | Step started (UC-W1 success) | Step completed/abandoned | Session switch |
| `invalidation` | EditStep (UC-W3) dispatched | Invalidation saved | Cascade acknowledged |
| `scoring` | Session completed / score requested | Score received | Session switch |

---

## Section 3 — Presentation State Model

### 3.1 PresentationState Structure

```
PresentationState {
  // ── Navigation ───────────────────────────────────────────
  navigation: {
    currentView: 'session-selector' | 'workflow' | 'session-review';
    expandedSteps: string[];         // Step IDs with expanded detail panels
    sidebarVisible: boolean;
  };

  // ── Step Panel State ─────────────────────────────────────
  stepPanels: Record<string, StepPanelState>;  // Keyed by stepId

  // ── Journal State ────────────────────────────────────────
  journalPanel: {
    isOpen: boolean;
    activeTab: 'reflection' | 'outcome';
  };

  // ── Score Display State ──────────────────────────────────
  scoreDisplay: {
    showBreakdown: boolean;
    highlightedStepId: string | null;
  };
}

StepPanelState {
  // ── Form Input (transient — NOT persisted) ────────────────
  formData: Record<string, unknown>;   // Current unsaved input values
  isDirty: boolean;                     // True if form has unsaved changes
  isSubmitting: boolean;                // True while submission is in flight
  showValidationErrors: boolean;        // Whether to show inline errors
  lastSubmissionStatus: 'none' | 'success' | 'validation-error' | 'server-error';

  // ── UI State ──────────────────────────────────────────────
  isExpanded: boolean;                  // Detail panel expanded
  activeTab: string;                    // If step has multiple tabs
}
```

### 3.2 Form State Management

**Rule F1 — Form state is local.** Form input data exists only in `PresentationState.stepPanels[stepId].formData`. It is never stored in the Application Layer or Persistence Layer.

**Rule F2 — Form state is ephemeral.** Unsaved form input is lost on:
- Session switch
- Application restart
- Step abandon (UC-W4)

**Rule F3 — Form state survives navigation within the same step.** If the user switches to another section of the UI and returns, the form data for the current step is preserved.

**Rule F4 — Form state is cleared on completion.** When a step completes successfully (UC-W2 returns success), the form data for that step is cleared.

**Rule F5 — Form state is cleared on invalidation.** When an edit triggers cascade (UC-W3), the form data for the edited step is cleared (the user must re-enter).

### 3.3 State Reset Triggers

| Trigger | State Affected | Action |
|---------|---------------|--------|
| Session created | ApplicationState.activeSession | Set to new session |
| Session loaded | ApplicationState.activeSession | Set to loaded session |
| Session abandoned | ApplicationState.activeSession | Clear |
| Session switched | ApplicationState + PresentationState | Full reset of work area, step panels, form data |
| Step started | PresentationState.stepPanels[stepId] | Initialize with empty form |
| Step completed | PresentationState.stepPanels[stepId] | Clear form, mark step as completed in UI |
| Step abandoned | PresentationState.stepPanels[stepId] | Clear form |
| Edit triggered | PresentationState.stepPanels[editedStep] | Clear form for edited step |
| Invalidation cascade | PresentationState.stepPanels[invalidatedSteps] | Clear forms for all invalidated steps |
| Application start | All | Initialize: load session list, set active session to null |
| Application exit | All | Total loss (no persistence of application/presentation state) |

---

## Section 4 — State Synchronization

### 4.1 Command → State Update Flow

```
1. Presentation dispatches command
2. ApplicationState.isProcessing = true
3. Application Layer executes command (delegates to domain + persists)
4a. On success:
    - ApplicationState.activeSession = command result DTO
    - ApplicationState.lastOperation = { status: 'success' }
    - ApplicationState.workArea = updated based on command type
    - ApplicationState.isProcessing = false
4b. On failure:
    - ApplicationState.lastOperation = { status: 'error', error }
    - ApplicationState.isProcessing = false
    - PresentationState is NOT modified (user sees error and can retry)
5. Event handlers update read models (async in same process tick)
```

### 4.2 Initialization Flow

```
Application Start:
  1. ApplicationState = default (null session, no processing)
  2. PresentationState = default (session-selector view, no expanded steps)
  3. Query UC-S4 (ListSessions) → populate sessionList
  4. If exactly one active (IN_PROGRESS) session exists:
     a. Automatically set it as activeSession
     b. Navigate to workflow view
  5. If multiple active sessions exist:
     a. Stay on session-selector view
     b. User picks one → set activeSession → navigate to workflow view
  6. If no sessions exist:
     a. Show empty state with "Create Session" prompt
```

### 4.3 After-Command Synchronization

Each command type triggers specific state synchronization:

| Command | After Success |
|---------|---------------|
| CreateSession | `activeSession` = new session. `workArea.stepId` = step 1. Navigate to workflow. |
| StartStep | `workArea.stepId` = started step. Initialize `stepPanels[stepId]` with empty form. |
| CompleteStep | `workArea.lastCompletedStepId` = completed step. If not last step: `workArea.stepId` = next step. If last step: trigger scoring. Clear form for completed step. |
| EditStep | `invalidation.sourceStepId` = edited step. `invalidation.invalidatedStepIds` = all downstream steps. Clear forms for edited step + all invalidated steps. |
| AbandonStep | `workArea.stepId` = null. Clear form for abandoned step. |
| AbandonSession | Reset all session-specific state. Navigate to session-selector. |
| CreateJournalEntry | Same as CompleteStep for step 13. |

---

## Section 5 — Caching Strategy

### 5.1 What Is Cached

| Data | Cache Duration | Invalidation |
|------|---------------|--------------|
| Session list (`sessionList`) | Until next UC-S4 call | Manual refresh or after any command that changes session status |
| Active session DTO (`activeSession`) | Until next command | Updated after every successful command |
| Workflow step definitions | Application lifetime | Immutable — never changes |
| Score DTO | Until session changes | Re-fetched on session switch |

### 5.2 What Is NOT Cached

- **Form input data** — Managed by presentation state, not a cache.
- **Validation results** — Computed fresh for each validation attempt.
- **Read models** — Managed by the persistence layer, not cached in application state.

---

## Section 6 — State Boundaries

### 6.1 State Ownership Map

```
┌─────────────────────────────────────────────────────────┐
│                    Domain State                          │
│  AnalysisSession, WorkflowStep[], SessionScore,          │
│  JournalEntry, ValidationResult[]                        │
│  Owned by: Domain Layer (frozen)                         │
│  Stored by: Persistence Layer                            │
│  Accessed by: Application Layer (read-only projection)   │
├─────────────────────────────────────────────────────────┤
│                  Application State                       │
│  activeSessionId, isProcessing, workArea, invalidation,  │
│  scoring state, lastOperation                            │
│  Owned by: Application Layer                             │
│  Stored by: In-memory (transient)                        │
│  Accessed by: Application Layer internally               │
├─────────────────────────────────────────────────────────┤
│                 Presentation State                       │
│  navigation view, formData, isDirty, expandedSteps,      │
│  activeTab, scrollPosition, sidebarVisible               │
│  Owned by: Presentation Layer                            │
│  Stored by: In-memory (transient)                        │
│  Accessed by: Presentation Layer only                    │
└─────────────────────────────────────────────────────────┘
```

### 6.2 Cross-Boundary Data Flow

```
Presentation Layer (reads PresentationState, renders UI)
    │  dispatches command
    ▼
Application Layer (reads/modifies ApplicationState, calls domain)
    │  calls pure functions
    ▼
Domain Layer (returns new state, never mutates)
    │  persist result
    ▼
Persistence Layer (saves to EventStore + AggregateStore)
    │  emit events
    ▼
EventBus → ReadModelUpdater → ReadModelStore
```

### 6.3 Forbidden Crossings

- Presentation Layer MUST NOT read or write ApplicationState directly.
- Presentation Layer MUST NOT read or write Domain State directly.
- Application Layer MUST NOT read or write PresentationState.
- Presentation Layer MUST NOT cache domain data (always go through queries).
- Application Layer MUST NOT derive business logic from ApplicationState.

---

## Section 7 — Concurrency and Consistency

### 7.1 Single-Thread Assumption

The application operates under a single-thread assumption: commands are processed sequentially, not in parallel. This is guaranteed by:
- Single user application (one trader at a time).
- Synchronous command execution (`executeCommand` returns only after the command completes).
- No concurrent command dispatch from the UI.

### 7.2 Application State Mutex

While `isProcessing` is true:
- No new commands are dispatched from the Presentation Layer.
- The UI shows a loading/processing state.
- The `lastOperation` field reflects the most recent completed operation.

### 7.3 Optimistic UI Updates (Prohibited)

The application MUST NOT perform optimistic UI updates. Every state change in the UI is confirmed by a successful domain operation. This prevents the UI from showing a state that the domain rejected.

Exception: Form input state is local and can be displayed immediately (it's unsaved, not committed).

---

## Section 8 — Testing Strategy (State Management)

### 8.1 State Transition Tests

```
interface StateTransitionTests {
  // Verify state is correct after each command
  testCreateSessionUpdatesState(): void;
  testStartStepUpdatesWorkArea(): void;
  testCompleteStepClearsFormAndAdvances(): void;
  testEditStepInvalidatesDownstreamForms(): void;
  testAbandonSessionResetsApplicationState(): void;
  testFailedCommandDoesNotMutateState(): void;
  testValidationErrorsClearFormData(): void;
  
  // Verify state isolation
  testPresentationStateNotInApplicationState(): void;
  testApplicationStateNotInPersistenceLayer(): void;
  testSessionSwitchClearsPresentationState(): void;
}
```

### 8.2 Edge Cases

```
interface StateEdgeCaseTests {
  testRapidDoubleClickPreventsDuplicateCommand(): void;
  testSessionSwitchDuringPendingOperation(): void;
  testApplicationRestoreAfterCrash(): void;  // Only domain state persists
  testSimultaneousValidationAndSubmission(): void;
}
```

---

*End of APPLICATION_STATE_SPEC.md*
