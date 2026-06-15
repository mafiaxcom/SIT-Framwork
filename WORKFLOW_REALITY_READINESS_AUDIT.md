# Workflow Reality — Implementation Readiness Audit (Certification)

**Auditor**: Sisyphus  
**Date**: 2026-06-14  
**Audit Scope**: Full-stack pre-migration readiness — domain, state, application, UI, persistence, tests  
**Reference Documents**:
- WORKFLOW_REALITY_SPEC.md — Canonical mentor workflow specification
- WORKFLOW_REALITY_DOMAIN.md — Domain type definitions
- WORKFLOW_REALITY_STATEMACHINE.md — State machine specification
- WORKFLOW_REALITY_UI.md — UI restructuring specification
- WORKFLOW_REALITY_MIGRATION.md — Implementation roadmap
- BREAKING_CHANGE_REPORT.md — Module-level impact analysis
- `src/domain/types.ts`, `src/domain/workflow.ts`, `src/domain/validation.ts`
- `src/domain/session.ts`, `src/domain/scoring.ts`, `src/domain/events.ts`
- `src/state/types.ts`, `src/state/reducers.ts`, `src/state/selectors.ts`
- `src/application/dtos/*`, `src/application/commands/*`

---

## 1. Current-vs-Target Workflow Matrix

### Mapping: Every existing step → target phase/stage

| Current Step | Target Phase | Target Stage | Action | Migration Impact |
|---|---|---|---|---|
| 1. HTF Bias | **A: Planning** | Monthly Analysis, Weekly Analysis, Daily Analysis | **REMOVE** (split into 3 panels) | High — one form becomes three; all validation, state, persistence, and UI code for HTF Bias must be replaced |
| 2. HTF POI | **A: Planning** | KPOI Identification | **MODIFY** (rename, constrain) | Medium — rename from "HTF POI" to "KPOI"; add H4/H8 timeframe constraint; add zone type, order block, and past-floor association |
| 3. POI Contact | **C: Execution** | POI Contact | **KEEP** (minor refine) | Low — add KPOI zone reference; contact semantics unchanged |
| 4. Opposing Move | **C: Execution** | Execution Opposing Move | **REDEFINE** (semantics change) | **CRITICAL** — current definition ("counter-trend move AT the POI") is wrong; must become "the movement INTO the POI"; validation, state, and UI all change |
| 5. Drop To M15/M30 | **C: Execution** | Drop to Execution TF | **KEEP** (minor) | Low — same form, potentially stricter validation |
| 6. Floors & Ceilings | **C: Execution** | Derived Floors & Ceilings | **REDEFINE** (origin change) | **CRITICAL** — levels are NOT independent support/resistance; they derive from the opposing move's price action (ceilings that become floors); new TypeScript types, new validation, new UI form |
| 7. Structural Shift | **C: Execution** | → collapsed into Entry Sequence | **REMOVE** | Medium — this step does not exist in the mentor's workflow; all code for StructuralShiftForm + handlers + validators + state removed |
| 8. Break Confirmation | **C: Execution** | → collapsed into Entry Sequence | **REMOVE** | Medium — merged into Entry Sequence's internal progression |
| 9. Retest Confirmation | **C: Execution** | → collapsed into Entry Sequence | **REMOVE** | Medium — merged into Entry Sequence's internal progression |
| 10. Rejection Confirmation | **C: Execution** | → collapsed into Entry Sequence | **REMOVE** | Medium — merged into Entry Sequence's internal progression |
| 11. Trade Entry | **C: Execution** | → collapsed into Entry Sequence | **REMOVE** (standalone) | Medium — entry parameters become the terminal event of the unified Entry Sequence |
| 12. Scalp vs Hold | **D: Management** | Trade Management Decision | **MODIFY** | Low — add level-referenced target; otherwise same semantics |
| 13. Journal & Score | **E: Review** | Session Review | **KEEP** (rename) | Low — rename; add Exit Record reference; scoring formula adapts to phase-based structure |

### New Stages (no current equivalent)

| Target Phase | Target Stage | Origin | Impact |
|---|---|---|---|
| **A: Planning** | Instrument Selection | Mentor transcript | Low — simple instrument picker, currently embedded in HTF Bias |
| **A: Planning** | Monthly Analysis | Mentor transcript: "I always start every analysis on the monthly timeframe" | **High** — new form with channel boundaries, bias, position-in-channel |
| **A: Planning** | Weekly Analysis + Macro Opposing Move | Mentor transcript: "I also look at what the opposing move could be" | **High** — identifies the WEEKLY-LEVEL macro opposing move (distinct from execution-level) |
| **A: Planning** | Daily Analysis + Past Floors | Mentor transcript: "Whatever past flaws I spot, I mark them" | **High** — identifies past floors within the macro opposing move |
| **B: Waiting** | Waiting/Monitoring State | Mentor transcript: "Big chunk of what we do is just wait" | **High** — entirely new session-level state with observation log, timer, price proximity |
| **D: Management** | Exit Record | Missing from current app | Low — simple form with exit price, reason, R:R computation |

### Workflow Change Summary

| Metric | Current | Target | Delta |
|---|---|---|---|
| Total steps/stages | 13 | 13 components + 1 monitoring state | +1 (net neutral; restructuring) |
| Phases | 0 (flat) | 5 (Planning, Waiting, Execution, Management, Review) | +5 |
| Removed steps | — | 6 (HTF Bias as single step, Structural Shift, Break, Retest, Rejection, standlone Trade Entry) | -6 |
| Added stages | — | 4 (Instrument Selection, Monthly Analysis, Weekly Analysis, Daily Analysis, Waiting State, Exit Record) | +6 |
| Modified | — | 3 (HTF POI→KPOI, Scalp vs Hold→Trade Mgmt, Journal→Review) | 3 |
| Kept | — | 2 (POI Contact, Drop to M15/M30) | 2 |
| Redefined | — | 2 (Opposing Move, Floors & Ceilings) | **CRITICAL** |

