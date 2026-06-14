# Application Architecture Specification — Trading Process Application

## Overview

This document defines the complete architecture for the Application Layer that bridges the frozen Domain Layer to the Presentation, State Management, and Persistence layers. The Application Layer is a thin orchestration layer: it contains zero business logic, zero domain rules, and zero state machine transitions. Every business decision is delegated to the Domain Layer.

This specification is technology-agnostic. No framework, library, runtime, or UI technology is assumed.

---

## Section 1 — Architecture Principles

### 1.1 Layer Role

The Application Layer exists for exactly three purposes:

1. **Command Reception** — Accept well-structured commands from the Presentation Layer or external interfaces.
2. **Orchestration** — Call domain-layer pure functions in the correct order, manage transaction boundaries, and coordinate persistence.
3. **Result Projection** — Transform domain return values into DTOs (Data Transfer Objects) for the Presentation Layer.

### 1.2 Strict Rules

**Rule A1 — No Business Logic.** The Application Layer must never implement a rule that the Domain Layer could implement. If a decision requires understanding a domain concept (step, session, score, validation), the Application Layer delegates it.

**Rule A2 — No Domain Mutation.** The Application Layer does not modify domain objects directly. It calls domain pure functions that return new instances. The Application Layer is responsible for persisting the returned instance.

**Rule A3 — No State Machine Decisions.** The Application Layer does not evaluate whether a transition is valid. It calls the session functions (`startStep`, `completeStep`, etc.) which internally enforce state machine rules via guard conditions.

**Rule A4 — One Command = One Transaction.** Every public use-case method opens a transaction, executes, and commits or rolls back atomically.

**Rule A5 — Read/Write Separation.** Command operations (sessions, steps, scoring) go through use cases. Read operations go through query handlers against read models.

### 1.3 Data Flow

```
Presentation Layer (command)
    │
    ▼
Application Layer (use case)
    │  ┌────────────────────────────────────────────────┐
    ├──│ Domain Layer (pure function, returns new state) │
    │  └────────────────────────────────────────────────┘
    │  ┌───────────────────────────────────────────┐
    ├──│ Persistence Layer (save returned instance) │
    │  └───────────────────────────────────────────┘
    │  ┌──────────────────────────────────────────┐
    └──│ Event Bus (emit domain event for side fx) │
       └──────────────────────────────────────────┘
    │
    ▼
Returns DTO to Presentation Layer
```

---

## Section 2 — Use Case Inventory

### 2.1 Session Use Cases

#### UC-S1: CreateSession
**Command:**
```
{
  instrument: string;         // e.g. "EUR/USD"
  timeframe: Timeframe;        // e.g. "H1", "H4", "D1"
}
```

**Flow:**
1. Validate: instrument is non-empty, timeframe is in `VALID_TIMEFRAMES`.
2. Check: no active session exists for this instrument+timeframe (call `SessionRepository.findActiveByInstrumentTimeframe`). If one exists, reject with `SESSION_ALREADY_ACTIVE`.
3. Call `domain.createSession(instrument, timeframe)` → returns new `AnalysisSession`.
4. Call `SessionRepository.save(session)`.
5. Emit `SESSION_CREATED` domain event.
6. Return `SessionDTO`.

**Failure modes:**
| Condition | Error Code |
|-----------|-----------|
| Instrument empty | `INVALID_INSTRUMENT` |
| Timeframe not recognized | `INVALID_TIMEFRAME` |
| Active session already exists for instrument+timeframe | `SESSION_ALREADY_ACTIVE` |

---

#### UC-S2: AbandonSession
**Command:**
```
{
  sessionId: SessionId;
  reason: string | null;
}
```

**Flow:**
1. Call `SessionRepository.findById(sessionId)` → returns `AnalysisSession` or null.
2. If null, reject with `SESSION_NOT_FOUND`.
3. Call `domain.abandonSession(session)` → returns new `AnalysisSession`.
4. Call `SessionRepository.save(updatedSession)`.
5. Emit `SESSION_ABANDONED` domain event.
6. Return `SessionDTO`.

**Failure modes:**
| Condition | Error Code |
|-----------|-----------|
| Session ID not found | `SESSION_NOT_FOUND` |
| Session not IN_PROGRESS (domain throws) | `INVALID_SESSION_STATUS` |

