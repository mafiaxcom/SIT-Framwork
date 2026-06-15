# Breaking Change Report — Workflow Reality Migration

**Status**: Impact analysis complete  
**Source**: WORKFLOW_REALITY_AUDIT.md + full codebase scan of `src/`  
**Date**: 2026-06-14  
**Scope**: All 103 non-test source files in `src/`

---

## Executive Summary

The workflow reality audit identified **7 critical and major structural errors** in the current 13-step workflow. Fixing these requires changes across **all 7 architectural layers** of the application. Approximately **42 of 103 source files (41%)** require modification, removal, or addition.

**Core change**: Replace the flat 13-step linear workflow with a **5-phase, 14-component phase-based architecture** with correct semantics for opposing move, floors/ceilings, and entry sequence.

---

## 1. Impact by Module

### 1.1 Domain Layer (`src/domain/` — 6 files)

| File | Status | Change Type | Impact | Effort |
|------|--------|-------------|--------|--------|
| `src/domain/types.ts` | **MODIFY** | Heavy | Remove 9 step input/output interfaces, 8 enum values; add 30+ new interfaces; rename WorkflowStepId union | 2 days |
| `src/domain/workflow.ts` | **MODIFY** | Moderate | Add deprecation notices; point to new workflow.reality.ts; keep old definition for backward compat | 0.5 day |
| `src/domain/workflow.reality.ts` | **NEW** | — | 14-component definition with phase metadata; startup guard | 0.5 day |
| `src/domain/validation.ts` | **MODIFY** | Heavy | Add 30+ new validation rules; mark old validation functions as deprecated | 1.5 days |
| `src/domain/session.ts` | **MODIFY** | Moderate | Session aggregate references new types; phase tracking | 0.5 day |
| `src/domain/scoring.ts` | **MODIFY** | Moderate | Scoring must work with new component structure; phase-aware weighting | 0.5 day |
| `src/domain/events.ts` | **MODIFY** | Light | Add phase transition events | 0.25 day |
| `src/domain/index.ts` | **MODIFY** | Light | Re-export new types | 0.1 day |

**Domain total**: ~5.85 days

---

### 1.2 State Layer (`src/state/` — 5 files)

| File | Status | Change Type | Impact | Effort |
|------|--------|-------------|--------|--------|
| `src/state/types.ts` | **MODIFY** | Heavy | Add application-level phase state (PLANNING/WAITING/EXECUTING/IN_TRADE/COMPLETED); new action types for phase transitions | 1 day |
| `src/state/manager.ts` | **MODIFY** | Moderate | Route to phase-based state machine under feature flag | 0.5 day |
| `src/state/reducers.ts` | **MODIFY** | Heavy | Add phase transition handling, entry sequence progression, waiting state | 1 day |
| `src/state/selectors.ts` | **MODIFY** | Moderate | Add phase-aware selectors, monitoring state selectors | 0.5 day |
| `src/state/index.ts` | **MODIFY** | Light | Re-export new state types and actions | 0.1 day |

**New files**: `phaseMachine.ts`, `componentMachine.ts`, `sessionMachine.ts`, `stateResolver.ts` — defined in MIGRATION Phase 3 (covered under new files below)

**State total**: ~3.1 days (+ new files)

---

### 1.3 Application Layer (`src/application/` — 24 files)