---

## 2. Domain Impact Analysis

### 2.1 Enum Impact

#### Enums to REMOVE (11)

| Enum | File Location | Reason for Removal | Consumed By |
|---|---|---|---|
| `ShiftType` | `types.ts:131` | Structural Shift step removed | 5 validators, 2 scoring consistency checks, 1 form, 1 DTO mapper |
| `ShiftDirection` | `types.ts:137` | Structural Shift step removed | Same consumers as ShiftType |
| `BreakQuality` | `types.ts:142` | Break Confirmation step removed | 2 validators, 1 form, 1 mapper |
| `CandleCloseStatus` | `types.ts:148` | Break Confirmation step removed | 2 validators, 1 form |
| `ObservationDuration` | `types.ts:154` | Break Confirmation step removed | 2 validators, 1 form |
| `RetestStatus` | `types.ts:160` | Retest Confirmation step removed | 2 validators, 1 form |
| `RetestQuality` | `types.ts:166` | Retest Confirmation step removed | 1 validator, 1 form |
| `LevelRoleFlipped` | `types.ts:172` | Retest Confirmation step removed | 1 validator, 1 form |
| `RejectionStatus` | `types.ts:178` | Rejection Confirmation step removed | 2 validators, 1 form |
| `OpposingMoveDirection` | `types.ts:119` | Replaced by `MoveDirection` (simpler: UP/DOWN → BULLISH/BEARISH) | 3 validators, 1 form, 1 mapper |
| `PoiLevelType` | `types.ts:200` | Replaced by KPOI zone type system | 2 validators, 1 form, 1 mapper |
| `FloorCeilingType` | `types.ts:216` | Replaced by `DerivedLevelRole` (provenance-based) | 2 validators, 1 form, 1 mapper |

#### Enums to ADD (14)

| Enum | Location (target) | Purpose |
|---|---|---|
| `SessionPhase` | `types.reality.ts` | Phase membership: PLANNING, WAITING, EXECUTION, MANAGEMENT, REVIEW |
| `SessionStatus` (extended) | `types.reality.ts` | Add: IN_PLANNING, WAITING, EXECUTING, IN_TRADE (keep: COMPLETED, ABANDONED) |
| `ZoneType` | `types.reality.ts` | KPOI zone: DEMAND, SUPPLY |
| `KpoiTimeframe` | `types.reality.ts` | H4, H6, H8, H12 (constrained) |
| `ZoneRole` | `types.reality.ts` | REVERSAL, CONTINUATION, BREAK_AWAY |
| `InitialReaction` | `types.reality.ts` | REJECTION, ABSORPTION, SLICING_THROUGH, HOVERING |
| `MoveDirection` | `types.reality.ts` | BULLISH, BEARISH (replaces OpposingMoveDirection) |
| `DerivedLevelRole` | `types.reality.ts` | CEILING, FLOOR (provenance: original role within the opposing move) |
| `DerivedLevelStatus` | `types.reality.ts` | UNBROKEN, BROKEN, RETESTED |
| `EntrySequenceStatus` | `types.reality.ts` | AWAITING_BREAK, BREAK_OBSERVED, AWAITING_RETEST, RETEST_OBSERVED, AWAITING_REJECTION, REJECTION_OBSERVED, ENTERED, SKIPPED |
| `ExitReason` | `types.reality.ts` | TARGET_HIT, STOP_LOSS_HIT, MANUAL_EXIT, TIME_EXIT |
| `ExecutionCharacter` | `types.reality.ts` | MOMENTUM, GRINDING, ERRATIC, ABSORPTION |
| `MonthlyBias` | `types.reality.ts` | BULLISH, BEARISH, SIDEWAYS (same values as BiasDirection but distinct semantic context) |
| `TrendStructure` | `types.reality.ts` | UPTREND, DOWNTREND, RANGING |

#### Enums to KEEP (8 — unchanged)

| Enum | Reason |
|---|---|
| `BiasDirection` | Values (BULLISH/BEARISH/NEUTRAL) still valid; may be used in new monthly/weekly context |
| `ConfidenceLevel` | HIGH/MEDIUM/LOW still valid |
| `StepStatus` | LOCKED/AVAILABLE/IN_PROGRESS/COMPLETED/INVALIDATED — component state machine uses the same cycle |
| `TradeDirection` | LONG/SHORT — unchanged for entry recording |
| `ManagementDecision` | SCALP/HOLD — unchanged |
| `LevelStrength` | STRONG/MODERATE/WEAK — moved to derived level context |
| `ValidationSeverity` | ERROR/WARNING/INFO — unchanged |
| `SessionOutcome` | All 5 values — unchanged |

**Enum net change**: 11 removed + 14 added + 8 kept = **30 total enums** (was 30 total, is 30 total — same count, different composition)

### 2.2 Interface Impact

#### Interfaces to REMOVE (18 — 9 input + 9 output)

