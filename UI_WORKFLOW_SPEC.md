# UI Workflow Specification — Trading Process Application

## Overview

This document defines the user interface behavior, navigation structure, and interaction patterns for the Trading Process Application. It describes what the UI must show, when it must show it, and what user actions are allowed in each state.

This specification does NOT prescribe:
- Specific UI framework or library.
- Visual styling, colours, typography, or layout (except for information hierarchy).
- Animation specifics or transition effects.
- Input widget types (text input, dropdown, radio button, etc.).

---

## Section 1 — Navigation Architecture

### 1.1 View Hierarchy

```
Application
├── Session Selector View         (default when no active session)
│   ├── Session List              (existing sessions)
│   ├── Create Session Form       (instrument + timeframe)
│   └── Import Session            (future)
│
├── Workflow View                 (active session in progress)
│   ├── Workflow Navigator        (left sidebar / top bar — 13 steps with status)
│   ├── Step Work Area            (centre — current step's form)
│   │   ├── Step Title & Description
│   │   ├── Input Form            (step-specific fields)
│   │   ├── Validation Display    (inline errors/warnings)
│   │   └── Action Bar            (Start / Complete / Abandon buttons)
│   ├── Score Panel               (right sidebar / bottom — optional, toggleable)
│   └── Journal Panel             (step 13 only — replaces input form)
│
└── Session Review View           (completed/abandoned session)
    ├── Session Summary           (instrument, timeframe, dates, invalidation count)
    ├── Step Review               (all 13 steps with status + completed data)
    ├── Score Display             (total score, breakdown, per-step scores)
    └── Journal Display           (read-only journal entry)
```

### 1.2 View Transitions

```
Application Start
    │
    ▼
Session Selector View
    │
    ├──"Create Session" → Workflow View  (step 1, empty form)
    │
    ├──"Select Active Session" → Workflow View  (resume at current step)
    │
    └──"Select Completed/Abandoned Session" → Session Review View
            │
            └──"Back to Sessions" → Session Selector View

Workflow View
    │
    ├──Session completed (auto) → Session Review View
    │
    ├──"Abandon Session" → Confirm Dialog → Session Selector View
    │
    └──"Back to Sessions" → Confirm Dialog ("Unsaved work?") → Session Selector View

Session Review View
    │
    └──"New Session" → Session Selector View
```

### 1.3 Navigation Constraints

| Constraint | Rule |
|-----------|------|
| Direct URL navigation | N/A (single-page desktop/terminal application) |
| Back button from step | Allowed only if no unsaved changes in current form. If unsaved changes exist, prompt confirmation. |
| Skip to arbitrary step | NOT ALLOWED. User can only navigate to steps that are AVAILABLE, IN_PROGRESS, or COMPLETED. LOCKED steps are not clickable. INVALIDATED steps show "Re-complete required" but cannot be started until prior step is re-completed. |
| Close application mid-session | Session state is persisted. Next launch resumes at the current step. Unsaved form data is lost. |

---

## Section 2 — Session Selector View

### 2.1 Purpose

Provide the entry point for the application. The user selects an existing session or creates a new one.

### 2.2 Display Elements

**Session List:**
- List of existing sessions, grouped by status:
  - **Active Sessions** (IN_PROGRESS) — shown first, highest priority.
  - **Completed Sessions** (COMPLETED) — shown second, ordered by completion date descending.
  - **Abandoned Sessions** (ABANDONED) — shown last, collapsed by default.
- Each session item shows:
  - Instrument and timeframe (e.g., "EUR/USD — H1").
  - Status badge (Active / Completed / Abandoned).
  - Progress: "Step N of 13" for active, "13/13" for completed.
  - Total score (for completed sessions) or "In progress" (for active).
  - Start date/time.

**Create Session Form:**
- Instrument input: free-text field (e.g., "EUR/USD", "BTC/USD", "AAPL").
- Timeframe selector: dropdown of `VALID_TIMEFRAMES` (M1, M5, M15, M30, H1, H4, D1, W1, MN).
- "Create Session" button (disabled until both fields are filled).

