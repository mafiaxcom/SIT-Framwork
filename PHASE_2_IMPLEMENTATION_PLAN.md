# Phase 2 Implementation Plan — Application & Infrastructure Layer

## Overview

Phase 2 builds the entire Application Layer, Persistence Layer, State Management, and UI specification on top of the frozen Phase 1 Domain Layer. This phase transforms the domain's pure functions into a working application.

**Domain Layer is frozen.** No Phase 2 code may modify any file in `src/domain/`. Phase 2 imports from `src/domain/index.ts` only.

---

## Section 1 — Architecture Summary

### 1.1 Module Map

```
src/
├── domain/          (FROZEN — Phase 1)
│
├── application/     (NEW — Phase 2, Step 1-3)
│   ├── commands/
│   ├── queries/
│   ├── dtos/
│   ├── events/
│   ├── errors/
│   ├── ports/
│   └── index.ts
│
├── infrastructure/  (NEW — Phase 2, Step 3-4)
│   ├── persistence/
│   │   ├── in-memory/
│   │   └── repositories/
│   ├── event-bus/
│   └── clock/
│
├── state/           (NEW — Phase 2, Step 5)
│   ├── application-state.ts
│   └── presentation-state.ts
│
├── ui/              (REFERENCE ONLY — Phase 4)
│   └── ui-workflow-spec.ts  (types matching UI_WORKFLOW_SPEC.md)
│
└── __tests__/       (NEW — Phase 2, each step has tests)
```

### 1.2 Dependency Direction

```
domain/ ───────────── no dependencies
    ↑
application/ ──────── depends on domain/
    ↑
infrastructure/ ───── depends on application/ports/ and domain/
    ↑
state/ ────────────── depends on application/dtos/ and domain/types/
    ↑
ui/ ───────────────── depends on state/ and application/ (Phase 4)
```

---

## Section 2 — Implementation Steps

### Step 1: Application Error Framework

**Objective:** Build the foundational error types and result type used by all application-layer components.

**Files to create:**
```
src/application/errors/application-error.ts
src/application/errors/error-catalog.ts
src/application/errors/index.ts
```

**Deliverables:**
| Item | Description |
|------|-------------|
| D1.1 | `ApplicationError` type with code, message, displayMessage, httpStatus, details |
| D1.2 | `Result<TSuccess, TError>` discriminated union type |
| D1.3 | Error code constants matching APPLICATION_ARCHITECTURE.md §6.3 |
| D1.4 | Unit tests: each error code creates correctly, result type narrows correctly |

**Acceptance:**
- All error codes in the catalog exist as constants.
- `Result` type exhaustively narrows with `if (result.success)`.
- All displayMessage values are user-friendly and contain no technical jargon.

---

### Step 2: Application Ports (Interfaces)

**Objective:** Define the repository, event store, and clock interfaces that the infrastructure layer implements.

**Files to create:**
```
src/application/ports/session-repository-port.ts
src/application/ports/event-store-port.ts
src/application/ports/clock-port.ts
src/application/ports/index.ts
```

**Deliverables:**
| Item | Description |
|------|-------------|
| D2.1 | `SessionRepository` interface: save, findById, findActiveByInstrumentTimeframe, findByFilter, delete |
| D2.2 | `EventStore` interface: append, appendAll, findBySessionId, findSince, findSinceVersion, getLatestVersion |
| D2.3 | `Clock` interface: now() → Date |
| D2.4 | `SessionFilter` type for findByFilter queries |

**Acceptance:**
- Each interface is a pure TypeScript `interface` (no classes, no decorators).
- All method signatures use domain types from `src/domain/types.ts`.
- No implementation code in ports — interfaces only.

---

### Step 3: DTOs

**Objective:** Define all Data Transfer Objects that the application layer returns to callers.

**Files to create:**
```
src/application/dtos/session-dto.ts
src/application/dtos/step-dto.ts
src/application/dtos/score-dto.ts
src/application/dtos/journal-dto.ts
src/application/dtos/validation-result-dto.ts
src/application/dtos/session-summary-dto.ts
src/application/dtos/index.ts
```