| Interface | Lines | Reason |
|---|---|---|
| `HtfBiasInputs` | types.ts:258 | Replaced by TopDownAnalysis cascade (3+ interfaces) |
| `HtfBiasOutputs` | types.ts:395 | Same |
| `HtfPoiInputs` | types.ts:268 | Replaced by KeyPointOfInterest |
| `HtfPoiOutputs` | types.ts:401 | Same |
| `OpposingMoveInputs` | types.ts:286 | Redefined semantics |
| `OpposingMoveOutputs` | types.ts:412 | Same |
| `FloorsAndCeilingsInputs` | types.ts:305 | Redefined as derived from opposing move |
| `FloorsAndCeilingsOutputs` | types.ts:426 | Same |
| `StructuralShiftInputs` | types.ts:313 | Removed (collapsed) |
| `StructuralShiftOutputs` | types.ts:432 | Same |
| `BreakConfirmationInputs` | types.ts:324 | Removed (collapsed) |
| `BreakConfirmationOutputs` | types.ts:439 | Same |
| `RetestConfirmationInputs` | types.ts:334 | Removed (collapsed) |
| `RetestConfirmationOutputs` | types.ts:445 | Same |
| `RejectionConfirmationInputs` | types.ts:345 | Removed (collapsed) |
| `RejectionConfirmationOutputs` | types.ts:453 | Same |
| `TradeEntryInputs` | types.ts:356 | Removed (collapsed) |
| `TradeEntryOutputs` | types.ts:461 | Same |
| `ScalpVsHoldInputs` | types.ts:370 | Replaced by TradeManagementDecision |
| `ScalpVsHoldOutputs` | types.ts:473 | Same |
| `PoiLevel` | types.ts:239 | Replaced by KPOI zone system |
| `FloorCeilingLevel` | types.ts:246 | Replaced by DerivedLevel |

#### Interfaces to ADD (~32)

See WORKFLOW_REALITY_DOMAIN.md Sections 2-6 for complete definitions. Key groups:

| Group | Interfaces | Count |
|---|---|---|
| Planning | `InstrumentSelection`, `MonthlyAnalysis`, `WeeklyAnalysis`, `DailyAnalysis`, `MacroOpposingMove`, `PastFloor`, `KeyPointOfInterest`, `TopDownAnalysis` | 8 |
| Waiting | `WaitingState`, `WaitingObservation` | 2 |
| Execution | `PoiContact`, `ExecutionOpposingMove`, `ExecutionTimeframeSwitch`, `DerivedLevel`, `DerivedFloorsCeilings`, `EntrySequence` | 6 |
| Management | `TradeManagementDecision`, `ExitRecord` | 2 |
| Review | `SessionReview` | 1 |
| Session Aggregate | `TradingSession`, `PhaseTransition`, `PriceRange` | 3 |
| **Total** | | **~22 (net new)** |

#### Interfaces to KEEP (3 — with modifications)

| Interface | Modification |
|---|---|
| `PoiContactInputs` | Add KPOI zone reference field; keep all existing fields |
| `DropToLowerTimeframeInputs` | Keep as-is (lower timeframe validation may tighten to M15/M30 only) |
| `JournalAndScoreInputs` | Rename to SessionReviewInputs; add phase reflection field |

#### Core Aggregate Interface Change

| Current | Target | Break |
|---|---|---|
| `AnalysisSession` with `steps: WorkflowStep[]` (13 flat) | `TradingSession` with `topDownAnalysis`, `waitingState`, `poiContact`, `entrySequence`, etc. | **BREAKING** — full structural change |
| `WorkflowStep` (per-step entity) | `ComponentState` (per-component) | **BREAKING** — renamed, different fields |
| `SessionStatus.IN_PROGRESS | COMPLETED | ABANDONED` | `PLANNING | WAITING | EXECUTING | IN_TRADE | COMPLETED | ABANDONED` | **BREAKING** — 3 states become 6 |

### 2.3 Polymorphic Union Type Impact

```typescript
// StepInputs — CHANGES FROM:
type StepInputs =
  | { stepId: 'htf_bias'; data: HtfBiasInputs }
  | { stepId: 'htf_poi'; data: HtfPoiInputs }
  | ...
  // 13 members total

// TO:
type ComponentInputs =
  | { componentId: 'monthly_analysis'; data: MonthlyAnalysisInputs }
  | { componentId: 'weekly_analysis'; data: WeeklyAnalysisInputs }
  | { componentId: 'daily_analysis'; data: DailyAnalysisInputs }
  | { componentId: 'kpoi_identification'; data: KpoiIdentificationInputs }
  | { componentId: 'execution_opposing_move'; data: ExecutionOpposingMoveInputs }
  | ...
  // 14 members total
```

**Every dispatch site** that switches on `StepInputs` / `StepOutputs` breaks:
- `validation.ts` — `STEP_VALIDATORS` dispatch (13 functions → 12 functions)
- `scoring.ts` — `calculatePerStepQuality` iterates session steps (13 → 12 components)
- `session.ts` — `createSession`, `completeStep`, all iterate 13 steps
- `reducers.ts` — step state management
- `ui/components/steps/StepFactory.tsx` — form component routing
- `application/commands/mappers.ts` — domain → DTO mapping
- All DTO types that contain step data

### 2.4 DTO Impact

| DTO | Impact | Reason |
|---|---|---|
| `SessionDTO` | **BREAKING** | `status` enum expands (IN_PROGRESS → PLANNING/WAITING/EXECUTING/IN_TRADE); `steps` → phase-based structure; add `currentPhase`, `phaseProgress` |
| `StepDTO` | **BREAKING** | `stepId` values change; `sequenceNumber` scope becomes per-phase; add `phase` field |
| `ScoreDTO` | **BREAKING** | `perStepScores` keyed by new component IDs; scoring weights change for phase-based structure |
| `SessionSummaryDTO` | **BREAKING** | `currentStepId` → `currentPhase` + `currentComponentId`; `totalSteps` semantic changes |
| `ValidationResultDTO` | **NONE** | Structure unchanged — only step IDs in messages change |
| `JournalDTO` | **NONE** | Unchanged |

### 2.5 Validation Impact

#### Validators to REMOVE (5)

| Function | Lines | For Step | Reason |
|---|---|---|---|
| `validateStructuralShiftInputs` | validation.ts:414 | structural_shift | Step removed |
| `validateBreakConfirmationInputs` | validation.ts:468 | break_confirmation | Step removed |
| `validateRetestConfirmationInputs` | validation.ts:532 | retest_confirmation | Step removed |
| `validateRejectionConfirmationInputs` | validation.ts:576 | rejection_confirmation | Step removed |
| `validateTradeEntryInputs` | validation.ts:620 | trade_entry | Collapsed into entry sequence |