### 2.3 Behavior Rules

| Rule | Description |
|------|-------------|
| S1 | If exactly one active session exists on application start, auto-select it and navigate directly to Workflow View. |
| S2 | If the user has multiple active sessions, show them prominently and let the user choose. |
| S3 | Creating a session with an instrument+timeframe that already has an active session must show an error: "An active session already exists for [instrument] on [timeframe]. Complete or abandon it before starting a new one." |
| S4 | The session list must be sorted with most recently updated sessions first. |
| S5 | Empty state: "No sessions yet. Create your first trading session to begin." |

---

## Section 3 — Workflow Navigator

### 3.1 Purpose

Display all 13 workflow steps with their current status, allow the user to switch between available steps, and provide visual progress indication.

### 3.2 Display Elements

**Step List:**
- All 13 steps listed in order 1-13.
- Each step displays:
  - Sequence number (1-13).
  - Step title (e.g., "HTF Bias", "POI Contact").
  - Status icon/indicator reflecting current status.
- The currently active step (IN_PROGRESS or the earliest AVAILABLE step) is visually highlighted.
- COMPLETED steps show a completion indicator.
- INVALIDATED steps show an invalidation indicator.

**Progress Bar:**
- Shows X/13 steps completed, with a visual progress bar.
- Percentage label: "N% complete".

### 3.3 Step Status Visual Treatment

| Status | Visual Treatment | User Interaction |
|--------|-----------------|-----------------|
| LOCKED | Dimmed/greyed out, lock icon | Not clickable |
| AVAILABLE | Normal, clickable | Click → navigate to this step |
| IN_PROGRESS | Highlighted, active indicator, pulse | Click → navigate (maintains form state) |
| COMPLETED | Green/checkmark, normal | Click → view step summary (read-only) |
| INVALIDATED | Amber/warning, strikethrough | Click → shows: "Prior step was edited. Re-complete prior steps first." |

### 3.4 Behavior Rules

| Rule | Description |
|------|-------------|
| N1 | Upon session creation or resume, the navigator auto-selects the first non-COMPLETED step. |
| N2 | When a step is completed, the navigator automatically advances to the next AVAILABLE step. |
| N3 | When invalidation occurs, all INVALIDATED steps show their new status immediately. The navigator navigates to the edited step. |
| N4 | The navigator must remain visible at all times in the Workflow View. |
| N5 | Step numbers are fixed and immutable — they cannot be hidden, reordered, or renamed. |

---

## Section 4 — Step Work Area

### 4.1 Purpose

Provide the input form for the current step, display validation feedback, and provide action buttons for step progression.

### 4.2 Common Structure (All Steps)

```
┌─────────────────────────────────────────────────────┐
│ Step N: [Step Title]                                │
│ [Step description / prompt from WORKFLOW_SPEC.md]   │
├─────────────────────────────────────────────────────┤
│ [Step-specific input fields]                        │
│                                                     │
│ [Validation feedback area — shown when applicable]  │
├─────────────────────────────────────────────────────┤
│ [Cancel / Abandon]           [Start / Complete]     │
└─────────────────────────────────────────────────────┘
```

**Step Header:**
- Title: e.g., "Step 1: HTF Bias".
- Description: Brief prompt explaining the purpose of the step (from WORKFLOW_SPEC.md "Purpose" section).
- Status badge: Current step status.

**Action Bar:**
- Two buttons, context-dependent:
  - **When step is AVAILABLE:** [Back to Sessions] and [Start Step].
  - **When step is IN_PROGRESS:** [Abandon Changes] and [Complete Step].
  - **When step is COMPLETED (review mode):** [Back] only.
  - **When step is INVALIDATED:** [Back] only (message explains re-completion needed).
  - **When step is LOCKED:** [Back] only (message explains prior step required).

### 4.3 Step-Specific Input Fields

Each step has a unique set of input fields defined by WORKFLOW_SPEC.md. The UI must render the appropriate fields based on which step is active.