**Deliverables:**
| Item | Description |
|------|-------------|
| D3.1 | `SessionDTO` — full session state with embedded steps, progress, score, journal |
| D3.2 | `StepDTO` — step status, timestamps, validation summary |
| D3.3 | `ScoreDTO` — total, components, per-step, bucket label, isFinal flag |
| D3.4 | `JournalDTO` — all journal fields |
| D3.5 | `ValidationResultDTO` — validation name, passed, message, severity |
| D3.6 | `SessionSummaryDTO` — lightweight list view |

**Acceptance:**
- All DTOs are plain objects (no methods, no classes).
- DTOs use primitive types only (string, number, boolean, null) — no Date, no branded types, no enums.
- ISO 8601 strings for all dates.
- Score bucket label computed from totalScore per SCORING_SPEC.md §3.3.

---

### Step 4: Event Framework

**Objective:** Build the in-process event bus and event handler infrastructure.

**Files to create:**
```
src/application/events/event-bus.ts
src/application/events/event-handlers.ts
src/application/events/event-dispatcher.ts
src/application/events/index.ts
```

**Deliverables:**
| Item | Description |
|------|-------------|
| D4.1 | `EventBus` interface: publish, subscribe, unsubscribe |
| D4.2 | InProcessEventBus implementation (simple pub/sub, synchronous dispatch) |
| D4.3 | ReadModelUpdater handler: updates read models on each event type |
| D4.4 | EventDispatcher: wires all handlers at application startup |

**Acceptance:**
- Events are dispatched synchronously within the same process tick.
- If a handler throws, the error is caught and logged (does not crash the publisher).
- Multiple handlers can subscribe to the same event type.
- Handlers can subscribe to specific event types (narrowed by `DomainEvent['type']`).

---

### Step 5: Command Handlers

**Objective:** Implement all use-case command handlers defined in APPLICATION_ARCHITECTURE.md §2.

**Files to create:**
```
src/application/commands/session-commands.ts
src/application/commands/workflow-commands.ts
src/application/commands/journal-commands.ts
src/application/commands/command-dispatcher.ts
src/application/commands/index.ts
```

**Deliverables:**
| Item | Description |
|------|-------------|
| D5.1 | `createSession` handler — UC-S1 |
| D5.2 | `abandonSession` handler — UC-S2 |
| D5.3 | `startStep` handler — UC-W1 |
| D5.4 | `completeStep` handler — UC-W2 |
| D5.5 | `editStep` handler — UC-W3 |
| D5.6 | `abandonStep` handler — UC-W4 |
| D5.7 | `createJournalEntry` handler — UC-J1 |
| D5.8 | `CommandDispatcher` — routes commands to handlers by type |

**Handler Pattern (every handler follows this):**
```
function handleCreateSession(
  command: CreateSessionCommand,
  deps: { sessionRepo: SessionRepository; clock: Clock; eventBus: EventBus }
): Result<SessionDTO, ApplicationError> {
  // 1. Read
  const existing = deps.sessionRepo.findActiveByInstrumentTimeframe(
    command.data.instrument, command.data.timeframe
  );
  if (existing) return failure(SESSION_ALREADY_ACTIVE);

  // 2. Delegate to domain
  const session = domain.createSession(command.data.instrument, command.data.timeframe);

  // 3. Persist
  deps.sessionRepo.save(session);

  // 4. Emit event
  deps.eventBus.publish(createSessionCreatedEvent(...));

  // 5. Return DTO
  return success(toSessionDTO(session));
}
```

**Acceptance:**
- Every handler delegates to domain functions (not reimplementing domain logic).
- Every handler persists results.
- Every handler emits appropriate events on success.
- Every handler returns DTOs (not domain objects) to callers.
- All error paths from APPLICATION_ARCHITECTURE.md §6.3 return correct error codes.
- Unit tests for each handler with mocked repository/clock/eventBus.

---

### Step 6: Query Handlers

**Objective:** Implement all read-side query handlers defined in APPLICATION_ARCHITECTURE.md §2.