#### Validators to MODIFY (5)

| Function | Modification |
|---|---|
| `validateHtfBiasInputs` | **REMOVE entirely** — replaced by monthly/weekly/daily validators |
| `validateHtfPoiInputs` | **REDESIGN** → `validateKpoiInputs` — H4/H8 constraint, zone type, order block, past-floor reference |
| `validateOpposingMoveInputs` | **REDESIGN** → `validateExecutionOpposingMoveInputs` — new semantics (move INTO POI) |
| `validateFloorsAndCeilingsInputs` | **REDESIGN** → `validateDerivedFloorsCeilingsInputs` — derived from opposing move levels |
| `validateScalpVsHoldInputs` | **MODIFY** → `validateTradeManagementDecision` — add target level reference validation |

#### Validators to KEEP (2)

| Function | Modification |
|---|---|
| `validatePoiContactInputs` | KEEP — minor: add KPOI zone reference |
| `validateDropToLowerTimeframeInputs` | KEEP — potentially tighten to M15/M30 only |
| `validateJournalAndScoreInputs` | KEEP — rename to `validateSessionReviewInputs` |

#### Validators to ADD (10+ new)

| New Validator | For Component | Rules (from WORKFLOW_REALITY_DOMAIN.md §7) |
|---|---|---|
| `validateInstrumentSelection` | Instrument Selection | Non-empty instrument |
| `validateMonthlyAnalysis` | Monthly Analysis | V-MONTHLY-1 through V-MONTHLY-3 |
| `validateWeeklyAnalysis` | Weekly Analysis | V-WEEKLY-1 through V-WEEKLY-3 |
| `validateDailyAnalysis` | Daily Analysis | V-DAILY-1, V-DAILY-2 |
| `validateKpoiInputs` | KPOI Identification | V-KPOI-1 through V-KPOI-4 |
| `validateExecutionOpposingMove` | Execution Opposing Move | V-OPMOVE-1, V-OPMOVE-2 |
| `validateDerivedFloorsCeilings` | Derived F&C | V-FC-1 through V-FC-3 |
| `validateEntrySequence` | Entry Sequence | V-ENTRY-1 through V-ENTRY-5 |
| `validateExitRecord` | Exit Record | V-EXIT-1, V-EXIT-2 |
| `validateSessionReview` | Session Review | V-REVIEW-1, V-REVIEW-2 |

#### Step Validator Dispatch Changes

```typescript
// Current: STEP_VALIDATORS has 13 entries
const STEP_VALIDATORS = {
  htf_bias: ..., htf_poi: ..., poi_contact: ..., opposing_move: ...,
  drop_to_m15_m30: ..., floors_and_ceilings: ..., structural_shift: ...,
  break_confirmation: ..., retest_confirmation: ..., rejection_confirmation: ...,
  trade_entry: ..., scalp_vs_hold: ..., journal_and_score: ...,
};

// Target: COMPONENT_VALIDATORS has 14 entries (mapped to component IDs)
const COMPONENT_VALIDATORS = {
  instrument_selection: ..., monthly_analysis: ..., weekly_analysis: ...,
  daily_analysis: ..., kpoi_identification: ..., poi_contact: ...,
  execution_opposing_move: ..., drop_to_execution_tf: ...,
  derived_floors_ceilings: ..., entry_sequence: ...,
  trade_management: ..., exit_record: ..., session_review: ...,
};
```

**Note**: `waiting` phase has NO validator — it is a session state, not a component.

---

## 3. State Machine Impact Analysis

### 3.1 Current State Machine

The current system manages **65 independent state slots** (13 steps × 5 states) within a flat sequential model:

```
Session: IN_PROGRESS → COMPLETED | ABANDONED

Each step (13 total):
  LOCKED → AVAILABLE → IN_PROGRESS → COMPLETED → [INVALIDATED] → AVAILABLE
```

**Transitions handled in** `src/domain/session.ts`:
- `createSession()` → all steps LOCKED, step 1 AVAILABLE
- `startStep()` → AVAILABLE → IN_PROGRESS
- `completeStep()` → IN_PROGRESS → COMPLETED, next step LOCKED → AVAILABLE
- `abandonStep()` → IN_PROGRESS → AVAILABLE
- `invalidateStep()` → COMPLETED/IN_PROGRESS → INVALIDATED
- `invalidateFromStep()` → cascade: step N COMPLETED→IN_PROGRESS, N+1..13→INVALIDATED
- `abandonSession()` → IN_PROGRESS → ABANDONED
- `completeSession()` → all 13 COMPLETED → COMPLETED

**Hardcoded 13-step assumptions** in session.ts:
- `computeCurrentStepNumber()` — hardcoded `13` as max (line 62)
- `countCompletedSteps()` — checks all steps
- `areAllPriorStepsCompleted()` — sequence-based
- `completeStep()` — `if (nextSequenceNumber > 13)` guard (line 335)
- `invalidateFromStep()` — `for (let i = def.sequenceNumber; i < 13; i++)` (line 489)
- `createSession()` — `index === 0` for first step AVAILABLE, all others LOCKED
- `completeSession()` — `if (completedCount !== 13)` guard (line 188)
- `getSessionProgress()` — `totalSteps = 13` (line 617)

### 3.2 Required State Machine

**Target**: 3-level hierarchy with phase gates:

```
SESSION LEVEL (5 states):
  PLANNING → WAITING → EXECUTING → IN_TRADE → COMPLETED
                                                      ↘ ABANDONED (any phase)

PHASE LEVEL (5 grouped sets):
  Phase A: PLANNING — components: instrument_selection, monthly_analysis, weekly_analysis, daily_analysis, kpoi_identification
  Phase B1: WAITING — session state (no components)
  Phase C: EXECUTION — components: poi_contact, execution_opposing_move, drop_to_execution_tf, derived_floors_ceilings, entry_sequence
  Phase D: MANAGEMENT — components: trade_management, exit_record
  Phase E: REVIEW — component: session_review

COMPONENT LEVEL (13 components):
  Same LOCKED → AVAILABLE → IN_PROGRESS → COMPLETED → INVALIDATED cycle
  BUT: scoped within phase — completing Phase A components does not unlock Phase C components

ENTRY SEQUENCE (special — internal progression within 1 component):
  awaiting_break → break_observed → awaiting_retest → retest_observed →
  awaiting_rejection → rejection_observed → entered | skipped
```

**New transitions required** (not currently in session.ts):

| Transition | Current Support | Gap |
|---|---|---|
| PLANNING → WAITING | Not present | `enterWaitingState()` needs to exist — freezes all Phase A components, starts timer |
| WAITING → EXECUTING | Not present | `reportPriceArrival()` — triggered by user action "Price arrived at KPOI" |
| EXECUTING → IN_TRADE | Replaces `completeStep('trade_entry')` | Entry sequence progression replaces single-step completion |
| IN_TRADE → MANAGEMENT | Not present | `reportExit()` — triggered by trade closure |
| Phase gate | Not present | When Phase A completes, only Phase B1 becomes available; Phase C components remain LOCKED |
| Phase rollback | Not present | If WAITING times out, return to PLANNING (KPOI invalidated) |
| Skip entry | Not present | Entry sequence can SKIP → jump to Review phase |

### 3.3 Waiting-State Requirements

The waiting state has **no equivalent** in the current codebase. It represents a fundamental architectural gap:

| Requirement | Current | Target |
|---|---|---|
| Session status | IN_PROGRESS only | WAITING (distinct from execution) |
| KPOI reference | None stored | KPOI zone bound to session while waiting |
| Duration tracking | Not possible | `enteredAt` timestamp; elapsed time computed |
| Observations | No recording mechanism | Timestamped observation log |
| Price proximity | No computation | Manual price entry → distance from KPOI |
| Timeout/invalidation | No concept | User can declare setup invalid → return to planning |
| Multi-instrument switch | Not supported | Can record other instruments monitored during waiting |

### 3.4 Entry-Sequence Redesign Requirements

**Current**: 5 separate steps (Structural Shift + Break + Retest + Rejection + Trade Entry), each with its own:
- State cycle (LOCKED → AVAILABLE → IN_PROGRESS → COMPLETED)
- Validation rules
- UI form
- Persistence record
- DTO mapping

**Target**: 1 component with internal progression:
- Single state cycle (LOCKED → AVAILABLE → IN_PROGRESS → COMPLETED | SKIPPED)
- Internal progression tracked as `EntrySequence.status` (8 substates)
- 1 unified UI form with collapsible sections
- 1 persistence record
- 1 DTO with progression status

### 3.5 State Machine File Impact

| Current File | Required Action |
|---|---|
| `src/domain/session.ts` | **REDESIGN** — remove `createSession()` (session ID only); remove `completeStep()` (replaced by component completion + phase transition); remove `invalidateFromStep()` (replaced by phase-scoped cascade); add `enterWaitingState()`, `reportPriceArrival()`, `enterEntrySequence()`, `confirmEntry()`, `reportExit()` |
| `src/state/manager.ts` | **MODIFY** — add phase-aware state resolution |
| `src/state/reducers.ts` | **MODIFY** — add phase transition actions; entry sequence progression |
| `src/state/selectors.ts` | **MODIFY** — add phase-aware selectors; waiting state selectors |
| `src/state/types.ts` | **MODIFY** — add phase action types, phase state types |
| `src/state/sessionMachine.ts` | **NEW** — session-level state machine |
| `src/state/phaseMachine.ts` | **NEW** — phase-level state machine |
| `src/state/componentMachine.ts` | **NEW** — component-level state machine |
| `src/state/stateResolver.ts` | **NEW** — cross-level state resolution |

---

## 4. UI Impact Analysis

### 4.1 Session Selector

| Current | Required Change | Breaking? |
|---|---|---|
| Lists sessions with `instrument : timeframe : status` | Add `phase` to session summary row | **Moderate** — status display changes; same list component |
| Status = IN_PROGRESS / COMPLETED / ABANDONED | Status = PLANNING / WAITING / EXECUTING / IN_TRADE / COMPLETED / ABANDONED | **High** — new status icons and labels needed |
| Progress = X/13 steps | Progress = phase-based (e.g., "Planning ✓ 5/5 → Waiting ⏳") | **High** — progress computation changes |
| SessionSummaryDTO.currentStepId | SessionSummaryDTO.currentPhase + currentComponentId | **Breaking** — DTO contract change |

### 4.2 Workflow Navigator (Sidebar)

| Current | Required Change | Breaking? |
|---|---|---|
| Flat 13-step list | Phase-based collapsible list (5 phases, 13 components nested) | **BREAKING** — complete replacement |

**Concrete requirements**:
1. Display 5 phase headers: PLAN, WAIT, EXEC, MGMT, REVIEW
2. Each phase collapsible to show its components
3. Phase status visible (✓ COMPLETE / ◉ ACTIVE / ● WAITING / ○ LOCKED)
4. Component status visible within expanded phases
5. Current component highlighted
6. Transitions: completing the last component of a phase should auto-expand the next phase

### 4.3 Workflow Workspace

| Current | Required Change | Breaking? |
|---|---|---|
| Single step detail panel | Phase-aware workspace; waiting phase shows monitoring dashboard; execution phase shows entry sequence progression | **BREAKING** — workspace renders different content based on phase |