**Input Field Types (Logical):**
- **Free-text:** Multi-line text area for analysis descriptions.
- **Single-select:** Dropdown/radio for enum values (e.g., BiasDirection: Bullish, Bearish, Neutral).
- **Numeric:** Number input for prices, levels, percentages.
- **Boolean:** Checkbox/toggle for yes/no fields.
- **Timestamp:** Date/time picker for observation timestamps.
- **Composite:** Grouped fields (e.g., POI Level: type + price + description).
- **Reference:** Link to a prior step's output.

**Field Requirements Per Step (from WORKFLOW_SPEC.md):**

| Step # | Step Name | Required Fields | Enum Fields |
|--------|-----------|----------------|-------------|
| 1 | HTF Bias | instrument, higherTimeframe, biasDirection, basisFromPriceAction, confidenceLevel, timestamp | timeframe, biasDirection, confidenceLevel |
| 2 | HTF POI | poiLevels[], timeframeOfPOIIdentification, poiIdentificationNotes | poiLevelType on each level |
| 3 | POI Contact | contactStatus, contactPriceLevel, priceActionAtContact, contactTimestamp | contactStatus |
| 4 | Opposing Move | opposingMoveDirection, opposingMoveMagnitude, opposingMovePriceAction, opposingMoveConfirmed, movingToLowerTimeframe | opposingMoveDirection |
| 5 | Drop To M15/M30 | lowerTimeframe, lowerTimeframeStructure, alignmentCheck, executableLevelIdentified | lowerTimeframe (M15/M30 only), alignmentCheck |
| 6 | Floors & Ceilings | floors[], ceilings[], currentPositionRelativeToLevels | levelStrength, floorCeilingType on each level |
| 7 | Structural Shift | marketStructurePriorToShift, shiftIdentification, shiftType, levelBroken, shiftDescription, directionOfShift | shiftType, directionOfShift |
| 8 | Break Confirmation | breakConfirmed, breakEvidence, breakQuality, candleCloseBeyondLevel, timeSinceBreak | breakQuality, candleCloseBeyondLevel, timeSinceBreak |
| 9 | Retest Confirmation | retestOccurred, levelRetested, retestPriceAction, retestQuality, levelRoleFlipped, confirmation | retestStatus, retestQuality, levelRoleFlipped |
| 10 | Rejection Confirmation | rejectionObserved, rejectionEvidence, rejectionQuality, rejectionDirection, rejectionConfirmation, readyForEntry | rejectionStatus, rejectionQuality, rejectionDirection |
| 11 | Trade Entry | entryPrice, positionDirection, positionSize, stopLossPrice, stopLossBasis, entryRationale | positionDirection |
| 12 | Scalp vs Hold | managementDecision, decisionRationale, primaryExitCriteria, scalptarget/holdTargetRange | managementDecision |
| 13 | Journal & Score | sessionOutcome, processReflection, whatWentWell, whatToImprove, keyLesson | sessionOutcome |

**Detailed field definitions, allowed values, and validation rules for each step are in WORKFLOW_SPEC.md. The UI must render fields that correspond exactly to the "Inputs" section of each step's specification.**

---

## Section 5 — Step Interaction Lifecycle

### 5.1 Step Lifecycle (User's Perspective)

```
Step is LOCKED:
  → User sees greyed-out step in navigator
  → Cannot interact

Step becomes AVAILABLE:
  → User navigates to step (auto or manual)
  → Sees empty input form
  → Clicks [Start Step]
  → Step transitions to IN_PROGRESS

Step is IN_PROGRESS:
  → User fills in input fields
  → Real-time validation feedback (optional, on field blur)
  → Clicks [Complete Step]
  → Application validates all inputs
  → On success: Step transitions to COMPLETED, next step becomes AVAILABLE
  → On failure: Validation errors shown, user corrects and retries

Step is COMPLETED:
  → Shown as completed in navigator
  → User can view the step's inputs/outputs (read-only)
  → If editing needed: click "Edit" → triggers invalidation cascade

Step is INVALIDATED:
  → Shown as invalidated in navigator
  → User must re-complete the edited step and all downstream steps
  → When edited step is re-completed: downstream step becomes AVAILABLE
```