**Files to create:**
```
src/application/queries/session-queries.ts
src/application/queries/workflow-queries.ts
src/application/queries/scoring-queries.ts
src/application/queries/journal-queries.ts
src/application/queries/query-dispatcher.ts
src/application/queries/index.ts
```

**Deliverables:**
| Item | Description |
|------|-------------|
| D6.1 | `getSession` handler — UC-S3 |
| D6.2 | `listSessions` handler — UC-S4 |
| D6.3 | `getCurrentStep` handler — UC-W5 |
| D6.4 | `getSessionScore` handler — UC-SC1 |
| D6.5 | `getScoreBreakdown` handler — UC-SC2 |
| D6.6 | `getJournalEntry` handler — UC-J2 |
| D6.7 | `QueryDispatcher` — routes queries to handlers by type |

**Acceptance:**
- Query handlers do NOT modify state (read-only).
- Query handlers return DTOs, not domain objects.
- Session score returns `isFinal: false` for in-progress sessions.

---

### Step 7: In-Memory Persistence

**Objective:** Implement all repository and event store interfaces with in-memory storage for development and testing.

**Files to create:**
```
src/infrastructure/persistence/in-memory/in-memory-session-repository.ts
src/infrastructure/persistence/in-memory/in-memory-event-store.ts
src/infrastructure/persistence/in-memory/index.ts
src/infrastructure/event-bus/in-process-event-bus.ts
src/infrastructure/event-bus/index.ts
src/infrastructure/clock/system-clock.ts
src/infrastructure/clock/index.ts
```

**Deliverables:**
| Item | Description |
|------|-------------|
| D7.1 | `InMemorySessionRepository` — Map-backed, implements SessionRepository |
| D7.2 | `InMemoryEventStore` — array-backed, implements EventStore |
| D7.3 | `InProcessEventBus` — simple pub/sub with Map<eventType, handler[]> |
| D7.4 | `SystemClock` — returns `new Date()` |

**InMemorySessionRepository acceptance:**
- `save()`: upserts by sessionId.
- `findById()`: returns session or null.
- `findActiveByInstrumentTimeframe()`: iterates sessions matching instrument+timeframe with IN_PROGRESS status.
- `findByFilter()`: filters by status and/or instrument.
- `delete()`: removes by sessionId.
- Concurrent access: NOT required for single-thread assumption.

**InMemoryEventStore acceptance:**
- `append()`: adds to array.
- `appendAll()`: adds multiple atomically.
- `findBySessionId()`: filters by aggregateId.
- `findSince()`: filters by timestamp > given value.
- All events retain their original structure (no modification).

---

### Step 8: Application State Manager

**Objective:** Implement the application-level state management defined in APPLICATION_STATE_SPEC.md.

**Files to create:**
```
src/state/application-state.ts
src/state/application-state-manager.ts
src/state/index.ts
```

**Deliverables:**
| Item | Description |
|------|-------------|
| D8.1 | `ApplicationState` type matching APPLICATION_STATE_SPEC.md §2.1 |
| D8.2 | `ApplicationStateManager` — read/write state with immutable updates |
| D8.3 | State lifecycle: default → command success → update → render trigger |
| D8.4 | `isProcessing` guard: prevents concurrent command dispatch |

**StateManager API:**
```
interface ApplicationStateManager {
  getState(): ApplicationState;
  updateState(updater: (prev: ApplicationState) => ApplicationState): void;
  subscribe(listener: (state: ApplicationState) => void): () => void;  // returns unsubscribe
  reset(): void;
}
```

**Acceptance:**
- State is updated immutably (new object on every change).
- `subscribe` notifies on every state change.
- After command success: `activeSession` updated, `isProcessing` reset, `lastOperation` set.
- After command failure: `isProcessing` reset, `lastOperation` set with error, domain state NOT changed.

---

### Step 9: Integration Wiring

**Objective:** Wire all components together at the application entry point.

**Files to create:**
```
src/application/index.ts          (public API — exposes dispatcher)
src/main.ts                       (application entry point)
src/application/di.ts             (dependency injection wiring)
```

