# Persistence Specification — Trading Process Application

## Overview

This document defines the persistence architecture for the Trading Process Application. It specifies how domain data is stored, retrieved, and queried without coupling to a specific storage technology.

The domain layer is frozen and defines repository interfaces as ports. The persistence layer implements those ports as adapters. All data mapping between domain objects and storage format occurs entirely within the persistence layer.

---

## Section 1 — Storage Architecture

### 1.1 Principles

**P1 — Domain Isolation.** The persistence layer stores domain data but never interprets it. Storage format decisions do not influence domain model design.

**P2 — Aggregate Integrity.** The `AnalysisSession` aggregate is stored and retrieved as a single unit. Partial loads are forbidden — the aggregate always comes back in a consistent state.

**P3 — Append-Only Events.** Domain events are stored in an append-only log. Events are never modified or deleted. They provide the authoritative audit trail and enable session reconstruction.

**P4 — Read-Optimized Projections.** Read models are denormalized projections built from domain events. They are optimized for presentation-layer queries and may lag behind the write model by milliseconds (eventual consistency within the same process).

**P5 — Technology Interchangeable.** The storage technology can be replaced without affecting any other layer. The repository interfaces are the invariant boundary.

### 1.2 Storage Model

```
┌──────────────────────────────────────────────────────────────┐
│                        Event Store                            │
│  Append-only log of all DomainEvents, ordered by timestamp    │
│  Primary source of truth for session history                  │
└──────────────────────────────────────────────────────────────┘
                              │
                              │ replay / project
                              ▼
┌──────────────────────────────────────────────────────────────┐
│                     Aggregate Store                           │
│  Current state of each AnalysisSession aggregate              │
│  Built from event stream + snapshots for performance          │
└──────────────────────────────────────────────────────────────┘
                              │
                              │ denormalize
                              ▼
┌──────────────────────────────────────────────────────────────┐
│                       Read Models                             │
│  SessionReadModel, ScoreReadModel, JournalReadModel           │
│  Optimized for presentation-layer queries                     │
└──────────────────────────────────────────────────────────────┘
```

---

## Section 2 — Aggregate Storage

### 2.1 Storage Strategy: Event Sourcing + Snapshots

The `AnalysisSession` aggregate is stored using an event-sourcing pattern:

1. **Primary Store:** Append-only event log (`EventStore`).
2. **Materialized State:** The current state of each aggregate is reconstructed by replaying its event stream.
3. **Snapshots:** Periodically, the full aggregate state is serialized as a snapshot to avoid replaying the entire event stream on every load.

### 2.2 Snapshot Policy

| Parameter | Value | Rationale |
|-----------|-------|-----------|
| Snapshot interval | Every 10 events | A session typically has 15–30 events (13 completes, a few invalidations). 10 events balances replay speed with storage overhead. |
| Snapshot content | Full serialized `AnalysisSession` | All fields, including steps, journal entries, and score. |
| Snapshot trigger | Application layer (on save) | After persisting events, if `eventCount % 10 === 0`, take and store snapshot. |

### 2.3 Load Flow

```
SessionRepository.findById(id):
  1. Find latest snapshot for session ID.
  2. Find all events after snapshot version.
  3. If snapshot exists:
     a. Deserialize snapshot → partial session.
     b. Replay events since snapshot → final session.
  4. If no snapshot exists:
     a. Find all events for session ID.
     b. Replay all events → final session.
  5. Return fully reconstructed AnalysisSession.
```

### 2.4 Save Flow

```
SessionRepository.save(session):
  1. Compute diff from last saved state (optional — or save full aggregate).
  2. Serialize session to storage format.
  3. Store under session ID (upsert).
  4. If snapshot interval reached, store snapshot.
```

---

## Section 3 — Event Store Specification

### 3.1 Storage Schema (Logical)

