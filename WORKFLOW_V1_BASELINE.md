# WORKFLOW V1 BASELINE

> **Document**: WORKFLOW_V1_BASELINE.md
> **Purpose**: Freeze the current V1 (13-step) workflow state before migration
> **Phase**: 0 — Pre-Migration Safety
> **Status**: ✅ BASELINE COMPLETE

---

## 1. Overview

This document captures the **exact current state** of the Workflow V1 implementation as it exists in the codebase at the time of migration. It serves as:

1. **Reference point** — compare Reality Workflow against during migration
2. **Rollback specification** — restore V1 if migration fails
3. **Completeness check** — ensure nothing is lost during migration

All measurements taken from a live reading of the source code.

---

## 2. V1 Architecture Summary

| Property | Value |
|----------|-------|
| **Step count** | 13 (TOTAL_STEPS = 13) |
| **Architecture** | Flat linear sequence with dependency chain |
| **State transitions** | LOCKED → AVAILABLE → IN_PROGRESS → COMPLETED (with INVALIDATED) |
| **Session statuses** | IN_PROGRESS, COMPLETED, ABANDONED |
| **Entry sequence** | 4 independent analytical steps (break → retest → rejection → entry) |
| **Waiting phase** | Not represented |
| **Top-down analysis** | Single HTF Bias step (no multi-timeframe cascade) |
| **Scoring** | 3-category weighted; TOTAL_STEPS = 13 hardcoded |
| **Validation** | 13 per-step validators |
| **Events** | 7 event types (session + step lifecycle) |
| **Schema version** | 2 (persistence) |

---

## 3. Step Definition Inventory

### 3.1 CANONICAL_WORKFLOW_STEPS (from `src/domain/workflow.ts`)

Defined at **line 50** in `CANONICAL_WORKFLOW_STEPS`:

| # | ID | Title | Dependencies |
|---|-----|-------|-------------|
| 1 | `htf_bias` | HTF Bias | [] |
| 2 | `htf_poi` | HTF POI | ['htf_bias'] |
| 3 | `poi_contact` | POI Contact | ['htf_poi'] |
| 4 | `opposing_move` | Opposing Move | ['poi_contact'] |
| 5 | `drop_to_m15_m30` | Drop to M15/M30 | ['opposing_move'] |
| 6 | `floors_and_ceilings` | Floors & Ceilings | ['drop_to_m15_m30'] |
| 7 | `structural_shift` | Structural Shift | ['floors_and_ceilings'] |
| 8 | `break_confirmation` | Break Confirmation | ['structural_shift'] |
| 9 | `retest_confirmation` | Retest Confirmation | ['break_confirmation'] |
| 10 | `rejection_confirmation` | Rejection Confirmation | ['retest_confirmation'] |
| 11 | `trade_entry` | Trade Entry | ['rejection_confirmation'] |
| 12 | `scalp_vs_hold` | Scalp vs Hold | ['trade_entry'] |
| 13 | `journal_and_score` | Journal & Score | ['scalp_vs_hold'] |

**Key property**: The dependency chain is exactly sequential (step N depends on step N-1), making it a linear pipeline.

### 3.2 StepStatus Enum (from `src/domain/types.ts` line 67)

```typescript
export enum StepStatus {
  LOCKED = 'LOCKED',         // Cannot be started yet
  AVAILABLE = 'AVAILABLE',   // Ready to start
  IN_PROGRESS = 'IN_PROGRESS', // Currently being worked on
  COMPLETED = 'COMPLETED',   // Finished successfully
  INVALIDATED = 'INVALIDATED', // Needs redo due to upstream edit
}
```

### 3.3 SessionStatus Enum (from `src/domain/types.ts` line 76)

```typescript
export enum SessionStatus {
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
  ABANDONED = 'ABANDONED',
}
```

---

## 4. Domain Functions Inventory

### 4.1 `src/domain/workflow.ts` — 8 exported functions + 1 private constant

