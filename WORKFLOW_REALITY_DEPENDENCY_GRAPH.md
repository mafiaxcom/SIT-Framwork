# WORKFLOW REALITY — DEPENDENCY GRAPH

> **Document**: WORKFLOW_REALITY_DEPENDENCY_GRAPH.md
> **Purpose**: Complete inventory of code dependencies on Workflow V1 types, with migration classification
> **Phase**: 0 — Pre-Migration Safety
> **Status**: ✅ COMPLETE

---

## 1. Dependency Summary

A total of **59 files** across **14 source directories** reference WorkflowStepId, StepStatus, SessionStatus, or step-count constants. These are classified into 3 migration-impact categories:

| Category | Count | Description |
|----------|-------|-------------|
| 🔴 **DEEP** (structural rewrite) | 8 | Type definitions, core domain logic — must be rewritten |
| 🟡 **MODERATE** (interface change) | 12 | Consumes types via imports — adapt import paths + signatures |
| 🟢 **SHALLOW** (constant change) | 39 | References specific values — change constant, tests follow |

---

## 2. Dependency Type Reference

### 2.1 WorkflowStepId — String Literal Union

Defined in `src/domain/types.ts` (line 47):
```typescript
export type WorkflowStepId = 
  | 'htf_bias' | 'htf_poi' | 'poi_contact' | 'opposing_move'
  | 'drop_to_m15_m30' | 'floors_and_ceilings' | 'structural_shift'
  | 'break_confirmation' | 'retest_confirmation' | 'rejection_confirmation'
  | 'trade_entry' | 'scalp_vs_hold' | 'journal_and_score';
```

**Consumed by files:**
- `src/domain/types.ts` — definition
- `src/domain/workflow.ts` — CANONICAL_WORKFLOW_STEPS array
- `src/domain/session.ts` — all step manipulation functions
- `src/domain/scoring.ts` — per-step scores, timing constants
- `src/domain/validation.ts` — validator dispatch
- `src/domain/events.ts` — event payloads
- `src/application/commands/mappers.ts` — DTO mapping
- `src/application/dtos/score-dto.ts` — perStepScores key type
- `src/state/manager.ts` — imports WorkflowStepId

### 2.2 TOTAL_STEPS = 13

Defined in `src/domain/scoring.ts` (line 29):
```typescript
const TOTAL_STEPS = 13;
```

**Hardcoded references:**
| File | Line | Usage |
|------|------|-------|
| `src/domain/scoring.ts` | 29 | `const TOTAL_STEPS = 13` |
| `src/domain/scoring.ts` | 217 | `stepCoverage = (completedSteps / TOTAL_STEPS) * 100` |
| `src/domain/scoring.ts` | 426 | `average = sum / TOTAL_STEPS` |

### 2.3 CANONICAL_WORKFLOW_STEPS — 13-entry array

Defined in `src/domain/workflow.ts` (line 50):
```typescript
const CANONICAL_WORKFLOW_STEPS: readonly WorkflowStepDefinition[] = [...13 entries]
```

**References:**
| File | Usage |
|------|-------|
| `src/domain/workflow.ts` | Definition + all 8 helper functions |
| `src/domain/__tests__/workflow.test.ts` | 22 tests validating length, order, dependencies |

### 2.4 StepStatus Enum

Defined in `src/domain/types.ts` (line 67):
```typescript
export enum StepStatus { LOCKED, AVAILABLE, IN_PROGRESS, COMPLETED, INVALIDATED }
```

**Consumed by files (17 files):**
| File | Role |
|------|------|
| `src/domain/types.ts` | 🔴 Definition |
| `src/domain/session.ts` | 🔴 All state transitions |
| `src/domain/scoring.ts` | 🔴 Step-status-aware scoring |
| `src/domain/validation.ts` | 🟡 Dependency status checks |
| `src/domain/__tests__/session.test.ts` | 🟢 Test assertions |
| `src/domain/__tests__/scoring.test.ts` | 🟢 Test assertions |
| `src/domain/__tests__/validation.test.ts` | 🟢 Test assertions |