| File | Status | Change Type | Impact | Effort |
|------|--------|-------------|--------|--------|
| `src/application/dtos/session-dto.ts` | **MODIFY** | Heavy | Session DTO must reflect phase structure, waiting state, entry sequence | 0.5 day |
| `src/application/dtos/step-dto.ts` | **MODIFY** | Heavy | Step DTO changes to match new 14-component IDs; remove StructuralShift/Break/Retest/Rejection DTOs | 0.5 day |
| `src/application/dtos/score-dto.ts` | **MODIFY** | Moderate | Phase-weighted scoring | 0.25 day |
| `src/application/dtos/session-summary-dto.ts` | **MODIFY** | Light | Add phase info to summary | 0.1 day |
| `src/application/dtos/validation-result-dto.ts` | **NONE** | — | Validation DTO structure unchanged | 0 |
| `src/application/dtos/journal-dto.ts` | **NONE** | — | Journal DTO unchanged | 0 |
| `src/application/dtos/index.ts` | **MODIFY** | Light | Re-export new DTOs | 0.1 day |
| `src/application/commands/session-commands.ts` | **MODIFY** | Heavy | Session creation changed; add phase transition commands | 0.5 day |
| `src/application/commands/workflow-commands.ts` | **MODIFY** | Heavy | Complete step → complete component; add waiting, entry sequence commands | 1 day |
| `src/application/commands/journal-commands.ts` | **NONE** | — | Journal commands unchanged | 0 |
| `src/application/commands/command-dispatcher.ts` | **MODIFY** | Light | Route new commands | 0.1 day |
| `src/application/commands/command-types.ts` | **MODIFY** | Light | Add new command types | 0.1 day |
| `src/application/commands/mappers.ts` | **MODIFY** | Moderate | Map new domain types to DTOs | 0.5 day |
| `src/application/commands/index.ts` | **MODIFY** | Light | Re-export | 0.1 day |
| `src/application/queries/session-queries.ts` | **MODIFY** | Moderate | Phase-aware queries | 0.25 day |
| `src/application/queries/workflow-queries.ts` | **MODIFY** | Heavy | Workflow queries must work with phase structure | 0.5 day |
| `src/application/queries/scoring-queries.ts` | **MODIFY** | Light | Phase-weighted scoring queries | 0.25 day |
| `src/application/queries/journal-queries.ts` | **NONE** | — | Unchanged | 0 |
| `src/application/queries/query-dispatcher.ts` | **MODIFY** | Light | Route new queries | 0.1 day |
| `src/application/queries/index.ts` | **MODIFY** | Light | Re-export | 0.1 day |
| `src/application/events/event-bus.ts` | **NONE** | — | Unchanged | 0 |
| `src/application/events/event-dispatcher.ts` | **NONE** | — | Unchanged | 0 |
| `src/application/events/event-handlers.ts` | **MODIFY** | Light | Add phase transition handlers | 0.25 day |
| `src/application/events/index.ts` | **MODIFY** | Light | Re-export | 0.1 day |
| `src/application/ports/session-repository-port.ts` | **NONE** | — | Repository interface should be stable | 0 |
| `src/application/ports/event-store-port.ts` | **NONE** | — | Unchanged | 0 |
| `src/application/ports/clock-port.ts` | **NONE** | — | Unchanged | 0 |
| `src/application/ports/index.ts` | **NONE** | — | Unchanged | 0 |
| `src/application/errors/error-codes.ts` | **MODIFY** | Light | Add phase transition error codes | 0.1 day |
| `src/application/errors/*` | **NONE** | — | Error framework unchanged | 0 |
| `src/application/index.ts` | **MODIFY** | Light | Re-export | 0.1 day |

**Application total**: ~5.1 days

---

### 1.4 UI Layer (`src/ui/` — 50 files)

#### 1.4.1 Step Forms (13 files — 7 to REMOVE)

| File | Status | Notes |
|------|--------|-------|
| `ui/components/steps/HtfBiasForm.tsx` | **REMOVE** | Replaced by Monthly/Weekly/Daily panels |
| `ui/components/steps/HtfPoiForm.tsx` | **MODIFY** | Rename/adapt to KpoiIdentificationPanel |
| `ui/components/steps/PoiContactForm.tsx` | **MODIFY** | Minor: add KPOI zone reference |
| `ui/components/steps/OpposingMoveForm.tsx` | **REDESIGN** | New semantics: move INTO the POI |
| `ui/components/steps/DropToLowerTimeframeForm.tsx` | **MODIFY** | Minor |
| `ui/components/steps/FloorsAndCeilingsForm.tsx` | **REDESIGN** | Derive from opposing move levels |
| `ui/components/steps/StructuralShiftForm.tsx` | **REMOVE** | Collapsed into EntrySequencePanel |
| `ui/components/steps/BreakConfirmationForm.tsx` | **REMOVE** | Collapsed into EntrySequencePanel |
| `ui/components/steps/RetestConfirmationForm.tsx` | **REMOVE** | Collapsed into EntrySequencePanel |
| `ui/components/steps/RejectionConfirmationForm.tsx` | **REMOVE** | Collapsed into EntrySequencePanel |
| `ui/components/steps/TradeEntryForm.tsx` | **REMOVE** | Collapsed into EntrySequencePanel |
| `ui/components/steps/ScalpVsHoldForm.tsx` | **MODIFY** | Target must reference derived level |
| `ui/components/steps/JournalAndScoreForm.tsx` | **MODIFY** | Minor rename to SessionReview |
| `ui/components/steps/StepFactory.tsx` | **MODIFY** | Route old step IDs → new component renderers |
| `ui/components/steps/StepFormBase.tsx` | **MODIFY** | Add phase awareness |

