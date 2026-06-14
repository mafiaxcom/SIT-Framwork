# Domain Model Specification — Trading Process Application

## Overview

This document defines the complete domain model for the Trading Process Application. It specifies all aggregates, entities, value objects, domain services, validation rules, and relationships that constitute the domain layer.

This specification contains no implementation code. It is implementation-technology-agnostic.

---

## Section 1 — Aggregate: AnalysisSession

### 1.1 Purpose

The AnalysisSession aggregate is the root aggregate of the domain. It represents one complete pass through the 13-step mentor workflow for a single instrument on a single timeframe. Everything in the domain model exists within or is referenced by an AnalysisSession.

### 1.2 Responsibilities

- Own the workflow lifecycle
- Maintain the current position within the workflow
- Ensure workflow invariants are preserved
- Coordinate step transitions
- Track session metadata (instrument, timeframe, timestamps)
- Maintain the ordered collection of WorkflowStep entities

### 1.3 Fields

| Field | Type | Required | Immutable After Creation | Description |
|-------|------|----------|--------------------------|-------------|
| sessionId | SessionId (value object) | Yes | Yes | Unique identifier for the session |
| instrument | Instrument (value object) | Yes | Yes | The trading instrument being analyzed |
| timeframe | Timeframe (value object) | Yes | Yes | The higher timeframe selected for bias (Daily/H4/H1) |
| status | SessionStatus (enum) | Yes | No | Current session status |
| startedAt | Timestamp | Yes | Yes | When the session was created |
| completedAt | Timestamp | No | N/A | When the session reached Step 13 completion |
| abandonedAt | Timestamp | No | N/A | When the session was abandoned |
| steps | OrderedCollection<WorkflowStep> | Yes | No | The 13 workflow steps in sequence |
| currentStepNumber | PositiveInteger (1-13) | Yes | No | The number of the current active step |
| invalidationCount | NonNegativeInteger | Yes | No | Number of invalidation events in this session |
| journalEntries | Collection<JournalEntry> | No | No | Journal entries associated with the session |
| score | SessionScore | No | N/A | The process score, assigned at Step 13 completion |

### 1.4 Validation Rules

1. **AV1 — Instrument Requirement**: Instrument must be a recognized trading instrument identifier. Must be non-empty. Cannot be changed after creation.
2. **AV2 — Timeframe Requirement**: Timeframe must be a valid higher timeframe (M15, M30, H1, H4, D1, W1, MN). Cannot be changed after creation.
3. **AV3 — Step Count Invariant**: The session must contain exactly 13 WorkflowStep entities at all times. No step may be added or removed.
4. **AV4 — Step Order Invariant**: The 13 steps must be in sequence 1 through 13. This sequence is fixed at creation and never changes.
5. **AV5 — Status Transitions Valid**: Session status transitions must follow the session state machine (see STATE_MACHINE.md).
6. **AV6 — Current Step Valid**: currentStepNumber must always be between 1 and 13 inclusive.
7. **AV7 — Single Active Per Instrument**: At most one active (non-completed, non-abandoned) session may exist per instrument-timeframe combination.
8. **AV8 — Completion Finality**: Once a session reaches COMPLETED status, no fields may be modified except those explicitly designated as post-completion (none currently defined).
9. **AV9 — Abandonment Finality**: Once a session reaches ABANDONED status, no further modifications are permitted.

### 1.5 Relationships

```
AnalysisSession (aggregate root)
├── contains → WorkflowStep (1 to 13, ordered)
│   └── contains → StepInputs (1 per step)
│   └── contains → StepOutputs (1 per step)
│   └── contains → StepValidations (0 to many)
├── references → JournalEntry (0 to many)
└── owns → SessionScore (0 or 1)
```

### 1.6 Domain Events

- **SessionCreated**: Raised when a new AnalysisSession is created.
- **StepCompleted**: Raised when a WorkflowStep transitions to COMPLETED status.
- **StepInvalidated**: Raised when a WorkflowStep transitions to INVALIDATED status.
- **InvalidationCascade**: Raised when an invalidation cascade propagates across multiple steps.
- **SessionCompleted**: Raised when step 13 completes and the session reaches COMPLETED status.
- **SessionAbandoned**: Raised when a session is marked ABANDONED.
- **SessionScored**: Raised when a score is assigned to a completed session.

