# State Machine Specification — Trading Process Application

## Overview

This document defines the formal state machine that governs all state transitions in the Trading Process Application. There are two interconnected state machines:

1. **Step State Machine** — governs individual workflow step states
2. **Session State Machine** — governs overall session states

Both machines operate in coordination to enforce the mentor workflow.

---

## Section 1 — State Machine Architecture

### 1.1 Principles

1. **Single Source of Truth**: The state machine is the sole authority on what transitions are valid. No application logic outside the state machine may make state transition decisions.

2. **Deterministic**: For any given (currentState, event) pair, there is exactly one possible outcome (nextState or rejection).

3. **Atomic Transitions**: State changes are atomic. A partial transition cannot leave the system in an inconsistent state.

4. **Auditable**: Every state transition is recorded with the event that triggered it, the previous state, the new state, and the timestamp.

5. **Invalidation Supercedes All**: When an invalidation event occurs, it takes priority over all other transitions for the affected steps.

### 1.2 Machine Hierarchy

```
Session State Machine
    └── owns → 13 Step State Machines (one per step number)
```

The Session State Machine determines overall session lifecycle. Each Step State Machine independently tracks its own step's lifecycle. The coordination rule is:

> *Step N can only advance to COMPLETED when the Session State Machine is in IN_PROGRESS status and steps 1 through N-1 are COMPLETED.*

---

## Section 2 — Step State Machine

### 2.1 Valid States

| State | Symbol | Description |
|-------|--------|-------------|
| LOCKED | LK | Step is not yet accessible. No operations permitted. |
| AVAILABLE | AV | Step is ready for input. Previous step is completed. |
| IN_PROGRESS | IP | Trader is actively working on this step. |
| COMPLETED | CP | Step has been successfully completed. Inputs/outputs frozen. |
| INVALIDATED | IV | Step was previously COMPLETED but a prior step was edited. Must be re-completed. |

### 2.2 State Transition Diagram

```
                    ┌──────────────────────────────────────────┐
                    │                                          │
                    ▼                                          │
    ┌──────┐    ┌─────────┐    ┌──────────────┐    ┌───────────┘
    │ LOCKED │───→│AVAILABLE│───→│ IN_PROGRESS │───→│ COMPLETED
    └──────┘    └─────────┘    └──────────────┘    └───────────┐
                     ▲                                  │       │
                     │                                  │       │
                     │                                  │       │
                     │            ┌──────────────┐      │       │
                     └────────────│ INVALIDATED  │←─────┘       │
                                  └──────────────┘              │
                                         │                      │
                                         └──────────────────────┘
                                              (re-completion
                                               from IV to AV)
```

### 2.3 Transition Table

| Current State | Event | Next State | Guard Condition |
|--------------|-------|------------|-----------------|
| LOCKED | previous_step_completed | AVAILABLE | Steps 1..N-1 all COMPLETED |
| AVAILABLE | start_working | IN_PROGRESS | None (always allowed) |
| IN_PROGRESS | complete_step | COMPLETED | All validations pass; prior step COMPLETED |
| IN_PROGRESS | abandon_step | AVAILABLE | User explicitly discards current work on this step |
| COMPLETED | prior_step_edited | INVALIDATED | Step N is COMPLETED, some step < N was edited |
| INVALIDATED | prior_step_edited | INVALIDATED | (stays invalidated — cascade already applied) |
| INVALIDATED | prior_step_recompleted | AVAILABLE | Steps 1..N-1 all COMPLETED again after redo |
| AVAILABLE | skip_step | (NOT ALLOWED) | Skipping is forbidden by workflow rule W4 |
| COMPLETED | edit_completed_step | (NOT ALLOWED) | COMPLETED steps are immutable |

### 2.4 Event Table