---

#### UC-S3: GetSession
**Command:**
```
{
  sessionId: SessionId;
}
```

**Flow:**
1. Call `SessionRepository.findById(sessionId)` → returns `AnalysisSession` or null.
2. If null, reject with `SESSION_NOT_FOUND`.
3. Return `SessionDTO`.

**This is a read operation — no transaction, no event emission.**

---

#### UC-S4: ListSessions
**Command:**
```
{
  filter: 'active' | 'completed' | 'abandoned' | 'all';
  instrument?: string;
}
```

**Flow:**
1. Delegate to `SessionRepository.findByFilter(filter)`.
2. Return `SessionSummaryDTO[]`.

**This is a read operation — no transaction, no event emission.**

---

### 2.2 Workflow Use Cases

#### UC-W1: StartStep
**Command:**
```
{
  sessionId: SessionId;
  stepId: WorkflowStepId;
}
```

**Flow:**
1. Call `SessionRepository.findById(sessionId)` → `AnalysisSession` or reject.
2. Call `domain.startStep(session, stepId)` → returns new `AnalysisSession`.
3. Call `SessionRepository.save(updatedSession)`.
4. Emit `STEP_STARTED` domain event.
5. Return `SessionDTO`.

**Failure modes:**
| Condition | Error Code |
|-----------|-----------|
| Session not found | `SESSION_NOT_FOUND` |
| Session not IN_PROGRESS | `INVALID_SESSION_STATUS` |
| Prior steps not completed | `PRIOR_STEPS_NOT_COMPLETED` |
| Step not AVAILABLE | `STEP_NOT_AVAILABLE` |
| Step ID not recognized | `UNKNOWN_STEP_ID` |

---

#### UC-W2: CompleteStep
**Command:**
```
{
  sessionId: SessionId;
  stepId: WorkflowStepId;
  inputs: StepInputs;       // Polymorphic — matches step type
  outputs: StepOutputs;     // Polymorphic — matches step type
}
```

**Flow:**
1. Call `SessionRepository.findById(sessionId)` → `AnalysisSession` or reject.
2. Validate inputs: call `domain.validateStepInputs(stepEntityId, inputs)`.
   - If any ERROR-severity failures exist, reject with `VALIDATION_FAILED` and include the failures.
3. Validate dependencies: call `domain.validateStepDependencies(session.steps, stepId)`.
   - If any failures exist, reject with `DEPENDENCY_FAILED`.
4. Validate outputs: call `domain.validateStepOutputs(stepEntityId, outputs)`.
   - If any failures exist, reject with `OUTPUT_INVALID`.
5. Call `domain.completeStep(session, stepId, inputs, outputs, validationResults)` → returns new `AnalysisSession`.
6. If the completed step was step 13 (`journal_and_score`):
   a. The domain function automatically marks the session COMPLETED.
   b. Call `domain.calculateScore(updatedSession)`.
   c. Attach score to session record.
7. Call `SessionRepository.save(updatedSession)`.
8. Emit `STEP_COMPLETED` domain event.
   - If session completed, also emit `SESSION_COMPLETED` and `SESSION_SCORED`.
9. Return `SessionDTO` with optional `ScoreDTO`.

**Failure modes:**
| Condition | Error Code |
|-----------|-----------|
| Session not found | `SESSION_NOT_FOUND` |
| Step validation fails | `VALIDATION_FAILED` |
| Dependency check fails | `DEPENDENCY_FAILED` |
| Output validation fails | `OUTPUT_INVALID` |
| Step not IN_PROGRESS | `STEP_NOT_IN_PROGRESS` |
| Timestamp monotonicity violation | `TIMESTAMP_VIOLATION` |

**Implementation Notes:**
- `validationResults` is assembled from the three `validate*` calls (step inputs + dependencies + outputs) before passing to `completeStep`.
- The scoring result is stored as part of the session aggregate (the session itself holds `score: SessionScore | null`).

---

#### UC-W3: EditStep (Trigger Invalidation)
**Command:**
```
{
  sessionId: SessionId;
  stepId: WorkflowStepId;   // The completed step to reopen
}
```