---

## Section 2 — Entity: WorkflowStep

### 2.1 Purpose

A WorkflowStep represents one of the 13 steps in the mentor workflow. It is an entity — it has identity (its position in the sequence) and a lifecycle (states from LOCKED through COMPLETED or INVALIDATED).

### 2.2 Responsibilities

- Hold the step's type identifier (1-13)
- Track current state per the step state machine
- Store step-specific inputs provided by the trader
- Store step-specific outputs produced by the trader
- Track validation results for all required validations
- Record timestamps for state transitions
- Enforce that no modifications occur when in COMPLETED state

### 2.3 Fields

| Field | Type | Required | Immutable After Set | Description |
|-------|------|----------|---------------------|-------------|
| stepId | StepId (value object) | Yes | Yes | Unique identifier for this step instance |
| sessionId | SessionId | Yes | Yes | Reference to the owning session |
| stepType | StepType (enum: 1-13) | Yes | Yes | Which step this is (HTF_BIAS through JOURNAL_AND_SCORE) |
| sequenceNumber | PositiveInteger (1-13) | Yes | Yes | Position in the workflow sequence |
| status | StepStatus (enum) | Yes | No | Current step state |
| inputs | StepInputs (value object per step type) | No | When COMPLETED | The trader's inputs for this step |
| outputs | StepOutputs (value object per step type) | No | When COMPLETED | The structured outputs from this step |
| validationResults | Collection<ValidationResult> | No | When COMPLETED | Results of all validations applied |
| startedAt | Timestamp | No | N/A | When the step entered IN_PROGRESS |
| completedAt | Timestamp | No | When COMPLETED | When the step was completed |
| invalidatedAt | Timestamp | No | When INVALIDATED | When the step was invalidated |
| notes | FreeText | No | No | Optional trader notes for this step |

### 2.4 Validation Rules

1. **SV1 — Step Type Scope**: stepType must be a value in {1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13}. No other values permitted.
2. **SV2 — Sequence Consistency**: sequenceNumber must equal stepType. Step type 1 must have sequence number 1, and so on.
3. **SV3 — Session Reference Integrity**: sessionId must reference an existing, valid session.
4. **SV4 — State Transition Validity**: All status transitions must follow the step state machine (see STATE_MACHINE.md).
5. **SV5 — Completion Immutability**: When status is COMPLETED, inputs and outputs are frozen. No modifications allowed.
6. **SV6 — Input-Output Consistency**: When status is COMPLETED, both inputs and outputs must be present and non-empty.
7. **SV7 — Timestamp Consistency**: If completedAt is set, startedAt must also be set. completedAt must be after startedAt.
8. **SV8 — Step-Specific Input Validation**: The inputs for each step must conform to the step-specific input schema defined in WORKFLOW_SPEC.md.
9. **SV9 — Step-Specific Output Validation**: The outputs for each step must conform to the step-specific output schema defined in WORKFLOW_SPEC.md.
10. **SV10 — No Double Completion**: A step in COMPLETED state cannot be set to COMPLETED again.

### 2.5 Relationships

```
WorkflowStep (entity)
├── belongs to → AnalysisSession (exactly 1)
├── has → StepInputs (exactly 1, populated when step is worked on)
├── has → StepOutputs (exactly 1, populated when step is completed)
└── has → ValidationResults (0 or more, populated during completion)
```

---

## Section 3 — Value Object: StepInputs

### 3.1 Purpose

StepInputs is a polymorphic value object — its structure differs for each of the 13 steps. It captures the trader's raw inputs for a single step before validation and transformation into outputs.

### 3.2 Responsibilities

- Hold the trader's unvalidated inputs
- Provide structural type identification (which step type these inputs belong to)
- Ensure input completeness (all required fields are present per step type)
- Maintain immutability after step completion

### 3.3 Polymorphic Structure

Each step type defines its own input schema. These schemas are specified in full in WORKFLOW_SPEC.md. This section defines only the structural rules.

**General Structure (all step types):**
- A step type identifier
- Step-specific fields as defined in WORKFLOW_SPEC.md
- A metadata block with:
  - Version identifier (for schema evolution)
  - Created timestamp
  - Last modified timestamp