| Event | Trigger | Source | Description |
|-------|---------|--------|-------------|
| previous_step_completed | WorkflowService | System | Raised when step N-1 transitions to COMPLETED |
| start_working | User action | User | Trader begins working on an AVAILABLE step |
| complete_step | User confirmation + validation | System | Trader confirms completion; system validates |
| abandon_step | User action | User | Trader abandons current work without completing |
| prior_step_edited | WorkflowService | System | Raised when any prior step is edited after completion |
| prior_step_recompleted | WorkflowService | System | Raised when the edited prior step is re-completed |

### 2.5 Guard Conditions

#### G1 — previous_step_completed guard (LOCKED → AVAILABLE)

**Condition:** All steps 1 through N-1 are in COMPLETED state.

This is verified by checking the state machine, not by convention. The WorkflowService queries the state machine for all prior steps' states.

For step 1 (HTF Bias): this guard is always true after session creation. Step 1 starts at AVAILABLE.

#### G2 — complete_step guard (IN_PROGRESS → COMPLETED)

**Conditions (ALL must be true):**
1. All step-specific validations defined in WORKFLOW_SPEC.md have passed.
2. All required inputs are present and non-empty.
3. All prior steps (1 through N-1) are in COMPLETED state.
4. The trader has explicitly confirmed completion (no auto-completion).
5. No concurrent invalidation event is in progress.

#### G3 — prior_step_edited guard (COMPLETED → INVALIDATED)

**Condition:** Step N is in COMPLETED state AND some step M (M < N) has been edited (its state changed from COMPLETED to IN_PROGRESS or AVAILABLE).

This is the invalidation trigger. It is fire-and-forget — once a prior step is edited, the cascade is initiated.

#### G4 — prior_step_recompleted guard (INVALIDATED → AVAILABLE)

**Condition:** All prior steps (1 through N-1) are again in COMPLETED state after the edit and re-completion cycle.

This re-opens the step for the trader to re-do their analysis with the updated prior information.

#### G5 — start_working guard (AVAILABLE → IN_PROGRESS)

**Condition:** None. Any AVAILABLE step can be started at any time. However, the session's currentStepNumber tracks the first non-COMPLETED step, so the UI should guide the trader to start with the earliest AVAILABLE step.

---

## Section 3 — Session State Machine

### 3.1 Valid States

| State | Symbol | Description |
|-------|--------|-------------|
| IN_PROGRESS | IP | Session is active. Steps can be worked on. |
| COMPLETED | CP | All 13 steps have been completed. Session is final. |
| ABANDONED | AB | Session was abandoned before completion. No further changes. |

### 3.2 State Transition Diagram

```
    ┌─────────────┐    ┌──────────────┐    ┌──────────────┐
    │ IN_PROGRESS │───→│  COMPLETED   │    (terminal state)
    └─────────────┘    └──────────────┘
           │
           │
           ▼
    ┌──────────────┐
    │  ABANDONED   │    (terminal state)
    └──────────────┘
```

### 3.3 Transition Table

| Current State | Event | Next State | Guard Condition |
|--------------|-------|------------|-----------------|
| IN_PROGRESS | step_13_completed | COMPLETED | Step 13 is COMPLETED |
| IN_PROGRESS | abandon_session | ABANDONED | User confirms abandonment |
| COMPLETED | modify_completed_session | (NOT ALLOWED) | Completed sessions are immutable |
| ABANDONED | reactivate_session | (NOT ALLOWED) | Abandoned sessions are terminal |
| COMPLETED | reopen_session_new | IN_PROGRESS | A new session is created (old remains COMPLETED) |

### 3.4 Event Table

| Event | Trigger | Source |
|-------|---------|--------|
| step_13_completed | WorkflowService | System |
| abandon_session | User action | User |
| reopen_session_new | User action | User (creates new session, does not modify old) |

### 3.5 Guard Conditions

#### SG1 — step_13_completed guard (IN_PROGRESS → COMPLETED)

**Conditions (ALL must be true):**
1. Step 13 (Journal & Score) has transitioned to COMPLETED.
2. All steps 1 through 12 are in COMPLETED state.
3. JournalEntry has been created and saved.
4. SessionScore has been computed.