**Flow:**
1. Call `SessionRepository.findById(sessionId)` → `AnalysisSession` or reject.
2. Call `domain.invalidateFromStep(session, stepId)` → returns new `AnalysisSession` with cascade applied.
3. Call `SessionRepository.save(updatedSession)`.
4. Emit `STEPS_INVALIDATED` domain event (cascade event).
5. Return `SessionDTO`.

**Failure modes:**
| Condition | Error Code |
|-----------|-----------|
| Session not found | `SESSION_NOT_FOUND` |
| Step not COMPLETED | `STEP_NOT_COMPLETED` |
| Session not IN_PROGRESS | `INVALID_SESSION_STATUS` |
| Step ID not recognized | `UNKNOWN_STEP_ID` |

**Note:** After edit, the caller (presentation layer) is expected to re-enter inputs for the reopened step, then call CompleteStep. The cascade recovery happens automatically as each prior step is re-completed — the domain function `completeStep` transitions INVALIDATED→AVAILABLE for the next locked step.

---

#### UC-W4: AbandonStep
**Command:**
```
{
  sessionId: SessionId;
  stepId: WorkflowStepId;   // The IN_PROGRESS step to abandon
}
```

**Flow:**
1. Call `SessionRepository.findById(sessionId)` → `AnalysisSession` or reject.
2. Call `domain.abandonStep(session, stepId)` → returns new `AnalysisSession`.
3. Call `SessionRepository.save(updatedSession)`.
4. Return `SessionDTO`.

---

#### UC-W5: GetCurrentStep
**Command:**
```
{
  sessionId: SessionId;
}
```

**Flow:**
1. Call `SessionRepository.findById(sessionId)` → `AnalysisSession` or reject.
2. Call `domain.getCurrentStep(session)` → returns `WorkflowStep`.
3. Return `StepDTO`.

**This is a read operation.**

---

### 2.3 Scoring Use Cases

#### UC-SC1: GetSessionScore
**Command:**
```
{
  sessionId: SessionId;
}
```

**Flow:**
1. Call `SessionRepository.findById(sessionId)` → `AnalysisSession` or reject.
2. If session has a stored score (`session.score !== null`), return it.
3. If not yet scored (session is not yet COMPLETED), call `domain.calculateScore(session)` → returns `SessionScore`.
4. Return `ScoreDTO`.

**Implementation note:** For completed sessions, the score is stored as part of the aggregate at completion time (UC-W2 step 6). For in-progress sessions, the score is computed on-the-fly for display but NOT stored. The DTO must carry a flag `isFinal: boolean` to distinguish provisional vs final scores.

---

#### UC-SC2: GetScoreBreakdown
**Command:**
```
{
  sessionId: SessionId;
}
```

**Flow:**
1. Obtain `SessionScore` via UC-SC1 flow.
2. Return `ScoreBreakdownDTO` containing component scores, per-step scores, invalidation penalty, and bucket label.

---

### 2.4 Journal Use Cases

#### UC-J1: CreateJournalEntry
**Command:**
```
{
  sessionId: SessionId;
  sessionOutcome: SessionOutcome;
  processReflection: string;
  emotionalState: string | null;
  whatWentWell: string;
  whatToImprove: string;
  keyLesson: string;
}
```

**Flow:**
1. Call `SessionRepository.findById(sessionId)` → `AnalysisSession` or reject.
2. Validate: session must be at step 13 (`session.steps[12].status === IN_PROGRESS` or session must be COMPLETED).
3. Create `JournalEntry` object (construct using the `JournalEntry` type from domain).
4. Append journal entry to session: create a new session clone with `journalEntries` updated.
   - **Important:** The domain layer does not provide a `createJournalEntry` function. The Application Layer constructs the `JournalEntry` and creates the updated session object. This is acceptable because it is pure data assembly, not business logic.
5. Proceed with UC-W2 (CompleteStep for step 13), passing the journal data as step inputs.
6. Return `SessionDTO`.

**Failure modes:**
| Condition | Error Code |
|-----------|-----------|
| Session not found | `SESSION_NOT_FOUND` |
| Session not at step 13 | `SESSION_NOT_AT_JOURNAL_STEP` |
| Required journal field empty | `JOURNAL_FIELD_REQUIRED` |
| Session outcome is PnL-based | `INVALID_SESSION_OUTCOME` |

---

#### UC-J2: GetJournalEntry
**Command:**
```
{
  sessionId: SessionId;
}
```