**Deliverables:**
| Item | Description |
|------|-------------|
| D9.1 | `src/main.ts` — creates all dependencies, wires event bus, starts application |
| D9.2 | DI wiring: repository, event store, clock, event bus → command handlers |
| D9.3 | Event handler registration: read model updater subscribes to all event types |
| D9.4 | Public API: `executeCommand()` and `executeQuery()` dispatcher |

**Wiring Diagram:**
```
function createApplication(): Application {
  // Infrastructure
  const clock = new SystemClock();
  const eventBus = new InProcessEventBus();
  const sessionRepo = new InMemorySessionRepository();
  const eventStore = new InMemoryEventStore();

  // Event handlers
  const readModelUpdater = new ReadModelUpdater(sessionRepo);
  eventBus.subscribe('SESSION_CREATED', readModelUpdater.onSessionCreated);
  eventBus.subscribe('STEP_COMPLETED', readModelUpdater.onStepCompleted);
  eventBus.subscribe('STEPS_INVALIDATED', readModelUpdater.onStepsInvalidated);
  eventBus.subscribe('SESSION_COMPLETED', readModelUpdater.onSessionCompleted);
  eventBus.subscribe('SESSION_ABANDONED', readModelUpdater.onSessionAbandoned);

  // Event persistence handler
  eventBus.subscribe('*', (event) => eventStore.append(event));

  // Command handlers
  const deps = { sessionRepo, eventBus, clock };
  const commandHandlers = {
    CREATE_SESSION: (cmd) => handleCreateSession(cmd, deps),
    ABANDON_SESSION: (cmd) => handleAbandonSession(cmd, deps),
    START_STEP: (cmd) => handleStartStep(cmd, deps),
    COMPLETE_STEP: (cmd) => handleCompleteStep(cmd, deps),
    EDIT_STEP: (cmd) => handleEditStep(cmd, deps),
    ABANDON_STEP: (cmd) => handleAbandonStep(cmd, deps),
    CREATE_JOURNAL: (cmd) => handleCreateJournalEntry(cmd, deps),
  };

  // Query handlers
  const queryHandlers = { ... };

  return {
    executeCommand: (command) => dispatch(command, commandHandlers),
    executeQuery: (query) => dispatch(query, queryHandlers),
    getState: () => stateManager.getState(),
    subscribe: (listener) => stateManager.subscribe(listener),
  };
}
```

---

### Step 10: End-to-End Integration Tests

**Objective:** Test the full application stack from command dispatch through domain execution through persistence.

**Files to create:**
```
src/__tests__/application/create-session.test.ts
src/__tests__/application/full-workflow.test.ts
src/__tests__/application/invalidation-cascade.test.ts
src/__tests__/application/scoring.test.ts
src/__tests__/application/journal.test.ts
src/__tests__/application/error-paths.test.ts
src/__tests__/application/session-persistence.test.ts
```

**Test Scenarios:**

| Test | Description |
|------|-------------|
| Full happy-path workflow | Create session → Start step 1 → Complete step 1 → ... → Complete step 13 → Score displayed |
| Invalidation cascade | Complete steps 1-5 → Edit step 2 → Steps 3-5 invalidated → Re-complete all |
| Duplicate session rejection | Create session (EUR/USD, H1) → Create session (EUR/USD, H1) → Error |
| Abandon session mid-workflow | Create session → Complete steps 1-3 → Abandon → Session marked abandoned, read-only |
| Step validation failure | Complete step 1 with empty bias → Validation error returned |
| Abandon step | Start step → Abandon → Step returns to AVAILABLE |
| Journal at step 13 | Complete steps 1-12 → Create journal → Complete step 13 → Session completed, score computed |
| Score for abandoned session | Complete 3 steps → Abandon → Score has partial data |
| Session persistence round-trip | Create → Complete 5 steps → Save → Load from repo → State matches |
| Event replay | Create session → Complete steps 1-3 → Replay events → Same session state |
| Concurrent create rejection | Create session → Second create for same instrument+timeframe → 409 error |