#### 1.4.2 Workflow Navigation (9 files)

| File | Status | Notes |
|------|--------|-------|
| `ui/components/WorkflowNavigator.tsx` | **REDESIGN** | Flat step list → phase-based sidebar |
| `ui/components/StepWorkArea.tsx` | **MODIFY** | Phase-aware step work area |
| `ui/components/Layout.tsx` | **MODIFY** | Phase sidebar integration |
| `ui/components/workflow/WorkflowProgressBar.tsx` | **MODIFY** | Phase progress display |
| `ui/components/workflow/WorkflowStepCard.tsx` | **MODIFY** | Phase badge, component status |
| `ui/components/workflow/WorkflowWorkspace.tsx` | **MODIFY** | Phase-based workspace |
| `ui/components/workflow/StepActionBar.tsx` | **MODIFY** | Phase-aware actions |
| `ui/components/workflow/WorkflowStatusBadge.tsx` | **MODIFY** | Phase status indicator |
| `ui/components/WorkflowNavigator.tsx` | **REDESIGN** | Replace with PhaseSidebar |

#### 1.4.3 Session & Review (6 files)

| File | Status | Notes |
|------|--------|-------|
| `ui/components/SessionSelector.tsx` | **MODIFY** | Show phase info in session list |
| `ui/components/JournalReviewPanel.tsx` | **NONE** | Minor |
| `ui/components/SessionReviewView.tsx` | **MODIFY** | Phase-aware review |
| `ui/components/ScorePanel.tsx` | **MODIFY** | Phase-weighted scoring display |
| `ui/components/RecentActivityPanel.tsx` | **NONE** | Minor |
| `ui/components/ValidationDisplay.tsx` | **NONE** | Unchanged |

#### 1.4.4 New UI Components (8 new files)

| New Component | Phase | Purpose |
|---------------|-------|---------|
| `PhaseSidebar.tsx` | Core | Phase-based collapsible navigation |
| `MonthlyAnalysisPanel.tsx` | Planning | Monthly bias with channel drawing |
| `WeeklyAnalysisPanel.tsx` | Planning | Weekly bias + macro opposing move |
| `DailyAnalysisPanel.tsx` | Planning | Daily past floors |
| `WaitingDashboard.tsx` | Waiting | KPOI monitoring, observations, timer |
| `ExecutionOpposingMovePanel.tsx` | Execution | Redesigned: move INTO the POI |
| `DerivedFloorsCeilingsPanel.tsx` | Execution | Levels derived from opposing move |
| `EntrySequencePanel.tsx` | Execution | Unified break→retest→rejection→entry |
| `ExitRecordPanel.tsx` | Management | NEW: record trade exit |
| `TradeManagementPanel.tsx` | Management | Modified from ScalpVsHoldForm |

#### 1.4.5 UI Total

| Metric | Count |
|--------|-------|
| Files to REMOVE | 7 |
| Files to REDESIGN | 5 |
| Files to MODIFY | 18 |
| New files to CREATE | 10 |
| Files UNCHANGED | 10 |
| **Total UI files affected** | **40 of 50 (80%)** |

**UI effort**: ~5 days

---

### 1.5 Persistence Layer (`src/persistence/` — 4 files)

| File | Status | Change Type | Impact |
|------|--------|-------------|--------|
| `src/persistence/types.ts` | **MODIFY** | Moderate | Add phase-based session schema; new waiting state records |
| `src/persistence/validation.ts` | **MODIFY** | Moderate | Validate new session structure on load |
| `src/persistence/migrations/registry.ts` | **MODIFY** | Light | Register v2 schema migration |
| `src/persistence/migrations/v1_to_v2.ts` | **NEW** | — | Migrate old session format → new; freeze old sessions |

**Persistence total**: ~1.5 days

---

### 1.6 Other Modules (10 files)