**Flow:**
1. Call `SessionRepository.findById(sessionId)` → `AnalysisSession` or reject.
2. Return `journalEntries` from the session aggregate (at most 1 entry).
3. Return `JournalDTO`.

**This is a read operation.**

---

## Section 3 — Data Transfer Objects

### 3.1 DTO Rules

1. DTOs are plain objects — no methods, no business logic, no domain concepts exposed by reference.
2. DTOs carry only the data that the Presentation Layer needs for display.
3. DTOs are created by the Application Layer from domain return values.
4. DTOs are immutable after creation.

### 3.2 SessionDTO

```
{
  sessionId: string;
  instrument: string;
  timeframe: string;
  status: 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED';
  startedAt: string;           // ISO 8601
  completedAt: string | null;
  abandonedAt: string | null;
  currentStepNumber: number;   // 1-13
  invalidationCount: number;
  steps: StepDTO[];
  progress: {
    completedSteps: number;
    totalSteps: number;
    percentage: number;
  };
  score: ScoreDTO | null;
  journal: JournalDTO | null;
}
```

### 3.3 StepDTO

```
{
  stepEntityId: string;
  stepId: string;              // WorkflowStepId
  sequenceNumber: number;      // 1-13
  title: string;               // Human-readable from workflow definition
  status: 'LOCKED' | 'AVAILABLE' | 'IN_PROGRESS' | 'COMPLETED' | 'INVALIDATED';
  startedAt: string | null;
  completedAt: string | null;
  invalidatedAt: string | null;
  validations: ValidationResultDTO[];
}
```

### 3.4 ScoreDTO

```
{
  totalScore: number;           // 0-100
  isFinal: boolean;             // false = provisional (in-progress score)
  workflowComplianceScore: number;
  stepCompletionQualityScore: number;
  processAdherenceScore: number;
  invalidationPenalty: number;
  perStepScores: Record<string, number>;  // keyed by WorkflowStepId
  scoreBucket: string;          // 'EXCELLENT' | 'GOOD' | 'SATISFACTORY' | 'NEEDS_WORK' | 'REVIEW_REQUIRED'
  scoredAt: string | null;      // ISO 8601, null if provisional
}
```

**Score bucket mapping (from SCORING_SPEC.md §3.3):**
| Range | Label |
|-------|-------|
| 90-100 | EXCELLENT |
| 75-89 | GOOD |
| 50-74 | SATISFACTORY |
| 25-49 | NEEDS_WORK |
| 0-24 | REVIEW_REQUIRED |

### 3.5 ValidationResultDTO

```
{
  validationName: string;
  passed: boolean;
  message: string;
  severity: 'ERROR' | 'WARNING' | 'INFO';
}
```

### 3.6 JournalDTO

```
{
  sessionOutcome: string;
  processReflection: string;
  emotionalState: string | null;
  whatWentWell: string;
  whatToImprove: string;
  keyLesson: string;
  createdAt: string;           // ISO 8601
}
```

### 3.7 SessionSummaryDTO (for list views)

```
{
  sessionId: string;
  instrument: string;
  timeframe: string;
  status: string;
  startedAt: string;
  completedSteps: number;
  totalSteps: number;
  totalScore: number | null;
}
```

---

## Section 4 — Command/Query Separation

### 4.1 Command Interface

All commands follow a consistent pattern:

```
interface Command<TResponse> {
  type: string;          // Discriminant for routing
  aggregateId?: string;  // Session ID if applicable
  data: unknown;         // Command-specific payload
}
```

Commands are:
- CreateSession
- AbandonSession
- StartStep
- CompleteStep
- EditStep
- AbandonStep
- CreateJournalEntry

### 4.2 Query Interface

All queries follow a consistent pattern:

```
interface Query<TResponse> {
  type: string;
  aggregateId?: string;
  filters?: Record<string, unknown>;
}
```

Queries are:
- GetSession
- ListSessions
- GetCurrentStep
- GetSessionScore
- GetScoreBreakdown
- GetJournalEntry

### 4.3 Dispatcher (Logical)

The Application Layer exposes a single entry point:

```
// Command dispatcher
function executeCommand<T>(command: Command<T>): Result<T, ApplicationError>

// Query dispatcher  
function executeQuery<T>(query: Query<T>): Result<T, ApplicationError>
```