#### SG2 — abandon_session guard (IN_PROGRESS → ABANDONED)

**Conditions:**
1. User explicitly confirms abandonment with a reason.
2. No partial abandonment — the entire session is abandoned.

#### SG3 — modify_completed_session guard

**Condition:** Always blocks modification. Completed sessions are immutable. This is enforced by the session state machine.

---

## Section 4 — The Invalidation Cascade

### 4.1 Purpose

The invalidation cascade is the mechanism that ensures workflow integrity when a trader edits a previously completed step. It prevents the session from containing inconsistent analysis — where later steps reference conclusions that were based on now-changed prior conclusions.

### 4.2 Trigger

The cascade is triggered when:
1. A COMPLETED step is re-opened for editing (state changes from COMPLETED to IN_PROGRESS or AVAILABLE).
2. The WorkflowService detects that this is a prior step (step number < currentStepNumber).

### 4.3 Cascade Rules

**Rule C1 — Forward Propagation:** If step N is edited, all steps N+1 through 13 must transition to INVALIDATED state.

**Rule C2 — Atomicity:** The cascade must complete atomically. Either all steps N+1 through 13 are INVALIDATED, or none are. Partial invalidation is not permitted.

**Rule C3 — Cascade Completeness:** The edited step itself does not enter INVALIDATED — it enters IN_PROGRESS or AVAILABLE (for editing). Only steps AFTER the edited step are invalidated.

**Rule C4 — No State Change for Prior Steps:** Steps 1 through N-1 (those before the edited step) remain unchanged. They are still COMPLETED.

**Rule C5 — Cascade Logging:** Every invalidation event must be logged with:
- The step that triggered the cascade
- The timestamp of the trigger
- The list of steps invalidated
- Reason for invalidation

**Rule C6 — Invalidation Recovery:** After the edited step is re-completed (along with any needed re-completion of steps between the edited step and the invalidated steps), all INVALIDATED steps return to AVAILABLE state sequentially as their preceding step re-completes.

### 4.4 Invalidation Example

**Scenario:** Trader has completed steps 1-7 and is working on step 8. They realize their HTF Bias (step 1) was recorded incorrectly.

**Sequence:**
1. Trader edits step 1. Step 1 state changes from COMPLETED to IN_PROGRESS (or step 1 reopens for editing).
2. Cascade trigger fires: step 1 (M=1) has been edited, N > 1.
3. Steps 2 through 7 are immediately invalidated: COMPLETED → INVALIDATED.
4. Step 8 (already in IN_PROGRESS) is also invalidated.
5. Trader completes step 1 again.
6. Step 2 detects step 1 is COMPLETED: INVALIDATED → AVAILABLE.
7. Trader completes step 2.
8. Step 3 detects step 2 is COMPLETED: INVALIDATED → AVAILABLE.
9. Cascade recovery continues step by step until all steps are re-completed.

### 4.5 Invalid States After Cascade

| Step | Before | After Cascade | Note |
|------|--------|---------------|------|
| 1 | COMPLETED | IN_PROGRESS | Edited step — opened for editing |
| 2 | COMPLETED | INVALIDATED | Invalidated by rule C1 |
| 3 | COMPLETED | INVALIDATED | Invalidated by rule C1 |
| ... | COMPLETED | INVALIDATED | Invalidated by rule C1 |
| 7 | COMPLETED | INVALIDATED | Invalidated by rule C1 |
| 8 | IN_PROGRESS | INVALIDATED | Also invalidated (C3 ensures completeness) |

### 4.6 Invalidation Cascade Diagram

```
Before Edit:
  [Step1:CP] → [Step2:CP] → [Step3:CP] → [Step4:CP] → ... → [Step8:IP]

Edit Step 1:
                              ┌─ trigger ─┐
                              ▼           ▼
  [Step1:IP]   [Step2:IV] ← [Step3:IV] ← [Step4:IV] ← ... ← [Step8:IV]
      │
      └── (trader re-completes step 1)

                  ┌─ recovery begins ─┐
                  ▼                   ▼
  [Step1:CP] → [Step2:AV] → [Step3:AV] → [Step4:AV] → ... → [Step8:AV]
```