```
EventRecord {
  eventId: string;             // UUID
  aggregateId: string;         // SessionId
  aggregateType: string;       // "AnalysisSession"
  version: number;             // Monotonically increasing per aggregate
  eventType: string;           // e.g. "SESSION_CREATED", "STEP_COMPLETED"
  eventData: object;           // Full event payload (JSON)
  timestamp: string;           // ISO 8601
}
```

### 3.2 Indexes

| Index | Purpose |
|-------|---------|
| Primary: (aggregateId, version) | Session stream reconstruction |
| Secondary: (eventType, timestamp) | Find events by type |
| Secondary: (timestamp) | Time-range queries |

### 3.3 Event ID Generation

Event IDs are generated by the Domain Layer (`crypto.randomUUID()` in `events.ts`). The Event Store does not generate IDs — it stores what the domain provides.

### 3.4 Event Store API (Implementation Contract)

```
interface EventStore {
  /** Append a single event. Throws on version conflict. */
  append(event: DomainEvent): void;
  
  /** Append multiple events atomically (cascade scenario). */
  appendAll(events: DomainEvent[]): void;
  
  /** Get all events for a session, ordered by version. */
  findBySessionId(sessionId: SessionId): DomainEvent[];
  
  /** Get events since a given timestamp. */
  findSince(timestamp: Date): DomainEvent[];
  
  /** Get the event stream with a version > given version. */
  findSinceVersion(sessionId: SessionId, version: number): DomainEvent[];
  
  /** Get the latest event version for a session. */
  getLatestVersion(sessionId: SessionId): number;
}
```

### 3.5 Event Replay (Reconstitution)

```
function reconstituteSession(sessionId: SessionId, events: DomainEvent[]): AnalysisSession {
  let session: AnalysisSession | null = null;
  
  for (const event of events) {
    switch (event.type) {
      case 'SESSION_CREATED':
        session = createSession(event.payload.instrument, event.payload.timeframe);
        // Override generated IDs with event's aggregateId
        break;
      case 'STEP_STARTED':
        session = startStep(session!, event.payload.stepId);
        break;
      case 'STEP_COMPLETED':
        session = completeStep(
          session!,
          event.payload.stepId,
          event.payload.inputs,
          event.payload.outputs,
          event.payload.validationResults,
        );
        break;
      case 'STEP_INVALIDATED':
        session = invalidateStep(session!, event.payload.stepId);
        break;
      case 'STEPS_INVALIDATED':
        session = invalidateFromStep(session!, event.payload.sourceStepId);
        break;
      case 'SESSION_ABANDONED':
        session = abandonSession(session!);
        break;
      case 'SESSION_COMPLETED':
        // Session is auto-completed by completeStep for step 13.
        // This event is a notification, not a state-altering command.
        break;
      // SESSION_SCORED is informational; score is part of the session aggregate
    }
  }
  
  return session!;
}
```

**Important:** Replay must call the same domain pure functions that created the state originally. This ensures invariants are re-evaluated. Replay should NOT fail for valid event sequences — if a replayed event would cause a guard to reject, the event store is corrupt.

---

## Section 4 — Session Repository Specification

### 4.1 Storage Schema (Logical)

The SessionRepository stores the current state of each `AnalysisSession` aggregate. Two approaches are acceptable:

**Option A — Full Aggregate Serialization (Recommended for initial implementation):**
```
SessionRecord {
  sessionId: string;
  instrument: string;
  timeframe: string;
  status: string;
  startedAt: string;
  completedAt: string | null;
  abandonedAt: string | null;
  currentStepNumber: number;
  invalidationCount: number;
  steps: StepRecord[];          // Array of 13 steps
  journalEntries: JournalRecord[];
  score: ScoreRecord | null;
  version: number;              // Optimistic concurrency
  updatedAt: string;
}
```

**Option B — Event Sourcing with Snapshots (Recommended for production):**
```
SessionSnapshot {
  sessionId: string;
  version: number;              // Event version this snapshot represents
  data: SessionRecord;          // Full serialized aggregate
  createdAt: string;
}
```

