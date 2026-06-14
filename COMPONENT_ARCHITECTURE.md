# Component Architecture — Trading Process Application

## Overview

This document defines the logical component architecture for the Trading Process Application. It specifies component boundaries, responsibilities, data ownership, and communication patterns.

This document contains no implementation code. It makes no assumptions about specific frameworks, UI libraries, or infrastructure technologies.

---

## Section 1 — Architecture Principles

### 1.1 Layered Architecture

The application follows a strict layered architecture with the following rules:

1. **Outer layers may depend on inner layers. Inner layers never depend on outer layers.**
2. **Dependencies cross boundaries through interfaces, not concrete implementations.**
3. **Each layer has a single responsibility. No layer may take on responsibilities from another layer.**
4. **The domain layer has zero external dependencies.**

### 1.2 Layer Diagram

```
┌──────────────────────────────────────────────────────┐
│                 Presentation Layer                     │
│  (Workflow UI, Step Panels, Score Display, Journal)   │
├──────────────────────────────────────────────────────┤
│                 Application Layer                      │
│  (Use Cases, Session Management, Orchestration)       │
├──────────────────────────────────────────────────────┤
│                 State Machine Layer                    │
│  (Step Machine, Session Machine, Invalidation)        │
├──────────────────────────────────────────────────────┤
│                   Domain Layer                         │
│  (Entities, Value Objects, Aggregates, Services)      │
├──────────────────────────────────────────────────────┤
│                Persistence Layer                       │
│  (Repositories, Event Store, Data Mappings)           │
└──────────────────────────────────────────────────────┘
```

### 1.3 Dependency Direction

```
Presentation ──→ Application ──→ State Machine ──→ Domain
     │                │                │
     └────────────────┴────────────────┘
                    │
                    ▼
            Persistence Layer
```

Presentation depends on Application. Application depends on State Machine AND Domain. State Machine depends on Domain. Persistence depends on Domain (interfaces). Infrastructure concerns are injected at the outer layers.

---

## Section 2 — Domain Layer

### 2.1 Responsibility

Encapsulate all business logic and domain rules. This layer is the heart of the application — it contains the entities, value objects, aggregates, domain services, and domain events that model the mentor workflow.

### 2.2 Components

| Component | Type | Responsibility |
|-----------|------|----------------|
| AnalysisSession | Aggregate Root | Own the session lifecycle, coordinate steps |
| WorkflowStep | Entity | Represent a single workflow step with its state |
| JournalEntry | Entity | Capture session journal and reflection |
| SessionScore | Value Object | Hold the computed process-adherence score |
| StepInputs | Value Object (polymorphic) | Hold trader inputs for a step |
| StepOutputs | Value Object (polymorphic) | Hold structured outputs of a completed step |
| ValidationResult | Value Object | Capture outcome of a single validation check |
| WorkflowService | Domain Service | Orchestrate step progression and invalidation |
| ScoringService | Domain Service | Compute process-adherence scores |
| ValidationService | Domain Service | Apply step-specific validation rules |
| DomainEvent | Event | Record significant domain occurrences |

### 2.3 Data Ownership

The Domain Layer owns all business data. No other layer creates, modifies, or deletes domain data — they may only read it and pass commands through domain services.

### 2.4 Boundaries

- **Input Boundary**: Domain services accept validated commands. Invalid commands are rejected.
- **Output Boundary**: Domain events notify the outside world of state changes. Domain services return results (success/failure with data).
- **Persistence Boundary**: Repository interfaces are defined in the domain layer but implemented in the persistence layer.

### 2.5 Layer Rules

1. No external dependency imports (no UI, no network, no database).
2. All timestamps use a domain-defined clock interface (injectable, testable).
3. All identifiers are domain value objects, not strings or primitives.
4. Domain events are plain data structures.

---

## Section 3 — State Machine Layer

### 3.1 Responsibility

Formalize and enforce all state transitions for both steps and sessions. This layer acts as the workflow engine that ensures no invalid progression can occur.

### 3.2 Components