---

## Section 5 — Invalid State Detection

### 5.1 Impossible States (by design)

The following state configurations must never occur:

| Invalid Configuration | Why It's Invalid |
|----------------------|------------------|
| Step N = COMPLETED, Step N-1 ≠ COMPLETED | Would allow skipping |
| Session = COMPLETED, any step ≠ COMPLETED | Incomplete session marked complete |
| Session = COMPLETED, any step = INVALIDATED | Cascade would have prevented finalization |
| Session = ABANDONED, any step = IN_PROGRESS | Cannot have active work in abandoned session |
| Step N = LOCKED, Step N+1 ≠ LOCKED | Would allow out-of-sequence access |
| All steps = LOCKED | Session must have step 1 = AVAILABLE on creation |

### 5.2 Runtime Detection

The state machine must continuously enforce:
1. **On every state transition attempt**: Verify the transition is valid per the transition table.
2. **On every read request**: Verify no impossible state configuration exists.
3. **On cascade completion**: Verify all affected steps are in INVALIDATED state.
4. **On session completion**: Verify all 13 steps are in COMPLETED state.

If an impossible state is detected, the system must:
1. Log the anomaly with full context.
2. Reject any operation that would rely on the invalid state.
3. (Optional) Provide a recovery mechanism through manual session reset (mark as ABANDONED, start new session).

---

## Section 6 — Reset Rules

### 6.1 Step Reset

| Action | What Happens | Effect |
|--------|-------------|--------|
| Reset current IN_PROGRESS step | Clear inputs; return to AVAILABLE | All inputs for the step are cleared. Step returns to AVAILABLE. |
| Reset COMPLETED step | Not allowed directly | Must use edit mechanism which triggers invalidation cascade. |
| Reset INVALIDATED step | Clear invalidated outputs; return to AVAILABLE | Only allowed if prior step is re-completed. |

### 6.2 Session Reset

| Action | What Happens | Effect |
|--------|-------------|--------|
| Abandon session | Mark as ABANDONED | Session becomes read-only. All step states preserved for audit. |
| Create new session | New session for same instrument-timeframe | New session ID. Old session remains in ABANDONED or COMPLETED state. |

### 6.3 Reset Hierarchy

```
Session Level:
  Abandon → creates new session (old becomes immutable archive)

Step Level (within active session):
  Reset active step → clear inputs, step returns to AVAILABLE
  No "reset all" — each step must be addressed individually
```

### 6.4 Forbidden Reset Operations

| Operation | Reason |
|-----------|--------|
| "Reset session to step 1" | Destroys work. Create a new session instead. |
| "Batch invalidate and reset all" | Circumvents the cascade mechanism. |
| "Force complete a step" | Breaks validation/completion integrity. |
| "Mark session as completed without step 13" | Breaks session completion invariants. |
| "Undo invalidation" | Invalidations are historical events. Re-complete, don't undo. |

---

## Section 7 — State Machine Integration

### 7.1 Step State → Session State Relationship

| Condition | Session State |
|-----------|---------------|
| Session created | IN_PROGRESS |
| Step 13 = COMPLETED, all prior steps = COMPLETED | COMPLETED |
| User abandons | ABANDONED |

### 7.2 Edge Cases

**EC1 — Cascade During Cascade:** If a second invalidation trigger occurs while a cascade is in progress (e.g., user edits another prior step before the first cascade completes): the second trigger is queued. The state machine processes cascades sequentially. After the first cascade completes, the second trigger is evaluated. Since all steps N+1 through 13 are already INVALIDATED, the second cascade has no additional effect (steps are already in the correct state).