| Function | Signature | Returns |
|----------|-----------|---------|
| `getAllWorkflowSteps()` | `() => readonly WorkflowStepDefinition[]` | Readonly copy of canonical steps |
| `getWorkflowStep(id)` | `(id: WorkflowStepId) => WorkflowStepDefinition` | Single step definition |
| `getWorkflowStepBySequence(n)` | `(n: number) => WorkflowStepDefinition` | Step by 1-based seq number |
| `getNextWorkflowStep(id)` | `(id: WorkflowStepId) => WorkflowStepDefinition` | Next step in sequence |
| `getPreviousWorkflowStep(id)` | `(id: WorkflowStepId) => WorkflowStepDefinition` | Previous step in sequence |
| `isFirstWorkflowStep(id)` | `(id: WorkflowStepId) => boolean` | True if step 1 |
| `isLastWorkflowStep(id)` | `(id: WorkflowStepId) => boolean` | True if step 13 |
| `getWorkflowStepDependencies(id)` | `(id: WorkflowStepId) => WorkflowStepId[]` | Dependency list |
| `verifyWorkflowSequence()` | (module init guard) | Throws if any guard fails |

**Module-init guard**: `verifyWorkflowSequence()` runs at import time and validates 6 conditions:
1. **Count**: exactly 13 steps
2. **Unique IDs**: no duplicate step IDs
3. **Valid sequence numbers**: exactly 1-13
4. **Array order**: steps ordered by sequence number
5. **Valid dependencies**: all dependency references point to existing steps
6. **No self-dependency**: no step depends on itself

### 4.2 `src/domain/session.ts` — 11 exported functions

| Function | Description |
|----------|-------------|
| `createSession()` | Creates new session with 13 LOCKED steps, step 1 AVAILABLE |
| `abandonSession()` | Sets status to ABANDONED |
| `completeSession()` | Sets status to COMPLETED (guards: IN_PROGRESS, all steps done) |
| `startStep()` | Sets step status from AVAILABLE → IN_PROGRESS |
| `completeStep()` | Sets step from IN_PROGRESS → COMPLETED, unlocks next |
| `cancelStep()` | Sets step from IN_PROGRESS → AVAILABLE |
| `invalidateSteps()` | Sets COMPLETED/IN_PROGRESS steps → INVALIDATED |
| `editStep()` | Forcibly sets a step to IN_PROGRESS, invalidates downstream |
| `getNextAvailableStep()` | Finds first AVAILABLE step |
| `getCurrentStepNumber()` | Returns current step number (1-13) |
| `calculateScore()` | Delegates to scoring module |
| `saveJournalEntry()` | Adds journal entry to session |

**Key hardcoded assumption**: `computeCurrentStepNumber()` iterates over steps and returns `(completedCount + 1)`, implicitly assuming 13 steps.

### 4.3 `src/domain/scoring.ts` — 2 exported functions

| Function | Description |
|----------|-------------|
| `calculateScore(session)` | Main scoring function — returns SessionScore |
| Internal: `assessWorkflowCompliance()` | 3 sub-scores: step coverage (50%), sequential (30%), session completion (20%) |
| Internal: `assessStepCompletionQuality()` | Average per-step quality × input/output completeness × validation pass rate |
| Internal: `assessProcessAdherence()` | Invalidation penalty (40%), journal (30%), cross-step consistency (30%) |
| Internal: `checkCrossStepConsistency()` | 4 consistency rules: bias/POI, bias/rejection, bias/trade direction, stop-loss vagueness |

**Hardcoded constants**:
- `TOTAL_STEPS = 13` (line 29)
- `OUT_OF_SEQUENCE_PENALTY = 10` (line 32)
- `DEFAULT_MINIMUM_TIME_SECONDS` — per-step minimum times in seconds (keyed by WorkflowStepId)
- Invalidation penalty: `count × 25`, capped at 50