### 3.4 Validation Rules

1. **IV1 — Type Match**: The step type identifier in the inputs must match the step type of the owning WorkflowStep.
2. **IV2 — Field Completeness**: All required fields for the step type must be present.
3. **IV3 — Field Types**: All field values must match the specified types for that step type's schema.
4. **IV4 — No Future Timestamps**: Timestamps in inputs must not be in the future.
5. **IV5 — Schema Version**: The schema version must be compatible with the current application version.

---

## Section 4 — Value Object: StepOutputs

### 4.1 Purpose

StepOutputs is a polymorphic value object representing the validated, structured output of a completed step. Outputs are derived from inputs through validation and explicit trader confirmation.

### 4.2 Responsibilities

- Hold the structured output of a completed step
- Provide output in a normalized format for downstream step consumption
- Maintain immutability after step completion
- Serve as the reference for subsequent steps when they reference prior steps

### 4.3 General Structure

- A step type identifier
- Step-specific output fields as defined in WORKFLOW_SPEC.md
- Completion timestamp
- Reference to the inputs version that produced this output

### 4.4 Relationships

Steps reference prior steps through Output References:

```
Step N outputs ──referenced by──→ Step N+1 inputs
```

For example, Step 2 (HTF POI) inputs reference Step 1's outputs to ensure the bias is established before POI identification.

---

## Section 5 — Value Object: SessionScore

### 5.1 Purpose

SessionScore is a value object that encapsulates the process-adherence score for a completed session. It is computed by the ScoringService domain service at the time of Step 13 completion.

### 5.2 Responsibilities

- Hold the total process score (0-100)
- Provide component score breakdown
- Ensure score boundaries and constraints
- Exclude any PnL or profitability metrics

### 5.3 Fields

| Field | Type | Range | Description |
|-------|------|-------|-------------|
| sessionId | SessionId | — | Reference to the scored session |
| totalScore | Decimal | 0.0 - 100.0 | The total process-adherence score |
| workflowComplianceScore | Decimal | 0.0 - 100.0 | Score for following steps in sequence |
| stepCompletionQualityScore | Decimal | 0.0 - 100.0 | Average quality across all 13 steps |
| processAdherenceScore | Decimal | 0.0 - 100.0 | Score for process behavior (invalidation count, completeness) |
| invalidationPenalty | Decimal | 0.0 - 50.0 | Penalty applied for invalidation events |
| perStepScores | Map<StepType, Decimal> | 0.0 - 100.0 | Individual score for each of the 13 steps |
| scoredAt | Timestamp | — | When the score was computed |

### 5.4 Calculation Formula

```
totalScore = max(0, min(100,
    (workflowComplianceScore × 0.30) +
    (stepCompletionQualityScore × 0.35) +
    (processAdherenceScore × 0.35) -
    invalidationPenalty
))
```

See SCORING_SPEC.md for complete formula definitions, weighting rationale, and edge cases.

### 5.5 Validation Rules

1. **SCV1 — Range Bounds**: All score components must be between 0.0 and 100.0.
2. **SCV2 — Total Calculation**: totalScore must equal the computed formula — it cannot be manually adjusted.
3. **SCV3 — Determinism**: The same session data must always produce the same score.
4. **SCV4 — No PnL**: No component of the score may be derived from PnL, profit, loss, win rate, or any trade outcome metric.

---

## Section 6 — Entity: JournalEntry

### 6.1 Purpose

A JournalEntry captures the trader's structured self-assessment at session completion (Step 13). It is an entity because it has identity and exists independently of the session's workflow progression.

### 6.2 Responsibilities

- Record the trader's process reflection
- Capture emotional state during the session
- Document strengths and improvement areas
- Record the key lesson from the session
- Store the session outcome (process-focused, not PnL-focused)

### 6.3 Fields

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| journalId | JournalId (value object) | Yes | Unique identifier |
| sessionId | SessionId | Yes | Reference to the owning session |
| sessionOutcome | SessionOutcome (enum) | Yes | Process outcome (not PnL outcome) |
| processReflection | FreeText | Yes | Reflection on process adherence |
| emotionalState | FreeText | No (strongly recommended) | Emotional state during session |
| whatWentWell | FreeText | Yes | Strengths in process adherence |
| whatToImprove | FreeText | Yes | Areas for improvement |
| keyLesson | FreeText | Yes | Most important takeaway |
| createdAt | Timestamp | Yes | When the journal was created |