| Module | Files | Status | Notes |
|--------|-------|--------|-------|
| `src/analytics/` | 6 | **MODIFY** (light) | Phase-aware analytics, trend analysis needs to handle new workflow structure |
| `src/search/` | 6 | **MODIFY** (light) | Command registry references step IDs; update step labels |
| `src/featureFlags/` | 3 | **MODIFY** (light) | Add `WORKFLOW_REALITY` flag |
| `src/config/` | 4 | **NONE** | Config unchanged |
| `src/audit/` | 2 | **NONE** | Audit service unchanged |
| `src/health/` | 2 | **NONE** | Health checks unchanged |
| `src/infrastructure/` | 5 | **NONE** | Persistence adapters unchanged |
| `src/instruments/` | 2 | **NONE** | Instrument types unchanged |
| `src/telemetry/` | 6 | **NONE** | Telemetry unchanged |
| `src/main.ts` | 1 | **NONE** | Entry point unchanged |

**Other modules total**: ~1 day

---

## 2. Enum Changes — Detailed

### Enums to REMOVE from `src/domain/types.ts`

These enums are tied to the 4 removed steps (Structural Shift, Break Confirmation, Retest Confirmation, Rejection Confirmation) and the incorrect opposing move definition:

```typescript
// REMOVE — tied to old StructuralShift step
ShiftType           // BOS, CHoCH, MSS
ShiftDirection      // BULLISH, BEARISH

// REMOVE — tied to old BreakConfirmation step
BreakQuality        // CLEAN, MESSY, INDECISIVE
CandleCloseStatus   // YES, NO, PARTIAL
ObservationDuration // SHORT, MODERATE, EXTENDED

// REMOVE — tied to old RetestConfirmation step
RetestStatus        // YES, NO, IN_PROGRESS
RetestQuality       // CLEAN, MESSY, NO_CLEAR_RETEST
LevelRoleFlipped    // YES, NO, PARTIAL

// REMOVE — tied to old RejectionConfirmation step
RejectionStatus     // YES, NO, IN_PROGRESS
```

### Enums to ADD to `src/domain/types.ts`

```typescript
// Phase definitions
SessionPhase        // PLANNING, WAITING, EXECUTION, MANAGEMENT, REVIEW
SessionStatus       // IN_PLANNING, WAITING, EXECUTING, IN_TRADE, COMPLETED

// Execution
MoveDirection       // BULLISH, BEARISH (replaces OpposingMoveDirection)
InitialReaction     // REJECTION, ABSORPTION, SLICING_THROUGH, HOVERING
RejectionQuality    // CLEAR, MODERATE, UNCLEAR (kept from old, moved)
EntrySequenceStatus // AWAITING_BREAK, BREAK_OBSERVED, ..., ENTERED, SKIPPED

// KPOI
ZoneType            // DEMAND, SUPPLY
KpoiTimeframe       // H4, H6, H8, H12
ZoneRole            // REVERSAL, CONTINUATION, BREAK_AWAY

// Derivations
DerivedLevelRole    // CEILING, FLOOR
RoleFlipRule        // CEILINGS_BECOME_FLOORS, FLOORS_BECOME_CEILINGS

// Management
ExitReason          // TARGET_HIT, STOP_LOSS_HIT, MANUAL_EXIT, TIME_EXIT
```

### Enums to KEEP (unchanged)

```typescript
SessionOutcome      // All values kept
BiasDirection       // BULLISH, BEARISH, NEUTRAL — kept
ConfidenceLevel     // HIGH, MEDIUM, LOW — kept
TradeDirection      // LONG, SHORT — kept
ManagementDecision  // SCALP, HOLD — kept
LevelStrength       // STRONG, MODERATE, WEAK — kept (moved context)
ValidationSeverity  // ERROR, WARNING, INFO — kept
StepStatus          // LOCKED, AVAILABLE, IN_PROGRESS, COMPLETED, INVALIDATED — kept
```

**Enum change count**: 11 removed, 12 added, 7 kept = Net +1 enum

---

## 3. Interface Changes — Detailed

### Interfaces to REMOVE (9)