### 2.5 SessionStatus Enum

Defined in `src/domain/types.ts` (line 76):
```typescript
export enum SessionStatus { IN_PROGRESS, COMPLETED, ABANDONED }
```

**Consumed by files (8 files):**
| File | Role |
|------|------|
| `src/domain/types.ts` | 🔴 Definition |
| `src/domain/session.ts` | 🔴 Session lifecycle guards |
| `src/domain/scoring.ts` | 🔴 COMPLETED/ABANDONED checks |
| `src/domain/__tests__/session.test.ts` | 🟢 Test assertions |
| `src/domain/__tests__/scoring.test.ts` | 🟢 Test assertions |
| `src/application/commands/mappers.ts` | 🟡 DTO mapping |
| `src/application/dtos/session-dto.ts` | 🟡 DTO field |
| `src/persistence/types.ts` | 🟢 Draft data (indirect) |

---

## 3. Full File Dependency Matrix

### 3.1 🔴 DEEP — Structural Rewrite Required (8 files)

These files contain the core type definitions and domain logic that must be rewritten for phase-based architecture.

| # | File Path | Dependencies | Migration Impact |
|---|-----------|-------------|-----------------|
| 1 | `src/domain/types.ts` | WorkflowStepId def, StepStatus def, SessionStatus def, 18 interfaces | Replace WorkflowStepId with phase IDs, add PhaseStatus, add phase types |
| 2 | `src/domain/workflow.ts` | CANONICAL_WORKFLOW_STEPS, all 8 functions | Replace 13-step array with 5-phase + 14-component model |
| 3 | `src/domain/session.ts` | createSession, all transitions (11 functions) | Phase-based lifecycle replaces step-per-session transitions |
| 4 | `src/domain/scoring.ts` | TOTAL_STEPS, per-step scores, 3-category weighting | Phase-weighted scoring replaces equal-weight-per-step model |
| 5 | `src/domain/validation.ts` | 13 per-step validators + dispatch | 5 redesign, 5 remove, 10+ add validators |
| 6 | `src/domain/events.ts` | 7 event creators | Add phase events, remove step-specific events |
| 7 | `src/state/reducers.ts` | All action handlers | Phase-aware actions replace step-based transitions |
| 8 | `src/state/types.ts` | 56+ action types | Phase action types, removal of step-based state |

### 3.2 🟡 MODERATE — Interface Change Required (12 files)

These files consume the above types but their logic is structural-dispatch rather than step-count-specific.

| # | File Path | Dependency | What Changes |
|---|-----------|-----------|-------------|
| 1 | `src/application/commands/mappers.ts` | WorkflowStepId, SessionStatus | Map phase model instead of step model |
| 2 | `src/application/dtos/session-dto.ts` | StepDTO[] | Array becomes phase-based |
| 3 | `src/application/dtos/session-summary-dto.ts` | totalSteps: 13 | totalSteps becomes phase-aware |
| 4 | `src/application/dtos/step-dto.ts` | sequenceNumber 1-13 | Becomes component-in-phase |
| 5 | `src/application/dtos/score-dto.ts` | perStepScores keyed by WorkflowStepId | Scores keyed by phase |
| 6 | `src/application/commands/command-types.ts` | Commands referencing WorkflowStepId | Types update |
| 7 | `src/application/commands/workflow-commands.ts` | Step-based command handlers | Phase-aware commands |
| 8 | `src/state/manager.ts` | WorkflowStepId import, step-based methods | Phase-aware orchestration |
| 9 | `src/state/selectors.ts` | Step numbering selectors | Phase-aware selectors |
| 10 | `src/persistence/types.ts` | CURRENT_SCHEMA_VERSION = 2 | Schema v3 migration |
| 11 | `src/application/queries/session-queries.ts` | SessionStatus references | Status mapping updates |
| 12 | `src/application/queries/scoring-queries.ts` | Score query interface | Phase-aware queries |