### 5.2 [Complete Step] Button Behavior

1. User fills in all step inputs.
2. User clicks [Complete Step].
3. Application validates inputs via `validateStepInputs`.
4. **If validation passes:**
   - Button shows loading state.
   - Application calls `completeStep` domain function.
   - On success: navigator advances to next step, form clears, success feedback shown.
   - On failure: error feedback shown, form data preserved.
5. **If validation fails:**
   - ERROR validation results shown in validation feedback area.
   - WARNING validation results shown as advisories (do not block).
   - Form data preserved for correction.
   - [Complete Step] remains enabled for retry.

### 5.3 [Abandon Changes] Button Behavior

1. User clicks [Abandon Changes].
2. Confirmation dialog: "Discard all unsaved work on this step?"
3. On confirm: Application calls `abandonStep` domain function.
4. Form data cleared. Step returns to AVAILABLE.
5. On cancel: No change, form data preserved.

### 5.4 Editing a Completed Step

1. In COMPLETED step review, user clicks "Edit" button.
2. Confirmation dialog: "Editing this step will invalidate all later steps. You will need to re-complete them. Continue?"
3. On confirm: Application calls `invalidateFromStep`.
4. Edited step reopens in IN_PROGRESS with empty form (original data visible for reference).
5. All downstream steps show INVALIDATED status in navigator.
6. User re-enters data for the edited step and completes it.
7. The next downstream step becomes AVAILABLE.
8. Process repeats until all steps are re-completed.

---

## Section 6 — Validation Feedback Display

### 6.1 Purpose

Display validation results to the user in real-time and at submission time. Validation feedback helps the trader complete each step correctly.

### 6.2 Display Rules

| Severity | Visual Treatment | Blocks Completion? |
|----------|-----------------|-------------------|
| ERROR | Red text, error icon, prominent placement | YES |
| WARNING | Amber text, warning icon | NO (advisory) |
| INFO | Blue/grey text, info icon | NO (informational) |

### 6.3 Validation Display Areas

**Inline Validation (field-level):**
- Shown after a field loses focus (on blur) for the first time.
- Example: Below the instrument field: "Instrument must be specified."

**Submission Validation (form-level):**
- Shown after [Complete Step] is clicked and validation fails.
- Summary at the top: "N validation errors must be fixed before completing this step."
- Individual errors listed, each referencing the relevant field.

**Validation Summary (for INVALIDATED steps):**
- When viewing an INVALIDATED step: "This step was invalidated when [Step X] was edited. Re-complete [Step X] first."

### 6.4 Behavior Rules

| Rule | Description |
|------|-------------|
| V1 | Inline validation does not block form input — user can continue typing. |
| V2 | Submission validation blocks completion until all ERROR-level validations pass. |
| V3 | WARNING-level validations never block completion but are always displayed. |
| V4 | Validation feedback must reference the specific field that failed (e.g., "Basis from price action: minimum 50 characters required"). |
| V5 | When the user corrects a field and it passes validation, the corresponding error is removed immediately. |
| V6 | After invalidation, all forms for invalidated steps are cleared and must be re-validated on re-completion. |

---

## Section 7 — Score Display

### 7.1 Purpose

Display the process-adherence score for completed sessions and provisional scores for in-progress sessions.

### 7.2 Display Elements

**Score Header:**
- Total score (0-100) displayed prominently.
- Score bucket label (Excellent / Good / Satisfactory / Needs Work / Review Required).
- "Provisional Score" label when the session is not yet COMPLETED.
- "Process Adherence Score — measures how well you followed the trading workflow" (descriptive text).
- "This score is NOT based on profit or loss" (mandatory disclaimer).