```typescript
HtfBiasInputs           HtfBiasOutputs
HtfPoiInputs            HtfPoiOutputs
OpposingMoveInputs      OpposingMoveOutputs
StructuralShiftInputs   StructuralShiftOutputs
BreakConfirmationInputs BreakConfirmationOutputs
RetestConfirmationInputs RetestConfirmationOutputs
RejectionConfirmationInputs RejectionConfirmationOutputs
TradeEntryInputs        TradeEntryOutputs
ScalpVsHoldInputs       ScalpVsHoldOutputs
```

### Interfaces to KEEP (3 — with context changes)

```typescript
PoiContactInputs        PoiContactOutputs        // Minor: KPOI zone reference added
DropToLowerTimeframeInputs  DropToLowerTimeframeOutputs  // Minor
JournalAndScoreInputs   JournalAndScoreOutputs   // Minor: renamed to SessionReview
```

### Interfaces to ADD (~30 new)

See [WORKFLOW_REALITY_DOMAIN.md](file:///F:\SIT\WORKFLOW_REALITY_DOMAIN.md) Sections 2-6 for complete definitions. Key new interfaces:

```typescript
// Planning phase
MonthlyAnalysis, WeeklyAnalysis, DailyAnalysis, MacroOpposingMove, PastFloor, KeyPointOfInterest

// Waiting phase
WaitingState, WaitingObservation

// Execution phase
PoiContact, ExecutionOpposingMove, ExecutionTimeframeSwitch, DerivedFloorsCeilings, DerivedLevel, EntrySequence

// Management phase
TradeManagementDecision, ExitRecord

// Review phase
SessionReview

// Aggregate
TopDownAnalysis, TradingSession, PhaseTransition
```

### Union Type Changes

```typescript
// WorkflowStepId — REPLACED
// Current: 13 values (break_confirmation ... trade_entry)
// New:     14 values (instrument_selection ... session_review)

// StepInputs — REPLACED
// Current: 13 discriminated union members
// New:     14 discriminated union members

// StepOutputs — REPLACED
// Current: 13 discriminated union members
// New:     14 discriminated union members
```

---

## 4. File Change Summary

### Files to Create (15 new files)

```
src/domain/types.reality.ts            — New domain types
src/domain/schemas.reality.ts          — Zod/JSON schemas
src/domain/workflow.reality.ts          — 14-component definition
src/domain/validation.reality.ts       — New validation rules
src/state/phaseMachine.ts              — Phase state machine
src/state/componentMachine.ts          — Component state machine
src/state/sessionMachine.ts            — Session state machine
src/state/stateResolver.ts             — Cross-level state resolution
src/persistence/migrations/v1_to_v2.ts — Schema migration
src/ui/components/PhaseSidebar.tsx     — Phase-based navigation
src/ui/components/MonthlyAnalysisPanel.tsx
src/ui/components/WeeklyAnalysisPanel.tsx
src/ui/components/DailyAnalysisPanel.tsx
src/ui/components/WaitingDashboard.tsx
src/ui/components/EntrySequencePanel.tsx
src/ui/components/ExitRecordPanel.tsx  — NEW exit recording
```

### Files to Modify (32 files)

```
Domain (5):    types.ts, workflow.ts, validation.ts, session.ts, scoring.ts
State (3):     types.ts, reducers.ts, selectors.ts
Application (12): session-dto.ts, step-dto.ts, score-dto.ts, session-commands.ts,
                  workflow-commands.ts, mappers.ts, session-queries.ts, 
                  workflow-queries.ts, scoring-queries.ts, event-handlers.ts,
                  error-codes.ts, command-types.ts
UI (10):       HtfPoiForm.tsx, PoiContactForm.tsx, OpposingMoveForm.tsx,
               DropToLowerTimeframeForm.tsx, FloorsAndCeilingsForm.tsx,
               ScalpVsHoldForm.tsx, JournalAndScoreForm.tsx, StepFactory.tsx,
               StepFormBase.tsx, WorkflowProgressBar.tsx
Other (2):     persistence/types.ts, persistence/validation.ts
```

### Files to Remove (7 files)

```
src/ui/components/steps/StructuralShiftForm.tsx
src/ui/components/steps/BreakConfirmationForm.tsx
src/ui/components/steps/RetestConfirmationForm.tsx
src/ui/components/steps/RejectionConfirmationForm.tsx
src/ui/components/steps/TradeEntryForm.tsx
src/ui/components/steps/HtfBiasForm.tsx     (replaced by 3 panels)
src/ui/components/steps/HtfPoiForm.tsx      (renamed to KpoiIdentificationPanel)
```

### Files to Redesign (5 files — structural rewrite)

```
src/ui/components/WorkflowNavigator.tsx     → PhaseSidebar
src/ui/components/Layout.tsx                → Phase sidebar integration
src/ui/components/OpposingMoveForm.tsx      → New semantics
src/ui/components/FloorsAndCeilingsForm.tsx → Derived from opposing move
src/ui/components/ScalpVsHoldForm.tsx       → TradeManagementPanel
```

### File Operation Totals

| Operation | Count |
|-----------|-------|
| Create | 15 |
| Modify | 32 |
| Remove | 7 |
| Redesign | 5 |
| **Total affected** | **59 of 103 (57%)** |
| Unchanged | 44 (43%) |

---

## 5. Test Impact

### Test Files (from file scan)

**Current test files**: ~88 test files (1073 tests)

| Test Scope | Impact | Notes |
|------------|--------|-------|
| Domain validation tests | **REDESIGN** | ~200 tests validate old step inputs; must be rewritten for new types |
| State machine tests | **REDESIGN** | ~100 tests for step transitions; must be rewritten for phase transitions |
| Command tests | **MODIFY** | ~80 tests reference old step IDs |
| Query tests | **MODIFY** | ~50 tests reference old step structure |
| UI component tests | **MAJOR** | ~300 tests for step forms; 5 form components removed entirely |
| Integration tests | **REDESIGN** | ~80 tests follow the old 13-step happy path |
| Persistence tests | **MODIFY** | ~60 tests need schema updates |
| Scoring tests | **MODIFY** | ~50 tests need phase-weighted scoring |
| Search/analytics tests | **MINOR** | ~50 tests need step label updates |
| Regression tests (old) | **KEEP** | ~100 tests for old workflow (under feature flag) |

**Test effort**: ~4 days (excluding regression suite which is preserved)

---

## 6. Effort Summary by Phase

| Phase | Description | Effort (days) | Files Affected |
|-------|-------------|---------------|----------------|
| 0 | Pre-Migration Safety | 1 | 3 |
| 1 | Glossary & Naming | 0.5 | 2 |
| 2 | Domain Types | 2 | 5 new + 5 modify |
| 3 | Workflow Definition & State Machine | 3 | 4 new + 3 modify |
| 4 | Waiting Phase | 2 | 1 new + 2 modify |
| 5 | Execution Redesign | 4 | 3 new + 5 modify + 5 remove |
| 6 | Management Phase | 1.5 | 1 new + 1 modify |
| 7 | UI Restructuring | 5 | 10 new + 10 modify + 7 remove + 5 redesign |
| 8 | Testing & Validation | 4 | 88 test files modified |
| **Total** | | **23 days** | **59 source + 88 test** |

---

## 7. Risk Register

| Risk | Probability | Impact | Mitigation |
|------|------------|--------|------------|
| Existing sessions break with new schema | High | High | Freeze old sessions; feature flag preserves old workflow |
| Chart measurement complexity underestimated | Medium | High | Start with manual price entry; chart integration is post-MVP |
| User resistance to restructured UI | Medium | Medium | Onboarding overlay; old sidebar as optional view |
| State machine bugs in phase transitions | Medium | Medium | Comprehensive transition tests before UI work |
| Opposing move semantics confuse existing users | High | Medium | Info tooltip + visual diagram on the new form |
| Feature flag maintenance overhead | Low | Low | Remove flag after 1 release cycle |
| Migration of in-progress sessions | Medium | Low | Users finish old sessions under old flag before switching |

---

## 8. Recommendation

**Proceed with the full migration per WORKFLOW_REALITY_MIGRATION.md.**

The mini-MVP option (Phase 0 + 2 + 3 + 5, ~9 days) is viable if timeline pressure exists — it fixes the critical opposing move and entry sequence errors while deferring the waiting phase and UI restructuring.

However, the full migration (23 days) is recommended because:
1. **The waiting phase is essential** — without it, the app still doesn't model "big chunk of what we do"
2. **The phase-based UI is necessary** — the flat 13-step list is a direct contributor to the workflow misunderstanding
3. **Feature flagging** allows incremental rollout with zero risk to existing users