**Weighting**:
- Workflow Compliance: 0.30
- Step Completion Quality: 0.35
- Process Adherence: 0.35

### 4.4 `src/domain/validation.ts` — Validator registry

**Per-step input validators** (13 total, one per step):
- `validateHtfBiasInputs()` — instrument, bias direction, basis, higher timeframe, confidence
- `validateHtfPoiInputs()` — POI levels, timeframe, notes
- `validatePoiContactInputs()` — contact status
- `validateOpposingMoveInputs()` — direction, price action description
- `validateDropToLowerTimeframeInputs()` — lower timeframe, alignment check
- `validateFloorsAndCeilingsInputs()` — floors or ceilings required
- `validateStructuralShiftInputs()` — shift type, direction, description
- `validateBreakConfirmationInputs()` — break confirmed, quality, candle close, time since
- `validateRetestConfirmationInputs()` — retest occurred, level role flipped
- `validateRejectionConfirmationInputs()` — rejection observed, direction
- `validateTradeEntryInputs()` — entry price, position direction, size, stop loss, basis
- `validateScalpVsHoldInputs()` — management decision, exit criteria
- `validateJournalAndScoreInputs()` — outcome, reflection, went well, to improve, key lesson

**Dispatch point**: `validateStepInputs()` dispatches by `inputs.stepId` to the correct validator.

**Dependency validation**:
- `validateStepDependencies()` — checks all declared dependencies are COMPLETED

**Output validation**:
- `validateStepOutputs()` — checks stepId and data presence

### 4.5 `src/domain/events.ts` — 7 event creators

| Event Creator | Event Type | Key Payload |
|---------------|------------|-------------|
| `createSessionCreatedEvent()` | `SESSION_CREATED` | instrument, timeframe |
| `createSessionAbandonedEvent()` | `SESSION_ABANDONED` | currentStepNumber, reason |
| `createSessionCompletedEvent()` | `SESSION_COMPLETED` | outcome, totalScore |
| `createStepStartedEvent()` | `STEP_STARTED` | stepEntityId, stepId, sequenceNumber |
| `createStepCompletedEvent()` | `STEP_COMPLETED` | inputs, outputs, validationResults |
| `createStepInvalidatedEvent()` | `STEP_INVALIDATED` | stepId, sequenceNumber |
| `createStepsInvalidatedEvent()` | `STEPS_INVALIDATED` | sourceStepId, invalidatedSteps[] |

---

## 5. Application Layer Inventory

### 5.1 DTOs (from `src/application/dtos/`)

| DTO | Hardcoded 13 Assumptions |
|-----|--------------------------|
| `SessionDTO` | `steps: StepDTO[]` — exactly 13 |
| `SessionSummaryDTO` | `totalSteps: number` = 13 (line 29) |
| `StepDTO` | `sequenceNumber: number` (1-13) |
| `ScoreDTO` | `perStepScores: Record<string, number>` — 13 entries |
| `JournalDTO` | No explicit step count dependency |
| `ValidationResultDTO` | No step count dependency |

### 5.2 Commands (from `src/application/commands/`)

| Command | File | Step Count Dependency |
|---------|------|-----------------------|
| `CreateSessionCommand` | `session-commands.ts` | Implicit — creates 13 steps |
| `StartStepCommand` | `workflow-commands.ts` | Sequence number used |
| `CompleteStepCommand` | `workflow-commands.ts` | Sequence number used |
| `AbandonSessionCommand` | `session-commands.ts` | Current step tracking |
| `EditStepCommand` | `workflow-commands.ts` | Downstream invalidation logic |
| `AbandonStepCommand` | `workflow-commands.ts` | Step status transition |
| `CreateJournalEntryCommand` | `journal-commands.ts` | None |

### 5.3 Mappers (`src/application/commands/mappers.ts`)