**Concrete requirements**:
1. Phase-aware content rendering
2. Waiting dashboard as a full-view component (not a form panel)
3. Chart panels integrated into analytical components
4. Entry sequence as a unified progression view

### 4.4 Step Forms

| Form | Action | Reason |
|---|---|---|
| `HtfBiasForm.tsx` | **REMOVE** | Replaced by Monthly/Weekly/Daily panels |
| `HtfPoiForm.tsx` | **MODIFY** → `KpoiIdentificationPanel.tsx` | Rename, add H4/H8 constraint, zone type, order block |
| `PoiContactForm.tsx` | **KEEP** (minor) | Add KPOI zone reference |
| `OpposingMoveForm.tsx` | **REDESIGN** | New semantics: "move INTO the POI" — completely different form |
| `DropToLowerTimeframeForm.tsx` | **KEEP** (minor) | Tighten validation |
| `FloorsAndCeilingsForm.tsx` | **REDESIGN** | Derive levels from opposing move; role-flip display |
| `StructuralShiftForm.tsx` | **REMOVE** | Collapsed into EntrySequencePanel |
| `BreakConfirmationForm.tsx` | **REMOVE** | Collapsed into EntrySequencePanel |
| `RetestConfirmationForm.tsx` | **REMOVE** | Collapsed into EntrySequencePanel |
| `RejectionConfirmationForm.tsx` | **REMOVE** | Collapsed into EntrySequencePanel |
| `TradeEntryForm.tsx` | **REMOVE** | Collapsed into EntrySequencePanel |
| `ScalpVsHoldForm.tsx` | **MODIFY** → `TradeManagementPanel.tsx` | Add level-referenced target |
| `JournalAndScoreForm.tsx` | **MODIFY** → `SessionReviewPanel.tsx` | Rename; add phase reflection |
| `StepFactory.tsx` | **MODIFY** | Route old step IDs → new component IDs |

### 4.5 Analytics

Current analytics modules (`src/analytics/`) compute metrics based on:
- Step completion rates (X of 13)
- Step quality scores per step
- Workflow compliance (sequential ordering)

Required changes:
- Phase-level completion rates (replacing step-level)
- Phase-weighted quality scores
- Waiting-time analytics (new metric — how long did trading sessions wait?)
- Entry-sequence efficiency (how many break→retest→rejection completions skipped?)
- All existing `AnalyticsEngine.ts`, `TrendAnalyzer.ts`, `InsightsEngine.ts` references to `WorkflowStepId` break

**Impact**: MODIFY medium — analytics data pipeline uses `WorkflowStepId` as a key. All step references must change to new component IDs. Trend analysis over time must handle schema boundary: old sessions use old step IDs, new sessions use new component IDs.

### 4.6 Session Review (View)

| Current | Required Change | Breaking? |
|---|---|---|
| Displays all 13 steps with status | Displays 5 phases with component details | **MODIFY** moderate — view structure rearranged |
| Shows per-step score | Shows per-component score grouped by phase | **MODIFY** — score data keyed by new IDs |
| Shows flat progress bar | Shows phase-based progress bar | **MODIFY** |

### 4.7 UI Component File Change Summary

| Metric | Count |
|---|---|
| Files to REMOVE | 7 |
| Files to REDESIGN | 5 |
| Files to MODIFY | 12 (forms) + 9 (navigation/workflow) + 6 (session/review) = 27 |
| New files to CREATE | 10 (PhaseSidebar, Monthly/Weekly/Daily panels, WaitingDashboard, etc.) |
| Files UNCHANGED | ~10 (utility components, shared UI primitives) |
| **Total UI files affected** | **~42 of 50 (84%)** |

---

## 5. Test Impact Analysis

### 5.1 Test File Inventory

Based on `npm test` output indicating **1073 tests across 88 test files**, the following classification applies:

### 5.2 Tests to PRESERVE (unchanged)

| Category | Approx Count | Reason |
|---|---|---|
| Old workflow regression tests | ~200 | Feature-flagged old workflow must remain tested |
| Instrument type tests | ~10 | Unchanged |
| Persistence infrastructure tests | ~40 | Storage mechanism unchanged |
| Error framework tests | ~20 | Error types unchanged |
| Telemetry tests | ~15 | Unchanged |
| Session display/selector (old sessions) | ~30 | Old sessions still renderable (read-only) |
| Audit/health tests | ~10 | Unchanged |
| **Preserved subtotal** | **~325** | |

### 5.3 Tests Requiring MODIFICATION

| Current Test | Modification Needed | Approx Count |
|---|---|---|
| Step form validation tests (Step 7-10) | Change validation rules; adapt to entry sequence | ~80 |
| Step form tests (Step 1-2) | Restructure for monthly/weekly/daily cascade | ~60 |
| DTO mapper tests | Map new types | ~40 |
| Command handler tests | Phase-aware commands | ~30 |
| Query handler tests | Phase-aware queries | ~20 |
| Selector tests | Phase-aware selectors | ~15 |
| Scoring tests | Phase-weighted scoring; new component IDs | ~30 |
| Analytics tests | Phase-aware analytics | ~15 |
| UI component tests (navigator) | Phase sidebar | ~20 |
| Entry sequence tests | Unified progression | ~25 |
| Waiting state tests | NEW behavior (see below) | ~25 |
| **Modified subtotal** | | **~360** |

### 5.4 Tests Requiring REMOVAL