**EC2 — Editing the Current Active Step:** If the user edits the step they are currently working on (IN_PROGRESS), this is not an invalidation trigger. Only editing a COMPLETED step triggers the cascade. Editing an IN_PROGRESS step simply updates the inputs.

**EC3 — Abandonment Mid-Cascade:** If the user abandons the session during a cascade, the session enters ABANDONED state. The cascade stops immediately. All step states are preserved as-is for audit.

**EC4 — Session Completion During Cascade:** Not possible. A session cannot be completed while any step is INVALIDATED (guard condition SG1 fails).

**EC5 — Timeout Handling:** If a step remains in IN_PROGRESS for an extended duration, the system may flag this but does not force state transitions. The workflow allows the trader to take as much time as needed.

---

## Section 8 — Complete Transition Table (All States × All Events)

| Current \ Event | previous_step_ completed | start_ working | complete_ step | abandon_ step | prior_step_ edited | prior_step_ recompleted |
|----------------|:---:|:---:|:---:|:---:|:---:|:---:|
| **LOCKED** | AVAILABLE | — | — | — | — | — |
| **AVAILABLE** | — | IN_PROGRESS | — | — | — | (note 1) |
| **IN_PROGRESS** | — | — | COMPLETED | AVAILABLE | (note 2) | — |
| **COMPLETED** | — | — | — | — | INVALIDATED | — |
| **INVALIDATED** | — | — | — | — | INVALIDATED | AVAILABLE |

**Notes:**
1. AVAILABLE → AVAILABLE remains (no transition needed — step is already accessible after recompletion).
2. If prior step edited while IN_PROGRESS, the step becomes INVALIDATED (the cascade applies to all subsequent steps regardless of their current state).

---

## Section 9 — State Machine API (Logical Interface)

### 9.1 Step State Machine Methods

```
transition(step, event) → StepStatus | Error
    - Applies the event to the step's current state
    - Returns new state or error if transition invalid

canTransition(step, event) → Boolean
    - Checks whether the transition is valid without applying it

getValidEvents(step) → Collection<Event>
    - Returns all events that can be applied from the current state

getCurrentState(step) → StepStatus
    - Returns the step's current state

resetStep(step) → StepStatus | Error
    - Resets an IN_PROGRESS step to AVAILABLE (clears inputs)
    - Returns error if step is not IN_PROGRESS
```

### 9.2 Session State Machine Methods

```
transition(session, event) → SessionStatus | Error
    - Applies the event to the session's current state

canTransition(session, event) → Boolean
    - Checks whether the transition is valid

getSessionState(session) → SessionStatus
    - Returns the session's current state
```

### 9.3 Invalidation Methods

```
triggerInvalidation(sessionId, editedStepNumber) → Collection<StepNumber> | Error
    - Triggers the invalidation cascade
    - Returns list of invalidated step numbers
    - Returns error if cascade conditions not met

isCascadeInProgress(sessionId) → Boolean
    - Returns whether a cascade is currently executing for the session

recoverFromInvalidation(sessionId) → Collection<StepNumber>
    - Returns steps that have transitioned from INVALIDATED to AVAILABLE
    - Called after a prior step is re-completed
```

---

## Section 10 — Concurrency and Consistency

### 10.1 Optimistic Concurrency

The state machine operates with optimistic concurrency control:
1. On read: a version number or timestamp is retrieved.
2. On transition: the version is checked against the stored version.
3. If version mismatch: the transition is rejected. The caller must retry with fresh state.

### 10.2 Cascade Atomicity

The invalidation cascade must be implemented as an atomic operation:
1. Steps 1..M-1: verified as COMPLETED (read-only check).
2. Step M (edited): state changes to IN_PROGRESS or AVAILABLE.
3. Steps M+1..13: state changes to INVALIDATED.
4. If any step update fails, all changes are rolled back.

### 10.3 Single Writer

The state machine enforces a single-writer pattern per session. While a cascade is in progress for a session, no other state transitions for that session are permitted.