**Acceptance:**
- All tests pass with 100% success rate.
- Tests use `InMemorySessionRepository` and `InProcessEventBus`.
- Tests run with `npx vitest run`.
- No tests depend on external files or network.

---

## Section 3 — File Manifest

### 3.1 New Files (Complete List)

```
src/application/
├── commands/
│   ├── command-dispatcher.ts
│   ├── journal-commands.ts
│   ├── session-commands.ts
│   ├── workflow-commands.ts
│   └── index.ts
├── dtos/
│   ├── journal-dto.ts
│   ├── score-dto.ts
│   ├── session-dto.ts
│   ├── session-summary-dto.ts
│   ├── step-dto.ts
│   ├── validation-result-dto.ts
│   └── index.ts
├── errors/
│   ├── application-error.ts
│   ├── error-catalog.ts
│   └── index.ts
├── events/
│   ├── event-bus.ts
│   ├── event-dispatcher.ts
│   ├── event-handlers.ts
│   └── index.ts
├── ports/
│   ├── clock-port.ts
│   ├── event-store-port.ts
│   ├── session-repository-port.ts
│   └── index.ts
├── queries/
│   ├── journal-queries.ts
│   ├── query-dispatcher.ts
│   ├── scoring-queries.ts
│   ├── session-queries.ts
│   ├── workflow-queries.ts
│   └── index.ts
├── di.ts
├── index.ts
└── main.ts

src/infrastructure/
├── clock/
│   ├── system-clock.ts
│   └── index.ts
├── event-bus/
│   ├── in-process-event-bus.ts
│   └── index.ts
└── persistence/
    ├── in-memory/
    │   ├── in-memory-event-store.ts
    │   ├── in-memory-session-repository.ts
    │   └── index.ts
    └── index.ts

src/state/
├── application-state.ts
├── application-state-manager.ts
└── index.ts

src/__tests__/
└── application/
    ├── create-session.test.ts
    ├── full-workflow.test.ts
    ├── invalidation-cascade.test.ts
    ├── scoring.test.ts
    ├── journal.test.ts
    ├── error-paths.test.ts
    └── session-persistence.test.ts
```

**Total new files: ~40 files.**

### 3.2 Files NOT Modified

The following files are frozen and must NOT be changed during Phase 2:

```
src/domain/types.ts
src/domain/workflow.ts
src/domain/session.ts
src/domain/scoring.ts
src/domain/validation.ts
src/domain/events.ts
src/domain/index.ts
src/domain/__tests__/*.ts
vitest.config.ts
PROJECT_CONSTITUTION.md
WORKFLOW_SPEC.md
DOMAIN_MODEL.md
STATE_MACHINE.md
SCORING_SPEC.md
COMPONENT_ARCHITECTURE.md
IMPLEMENTATION_PLAN.md
```

---

## Section 4 — Dependency Order

### 4.1 Build Order

```
Step 1: Error Framework          (no deps)
    ↓
Step 2: Port Interfaces         (depends on domain types)
    ↓
Step 3: DTOs                    (depends on domain types)
    ↓
Step 4: Event Framework         (depends on domain events + DTOs)
    ↓
Step 5: Command Handlers        (depends on ports + DTOs + events + domain functions)
    ↓
Step 6: Query Handlers          (depends on ports + DTOs + domain functions)
    ↓
Step 7: In-Memory Persistence   (depends on ports + domain types)
    ↓
Step 8: Application State       (depends on DTOs)
    ↓
Step 9: Integration Wiring      (depends on everything above)
    ↓
Step 10: Integration Tests      (depends on everything)
```

### 4.2 Parallelization Opportunities

| Steps | Can run in parallel? |
|-------|---------------------|
| Steps 1, 2, 3 | Yes — no interdependencies |
| Steps 4, 7 | Yes — event framework independent of persistence implementation |
| Steps 5, 6 | Yes — command and query handlers independent |
| Step 8 | Can start after Steps 3 and 5 |
| Step 9 | Depends on all prior steps |
| Step 10 | Depends on Step 9 |

---