| Test File/Focus | Reason | Approx Count |
|---|---|---|
| `StructuralShiftForm.test.tsx` | Component removed | ~15 |
| `BreakConfirmationForm.test.tsx` | Component removed | ~15 |
| `RetestConfirmationForm.test.tsx` | Component removed | ~15 |
| `RejectionConfirmationForm.test.tsx` | Component removed | ~15 |
| `TradeEntryForm.test.tsx` | Collapsed into entry sequence | ~10 |
| `HtfBiasForm.test.tsx` | Replaced | ~15 |
| Old `completeStep('structural_shift')` integration tests | State transition removed | ~10 |
| Old invalidation cascade tests (step-based) | Phase-based cascade replaces | ~10 |
| Old `totalSteps = 13` invariant tests | Changes to component structure | ~5 |
| **Removal subtotal** | | **~110** |

### 5.5 New Tests Required

| New Test Target | Description | Approx Count |
|---|---|---|
| `MonthlyAnalysisPanel.test.tsx` | Form rendering, validation, completion | ~15 |
| `WeeklyAnalysisPanel.test.tsx` | Form rendering, macro opposing move, past floors | ~15 |
| `DailyAnalysisPanel.test.tsx` | Form rendering, past floor identification | ~10 |
| `KpoiIdentificationPanel.test.tsx` | Zone type, H4/H8 constraint, order block | ~15 |
| `WaitingDashboard.test.tsx` | Timer, observations, price proximity, actions | ~20 |
| `ExecutionOpposingMovePanel.test.tsx` | New semantics validation | ~10 |
| `DerivedFloorsCeilingsPanel.test.tsx` | Level derivation, role-flip | ~10 |
| `EntrySequencePanel.test.tsx` | Progression, each substate, skip action | ~25 |
| `ExitRecordPanel.test.tsx` | Form, exit reason validation, R:R computation | ~10 |
| `TradeManagementPanel.test.tsx` | Level-referenced target validation | ~10 |
| Phase transition tests | PLANNING→WAITING→EXECUTING→IN_TRADE→MANAGEMENT→REVIEW | ~20 |
| Session state machine tests | 3-level hierarchy transitions | ~25 |
| Entry sequence progression tests | 8 substates, transitions, guard conditions | ~20 |
| Waiting state tests | Enter/exit waiting, observations, price proximity | ~15 |
| Phase-scoped invalidation tests | Cascade within phase only | ~10 |
| Feature flag routing tests | Old vs new workflow | ~10 |
| **New subtotal** | | **~240** |

### 5.6 Test Effort Summary

| Category | Count | Estimate |
|---|---|---|
| Preserved (unchanged) | ~325 | 0 days |
| Requires modification | ~360 | 2 days |
| Requires removal | ~110 | 0.5 day |
| New tests | ~240 | 2.5 days |
| **Total test impact** | **~710 of 1073 (66%) affected** | **~5 days** |

---

## 6. Migration Sequencing

### 6.1 Safest Implementation Order

The phases from WORKFLOW_REALITY_MIGRATION.md are validated and preserved. The recommended order is:

```
Phase 0: Pre-Migration Safety (1 day)
  └─ No code changes — git tag, schema freeze, feature flag, regression baseline
  └─ Risk: None — pure process/safety work

Phase 1: Glossary & Naming (0.5 day)
  └─ Comments, deprecation notices, type aliases
  └─ Risk: None — zero functional changes

Phase 2: Domain Types (2 days)
  └─ types.reality.ts, schemas.reality.ts — ALL new types
  └─ Risk: Low — new code, not wired; old code untouched
  └─ Gate: TypeScript compiles with new types

Phase 3: State Machine + Workflow Definition (3 days)
  └─ workflow.reality.ts, sessionMachine.ts, phaseMachine.ts, componentMachine.ts, stateResolver.ts
  └─ Risk: Medium — new state machine must mirror old behavior under feature flag
  └─ Gate: All state machine tests pass for both old and new

Phase 4: Waiting Phase (2 days) ─── CAN RUN PARALLEL WITH PHASE 5
  └─ WaitingDashboard, observation log, price proximity
  └─ Risk: Low-Medium — purely additive, no existing code touched
  └─ Gate: Waiting state transitions correct

Phase 5: Execution Redesign (4 days)
  └─ ExecutionOpposingMovePanel, DerivedFloorsCeilingsPanel, EntrySequencePanel
  └─ REMOVE: 5 old forms
  └─ Risk: **HIGHEST** — semantics change for Opposing Move is the most error-prone change
  └─ Gate: Entry sequence works end-to-end with correct semantics

Phase 6: Management Phase (1.5 days)
  └─ TradeManagementPanel (modified), ExitRecordPanel (new)
  └─ Risk: Low — additive + small modification
  └─ Gate: Exit flow complete with R:R computation

Phase 7: UI Restructuring (5 days) ─── MUST RUN AFTER PHASES 4-6
  └─ PhaseSidebar, planning panels, workspace changes
  └─ Risk: High — most visible change, touches 50 files
  └─ Gate: Visual parity with old workflow under feature flag

Phase 8: Testing & Validation (4 days, parallel with all phases)
  └─ New tests throughout
  └─ Risk: Low — continuous
```

### 6.2 Risk Level Per Phase

| Phase | Risk | Rationale | Mitigation |
|---|---|---|---|
| 0: Pre-Migration | **None** | Process-only, no code changes | Feature flag, git tag |
| 1: Glossary | **None** | Comments + deprecation notices | — |
| 2: Domain Types | **Low** | New code, not wired in | TypeScript compilation gate |
| 3: State Machine | **Medium** | New state machine, must not break old | Feature flag isolates; comprehensive transition tests |
| 4: Waiting Phase | **Low-Medium** | Purely additive | No existing code modified |
| 5: Execution Redesign | **HIGH** | Breaking semantics change to Opposing Move | Tooltip/education; thorough tests; old form preserved under flag |
| 6: Management Phase | **Low** | Small modification + additive | — |
| 7: UI Restructuring | **High** | Most visible change, 50 files touched | Feature flag; phase-by-phase rollout |
| 8: Testing | **Low** | Continuous throughout | — |