**SessionOutcome Enum Values:**
- SETUP_PLAYED_OUT_AS_PLANNED
- SETUP_DID_NOT_PLAY_OUT_AS_PLANNED
- PROCESS_FOLLOWED_NO_TRADE_TAKEN
- SESSION_ABANDONED
- EARLY_EXIT

### 6.4 Validation Rules

1. **JV1 — Session Completion**: JournalEntry can only be created when the session is at Step 13 or completed.
2. **JV2 — Required Fields**: processReflection, whatWentWell, whatToImprove, and keyLesson must be non-empty.
3. **JV3 — Outcome Allowed Values**: sessionOutcome must be one of the five defined enum values.
4. **JV4 — No PnL References**: The journal entries must not reference PnL, profit, loss, or win rate. This is enforced at entry.
5. **JV5 — Single Entry Per Session**: A session can have at most one JournalEntry (created at Step 13 completion).

### 6.5 Relationships

```
JournalEntry (entity)
└── belongs to → AnalysisSession (exactly 1)
```

---

## Section 7 — Value Object: ValidationResult

### 7.1 Purpose

ValidationResult captures the outcome of a single validation check on a workflow step. It provides traceability for all validation decisions.

### 7.2 Fields

| Field | Type | Description |
|-------|------|-------------|
| validationId | ValidationId | Unique identifier for this validation result |
| stepId | StepId | Reference to the step being validated |
| validationName | String | Name of the validation rule applied |
| passed | Boolean | Whether the validation passed |
| message | String | Human-readable message about the result |
| severity | Severity (enum) | ERROR, WARNING, INFO |
| validatedAt | Timestamp | When the validation was performed |

---

## Section 8 — Domain Services

### 8.1 WorkflowService

**Purpose:** Orchestrates the progression of a session through the 13-step workflow.

**Responsibilities:**
- Advance a session to the next step when current step completes
- Initiate invalidation cascade when a step is edited
- Validate step transition requests
- Determine the current accessible step for a session
- Lock/unlock steps according to state machine rules

**Methods (logical signature):**
- completeStep(sessionId, stepType, inputs) → Result
- editStep(sessionId, stepType, newInputs) → Result (triggers cascade)
- getCurrentStep(sessionId) → WorkflowStep
- getAvailableSteps(sessionId) → OrderedCollection<WorkflowStep>
- abandonSession(sessionId) → Result
- reopenSession(sessionId) → Result (starts new session, archives old)

**Dependencies:**
- AnalysisSessionRepository (interface)
- StepStateMachine

### 8.2 ScoringService

**Purpose:** Computes process-adherence scores for completed sessions.

**Responsibilities:**
- Calculate per-step completion quality scores
- Calculate workflow compliance score
- Calculate process adherence score
- Apply invalidation penalties
- Compute total score
- Validate score integrity

**Methods (logical signature):**
- scoreSession(sessionId) → SessionScore
- getPerStepBreakdown(sessionId) → Map<StepType, Decimal>
- validateScoreIntegrity(sessionScore) → Boolean

**Dependencies:**
- AnalysisSessionRepository (interface)
- ScoringPolicy (value object containing weighting configuration)

### 8.3 ValidationService

**Purpose:** Applies step-specific validation rules and aggregates results.

**Responsibilities:**
- Load the validation rules for a given step type
- Execute all validations for a step's inputs
- Aggregate validation results
- Determine step completability based on validation outcomes
- Provide validation feedback

**Methods (logical signature):**
- validateStep(stepType, inputs) → Collection<ValidationResult>
- canComplete(stepType, inputs) → Boolean
- getValidationFailures(stepType, inputs) → Collection<ValidationResult>

**Dependencies:**
- ValidationRule definitions (specified in WORKFLOW_SPEC.md)

---

## Section 9 — Domain Events (Complete)