The dispatcher routes commands to the correct use-case handler based on `command.type`. This allows the Presentation Layer to have a single dependency (the dispatcher) rather than individual use-case dependencies.

---

## Section 5 — Event Infrastructure

### 5.1 Event Bus (Logical Interface)

```
interface EventBus {
  publish(event: DomainEvent): void;
  subscribe<T extends DomainEvent>(eventType: T['type'], handler: EventHandler<T>): void;
  unsubscribe(eventType: string, handler: EventHandler): void;
}
```

### 5.2 Event Handlers

Events are published by use cases after successful persistence. Handlers are registered at application startup:

| Event | Handler | Side Effect |
|-------|---------|-------------|
| `SESSION_CREATED` | ReadModelUpdater | Insert session row into read model |
| `STEP_COMPLETED` | ReadModelUpdater | Update step status in read model |
| `STEP_INVALIDATED` | ReadModelUpdater | Update step status in read model |
| `STEPS_INVALIDATED` | ReadModelUpdater | Update cascade in read model |
| `SESSION_COMPLETED` | ReadModelUpdater | Mark session completed in read model |
| `SESSION_ABANDONED` | ReadModelUpdater | Mark session abandoned in read model |
| `SESSION_SCORED` | ReadModelUpdater | Write score to read model |

### 5.3 Event Store (Delegated)

The Application Layer publishes events. Events are persisted by the EventStore (Persistence Layer). The Application Layer does not interact with the EventStore directly — it publishes through the EventBus, and a dedicated handler persists the event.

---

## Section 6 — Error Handling

### 6.1 Result Type

All use cases return a discriminated result:

```
type Result<TSuccess, TError> =
  | { success: true; data: TSuccess }
  | { success: false; error: TError; details?: unknown };
```

### 6.2 ApplicationError

```
interface ApplicationError {
  code: string;            // Machine-readable error code
  message: string;         // Human-readable message (developer-facing)
  displayMessage: string;  // Human-readable message (user-facing)
  httpStatus: number;      // HTTP status code equivalent (for API exposure)
  details?: unknown;       // Additional context (e.g., validation failures)
}
```

### 6.3 Error Code Catalog

| Code | HTTP | Meaning |
|------|------|---------|
| `SESSION_NOT_FOUND` | 404 | Session ID does not exist |
| `INVALID_INSTRUMENT` | 400 | Instrument identifier is empty or invalid |
| `INVALID_TIMEFRAME` | 400 | Timeframe is not in VALID_TIMEFRAMES |
| `SESSION_ALREADY_ACTIVE` | 409 | Active session exists for instrument+timeframe |
| `INVALID_SESSION_STATUS` | 409 | Session is not in IN_PROGRESS |
| `PRIOR_STEPS_NOT_COMPLETED` | 409 | Cannot start/complete step before prior steps |
| `STEP_NOT_AVAILABLE` | 409 | Step is not in AVAILABLE status |
| `STEP_NOT_IN_PROGRESS` | 409 | Step is not in IN_PROGRESS status |
| `STEP_NOT_COMPLETED` | 409 | Step is not in COMPLETED status |
| `UNKNOWN_STEP_ID` | 400 | Step ID does not match a known workflow step |
| `VALIDATION_FAILED` | 422 | Step-specific validation failures exist |
| `DEPENDENCY_FAILED` | 422 | Prerequisite step not completed |
| `OUTPUT_INVALID` | 422 | Step output structure is invalid |
| `TIMESTAMP_VIOLATION` | 409 | CompletedAt would be before prior step's completedAt |
| `SESSION_NOT_AT_JOURNAL_STEP` | 409 | Journal can only be created at step 13 |
| `JOURNAL_FIELD_REQUIRED` | 422 | Required journal field is empty |
| `INVALID_SESSION_OUTCOME` | 422 | Session outcome is not from allowed set |
| `INTERNAL_ERROR` | 500 | Unexpected error (domain exception, persistence failure) |

---

## Section 7 — Application Module Structure (Logical)