### 6.3 Dependency Graph

```
Phase 0 ─→ Phase 1 ─→ Phase 2 ─→ Phase 3 ─→ Phase 5 ─→ Phase 6 ─→ Phase 7
                                          ↘          ↗
                                        Phase 4 ───┘
                                                      ↘
                                              Phase 8 (parallel, continuous)
```

**Critical path**: Phase 0 → 1 → 2 → 3 → 5 → 6 → 7 = **17 days**
**Parallelizable**: Phase 4 (after Phase 3, parallel with Phase 5-6)
**Independent testing**: Phase 8 runs throughout

### 6.4 GO / NO-GO Decision

---

## CERTIFICATION VERDICT

## ⚠️ CONDITIONAL GO

**The migration can proceed, subject to the following preconditions:**

### GO Conditions (ALL must be satisfied before Phase 2 begins)

1. [ ] **Feature flag `WORKFLOW_REALITY` exists** and defaults to `false` (preserving current behavior for all existing users)
2. [ ] **Git tag `pre-reality-migration` created** on current codebase state
3. [ ] **Schema version frozen** for all existing session records (marked as schema v1)
4. [ ] **Regression test suite collected** and passing on v1 codebase
5. [ ] **All transcripts re-read** and timestamp citations in WORKFLOW_REALITY_SPEC.md independently verified

### Execution Safeguards

1. **No data migration of existing sessions**. Old sessions remain readable under old workflow. New sessions use new workflow.
2. **Feature flag remains ON for 1 release cycle** after migration completes. Only removed after all users have completed their in-progress sessions under the old workflow.
3. **Phase 5 (Execution Redesign) must include** a prominent tooltip on the Execution Opposing Move form explaining: *"This is the movement OF price INTO the POI — NOT a counter-swing that happened AT it."*
4. **Phase 7 (UI Restructuring) must include** an onboarding overlay explaining the new phase-based navigation.
5. **Phase 8 (Testing) must achieve** 90%+ transition coverage on the new state machine before any UI work begins.

### NO-GO Triggers (any of these blocks migration)

1. Any of the GO conditions above are not met
2. TypeScript compilation of new domain types reveals more than 10 type errors in existing code (indicating deeper coupling than analyzed)
3. Feature flag routing creates circular dependencies between old and new state machines
4. New state machine tests reveal a fundamental design flaw in the phase-gate model (unlikely but must be tested before implementation)

### Recommendation

**Proceed to Phase 0 (Pre-Migration Safety). Do not skip to Phase 2 (Domain Types) until all GO conditions are verified.**

The migration is structurally sound. The codebase has clean separation of concerns (domain/state/application/ui) that maps well to the phase-based architecture. The primary risk is in **Phase 5 — Execution Redesign**, specifically the opposing move semantics change. This single conceptual change affects 2 domain types, 2 validation functions, 2 UI forms, and the scoring consistency checks. It must be implemented with extreme care and thorough testing.

---

## Appendix A: Hardcoded 13-Step Assumptions (Complete List)

Every location in the codebase that assumes exactly 13 steps. These ALL break under the new 14-component system.

| File | Line(s) | Code | Breaks? |
|---|---|---|---|
| `workflow.ts` | 291-295 | `if (steps.length !== 13)` | **YES** |
| `workflow.ts` | 311 | `new Set([1,2,3,4,5,6,7,8,9,10,11,12,13])` | **YES** |
| `workflow.ts` | 391-395 | `if (sequenceNumber < 1 > 13)` bounds check | **YES** |
| `workflow.ts` | 416-418 | `if (nextSequenceNumber > 13)` | **YES** |
| `workflow.ts` | 434-436 | `if (prevSequenceNumber < 1)` | **YES** |
| `workflow.ts` | 446 | `sequenceNumber === 1` | **YES** |
| `workflow.ts` | 453 | `sequenceNumber === 13` | **YES** |
| `session.ts` | 62 | `return 13` (max sequence) | **YES** |
| `session.ts` | 68 | `return steps.filter(...).length` | **YES** (logic, not value) |
| `session.ts` | 122 | `index === 0` for first step | **YES** |
| `session.ts` | 189 | `if (completedCount !== 13)` | **YES** |
| `session.ts` | 334-336 | `if (nextSequenceNumber <= 13)` | **YES** |
| `session.ts` | 345 | `isLastWorkflowStep(stepId)` | **YES** |
| `session.ts` | 489 | `for (let i = def.sequenceNumber; i < 13; i++)` | **YES** |
| `session.ts` | 617 | `totalSteps = 13` | **YES** |
| `scoring.ts` | 29 | `const TOTAL_STEPS = 13` | **YES** |
| `scoring.ts` | 57-71 | `DEFAULT_MINIMUM_TIME_SECONDS` — keys are 13 WorkflowStepIds | **YES** |
| `types.ts` | 47-60 | `WorkflowStepId` union (13 values) | **YES** |
| `types.ts` | 494-507 | `StepInputs` union (13 members) | **YES** |
| `types.ts` | 509-522 | `StepOutputs` union (13 members) | **YES** |
| `types.ts` | 553 | `steps: WorkflowStep[]` (with 13-step invariant comment) | **YES** |
| `validation.ts` | 821-835 | `STEP_VALIDATORS` (13 entries) | **YES** |
| `session-dto.ts` | 62 | `All 13 workflow steps` (comment + logic) | **YES** |
| `session-dto.ts` | 80 | `totalSteps (always 13)` | **YES** |
| `session-summary-dto.ts` | 45 | `totalSteps (always 13)` | **YES** |

**Total hardcoded 13 assumptions: 25 locations across 6 files.**

Every one of these is a breaking change point. All must be addressed.