## Section 5 — Risks and Mitigations

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| Domain function interface changes | Low | High (breaks all handlers) | Domain is frozen — no changes. All handler interfaces are designed around the existing domain API. |
| Repository serialization errors with polymorphic types | Medium | Medium | Test all 13 step input/output types in round-trip serialization tests. |
| Event bus handler ordering issues | Low | Medium | Events are dispatched synchronously. Read model updates happen in handler order — test that the order is deterministic. |
| State manager becoming inconsistent with domain | Low | High | State is updated ONLY after domain operations succeed. The `isProcessing` guard prevents concurrent updates. |
| Integration test maintenance cost | Medium | Low | Tests are co-located with the application code. In-memory persistence makes tests fast and hermetic. |

---

## Section 6 — Exit Criteria

### 6.1 All Phase 2 Deliverables

| # | Deliverable | Met When |
|---|-------------|----------|
| 1 | Error framework with all error codes | Step 1 tests pass |
| 2 | Repository, event store, and clock interfaces | Step 2 files exist with correct signatures |
| 3 | All DTOs with correct structure | Step 3 tests verify DTO construction |
| 4 | Event bus with publish/subscribe | Step 4 tests verify event delivery |
| 5 | All command handlers with success+error paths | Step 5 tests cover every handler |
| 6 | All query handlers with read-only access | Step 6 tests verify read operations |
| 7 | In-memory repository and event store | Step 7 tests pass |
| 8 | Application state manager | Step 8 tests verify state transitions |
| 9 | Integration wiring (main.ts + di.ts) | Step 9: `main.ts` starts without error |
| 10 | End-to-end integration tests | Step 10: `npx vitest run` passes all tests |

### 6.2 Quality Gates

| Gate | Requirement |
|------|-------------|
| All unit tests pass | `npx vitest run` — 0 failures |
| No type errors | `npx tsc --noEmit` — 0 errors |
| Zero domain layer modifications | `git diff src/domain/` — empty |
| All error codes tested | Every `ApplicationError` code in the catalog has ≥1 test |
| All command handlers tested | Every handler has a success test and ≥1 error path test |
| Full workflow test passes | Create → start → complete all 13 steps → score → verify score > 0 |
| Invalidation cascade test passes | Complete 5 steps → edit step 2 → verify steps 3-5 invalidated |
| Score computed correctly | Verify score matches SCORING_SPEC.md formula for a known session |
| No PnL in any DTO | grep for profit/loss/PnL/pnl/winRate across application/ → 0 matches |

---

## Section 7 — Reference Map

### 7.1 Specification to Implementation Cross-Reference

| Spec Document | Implemented In |
|---------------|---------------|
| APPLICATION_ARCHITECTURE.md | Steps 1-7 (commands, queries, DTOs, events, ports) |
| PERSISTENCE_SPEC.md | Step 7 (in-memory repo, event store) |
| APPLICATION_STATE_SPEC.md | Step 8 (state manager) |
| UI_WORKFLOW_SPEC.md | Step 10 tests verify behavioral correctness; UI implementation in Phase 4 |
| WORKFLOW_SPEC.md | Referenced by command handlers (unchanged domain layer) |
| STATE_MACHINE.md | Enforced by domain layer — handlers call domain functions |
| SCORING_SPEC.md | Referenced by score DTO bucket labels; formulas in domain layer |
| PROJECT_CONSTITUTION.md | Anti-drift rules checked in every handler and DTO |

### 7.2 Domain Function Import Map

| Use Case | Domain Functions Called |
|----------|------------------------|
| CreateSession | `createSession()` |
| AbandonSession | `abandonSession()` |
| StartStep | `startStep()` |
| CompleteStep | `validateStepInputs()`, `validateStepDependencies()`, `validateStepOutputs()`, `completeStep()`, `calculateScore()` (if step 13) |
| EditStep | `invalidateFromStep()` |
| AbandonStep | `abandonStep()` |
| GetCurrentStep | `getCurrentStep()`, `getSessionProgress()` |
| GetSessionScore | `calculateScore()` |
| CreateJournalEntry | `completeStep()` (passing journal data as step inputs) |

---

*End of PHASE_2_IMPLEMENTATION_PLAN.md*