`toSessionDTO()` maps session domain object to SessionDTO — maps all 13 steps. Uses `totalSteps` in computation.

---

## 6. State Layer Inventory

### 6.1 `src/state/types.ts` (612 lines)

- `ApplicationState` — session, processing, work area, invalidation
- `PresentationState` — navigation, panels, score display, journal
- 56+ action types defined

### 6.2 `src/state/reducers.ts`

Reducers for all session lifecycle actions:
- `handleCreateSession` — initializes 13 steps
- `handleStartStep` — AVAILABLE → IN_PROGRESS
- `handleCompleteStep` — IN_PROGRESS → COMPLETED, unlocks next
- `handleInvalidateSteps` — cascade invalidation

### 6.3 `src/state/selectors.ts`

Selectors for:
- `selectSession()`, `selectSteps()`, `selectCurrentStep()`
- `selectSessionStatus()`, `selectScore()`
- `selectIsProcessing()`, `selectWorkArea()`
- Step numbering implicitly assumes 13 steps

### 6.4 `src/state/manager.ts` (1136 lines)

`StateManager` orchestrates command execution + state updates. 50+ methods covering every use case. Coordinates:
- Command dispatcher → command handlers → domain functions → state updates
- Mutex (isProcessing) prevents concurrent commands
- Subscribe/notify pattern for UI updates

---

## 7. V1 Test Inventory

### 7.1 Domain Tests (5 files)

| File | Tests | Lines | Description |
|------|-------|-------|-------------|
| `workflow.test.ts` | 22 | 236 | 6 guards, all 8 functions |
| `session.test.ts` | ~25 | ~600 | All session lifecycle operations |
| `scoring.test.ts` | ~25 | 546 | calculateScore, sub-scores, weights |
| `validation.test.ts` | ~30 | 664 | All 13 validators + helpers |
| `events.test.ts` | ~12 | 183 | All 7 event creators, type narrowing |

### 7.2 Integration Tests (7 files)

| Test File | Description |
|-----------|-------------|
| `full-workflow-bullish.test.ts` (522 lines) | Complete bullish workflow, all 13 steps |
| `full-workflow-bearish.test.ts` (503 lines) | Complete bearish workflow, all 13 steps |
| `create-session.test.ts` | Session creation |
| `start-step.test.ts` | Step start flow |
| `complete-step.test.ts` | Step completion flow |
| `invalidation.test.ts` | Invalidation cascades |
| `error-recovery.test.ts` | Error handling |

### 7.3 Complete Test Suite

From README: **1073 automated tests across 88 test files**.

---

## 8. V1 Interface Contract

The following TypeScript types would require modification in a Reality Workflow migration:

### 8.1 Remove (18 current V1 interfaces)

From `src/domain/types.ts`:
- `WorkflowStepDefinition` — will become phase-based
- `StepStatus` enum — will need phase-aware equivalent
- Various step-specific input/output types that embed 13-step assumptions

### 8.2 Add (22 new interfaces per audit)

- Phase definitions (5 phases: Setup, Top-Down, Entry Sequence, Trade Management, Review)
- Phase status enum
- Phase-specific event types
- Phase-weighted scoring types

---

## 9. Hardcoded 13-Step Assumptions (25 identified)