| Event | Source | Payload | Consumer |
|-------|--------|---------|----------|
| SessionCreated | AnalysisSession | sessionId, instrument, timeframe, createdAt | Persistence, Analytics (if enabled) |
| StepCompleted | WorkflowService | sessionId, stepType, outputs, timestamp | WorkflowService (transition check) |
| StepInvalidated | WorkflowService | sessionId, stepType, triggeredByStep, timestamp | WorkflowService (cascade) |
| InvalidationCascade | WorkflowService | sessionId, stepsAffected[], triggeredByStep, timestamp | ScoringService (penalty tracking) |
| SessionCompleted | WorkflowService | sessionId, completedAt | ScoringService (trigger scoring) |
| SessionAbandoned | WorkflowService | sessionId, abandonedAt | Analytics |
| SessionScored | ScoringService | sessionId, totalScore, breakdown | Persistence |

---

## Section 10 — Repository Interfaces (Logical)

### 10.1 AnalysisSessionRepository

**Purpose:** Persistence abstraction for the AnalysisSession aggregate.

**Methods (logical):**
- findById(sessionId: SessionId) → AnalysisSession | null
- findByInstrumentTimeframe(instrument, timeframe) → AnalysisSession | null
- findActiveSessions() → Collection<AnalysisSession>
- findCompletedSessions(dateRange) → Collection<AnalysisSession>
- save(session: AnalysisSession) → void
- delete(sessionId: SessionId) → void

**Constraints:**
- Must maintain aggregate consistency
- Must enforce single active session per instrument-timeframe
- Must provide optimistic concurrency control for the aggregate

### 10.2 JournalRepository

**Purpose:** Persistence abstraction for JournalEntry entities.

**Methods (logical):**
- findById(journalId: JournalId) → JournalEntry | null
- findBySessionId(sessionId: SessionId) → JournalEntry | null
- save(journalEntry: JournalEntry) → void

### 10.3 DomainEventStore

**Purpose:** Append-only event store for all domain events.

**Methods (logical):**
- append(event: DomainEvent) → void
- findBySessionId(sessionId: SessionId) → Collection<DomainEvent>
- findSince(timestamp) → Collection<DomainEvent>

---

## Section 11 — Domain Invariants (Complete List)

| ID | Invariant | Enforcement Point |
|----|-----------|-------------------|
| D-I1 | All 13 steps exist in every session | Session creation |
| D-I2 | Steps are ordered 1-13 and never reordered | Session creation |
| D-I3 | Step N cannot be COMPLETED unless steps 1..N-1 are COMPLETED | Step completion |
| D-I4 | Editing step N invalidates all steps N+1..13 | Step edit |
| D-I5 | A COMPLETED step's inputs/outputs are immutable | State machine |
| D-I6 | A COMPLETED session is immutable | Session state machine |
| D-I7 | Score is deterministic | Score calculation |
| D-I8 | No PnL data exists anywhere in the domain | All input boundaries |
| D-I9 | Session has exactly one instrument-timeframe pair | Session creation |
| D-I10 | Step timestamps are monotonically non-decreasing | Step completion |
| D-I11 | Validation results cannot be tampered with after step completion | Step state machine |
| D-I12 | Invalidation cascade is atomic (all or nothing) | Invalidation handler |
| D-I13 | Current step number always reflects the first non-COMPLETED step | Session state machine |
| D-I14 | No two sessions for the same instrument-timeframe can be active simultaneously | Repository |
| D-I15 | Score components are weighted per SCORING_SPEC.md | Score calculation |

---

## Section 12 — Bounded Contexts

The domain model exists within a single bounded context: **Workflow Enforcement**.

| Context Boundary | Includes | Excludes |
|------------------|----------|----------|
| Workflow Enforcement | Session lifecycle, step state machine, validation, scoring, journaling | Market data, price feeds, charting, trade execution, brokerage, PnL tracking, portfolio management, risk management, signal generation |

There is exactly one bounded context. No subdomains or supporting contexts are needed, as the application's scope is strictly limited to workflow enforcement.

---

## Section 13 — Anti-Corruption Layer

At the domain boundary, an anti-corruption layer prevents external concerns from leaking into the domain model.

**Rules:**
1. No external system (UI, persistence, or API) can create, modify, or delete domain objects directly — all modifications pass through domain services.
2. All external input must be validated by the anti-corruption layer before entering the domain.
3. Any PnL, market data, or signal information intercepted at the boundary must be rejected — it does not enter the domain.
4. External IDs and references must be translated to domain value objects at the boundary.