| Component | Type | Responsibility |
|-----------|------|----------------|
| StepStateMachine | Engine | Manage individual step state transitions |
| SessionStateMachine | Engine | Manage overall session state transitions |
| TransitionValidator | Validator | Check guard conditions for transition validity |
| InvalidationCoordinator | Coordinator | Execute and manage invalidation cascades |
| StateReader | Reader | Provide read-only access to current states |

### 3.3 Data Ownership

The State Machine Layer owns the transition rules. It does not own domain data — it reads step states from the domain layer and applies transitions by calling domain services.

### 3.4 Boundaries

- **Input Boundary**: Accepts transition commands (stepId + event) from the Application Layer.
- **Output Boundary**: Returns transition results (success with new state / failure with reason).
- **Side Effects**: On valid transition, raises domain events that other layers can observe.

### 3.5 Layer Rules

1. The state machine must be deterministic — same input always produces same output.
2. No business logic outside the state machine may make state transition decisions.
3. Guard conditions are evaluated before any state change.
4. Cascade operations are atomic (all-or-nothing).
5. All transitions are logged.

---

## Section 4 — Application Layer

### 4.1 Responsibility

Orchestrate use cases by coordinating between the presentation layer, domain layer, and state machine layer. This layer contains no business logic — it delegates to the domain and state machine.

### 4.2 Components

| Component | Type | Responsibility |
|-----------|------|----------------|
| SessionUseCases | Coordinator | Create/abandon/reopen sessions |
| WorkflowUseCases | Coordinator | Advance steps, edit steps, complete steps |
| ScoringUseCases | Coordinator | Trigger scoring, retrieve scores |
| JournalUseCases | Coordinator | Create journal entries |
| QueryHandlers | Reader | Provide read models for the presentation layer |

### 4.3 Use Cases

#### SessionUseCases
- **CreateSession**: Create a new AnalysisSession for a given instrument and timeframe.
- **AbandonSession**: Mark a session as abandoned.
- **GetSessionStatus**: Retrieve current session state and progress.

#### WorkflowUseCases
- **StartStep**: Transition a step from AVAILABLE to IN_PROGRESS.
- **CompleteStep**: Validate inputs, transition step to COMPLETED, cascade unlocking of subsequent step.
- **EditStep**: Reopen a completed step for editing, trigger invalidation cascade.
- **GetCurrentStep**: Determine the current active step.
- **GetStepHistory**: Retrieve the history of a step's states.

#### ScoringUseCases
- **ScoreSession**: Compute the score for a completed session.
- **GetScoreBreakdown**: Retrieve component scores for analysis.
- **GetAllScores**: List all scores for a given instrument-timeframe.

#### JournalUseCases
- **CreateJournalEntry**: Create the session journal at Step 13.
- **GetJournalEntry**: Retrieve the journal for a given session.

### 4.4 Data Ownership

The Application Layer owns no persistent data. It coordinates the flow of data between other layers. It may hold transient data (current session reference, use case state) but does not store it.

### 4.5 Boundaries

- **Input Boundary**: Accepts commands from the Presentation Layer (user actions) or external interfaces.
- **Output Boundary**: Returns results (data or confirmation) to the Presentation Layer.
- **Delegation**: Calls domain services and state machine methods to execute use cases.

### 4.6 Layer Rules

1. No business logic. Application layer is an orchestrator, not a decision-maker.
2. All business decisions are delegated to the domain layer or state machine.
3. No direct dependency on persistence implementations — depends on repository interfaces.
4. Transaction boundaries managed at this layer.

---

## Section 5 — Presentation Layer

### 5.1 Responsibility

Provide the user interface for interacting with the workflow. This layer renders information and captures user input, delegating all business operations to the application layer.

### 5.2 Logical Components

| Component | Responsibility |
|-----------|----------------|
| WorkflowNavigator | Display workflow progress, current step, available next steps |
| StepPanel | Render the current step's input form, display step-specific fields |
| StepStatusIndicator | Show per-step completion status |
| ValidationFeedback | Display validation results and errors |
| ScoreDisplay | Show total score, breakdown, and per-step scores |
| JournalPanel | Display and capture journal entries |
| SessionSelector | Create new sessions, select existing sessions |
| ProgressBar | Visual indicator of workflow progress (13/13) |