**Score Breakdown (expandable):**
- Workflow Compliance Score (30% weight).
- Step Completion Quality Score (35% weight).
- Process Adherence Score (35% weight).
- Invalidation Penalty (subtracted).

**Per-Step Quality Scores (expandable):**
- Table or list of all 13 steps with individual quality scores.
- Steps that scored low (< 70) are highlighted.

### 7.3 Behavior Rules

| Rule | Description |
|------|-------------|
| SC1 | Score is shown in the Workflow View (provisional) and Session Review View (final). |
| SC2 | In the Workflow View, the score panel is collapsible (default: collapsed). |
| SC3 | In the Session Review View, the score is shown at the top of the page (default: expanded). |
| SC4 | Score breakdown and per-step scores are secondary — shown on demand, not by default. |
| SC5 | The mandatory disclaimer ("NOT based on profit or loss") must be visible without scrolling. |
| SC6 | Score bucket label must be displayed with its colour coding (per §3.3 of SCORING_SPEC.md). |
| SC7 | **No PnL, profit, loss, win rate, risk/reward, or any trade outcome metric may appear in the score display.** |

---

## Section 8 — Journal Panel (Step 13)

### 8.1 Purpose

Provide the structured journal entry form for step 13 (Journal & Score). The journal captures the trader's self-assessment and process reflection.

### 8.2 Display Elements

**Journal Form:**
- **Session Outcome:** Single-select from the five `SessionOutcome` enum values (SETUP_PLAYED_OUT_AS_PLANNED, SETUP_DID_NOT_PLAY_OUT_AS_PLANNED, PROCESS_FOLLOWED_NO_TRADE_TAKEN, SESSION_ABANDONED, EARLY_EXIT).
- **Process Reflection:** Multi-line text area (required).
- **Emotional State:** Multi-line text area (strongly recommended, not required).
- **What Went Well:** Multi-line text area (required).
- **What To Improve:** Multi-line text area (required).
- **Key Lesson:** Multi-line text area (required).

**Validation:**
- All required fields are validated on submission.
- Empty required fields show ERROR-level validation feedback.
- The session outcome must be one of the five allowed values — no free-text outcome.

**Behavior:**
- [Complete Session] button (only enabled when all required fields are filled).
- After success: navigates to Session Review View with full score display.

### 8.3 Behavior Rules

| Rule | Description |
|------|-------------|
| J1 | The journal panel fully replaces the input form when step 13 is active. |
| J2 | The "Emotional State" field is strongly recommended but not required — completion is allowed without it. |
| J3 | Session outcome values are process-focused, NOT profit/loss. The UI must never suggest PnL outcomes. |
| J4 | After session completion, the journal is read-only in the Session Review View. |
| J5 | If the session is abandoned, no journal is created (journal fields remain empty). |

---

## Section 9 — Session Review View

### 9.1 Purpose

Provide a read-only review of a completed or abandoned session. This is the archival view.

### 9.2 Display Sections

**Session Header:**
- Instrument and timeframe.
- Session status (Completed / Abandoned).
- Session start date and end date.
- Duration (if completed).
- Invalidation count.

**Step-by-Step Review:**
- All 13 steps listed with their final status.
- Clicking a COMPLETED step shows its inputs and outputs (read-only).
- INVALIDATED steps show their last COMPLETED state (if any) with a note: "This step was invalidated during the session."
- LOCKED steps (for abandoned sessions) show "Not reached."

**Score Section:**
- Same structure as Section 7 (Score Display).
- Always final score (never provisional).

**Journal Section:**
- Read-only display of all journal fields.
- If no journal exists (abandoned session): "No journal entry — session was abandoned before step 13."

### 9.3 Behavior Rules

| Rule | Description |
|------|-------------|
| R1 | No editing is possible in this view. All data is read-only. |
| R2 | "New Session" button at the bottom creates a new session (returns to Session Selector). |
| R3 | The user can return to the Session Selector from this view at any time. |
| R4 | For completed sessions: session is immutable. No "edit" or "reopen" actions. |

---

## Section 10 — Invalidation User Experience

### 10.1 Invalidation Flow