### 3.3 🟢 SHALLOW — Constant/Test Change Required (39 files)

These files reference specific values or test assertions against the 13-step model. Changes are mechanical.

**Test files (27 files):**

| # | File Path | Specific Assertions |
|---|-----------|-------------------|
| 1 | `src/domain/__tests__/workflow.test.ts` | Length=13, IDs, seq numbers 1-13, all deps |
| 2 | `src/domain/__tests__/session.test.ts` | Step status transitions, 13 steps created |
| 3 | `src/domain/__tests__/scoring.test.ts` | TOTAL_STEPS/13 references, score calc |
| 4 | `src/domain/__tests__/validation.test.ts` | 13 validators, step ID mismatch checks |
| 5 | `src/domain/__tests__/events.test.ts` | Step event payloads |
| 6 | `src/__tests__/application/integration/full-workflow-bullish.test.ts` | 522 lines - complete 13-step cycle |
| 7 | `src/__tests__/application/integration/full-workflow-bearish.test.ts` | 503 lines - complete 13-step cycle |
| 8 | `src/__tests__/application/integration/complete-step.test.ts` | Step completion flow |
| 9 | `src/__tests__/application/integration/create-session.test.ts` | Session creation with 13 steps |
| 10 | `src/__tests__/application/integration/start-step.test.ts` | Step start flow |
| 11 | `src/__tests__/application/integration/invalidation.test.ts` | Invalidation cascades (13-step) |
| 12 | `src/__tests__/application/integration/error-recovery.test.ts` | Error handling |
| 13-27 | Remaining 15 test files in `src/__tests__/` | Indirect dependencies |

**Non-test files (12 files):**

| # | File Path | Specific Values |
|---|-----------|----------------|
| 1 | `src/application/commands/command-types.ts` | WorkflowStepId in command payloads |
| 2 | `src/instruments/index.ts` | Instrument listing (indirect) |
| 3 | `src/application/di.ts` | Dependency injection wiring |
| 4 | `src/persistence/__tests__/migration-registry.test.ts` | Schema version references |
| 5 | `src/persistence/__tests__/validation.test.ts` | Envelope validation |
| 6 | `src/audit/AuditService.ts` | Audit logging (step context) |
| 7 | `src/telemetry/ErrorAnalytics.ts` | Error event contexts |
| 8 | `src/telemetry/TelemetryService.ts` | Session lifecycle tracking |
| 9 | `src/analytics/AnalyticsEngine.ts` | Report generation |
| 10 | `src/analytics/ReportBuilder.ts` | Step-level analytics |
| 11 | `src/analytics/TrendAnalyzer.ts` | Trend analysis over steps |
| 12 | `src/ui/components/sessions/` | Session UI components |

---

## 4. Dependency Graph — Visual Structure

