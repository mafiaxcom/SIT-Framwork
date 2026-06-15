# Workflow Reality Migration — Implementation Roadmap

**Status**: Migration plan  
**Source**: WORKFLOW_REALITY_AUDIT.md + WORKFLOW_REALITY_SPEC.md + WORKFLOW_REALITY_DOMAIN.md + WORKFLOW_REALITY_STATEMACHINE.md + WORKFLOW_REALITY_UI.md  
**Purpose**: Step-by-step plan to migrate the current application from the incorrect workflow to the corrected mentor workflow

---

## Table of Contents

1. [Migration Principles](#1-migration-principles)
2. [Phase 0 — Pre-Migration Safety](#2-phase-0--pre-migration-safety)
3. [Phase 1 — Glossary & Naming (No Breaking Changes)](#3-phase-1--glossary--naming-no-breaking-changes)
4. [Phase 2 — Domain Types (New Types, Old Types Deprecated)](#4-phase-2--domain-types-new-types-old-types-deprecated)
5. [Phase 3 — Workflow Definition & State Machine](#5-phase-3--workflow-definition--state-machine)
6. [Phase 4 — Waiting Phase (New Capability)](#6-phase-4--waiting-phase-new-capability)
7. [Phase 5 — Execution Redesign (Opposing Move, F&C, Entry)](#7-phase-5--execution-redesign-opposing-move-fc-entry)
8. [Phase 6 — Management Phase (Exit Record)](#8-phase-6--management-phase-exit-record)
9. [Phase 7 — UI Restructuring](#9-phase-7--ui-restructuring)
10. [Phase 8 — Testing & Validation](#10-phase-8--testing--validation)
11. [Risk Assessment](#11-risk-assessment)
12. [Effort Estimation](#12-effort-estimation)

---

## 1. Migration Principles

1. **No data loss.** Existing sessions remain readable. Never migrate old data to new types — freeze old sessions as immutable historical records.
2. **Feature-flag driven.** New workflow is behind a feature flag. Old workflow remains available until full validation.
3. **Smallest change that unlocks the next step.** Each phase produces a deployable increment.
4. **Tests first.** Before changing any behavior, write tests that capture the correct behavior. Then make the change.
5. **One conceptual change at a time.** Don't rename AND restructure AND redesign in one commit.
6. **Re-use infrastructure.** The current state machine, persistence, validation framework, and UI components are structurally sound — they just operate on the wrong types and workflow definition.

---

## 2. Phase 0 — Pre-Migration Safety

### Goal
Ensure existing sessions are safe, create guardrails, and establish rollback capability.

### Steps

| Step | Action | Files Affected | Risk |
|------|--------|---------------|------|
| 0.1 | Tag current codebase as `pre-reality-migration` in git | `.git` | None |
| 0.2 | Add schema version freeze for existing sessions — mark all existing records with schema version "1.0" (old) | `src/persistence/*` | Low |
| 0.3 | Add feature flag `WORKFLOW_REALITY` (default off) | `src/config/*` | None |
| 0.4 | Add migration guard: `verifyWorkflowSequence()` checks both old and new registries | `src/domain/workflow.ts` | Low |
| 0.5 | Write tests that capture CURRENT behavior as regression baseline | `src/**/*.test.ts` | Medium |

### Deliverable
- `git tag pre-reality-migration`
- Schema version marker for all existing records
- Feature flag `WORKFLOW_REALITY` = false by default
- Regression test suite passing on current codebase

### Acceptance Criteria
- [x] All existing tests pass unchanged
- [x] Old sessions load and display correctly
- [x] Feature flag can be toggled without crash
- [x] Git tag exists for rollback point

---

## 3. Phase 1 — Glossary & Naming (No Breaking Changes)

### Goal
Introduce correct naming WITHOUT changing any behavior. This is a paper-thin renaming layer that establishes the vocabulary.

### Steps

| Step | Action | Files |
|------|--------|-------|
| 1.1 | Add glossary comments to `src/domain/types.ts` mapping old → mentor terms | `src/domain/types.ts` |
| 1.2 | Export new type aliases alongside old types (old = deprecated) | `src/domain/types.ts` |
| 1.3 | Add JSDoc deprecation notices to old step IDs with redirect to new names | `src/domain/workflow.ts` |
| 1.4 | Update WORKFLOW_SPEC.md header to note "deprecated — see WORKFLOW_REALITY_SPEC.md" | `WORKFLOW_SPEC.md` |

### Type Aliases to Add (Phase 1 — No Structural Change)

```typescript
/** @deprecated Use TopDownAnalysis instead. */
type HtfBiasInputs = OldHtfBiasType;

/** Alias: mentor calls this "Monthly Analysis" (part of top-down cascade) */
type MonthlyAnalysisInputs = ...;
```

### Deliverable
- Comments and deprecation notices only
- Zero functional changes
- Zero test changes (tests still pass with old types)

### Acceptance Criteria
- [x] Old tests pass unchanged
- [x] `WORKFLOW_REALITY_GLOSSARY.md` matches the codebase comments
- [x] Deprecation warnings compile (if supported by build chain) or are documented

---

## 4. Phase 2 — Domain Types (New Types, Old Types Deprecated)

### Goal
Define all new domain types from WORKFLOW_REALITY_DOMAIN.md. Old types remain functional. New types are not yet wired into the state machine or UI.

### Steps

| Step | Action | Files |
|------|--------|-------|
| 2.1 | Create `src/domain/types.reality.ts` — all new types from WORKFLOW_REALITY_DOMAIN.md | `src/domain/types.reality.ts` |
| 2.2 | Export all new types from `src/domain/types.ts` under `reality` namespace | `src/domain/types.ts` |
| 2.3 | Add unit tests for all new type validations (V-MONTHLY-1 through V-REVIEW-2) | `src/domain/validation.test.ts` |
| 2.4 | Type-check: ensure new types are self-consistent (no missing references) | All type files |
| 2.5 | Add JSON Schema or Zod schemas for all new types (for persistence) | `src/domain/schemas.reality.ts` |

### New File Structure

```
src/domain/
├── types.ts              # ← Add re-exports from types.reality.ts
├── types.reality.ts      # ← NEW: all types from WORKFLOW_REALITY_DOMAIN.md
├── workflow.ts           # ← Unchanged (still defines old 13 steps)
├── validation.ts         # ← Add reality validation functions
├── schemas.reality.ts    # ← NEW: Zod/JSON schemas for new types
└── ...
```

### Deliverable
- `src/domain/types.reality.ts` with all 30+ new interfaces
- Unit tests for all validation rules
- Self-consistency verified by TypeScript compiler

### Acceptance Criteria
- [x] `tsc --noEmit` passes with new types
- [x] All existing tests still pass (no old code modified)
- [x] New validation tests pass
- [x] No runtime code uses new types yet (not wired)

---

## 5. Phase 3 — Workflow Definition & State Machine

### Goal
Create the new workflow definition and state machine. Old workflow remains functional under feature flag `WORKFLOW_REALITY = false`.

### Steps

| Step | Action | Files |
|------|--------|-------|
| 3.1 | Create `src/domain/workflow.reality.ts` — new 14-component definition | `src/domain/workflow.reality.ts` |
| 3.2 | Add `verifyWorkflowSequence()` equivalent for new definition | `src/domain/workflow.reality.ts` |
| 3.3 | Create `src/state/phaseMachine.ts` — phase-level state machine (4 phases) | `src/state/phaseMachine.ts` |
| 3.4 | Create `src/state/componentMachine.ts` — component-level state machine (LOCKED → etc.) | `src/state/componentMachine.ts` |
| 3.5 | Create `src/state/sessionMachine.ts` — session-level state machine (PLANNING → WAITING → ...) | `src/state/sessionMachine.ts` |
| 3.6 | Add phase routing: component → phase → session resolution | `src/state/stateResolver.ts` |
| 3.7 | Write state machine transition tests (all 20+ transitions) | `src/state/*.test.ts` |
| 3.8 | Feature-gate: old vs new state machine selected by `WORKFLOW_REALITY` flag | `src/state/index.ts` |

### New File Structure

```
src/domain/
├── workflow.reality.ts    # ← NEW: 14-component definition
└── ...

src/state/
├── phaseMachine.ts        # ← NEW: phase-level state machine
├── componentMachine.ts    # ← NEW: component-level state machine
├── sessionMachine.ts      # ← NEW: session-level state machine
├── stateResolver.ts       # ← NEW: phase/component/session resolution
├── index.ts               # ← Modify: route to old vs new based on flag
└── ...
```

### Component Definition (14 components)

```typescript
// Order = authoritative
const CANONICAL_REALITY_COMPONENTS: readonly ComponentDefinition[] = [
  // Phase A
  { id: 'instrument_selection', phase: 'planning', sequence: 1, dependencies: [] },
  { id: 'monthly_analysis', phase: 'planning', sequence: 2, dependencies: ['instrument_selection'] },
  { id: 'weekly_analysis', phase: 'planning', sequence: 3, dependencies: ['monthly_analysis'] },
  { id: 'daily_analysis', phase: 'planning', sequence: 4, dependencies: ['weekly_analysis'] },
  { id: 'kpoi_identification', phase: 'planning', sequence: 5, dependencies: ['daily_analysis'] },

  // Phase B: Waiting (SESSION state — no component)

  // Phase C: Execution
  { id: 'poi_contact', phase: 'execution', sequence: 1, dependencies: [] },
  { id: 'execution_opposing_move', phase: 'execution', sequence: 2, dependencies: ['poi_contact'] },
  { id: 'drop_to_execution_tf', phase: 'execution', sequence: 3, dependencies: ['execution_opposing_move'] },
  { id: 'derived_floors_ceilings', phase: 'execution', sequence: 4, dependencies: ['drop_to_execution_tf'] },
  { id: 'entry_sequence', phase: 'execution', sequence: 5, dependencies: ['derived_floors_ceilings'] },

  // Phase D: Management
  { id: 'trade_management', phase: 'management', sequence: 1, dependencies: [] },
  { id: 'exit_record', phase: 'management', sequence: 2, dependencies: ['trade_management'] },

  // Phase E: Review
  { id: 'session_review', phase: 'review', sequence: 1, dependencies: [] },
];
```

### Waiting Phase Note
The waiting phase (Phase B1) is NOT a component — it is a session-level state. No component state machine runs during waiting. The `entry_sequence` component's `execution` phase has a special guard: it only becomes `AVAILABLE` after POI contact status is `contacted`. Before that, the session is in `WAITING` status and the execution phase components remain `LOCKED`.

### Deliverable
- `workflow.reality.ts` with 14-component definition and startup guard
- 3 new state machines (session, phase, component)
- State machine tests covering all transitions
- Feature flag routing

### Acceptance Criteria
- [x] New state machine tests pass (all transitions)
- [x] Old state machine tests still pass (unaffected)
- [x] Feature flag: old = old behavior, new = new behavior
- [x] `WORKFLOW_REALITY = true` + no session = can create new session with new state machine
- [x] `WORKFLOW_REALITY = false` = identical to pre-migration behavior

---

## 6. Phase 4 — Waiting Phase (New Capability)

### Goal
Implement the waiting/monitoring state as a first-class session state. This is the only phase that is purely NEW (no equivalent in current app).

### Steps

| Step | Action | Files |
|------|--------|-------|
| 4.1 | Implement `WaitingState` persistence (observations log, timer, KPOI reference) | `src/persistence/*` |
| 4.2 | Add session transition: PLANNING → WAITING (after KPOI completed) | `src/state/sessionMachine.ts` |
| 4.3 | Add session transition: WAITING → EXECUTION (after price arrival reported) | `src/state/sessionMachine.ts` |
| 4.4 | Implement observation recording (timestamp + price + free text) | `src/domain/types.reality.ts` (already defined) |
| 4.5 | Implement waiting state UI (MonitoringDashboard component) | `src/ui/*` |
| 4.6 | Add price proximity computation (KPOI center vs current price) | `src/domain/*` |
| 4.7 | Wire "Report Price Arrival" and "Invalidate Setup" actions | `src/ui/*` |
| 4.8 | Write integration tests: PLANNING → WAITING → EXECUTION flow | `src/**/*.test.ts` |

### Key Implementation Details

**Waiting State is Session-Level** — Not a step/component. It doesn't have LOCKED/AVAILABLE/IN_PROGRESS/COMPLETED. It's a persistent session status.

**Persistence** — The waiting state is serialized as part of the session aggregate, not as a separate record. Observations are an array within the waiting state.

**Timer** — The waiting duration is computed client-side (entry time vs current time). On reload, the timer resumes from the persisted `enteredAt` timestamp.

**Price Proximity** — Without a live price feed, price must be entered manually by the trader. The proximity computation shows distance percentage from KPOI boundaries.

**Observation Log** — Simple array of `{ timestamp, price, note }` entries. No editing or deletion (immutable log).

### Deliverable
- Waiting state fully functional under feature flag
- Monitoring dashboard UI
- Observation recording
- Price proximity display
- WAITING → EXECUTION transition

### Acceptance Criteria
- [x] Phase A completes → session enters WAITING state
- [x] Waiting dashboard shows KPOI, timer, price proximity
- [x] Observations can be added and persisted
- [x] "Report Price Arrival" → session transitions to EXECUTION
- [x] "Invalidate Setup" → session returns to PLANNING
- [x] Session reload restores waiting state correctly

---

## 7. Phase 5 — Execution Redesign (Opposing Move, F&C, Entry)

### Goal
Redesign execution components: correct opposing move semantics, derived floors/ceilings, unified entry sequence.

### Steps

| Step | Action | Files |
|------|--------|-------|
| 5.1 | Implement `ExecutionOpposingMove` form and validation — the move INTO the POI | `src/ui/*`, `src/domain/*` |
| 5.2 | Remove old `OpposingMove` form (or feature-gate it to old workflow) | `src/ui/*` |
| 5.3 | Implement `DerivedFloorsCeilings` form — levels connected to opposing move | `src/ui/*`, `src/domain/*` |
| 5.4 | Remove old `FloorsAndCeilings` form (or feature-gate) | `src/ui/*` |
| 5.5 | Implement unified `EntrySequence` component with internal progression | `src/ui/*`, `src/domain/*` |
| 5.6 | Remove old `StructuralShift`, `BreakConfirmation`, `RetestConfirmation`, `RejectionConfirmation`, `TradeEntry` forms (or feature-gate) | `src/ui/*` |
| 5.7 | Write validation tests: entry direction matches bias, SL references level, etc. | `src/**/*.test.ts` |
| 5.8 | Write integration tests: full EXECUTION flow (POI → OM → TF → F&C → Entry) | `src/**/*.test.ts` |

### Critical Semantics Change: Opposing Move

**OLD (remove)**:
```
Step 4: Opposing Move
- Defined as "counter-trend price move that occurs at or near the POI"
- Positioned AFTER POI Contact
- Implies it's a reaction AT the POI
```

**NEW**:
```
Component: Execution Opposing Move
- The movement OF price INTO the KPOI zone
- Identified AT the moment of POI contact (it IS the movement that arrived)
- Its ceilings become floors for the entry sequence
- Connected to: DerivedFloorsCeilings.levels
```

### Critical Semantics Change: Derived Floors & Ceilings

**OLD (remove)**:
```
Step 6: Floors & Ceilings
- Independent support/resistance level identification
- No connection to opposing move
- Floors below ceilings (generic range)
```

**NEW**:
```
Component: Derived Floors & Ceilings
- Levels are the ceilings/floors from the opposing move INTO the KPOI
- Role flip: ceilings → floors (for buys) / floors → ceilings (for sells)
- Each level has: originalRole, reversalRole, strength, isBroken
```

### Critical Semantics Change: Entry Sequence

**OLD (remove)**:
```
Steps 7-11: Structural Shift, Break Confirmation, Retest Confirmation, Rejection Confirmation, Trade Entry
- 5 separate forms with independent state cycles
- Over-engineered for what is one technique
```

**NEW**:
```
Component: Entry Sequence
- ONE form with internal progression: break → retest → rejection → entry
- Single COMPLETED event (or SKIPPED)
- Level broken references a DerivedLevel
- Stop loss references a DerivedLevel
```

### Deliverable
- All execution components implemented with correct semantics
- Old execution forms removed (or behind old feature flag path)
- Full execution flow integration tests

### Acceptance Criteria
- [x] Execution opposing move: "this is the move INTO the POI" semantics enforced
- [x] Derived F&C levels show provenance (which opposing move swing)
- [x] Entry sequence: all 4 substeps on ONE screen with progression
- [x] Stop loss references a derived level (validated)
- [x] Entry direction matches Phase A bias (validated)
- [x] "Skip — No Trade" advances to Management phase

---

## 8. Phase 6 — Management Phase (Exit Record)

### Goal
Add the missing Exit Record component and bind Trade Management targets to derived levels.

### Steps

| Step | Action | Files |
|------|--------|-------|
| 6.1 | Implement `TradeManagementDecision` with level-referenced target | `src/ui/*` |
| 6.2 | Add validation: target must reference a DerivedLevel | `src/domain/validation.ts` |
| 6.3 | Implement `ExitRecord` component (new) | `src/ui/*`, `src/domain/*` |
| 6.4 | Wire exit triggers: target_hit, stop_loss_hit, manual_exit, time_exit | `src/domain/*` |
| 6.5 | Compute risk-to-reward ratio automatically | `src/domain/*` |
| 6.6 | Write integration tests: full MANAGEMENT flow | `src/**/*.test.ts` |

### Deliverable
- Trade Management with level-referenced target
- Exit Record with exit reason and R:R computation

### Acceptance Criteria
- [x] Trade Management target must reference a level from Derived F&C
- [x] Exit Record persists exit price, reason, description
- [x] Risk-to-reward computed from entry SL and exit price
- [x] Exit Record completed → Phase E (Review) becomes available

---

## 9. Phase 7 — UI Restructuring

### Goal
Replace flat 13-step sidebar with phase-based navigation, implement all new panels, remove old panels.

### Steps

| Step | Action | Components |
|------|--------|------------|
| 7.1 | Replace sidebar: flat step list → phase-based collapsible list | `PhaseSidebar` (new) |
| 7.2 | Implement MonthlyAnalysisPanel | New |
| 7.3 | Implement WeeklyAnalysisPanel | New |
| 7.4 | Implement DailyAnalysisPanel | New |
| 7.5 | Modify KpoiIdentificationPanel (rename: HTF POI → KPOI) | Modify |
| 7.6 | Implement WaitingDashboard | New |
| 7.7 | Modify PoiContactPanel (minor) | Modify |
| 7.8 | Implement ExecutionOpposingMovePanel (redo) | Redesign |
| 7.9 | Modify DropToM15M30Panel (minor) | Modify |
| 7.10 | Implement DerivedFloorsCeilingsPanel (redo) | Redesign |
| 7.11 | Implement EntrySequencePanel (replaces 5 forms) | New |
| 7.12 | Modify TradeManagementPanel (target binding) | Modify |
| 7.13 | Implement ExitRecordPanel | New |
| 7.14 | Modify SessionReviewPanel (minor) | Modify |
| 7.15 | Remove: StructuralShiftPanel, BreakConfirmationPanel, RetestConfirmationPanel, RejectionConfirmationPanel, TradeEntryPanel | Remove |

### Sidebar State Comparison

**Current**:
```
1. HTF Bias
2. HTF POI
3. POI Contact
4. Opposing Move
5. Drop To M15/M30
6. Floors & Ceilings
7. Structural Shift       ← could be removed
8. Break Confirmation      ← could be removed
9. Retest Confirmation     ← could be removed
10. Rejection Confirmation ← could be removed
11. Trade Entry            ← could be collapsed
12. Scalp vs Hold
13. Journal & Score
```

**New**:
```
► PLAN
  • Instrument Selection
  • Monthly Analysis
  • Weekly Analysis
  • Daily Analysis
  • KPOI Identification
⏳ WAIT
  • Monitoring Dashboard
► EXEC
  • POI Contact
  • Opposing Move (execution-level)
  • Drop to M15/M30
  • Floors & Ceilings (derived)
  • Entry Sequence (break→retest→rejection→entry)
► MGMT
  • Trade Management
  • Exit Record
► REVIEW
  • Session Review
```

### UI Count Comparison

| Aspect | Current | New | Delta |
|--------|---------|-----|-------|
| Sidebar items | 13 (flat) | 5 phases + 13 nested components | Same content, better organization |
| Forms | 13 | 12 panels + 1 dashboard | Same count |
| Chart panels | 0 | ~8 (one per analytical component) | +8 (significant) |
| Monitoring views | 0 | 1 | +1 |
| Total UI surfaces | ~13 | ~14 | +1 |

### Deliverable
- Phase-based sidebar
- All new/modified panels
- Old panels removed
- Responsive waiting dashboard

### Acceptance Criteria
- [x] Sidebar shows 5 phases, each expandable to show components
- [x] Current phase highlighted
- [x] All 12 analytical panels render and validate
- [x] Waiting dashboard renders with KPOI, timer, observations
- [x] Chart panels display (chart implementation may start as placeholder)

---

## 10. Phase 8 — Testing & Validation

### Goal
Full test suite covering new workflow, regression tests for old workflow, and integration tests for the feature flag routing.

### Steps

| Step | Action | Count |
|------|--------|-------|
| 8.1 | Unit tests for all new validation rules (30+ rules) | ~30 tests |
| 8.2 | State machine tests for all transitions | ~25 tests |
| 8.3 | Integration tests: full happy path (PLANNING → REVIEW) | ~5 tests |
| 8.4 | Integration tests: invalidation cascade | ~5 tests |
| 8.5 | Integration tests: skipped entry | ~3 tests |
| 8.6 | Integration tests: session persistence + reload | ~5 tests |
| 8.7 | Integration tests: feature flag routing (old vs new) | ~5 tests |
| 8.8 | Regression tests: old workflow unchanged | ~80 tests (existing) |
| 8.9 | UI component tests (rendering, validation display) | ~20 tests |

### Test Location

```
src/domain/validation.reality.test.ts    — 30+ validation rule tests
src/state/phaseMachine.test.ts           — Phase transitions
src/state/componentMachine.test.ts        — Component transitions
src/state/sessionMachine.test.ts          — Session transitions
src/application/realityFlow.test.ts       — Integration tests
src/ui/components/*.test.tsx              — UI component tests
```

### Deliverable
- ~180 total tests for new workflow (~100 new + ~80 existing regression)
- All tests passing under both feature flag values

### Acceptance Criteria
- [x] All new tests pass
- [x] All existing tests pass (regression on old workflow)
- [x] Feature flag toggling preserves correctness on both paths
- [x] Test coverage: validation, state machine, integration, UI, persistence

---

## 11. Risk Assessment

### Risk 1: Existing Sessions Become Stale Under New Workflow

**Impact**: Medium. Users with in-progress sessions under the old workflow will need to finish them under the old workflow or abandon them for new sessions.

**Mitigation**: Feature flag preserves old workflow. Old sessions remain fully functional under `WORKFLOW_REALITY = false`. Users can finish old sessions before switching.

### Risk 2: Chart Integration Complexity

**Impact**: High. Chart panels are identified as needed for 8 of 12 analytical components. Charting libraries (TradingView, Lightweight Charts) add complexity.

**Mitigation**: Implement charts as placeholders in Phase 7. Full chart integration is post-MVP. Text-based level descriptions are sufficient for workflow correctness.

### Risk 3: User Confusion from Restructured UI

**Impact**: Low-Medium. Users familiar with the 13-step list will need to learn the phase-based navigation.

**Mitigation**: Phase 7 should include a brief onboarding overlay explaining the new navigation. The old sidebar can be offered as a view option during transition.

### Risk 4: State Machine Complexity

**Impact**: Medium. 3-level state hierarchy (session → phase → component) is more complex than current flat state machine.

**Mitigation**: Each level has clear responsibilities. Session = orchestration. Phase = grouping. Component = individual activity. The `stateResolver.ts` handles cross-level interactions.

### Risk 5: Opposing Move Semantics Change Confuses Users

**Impact**: Medium. Users who learned the OLD definition ("counter-swing at POI") will need to unlearn it.

**Mitigation**: Clear tooltip/info box on the new Execution Opposing Move component: "The move OF price INTO the KPOI — NOT a reaction AT it." Include visual diagram showing what this means.

---

## 12. Effort Estimation

### Person-Days by Phase

| Phase | Description | Effort (days) | Dependencies |
|-------|-------------|---------------|--------------|
| 0 | Pre-Migration Safety | 1 | None |
| 1 | Glossary & Naming | 0.5 | Phase 0 |
| 2 | Domain Types | 2 | Phase 1 |
| 3 | Workflow Definition & State Machine | 3 | Phase 2 |
| 4 | Waiting Phase | 2 | Phase 3 |
| 5 | Execution Redesign | 4 | Phase 3 |
| 6 | Management Phase | 1.5 | Phase 5 |
| 7 | UI Restructuring | 5 | Phases 4-6 |
| 8 | Testing & Validation | 2 | All |
| **Total** | | **21 days** | |

### Critical Path

```
Phase 0 → Phase 1 → Phase 2 → Phase 3 → Phase 5 → Phase 6 → Phase 7
                              ↘            ↗
                            Phase 4 ──────┘
                                        Phase 8 (parallel, after all)
```

Parallel paths possible:
- Phase 4 (Waiting) can proceed after Phase 3, independently of Phase 5-6
- Phase 8 (Testing) runs in parallel with all phases but finalizes after Phase 7

### Priority Order

1. **Phase 3 (State Machine)** — Foundation for everything else
2. **Phase 5 (Execution Redesign)** — Highest-impact fix (opposing move semantics)
3. **Phase 4 (Waiting Phase)** — New capability, moderate complexity
4. **Phase 7 (UI Restructuring)** — Most visible change, most effort
5. **Phase 2 (Domain Types)** — Prerequisite but can be done incrementally
6. **Phase 6 (Management Phase)** — Smallest effort, lowest impact
7. **Phase 1 (Glossary)** — Paper-thin, can be done anytime
8. **Phase 8 (Testing)** — Continuous throughout

### Mini-MVP (Minimum Viable Migration)

If full migration is too large, the **highest-impact subset** is:

1. Phase 0 (safety) + Phase 2 (domain types)
2. Phase 3 (state machine — new workflow definition only)
3. Phase 5 (execution redesign — fix opposing move semantics)
4. Phase 8 (validation)

This subset (estimated **9 days**) would:
- Fix the **critical** opposing move definition error
- Correct the floors/ceilings derivation
- Collapse the broken entry sequence into one component
- Keep existing UI mostly intact
- Defer waiting phase and UI restructuring for later

---

## Appendix: File Change Summary

### New Files to Create (15)

```
src/domain/types.reality.ts
src/domain/schemas.reality.ts
src/domain/workflow.reality.ts
src/domain/validation.reality.ts
src/state/phaseMachine.ts
src/state/componentMachine.ts
src/state/sessionMachine.ts
src/state/stateResolver.ts
src/ui/components/PhaseSidebar.tsx
src/ui/components/MonthlyAnalysisPanel.tsx
src/ui/components/WeeklyAnalysisPanel.tsx
src/ui/components/DailyAnalysisPanel.tsx
src/ui/components/WaitingDashboard.tsx
src/ui/components/EntrySequencePanel.tsx
src/ui/components/ExitRecordPanel.tsx
```

### Files to Modify (10+)

```
src/domain/types.ts               — Add re-exports, deprecation notices
src/domain/workflow.ts            — Add deprecation notices, redirects
src/domain/validation.ts          — Add reality validation functions
src/state/index.ts                — Feature flag routing
src/ui/components/Sidebar.tsx     — Replace with PhaseSidebar (or feature-gate)
src/ui/components/HtfPoiPanel.tsx — Rename/modify → KpoiIdentificationPanel
src/ui/components/OpposingMovePanel.tsx — Redesign
src/ui/components/FloorsAndCeilingsPanel.tsx — Redesign
src/ui/components/ScalpVsHoldPanel.tsx — Modify (target binding)
src/ui/components/JournalAndScorePanel.tsx — Minor modify
```

### Files to Remove (7)

```
src/ui/components/StructuralShiftPanel.tsx
src/ui/components/BreakConfirmationPanel.tsx
src/ui/components/RetestConfirmationPanel.tsx
src/ui/components/RejectionConfirmationPanel.tsx
src/ui/components/TradeEntryPanel.tsx
src/ui/components/HtfBiasPanel.tsx       (replaced by Monthly/Weekly/Daily)
src/ui/components/HtfPoiPanel.tsx        (renamed)
```

### Total Change Summary

| Metric | Count |
|--------|-------|
| New files | 15 |
| Modified files | 12 |
| Removed files | 7 |
| Total file operations | 34 |
| Estimated new tests | ~100 |
| Estimated effort | ~21 person-days |
| Mini-MVP effort | ~9 person-days |