| # | File | Line | Code |
|---|------|------|------|
| 1 | `domain/scoring.ts` | 29 | `const TOTAL_STEPS = 13;` |
| 2 | `domain/scoring.ts` | 217 | `const stepCoverage = (completedSteps / TOTAL_STEPS) * 100;` |
| 3 | `domain/scoring.ts` | 426 | `const average = sum / TOTAL_STEPS;` |
| 4 | `domain/workflow.ts` | 50 | `CANONICAL_WORKFLOW_STEPS` — 13 entries |
| 5 | `domain/workflow.ts` | 288 | `const steps = CANONICAL_WORKFLOW_STEPS;` |
| 6 | `domain/workflow.ts` | 295 | Guard: `steps.length === 13` |
| 7 | `domain/workflow.ts` | 303 | Guard: `set.size === 13` |
| 8 | `domain/workflow.ts` | 310 | Guard: `seqNumbers === [1..13]` |
| 9 | `domain/session.ts` | 122 | Creates 13 steps `for (let i = 0; i < 13; i++)` |
| 10 | `domain/session.ts` | 69 | `filter(s => s.status === COMPLETED).length` — step count implicit |
| 11 | `domain/session.ts` | 58 | `if (steps[i].status !== COMPLETED)` — iterates all steps |
| 12 | `application/dtos/session-summary-dto.ts` | 29 | `totalSteps: number` — computed from step array |
| 13 | `application/commands/mappers.ts` | — | Maps exactly 13 steps to DTO |
| 14 | `domain/__tests__/workflow.test.ts` | 28 | `expect(steps).toHaveLength(13);` |
| 15 | `domain/__tests__/workflow.test.ts` | 35 | `expect(uniqueIds.size).toBe(13);` |
| 16 | `domain/__tests__/workflow.test.ts` | 41 | `seqNumbers).toEqual([1, 2, ..., 13]);` |
| 17 | `domain/__tests__/workflow.test.ts` | 189 | `expect(steps).toHaveLength(13);` |
| 18 | `domain/__tests__/workflow.test.ts` | 192-207 | All 13 ordered steps enumerated |
| 19 | `domain/__tests__/workflow.test.ts` | 209-228 | All 13 dependency chains enumerated |
| 20 | `domain/__tests__/scoring.test.ts` | 73-77 | 13 step IDs for session creation |
| 21 | `domain/__tests__/scoring.test.ts` | 79 | `for (let i = 0; i < 13; i++)` |
| 22 | `domain/__tests__/scoring.test.ts` | 120-125 | 13 step IDs for completeSteps |
| 23 | `domain/__tests__/scoring.test.ts` | 127 | `for (let i = 0; i < count && i < 13; i++)` |
| 24 | `domain/__tests__/scoring.test.ts` | 187 | `Object.keys(result.perStepScores)` length = 13 |
| 25 | `domain/__tests__/session.test.ts` | 118 | `steps are ordered per CANONICAL_WORKFLOW_STEPS` |

---

## 10. Persistence Schema (current)

From `src/persistence/types.ts`:

| Property | Value |
|----------|-------|
| `CURRENT_SCHEMA_VERSION` | **2** |
| Storage format | `PersistenceEnvelope` with version + drafts |
| Draft format | `DraftData` — session ID, savedAt, serialized values |
| Migration framework | `MigrationStep[]` — `from` → `to` with migrate function |
| Validation | `ValidationResult` — valid/invalid + optional repair |

**Migration Version 3 will be needed** to transform V1 session data into Reality Workflow data.

---

## 11. V1 Edge Cases & Behaviors

### Linear assumptions that break in a phase-based model
- Steps are strictly sequential (N-1 must complete before N)
- Invalidation cascades linearly downstream
- Scoring assumes all 13 steps have equal weight potential
- Session completion requires all 13 steps completed
- No concept of "waiting" or "monitoring" as a step state

### Known V1 behaviors to preserve
- Step inputs/outputs data model (per-step key-value store)
- Validation framework (per-step validator dispatch pattern)
- Event sourcing (per-event type structure)
- Session lifecycle (create → in-progress → complete/abandon)
- Error handling patterns

---

## 12. Baseline Verification

- ✅ All source files read and documented
- ✅ All 25 hardcoded assumptions catalogued
- ✅ All 5 domain test files read
- ✅ All 7 integration test files identified
- ✅ DTO/command/state interfaces documented
- ✅ Scoring model with weights and constants captured
- ✅ Validation registry (13 validators) documented
- ✅ Persistence schema version documented
- ✅ Interface contract (remove 18, add 22) captured