```
application/
├── commands/
│   ├── session-commands.ts       // CreateSession, AbandonSession
│   ├── workflow-commands.ts      // StartStep, CompleteStep, EditStep, AbandonStep
│   ├── journal-commands.ts       // CreateJournalEntry
│   └── command-dispatcher.ts     // Route command to handler
├── queries/
│   ├── session-queries.ts        // GetSession, ListSessions
│   ├── workflow-queries.ts       // GetCurrentStep
│   ├── scoring-queries.ts        // GetSessionScore, GetScoreBreakdown
│   ├── journal-queries.ts        // GetJournalEntry
│   └── query-dispatcher.ts       // Route query to handler
├── dtos/
│   ├── session-dto.ts
│   ├── step-dto.ts
│   ├── score-dto.ts
│   ├── journal-dto.ts
│   └── validation-result-dto.ts
├── events/
│   ├── event-bus.ts              // Interface
│   ├── event-handlers.ts         // Read model update handlers
│   └── event-dispatcher.ts       // Wire events -> handlers
├── errors/
│   ├── application-error.ts      // Error type
│   └── error-catalog.ts          // Error code constants
├── ports/
│   ├── session-repository-port.ts // Interface (implemented in persistence)
│   ├── event-store-port.ts        // Interface (implemented in persistence)
│   └── clock-port.ts              // Interface (implemented in infrastructure)
└── index.ts                      // Exposes dispatcher
```

---

## Section 8 — Repository Ports (Application-Layer Interfaces)

The Application Layer defines the port interfaces that the Persistence Layer implements:

### 8.1 SessionRepository

```
interface SessionRepository {
  save(session: AnalysisSession): void;
  findById(sessionId: SessionId): AnalysisSession | null;
  findActiveByInstrumentTimeframe(instrument: string, timeframe: Timeframe): AnalysisSession | null;
  findByFilter(filter: SessionFilter): SessionSummary[];
  delete(sessionId: SessionId): void;
}
```

### 8.2 EventStore

```
interface EventStore {
  append(event: DomainEvent): void;
  findBySessionId(sessionId: SessionId): DomainEvent[];
  findSince(timestamp: Date): DomainEvent[];
}
```

### 8.3 Clock

```
interface Clock {
  now(): Date;
}
```

---

## Section 9 — Technology Constraints

### 9.1 Neutrality

This specification makes no technology-specific requirements. However, the following guidance applies:

1. **Language:** TypeScript (matching the existing domain layer).
2. **Runtime:** Node.js or Deno (must support `structuredClone` and `crypto.randomUUID()` used in domain layer).
3. **Testing:** vitest (matching existing test infrastructure).
4. **Storage:** Technology-agnostic per PERSISTENCE_SPEC.md.
5. **Command Bus:** Simple synchronous dispatcher (no message broker needed for a local-process application).

### 9.2 What Must NOT Be Introduced

- No HTTP framework dependency in the application layer itself (HTTP is an outer-layer concern).
- No authentication/authorization logic (deferred to Phase 7 — this layer assumes a validated caller).
- No PnL, profit, loss, win rate, or trade outcome fields in any DTO.
- No charting, signals, predictions, or market data in any DTO.

---

## Section 10 — Testing Strategy (Application Layer)

### 10.1 Unit Tests

- Each use case tested in isolation with mocked repository.
- Every error code in the catalog has at least one test.
- Event emission verified for each successful command.

### 10.2 Integration Tests

- Use case + in-memory repository implementation.
- Full session lifecycle: create → start step → complete step → ... → complete session → score.
- Invalidation cascade: create → complete 5 steps → edit step 2 → verify steps 3-5 invalidated.
- Journal creation at step 13.

### 10.3 Commands to Verify

| Command | Success Path | Error Paths |
|---------|-------------|-------------|
| CreateSession | Creates session with 13 steps, step 1 AVAILABLE | Duplicate instrument+timeframe |
| AbandonSession | Marks session ABANDONED | Session not found, already completed |
| StartStep | Step becomes IN_PROGRESS | Prior step not completed, step not AVAILABLE |
| CompleteStep | Step becomes COMPLETED, next step unlocked | Validation fails, dependency fails |
| CompleteStep (step 13) | Session becomes COMPLETED, score computed | Journal incomplete |
| EditStep | Cascade applied, invalidationCount incremented | Step not completed |
| CreateJournalEntry | Journal attached to session | Session not at step 13 |
| GetSessionScore | Score returned | Session not found |

---

*End of APPLICATION_ARCHITECTURE.md*