### 4.2 StepRecord (embedded in session)

```
StepRecord {
  stepEntityId: string;
  stepId: string;
  sequenceNumber: number;
  status: string;
  inputs: object | null;        // Raw JSON (polymorphic)
  outputs: object | null;       // Raw JSON (polymorphic)
  validationResults: ValidationResultRecord[];
  startedAt: string | null;
  completedAt: string | null;
  invalidatedAt: string | null;
  notes: string | null;
}
```

### 4.3 ValidationResultRecord (embedded in step)

```
ValidationResultRecord {
  validationId: string;
  validationName: string;
  passed: boolean;
  message: string;
  severity: string;
  validatedAt: string;
}
```

### 4.4 JournalRecord (embedded in session)

```
JournalRecord {
  journalId: string;
  sessionOutcome: string;
  processReflection: string;
  emotionalState: string | null;
  whatWentWell: string;
  whatToImprove: string;
  keyLesson: string;
  createdAt: string;
}
```

### 4.5 ScoreRecord (embedded in session)

```
ScoreRecord {
  totalScore: number;
  workflowComplianceScore: number;
  stepCompletionQualityScore: number;
  processAdherenceScore: number;
  invalidationPenalty: number;
  perStepScores: Record<string, number>;
  scoredAt: string;
}
```

### 4.6 Repository Implementation Contract

```
interface SessionRepository {
  /** Save (insert or update) a session aggregate. */
  save(session: AnalysisSession): void;
  
  /** Find a session by its ID. Returns null if not found. */
  findById(sessionId: SessionId): AnalysisSession | null;
  
  /** Find the active (IN_PROGRESS) session for an instrument+timeframe pair. */
  findActiveByInstrumentTimeframe(instrument: string, timeframe: Timeframe): AnalysisSession | null;
  
  /** Find sessions matching filter criteria. Returns summary objects. */
  findByFilter(filter: SessionFilter): SessionSummary[];
  
  /** Delete a session and its events (for testing only — not exposed to production flows). */
  delete(sessionId: SessionId): void;
}
```

### 4.7 Concurrency Control

All write operations use optimistic concurrency:

```
save(session):
  1. Read current version from storage.
  2. If session.version !== storedVersion → CONCURRENCY_CONFLICT error.
  3. Increment version.
  4. Write with new version.
```

The version field is incremented by the repository, not the domain layer. The Application Layer passes the session object as returned by the domain functions; the repository tracks versioning.

---

## Section 5 — Read Models

### 5.1 Purpose

Read models provide query-optimized data structures for the Presentation Layer. They are denormalized projections built from domain events. They eliminate the need for the Presentation Layer to traverse domain aggregates.

### 5.2 Read Model: SessionReadModel

```
SessionReadModel {
  sessionId: string;
  instrument: string;
  timeframe: string;
  status: string;
  startedAt: string;
  completedAt: string | null;
  abandonedAt: string | null;
  currentStepNumber: number;
  invalidationCount: number;
  steps: StepReadModel[];
  totalScore: number | null;
  scoreBucket: string | null;
  journalExists: boolean;
}
```

### 5.3 Read Model: StepReadModel

```
StepReadModel {
  sequenceNumber: number;
  stepId: string;
  title: string;
  status: string;
  hasInputs: boolean;
  hasOutputs: boolean;
  validationErrors: number;
  validationWarnings: number;
  startedAt: string | null;
  completedAt: string | null;
  invalidatedAt: string | null;
}
```

### 5.4 Read Model Update Flow

Read models are updated by event handlers registered in the Application Layer:

```
EventBus.publish(SessionCreatedEvent)
  → ReadModelUpdater.handler:
    → Insert new SessionReadModel row
    → Insert 13 StepReadModel rows

EventBus.publish(StepCompletedEvent)
  → ReadModelUpdater.handler:
    → Update StepReadModel for the completed step
    → Update SessionReadModel.currentStepNumber

EventBus.publish(StepsInvalidatedEvent)
  → ReadModelUpdater.handler:
    → Update all affected StepReadModel rows to INVALIDATED
    → Increment SessionReadModel.invalidationCount

EventBus.publish(SessionCompletedEvent)
  → ReadModelUpdater.handler:
    → Update SessionReadModel.status to COMPLETED
    → Update SessionReadModel.totalScore

EventBus.publish(SessionAbandonedEvent)
  → ReadModelUpdater.handler:
    → Update SessionReadModel.status to ABANDONED
```

### 5.5 Read Model Query Methods

```
interface SessionReadModelStore {
  findBySessionId(sessionId: string): SessionReadModel | null;
  findActive(): SessionReadModel[];
  findCompleted(): SessionReadModel[];
  findByInstrument(instrument: string): SessionReadModel[];
  findRecent(limit: number): SessionReadModel[];
}
```

---

## Section 6 — Data Mapping Strategy

### 6.1 Domain Object ↔ Storage Mapping

Data mapping is entirely internal to the persistence layer. The mapping converts between domain objects (pure TypeScript types/enums) and storage records (JSON-serializable objects).

**Mapping Rules:**

| Domain Concept | Storage Mapping | Notes |
|---------------|----------------|-------|
| `SessionId` (branded string) | `string` | Brand erased at boundary, restored on load |
| `StepEntityId` (branded string) | `string` | Same treatment |
| `Date` | `string` (ISO 8601) | Timezone-aware UTC strings |
| `StepStatus` (enum) | `string` | Enum key — `"LOCKED"`, `"AVAILABLE"`, etc. |
| `SessionStatus` (enum) | `string` | Enum key — `"IN_PROGRESS"`, etc. |
| `StepInputs` (polymorphic) | `{ stepId: string, data: object }` | Stored as JSON; validated structure on load |
| `StepOutputs` (polymorphic) | `{ stepId: string, data: object }` | Same as inputs |
| `Performance` | `N/A — NOT STORED` | PnL/profit/loss must never appear in storage |

### 6.2 Serialization and Deserialization

```
function serializeSession(session: AnalysisSession): SessionRecord {
  return {
    sessionId: session.sessionId,
    instrument: session.instrument,
    timeframe: session.timeframe,
    status: session.status,
    startedAt: session.startedAt.toISOString(),
    completedAt: session.completedAt?.toISOString() ?? null,
    abandonedAt: session.abandonedAt?.toISOString() ?? null,
    currentStepNumber: session.currentStepNumber,
    invalidationCount: session.invalidationCount,
    steps: session.steps.map(serializeStep),
    journalEntries: session.journalEntries.map(serializeJournal),
    score: session.score ? serializeScore(session.score) : null,
    version: 0, // Set by repository
    updatedAt: new Date().toISOString(),
  };
}

function deserializeSession(record: SessionRecord): AnalysisSession {
  // Reconstruct domain objects from storage records.
  // Branded IDs are cast (the string IS the ID).
  // Dates are parsed from ISO strings.
  // Enums are cast from strings.
  // Polymorphic types are stored as-is (they're plain objects).
  
  return {
    sessionId: record.sessionId as SessionId,
    instrument: record.instrument,
    timeframe: record.timeframe as Timeframe,
    status: record.status as SessionStatus,
    startedAt: new Date(record.startedAt),
    completedAt: record.completedAt ? new Date(record.completedAt) : null,
    abandonedAt: record.abandonedAt ? new Date(record.abandonedAt) : null,
    currentStepNumber: record.currentStepNumber,
    invalidationCount: record.invalidationCount,
    steps: record.steps.map(deserializeStep),
    journalEntries: record.journalEntries.map(deserializeJournal),
    score: record.score ? deserializeScore(record.score) : null,
  };
}
```

### 6.3 Date Handling