```
src/domain/types.ts                   ←── ROOT TYPE DEF
    ├── WorkflowStepId (13-literals)
    ├── StepStatus (5-value enum)
    ├── SessionStatus (3-value enum)
    ├── WorkflowStepDefinition
    ├── AnalysisSession (uses all of above)
    ├── SessionScore (uses perStepScores)
    └── StepInputs / StepOutputs (per-step key-value)
         │
    ┌────┴──────────────────────────────────────────────┐
    │                                                    │
src/domain/workflow.ts               src/domain/session.ts
    ├── CANONICAL_WORKFLOW_STEPS           ├── createSession()
    ├── getAllWorkflowSteps()              ├── startStep()
    ├── getWorkflowStep()                  ├── completeStep()
    ├── getNext/PreviousWorkflowStep()     ├── invalidateSteps()
    ├── isFirst/LastWorkflowStep()         ├── editStep()
    └── verifyWorkflowSequence()           └── abandonSession()
         │                                      │
         └──────────────────┬───────────────────┘
                            │
                 src/domain/scoring.ts
                    ├── TOTAL_STEPS = 13
                    ├── calculateScore()
                    ├── OUT_OF_SEQUENCE_PENALTY
                    └── per-step timing defaults
                            │
                 src/domain/validation.ts
                    ├── validateStepInputs() (dispatch)
                    ├── 13 per-step validators
                    ├── validateStepDependencies()
                    └── validateStepOutputs()
                            │
                 src/domain/events.ts
                    ├── 7 event creators
                    └── DomainEvent union
                            │
                    ┌───────┴────────┐
                    │                │
            Application Layer    State Layer
         ┌───┼──────────┐    ┌────┼────────┐
         │   │          │    │    │        │
       DTOs Commands  Ports  types  reducers  selectors  manager
         │   │          │    │    │        │    │
         └───┴──────────┘    └────┴────────┘    │
                            │
                   Persistence Layer
                    ├── CURRENT_SCHEMA_VERSION = 2
                    ├── Migration framework
                    └── Draft storage
                            │
              ┌─────────────┼─────────────┐
              │             │             │
        Test Files    UI Hooks      Analytics
        (88 files)    (5 hooks)     (5 engines)
```

---

## 5. Migration Isolation — Bounded Contexts

Each bounded context shows what must change and what can remain unchanged:

| Bounded Context | Files | Migration Scope | Isolation Strategy |
|----------------|-------|----------------|-------------------|
| **Domain types** | `types.ts` | 🔴 Full rewrite | New file `reality-types.ts`, V1 types untouched |
| **Workflow def** | `workflow.ts` | 🔴 Full rewrite | New file `reality-workflow.ts` |
| **Session mgmt** | `session.ts` | 🔴 Full rewrite | New file `reality-session.ts` |
| **Scoring** | `scoring.ts` | 🔴 Full rewrite | New file `reality-scoring.ts` |
| **Validation** | `validation.ts` | 🔴 Partial rewrite | New validators in `reality-validators/` |
| **Events** | `events.ts` | 🔴 Partial rewrite | New phase events in `reality-events.ts` |
| **State management** | `state/` | 🟡 Interface change | Feature-flag dispatch V1 vs Reality |
| **Application DTOs** | `application/dtos/` | 🟡 Interface change | Coexist with V1 DTOs |
| **Persistence** | `persistence/` | 🟢 Schema version | Schema v3 migration, keep v2 reader |
| **Tests** | `__tests__/` | 🟢 Assertion updates | V1 tests preserved; new Reality tests added |
| **UI** | `ui/` | 🟢 Minimal | Feature-flag UI routing |
| **Analytics/Telemetry** | `analytics/`, `telemetry/` | 🟢 Minimal | Step references → phase references |

---

## 6. Breaking Change Report Cross-Reference

From the audit (`BREAKING_CHANGE_REPORT.md`): **59 of 103 files affected**.

| Layer | Total Files | Affected | % |
|-------|-------------|----------|---|
| Domain | 6 | 6 | 100% |
| Application | 37 | 22 | 59% |
| State | 4 | 4 | 100% |
| Persistence | ~5 | 2 | 40% |
| Tests | 27 | 18 | 67% |
| UI/Hooks | 17 | 5 | 29% |
| Analytics | 5 | 2 | 40% |
| Other (audit, telemetry, health) | ~6 | 0 | 0% |

---

## 7. Dependency-Free Zones (Files Requiring NO Changes)

These files use no workflow types and are **safe to ignore** during migration:

- `src/config/` — environment configuration
- `src/health/` — application health monitoring
- `src/search/` (SearchEngine, SearchIndex, CommandRegistry) — search infrastructure
- `src/infrastructure/` — clock, event-bus, persistence implementation
- `src/featureFlags/` — flag framework (flags themselves need updates but framework is stable)
- `src/ui/hooks/useForm.ts` — generic form hook
- `src/application/errors/` — error handling framework
- `src/application/ports/clock-port.ts` — clock abstraction
- `src/application/events/` — event bus infrastructure