```
1. User is on some step (e.g., step 8, IN_PROGRESS).
2. User clicks "Edit" on a completed step (e.g., step 2).
3. Confirmation dialog appears:
   "Editing Step 2 (HTF POI) will invalidate Steps 3-13.
    You will need to re-complete all invalidated steps.
    Are you sure?"
4. User confirms.
5. Invalidation cascade executes:
   - Step 2 reopens (IN_PROGRESS, empty form, original data shown for reference).
   - Steps 3-13 all show INVALIDATED status.
   - Navigator scrolls to step 2.
6. User re-completes step 2.
7. Navigator advances to step 3 (now AVAILABLE).
8. User re-completes step 3, then 4, 5, ... until all steps are re-completed.
```

### 10.2 Invalidation Visual Feedback

- When cascade occurs, a toast/banner: "Steps 3-13 have been invalidated. Re-complete from Step 2."
- INVALIDATED steps show an amber warning icon with: "Invalidated — re-complete prior steps."
- The invalidation count is displayed in the session header.
- After all steps are re-completed, normal green/checkmark status resumes.

### 10.3 Rules

| Rule | Description |
|------|-------------|
| I1 | The confirmation dialog for editing a step must explicitly list the number of steps that will be invalidated. |
| I2 | Original data for the edited step is shown as reference but the form is empty (the user must consciously re-enter). |
| I3 | If the user cancels the edit confirmation, no state change occurs. All steps remain as they were. |
| I4 | The invalidation count is displayed prominently — the trader should be aware of how many times they've edited. |

---

## Section 11 — Empty States

### 11.1 No Sessions

```
[Displayed in Session Selector when session list is empty]
─────────────────────────────────────────
   No trading sessions yet.
   Create your first session to start
   tracking your trading workflow.

   ┌─────────────────────────┐
   │ [Create New Session]    │
   └─────────────────────────┘
─────────────────────────────────────────
```

### 11.2 No Active Sessions

```
[Displayed when all sessions are completed/abandoned]
─────────────────────────────────────────
   All sessions completed.
   Create a new session to continue
   your trading workflow.

   ┌─────────────────────────┐
   │ [Create New Session]    │
   └─────────────────────────┘
─────────────────────────────────────────
```

### 11.3 Step Not Yet Reached

```
[Displayed when viewing a LOCKED step in the Workflow View]
─────────────────────────────────────────
   Step N: [Step Title]
   ─────────────────────
   This step is not yet available.
   Complete Step N-1 first to unlock this step.

   Current progress: X/13 steps completed.
─────────────────────────────────────────
```

### 11.4 Step Invalidated

```
[Displayed when viewing an INVALIDATED step]
─────────────────────────────────────────
   Step N: [Step Title]
   ─────────────────────
   This step was invalidated because
   [Prior Step Title] was edited.
   Re-complete the prior step first.

   Invalidated steps: Step A, Step B, Step C...
─────────────────────────────────────────
```

---

## Section 12 — Anti-Drift UI Rules

### 12.1 Prohibited UI Elements

The following must NEVER appear in any UI view:

- PnL display (profit/loss, dollar amounts, pip values).
- Win rate or loss rate.
- Risk-to-reward ratio display.
- Account balance or equity.
- Trade outcome metrics (profitable trades vs losing trades).
- Market predictions or forecasts.
- Trading signals or recommendations.
- Buy/sell buttons that execute trades.
- Charting or price visualization (no charts, no graphs of price data).
- Performance comparisons between sessions or traders.
- Leaderboards, rankings, or percentiles.
- Alerts or notifications based on market data.

### 12.2 Required Disclaimers

**Score Display (mandatory):**
> "This score measures process adherence only. It is NOT based on profit or loss."

**Session Outcome (mandatory context):**
> "Session outcomes describe the process result, not the financial result."

**Application Footer (recommended):**
> "Trading Process Application — Workflow enforcement tool. Not financial advice."

---

*End of UI_WORKFLOW_SPEC.md*