### 5.3 Data Ownership

The Presentation Layer owns no domain data. It holds presentation state only:
- Current view state (which step panel is visible)
- Transient form input state (unsaved input before submission)
- UI layout state (expanded/collapsed sections, scroll position)
- Display formatting preferences

### 5.4 Boundaries

- **Input Boundary**: User interactions (clicks, text entry, form submission).
- **Output Boundary**: Rendered UI (displays data from application layer queries).
- **Communication**: Through application layer use cases. Presentation does not call domain or state machine directly.

### 5.5 Component Hierarchy (Logical)

```
SessionSelector
└── WorkflowNavigator
    ├── StepStatusIndicator (x13)
    │   └── StepPanel (active step)
    │       ├── ValidationFeedback
    │       └── (step-specific input fields)
    ├── ProgressBar
    ├── ScoreDisplay
    │   └── ScoreBreakdown
    └── JournalPanel
```

### 5.6 Layer Rules

1. No business logic. Presentation only displays and captures.
2. No direct calls to domain layer or state machine — always through application layer.
3. No persistent state — all presentation state is ephemeral.
4. No assumptions about deployment target (web, desktop, terminal — all possible).

---

## Section 6 — Persistence Layer

### 6.1 Responsibility

Implement the repository interfaces defined in the domain layer. Handle data storage, retrieval, and query operations.

### 6.2 Components

| Component | Implements | Responsibility |
|-----------|------------|----------------|
| SessionRepository | AnalysisSessionRepository | CRUD for session aggregates |
| JournalRepository | JournalRepository | CRUD for journal entries |
| EventStore | DomainEventStore | Append-only event storage |
| SessionReadModel | (read model) | Denormalized session data for queries |
| DataMapper | (mapping) | Translate between domain objects and storage format |

### 6.3 Data Ownership

The Persistence Layer owns the storage format and schema. It is responsible for:
- Physical data layout
- Storage technology selection
- Query optimization
- Data integrity at storage level
- Migration between schema versions

### 6.4 Boundaries

- **Input Boundary**: Repository interfaces defined in the domain layer.
- **Output Boundary**: Domain objects (reconstituted from storage).
- **Technology**: Interchangeable — the persistence layer can be replaced without affecting any other layer.

### 6.5 Layer Rules

1. Implement domain-defined interfaces, not custom ones.
2. Return domain objects, not storage-specific data structures.
3. Translation between storage format and domain objects happens entirely within this layer.
4. No business logic in persistence layer — it is a data access layer only.
5. Query operations return data through read models optimized for the presentation layer's needs.

---

## Section 7 — Infrastructure Layer

### 7.1 Responsibility

Provide cross-cutting infrastructure services. This includes clock implementations, logging, error handling, and any other infrastructure concerns.

### 7.2 Components

| Component | Responsibility |
|-----------|----------------|
| Clock | Provide current time (domain-agnostic interface) |
| Logger | Structured logging for audit and debugging |
| IdGenerator | Generate unique identifiers for domain objects |
| ValidatorEngine | Execute validation rules against step inputs |

### 7.3 Layer Rules

1. Infrastructure components are injected into the outer layers that need them.
2. All infrastructure components implement interfaces defined in the domain or application layers.
3. Infrastructure can be replaced without changing the core application.

---

## Section 8 — Communication Patterns

### 8.1 Command Flow (User Action → Domain Change)

```
User Action
    │
    ▼
Presentation Layer
    │  (captures input, formats command)
    ▼
Application Layer (Use Case)
    │  (validates at application level)
    ├──→ State Machine Layer (validate transition)
    │       │
    │       ▼
    │   (transition approved/rejected)
    │
    ├──→ Domain Layer (execute business logic)
    │       │
    │       ├──→ Validate step inputs
    │       ├──→ Apply domain rules
    │       ├──→ Emit domain events
    │       └──→ Return result
    │
    └──→ Persistence Layer (save changes)
            │
            ▼
        (data committed)
```