All dates are stored as ISO 8601 UTC strings. On deserialization:
- `Date` objects are created via `new Date(isoString)`.
- The original `Date` objects from the domain layer are preserved through serialization round-trips.

---

## Section 7 — Technology Selection Guidance

### 7.1 Recommended Approach (Initial Implementation)

**In-Memory Repository** (for development and testing):
- Implement all repository interfaces with in-memory Maps.
- Provides fast iteration and testability.
- Data lost on process restart — clearly documented.

### 7.2 Recommended Approach (Production)

| Storage Concern | Recommended Technology | Rationale |
|----------------|----------------------|-----------|
| Aggregate storage | SQLite or JSON file per session | Simple, zero-infrastructure. No ORM needed — direct serialization. SQLite handles concurrent access. |
| Event store | Same as aggregate store (append table) | Events append to an `events` table alongside aggregate records. |
| Read models | Same database (denormalized tables) | Avoids distributed data complexity. Single-file database for the entire application. |
| Alternative: Document DB | MongoDB or similar | Polymorphic StepInputs/StepOutputs map naturally to document storage. |

### 7.3 What Must NOT Be Used

- **ORM with automatic schema generation** — ORMs tend to force relational mappings that don't fit polymorphic step data. Direct serialization is preferred.
- **External event broker (Kafka, RabbitMQ)** — Entirely unnecessary for a local-process workflow tool. In-process event bus is sufficient.
- **Time-series database** — No time-series data exists in the domain.
- **Graph database** — The workflow graph is fixed at 13 nodes with linear edges. An adjacency list or simple references suffice.

---

## Section 8 — Migration Strategy

### 8.1 Schema Versioning

Each stored record carries a `schemaVersion` field:

```
SessionRecord {
  schemaVersion: 1;    // Incremented on breaking changes
  // ... other fields
}
```

### 8.2 Migration Approach

1. **Version-tolerant deserialization.** The deserializer checks `schemaVersion` and applies migrations as needed.
2. **Forward-only migrations.** Migration functions are ordered by version and applied sequentially.
3. **Idempotent.** Migrations can be applied multiple times without corrupting data.

```
function deserializeSession(record: SessionRecord): AnalysisSession {
  let data = record;
  
  // Apply migrations in order
  if (data.schemaVersion < 2) {
    data = migrateV1ToV2(data);
  }
  if (data.schemaVersion < 3) {
    data = migrateV2ToV3(data);
  }
  
  return buildSessionFromRecord(data);
}
```

### 8.3 Initial Schema Version

The initial schema version is **1**. Changes that increment the version:
- Adding a new required field to the session aggregate.
- Removing a field.
- Changing the structure of a polymorphic input/output type.
- Changing an enum's allowed values.

Changes that do NOT increment the version:
- Adding an optional field.
- Adding a new read model projection.
- Adding a new event type.

---

## Section 9 — Testing Strategy (Persistence Layer)

### 9.1 Repository Tests

Each repository implementation must pass a shared test suite:

```
interface RepositoryTestSuite {
  testSaveAndFindById(): void;
  testSaveAndFindActiveByInstrumentTimeframe(): void;
  testUpdateExistingSession(): void;
  testConcurrencyConflict(): void;
  testDeleteSession(): void;
  testFindByFilter(): void;
  testEventPersistence(): void;
  testEventStreamReplay(): void;
}
```

### 9.2 Data Mapping Tests

```
interface MappingTestSuite {
  testSessionRoundTrip(): void;      // Serialize → Deserialize → match
  testStepPolymorphicInputs(): void; // All 13 step types round-trip
  testDatePreservation(): void;      // Dates survive serialization
  testEmptyOptionalFields(): void;   // null fields survive round-trip
  testScoreRoundTrip(): void;        // Score value object round-trips
  testJournalRoundTrip(): void;      // JournalEntry round-trips
}
```

---

*End of PERSISTENCE_SPEC.md*