### 8.2 Query Flow (Data Request → Display)

```
User Request
    │
    ▼
Presentation Layer
    │  (request state)
    ▼
Application Layer (Query Handler)
    │  (retrieve data)
    ├──→ Persistence Layer (read model query)
    │       │
    │       ▼
    │   (denormalized data returned)
    │
    └──→ Domain Layer (read-only domain query, if needed)
    │
    ▼
Presentation Layer (format and display)
```

### 8.3 Event Flow (Domain Change → Side Effects)

```
Domain Layer
    │  (emits domain event)
    ▼
Application Layer (event handler)
    │  (decide on side effect)
    ├──→ Persistence Layer (save event to event store)
    ├──→ State Machine Layer (if event triggers transition)
    └──→ Presentation Layer (update UI if applicable)
```

---

## Section 9 — Logical Component Map

### 9.1 Complete Component Inventory

```
Domain Layer:
  ├── AnalysisSession (aggregate root)
  ├── WorkflowStep (entity)
  ├── JournalEntry (entity)
  ├── SessionScore (value object)
  ├── StepInputs (value object, polymorphic)
  ├── StepOutputs (value object, polymorphic)
  ├── ValidationResult (value object)
  ├── WorkflowService (domain service)
  ├── ScoringService (domain service)
  ├── ValidationService (domain service)
  └── DomainEvent (event)

State Machine Layer:
  ├── StepStateMachine (engine)
  ├── SessionStateMachine (engine)
  ├── TransitionValidator (validator)
  ├── InvalidationCoordinator (coordinator)
  └── StateReader (reader)

Application Layer:
  ├── SessionUseCases (coordinator)
  ├── WorkflowUseCases (coordinator)
  ├── ScoringUseCases (coordinator)
  ├── JournalUseCases (coordinator)
  └── QueryHandlers (reader)

Presentation Layer:
  ├── WorkflowNavigator
  ├── StepPanel
  ├── StepStatusIndicator
  ├── ValidationFeedback
  ├── ScoreDisplay
  ├── JournalPanel
  ├── SessionSelector
  └── ProgressBar

Persistence Layer:
  ├── SessionRepository
  ├── JournalRepository
  ├── EventStore
  ├── SessionReadModel
  └── DataMapper

Infrastructure Layer:
  ├── Clock
  ├── Logger
  ├── IdGenerator
  └── ValidatorEngine
```

### 9.2 Boundary Map

```
External Boundary (User ↔ Application):
  - All user interactions flow through Presentation Layer
  - No external direct access to domain or persistence

Internal Boundaries:
  Presentation → Application   (use case interface)
  Application → State Machine  (transition interface)
  Application → Domain         (domain service interface)
  State Machine → Domain       (state reading interface)
  Application → Persistence    (repository interface)
  Infrastructure → All         (dependency injection)

Persistence Boundaries:
  Repository interfaces in Domain Layer
  Implementations in Persistence Layer
  Data mapping entirely within Persistence Layer
```

---

## Section 10 — Component Interaction Rules

### 10.1 Direct Access Forbidden

The following direct accesses are forbidden:
- Presentation → Domain (must go through Application)
- Presentation → State Machine (must go through Application)
- Presentation → Persistence (must go through Application)
- State Machine → Persistence (must go through Domain)
- Persistence → Presentation (must not depend upward)

### 10.2 Data Flow Constraints

- Domain objects never leave the domain layer boundaries except as return values from domain services.
- Read models are used for presentation-level queries. Domain objects are reconstituted for write operations.
- Events are the only mechanism for cross-layer notifications of state changes.

### 10.3 Transaction Boundaries

- One use case = one transaction boundary.
- The application layer controls when a transaction begins and ends.
- Domain services operate within a transaction but are unaware of it.
- Persistence operations are committed at the end of a successful use case execution.
- Cascade operations (invalidations) may require extended transaction boundaries.
