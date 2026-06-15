# Workflow Reality State Machine — Phase-Based State Management

**Status**: Design specification  
**Source**: WORKFLOW_REALITY_SPEC.md (canonical) + current STATE_MACHINE.md  
**Purpose**: Defines all states, transitions, events, and guards for the corrected mentor workflow

---

## Table of Contents

1. [Current State Machine Analysis](#1-current-state-machine-analysis)
2. [Phase-Based Architecture](#2-phase-based-architecture)
3. [Phase A States — Planning](#3-phase-a-states--planning)
4. [Phase B States — Waiting & Execution](#4-phase-b-states--waiting--execution)
5. [Phase C States — Management](#5-phase-c-states--management)
6. [Phase D States — Review](#6-phase-d-states--review)
7. [Cross-Phase Transitions](#7-cross-phase-transitions)
8. [Event Catalog](#8-event-catalog)
9. [Guard Conditions](#9-guard-conditions)
10. [Current → New State Mapping](#10-current--new-state-mapping)

---

## 1. Current State Machine Analysis

### Current State Machine (from STATE_MACHINE.md)

```
LOCKED → AVAILABLE → IN_PROGRESS → COMPLETED
                                     ↓
                                INVALIDATED → redo
```

### Current States Per Step

Each of the 13 steps has 5 states (LOCKED, AVAILABLE, IN_PROGRESS, COMPLETED, INVALIDATED). This means the system manages **65 state slots** (13 steps × 5 states) plus the session-level `ACTIVE` and `COMPLETED` states.

### Problems with Current Approach

1. **Flat per-step state explosion** — 65 states is unnecessary complexity. The mentor's process is organized in phases with natural grouping.
2. **No waiting state** — The "big chunk of what we do" (waiting for price) has no representation.
3. **Standalone entry sequence steps** — Structural Shift, Break, Retest, Rejection each have their own state cycle, but they are part of ONE atomic sequence.
4. **No monitoring concept** — Once in execution, there's no ability to "park" a step and wait for market conditions.
5. **No phase-level rollback** — Invalidating a step cascades through 13 individual steps. Phase-level invalidation would be more natural.

---

## 2. Phase-Based Architecture

### New State Architecture

The corrected state machine uses a **3-level hierarchy**:

```
Session (top level)
  ├── Phase A: Planning (5 components)
  ├── Phase B: Waiting → Execution (5 components + monitoring state)
  ├── Phase C: Management (2 components)
  └── Phase D: Review (1 component)
```

### State Scope

| Level | States | Scope | Transition Trigger |
|-------|--------|-------|-------------------|
| Session | `PLANNING`, `WAITING`, `EXECUTING`, `IN_TRADE`, `COMPLETED` | Entire session | Phase gates |
| Phase | `LOCKED`, `ACTIVE`, `COMPLETED`, `INVALIDATED` | Each phase | Phase completion |
| Component | `LOCKED`, `AVAILABLE`, `IN_PROGRESS`, `COMPLETED`, `INVALIDATED` | Individual analytical component | Same as current step states but fewer components |

### Number of Components

**New total: 14 components** (vs current 13 steps)

| Phase | Components | Count |
|-------|-----------|-------|
| A: Planning | Instrument Selection, Monthly Analysis, Weekly Analysis, Daily Analysis, KPOI Identification | 5 |
| B: Waiting | (monitoring state — no component state cycle) | 0 |
| B: Execution | POI Contact, Execution Opposing Move, Drop to M15/M30, Derived F&C, Entry Sequence | 5 |
| C: Management | Trade Management, Exit Record | 2 |
| D: Review | Session Review | 1 |
| **Total** | | **13 components + 1 monitoring state = 14** |

---

## 3. Phase A States — Planning

### Phase A Flow

```
SESSION.START
    │
    ▼
Phase A: ACTIVE
    │
    ├── Instrument Selection ──→ [COMPLETED]
    │         │
    │         ▼
    ├── Monthly Analysis ──→ [COMPLETED]
    │         │
    │         ▼
    ├── Weekly Analysis ──→ [COMPLETED]
    │         │
    │         ▼
    ├── Daily Analysis ──→ [COMPLETED]
    │         │
    │         ▼
    ├── KPOI Identification ──→ [COMPLETED]
    │
    ▼
Phase A: COMPLETED → Phase B Trigger
```

### Component State Transitions (same for all 5 planning components)

```
[LOCKED] ──(prev component completed)──→ [AVAILABLE]
[AVAILABLE] ──(user starts)──→ [IN_PROGRESS]
[IN_PROGRESS] ──(validations pass + user confirms)──→ [COMPLETED]
[COMPLETED] ──(prior component edited)──→ [INVALIDATED]
[INVALIDATED] ──(prior component re-completed)──→ [AVAILABLE]
```

### Phase A Guards

| Guard | Condition |
|-------|-----------|
| G-PHASE-A-ENTER | Session status is `PLANNING` and all Phase A components are `LOCKED` or `AVAILABLE` |
| G-PHASE-A-COMPLETE | All 5 planning components are `COMPLETED` and KPOI is valid |
| G-PHASE-A-INVALIDATE | Any planning component transitions to `INVALIDATED` → phase becomes `INVALIDATED`, all subsequent `COMPLETED` components in this phase revert to `AVAILABLE` |

### Phase A Special Rules

1. **Components are sequential**: Each locks until the prior is completed.
2. **Skipping is impossible**: Monthly must complete before Weekly, etc.
3. **Rerun from break**: If a component is invalidated, ALL later components in Phase A are also invalidated.
4. **No partial Phase A completion**: Phase A only completes when ALL 5 components are done.

---

## 4. Phase B States — Waiting & Execution

### Phase B is Two Sub-Phases

```
Phase A COMPLETED
    │
    ▼
╔══════════════════════════════════════╗
║     PHASE B1: WAITING (State)        ║
║                                      ║
║  Session.WAITING                     ║
║    ├── EnteredAt: timestamp          ║
║    ├── KPOI: [reference]             ║
║    ├── Duration: [elapsed]           ║
║    ├── Observations: [...]            ║
║    └── PriceRelative: [above/below]  ║
║                                      ║
║  Transitions:                        ║
║    price arrives at KPOI → Phase B2  ║
║    setup invalidated → Phase A redo  ║
╚══════════════════════════════════════╝
    │
    │  (PRICE ARRIVES AT KPOI)
    ▼
╔══════════════════════════════════════╗
║   PHASE B2: EXECUTION (Components)   ║
║                                      ║
║  POI Contact ──→ Execution OM ──→    ║
║  Drop to M15/M30 ──→ Derived F&C ──→║
║  Entry Sequence                      ║
╚══════════════════════════════════════╝
```

### The Waiting State (NEW — Most Important Addition)

The waiting state is NOT a component with LOCKED/AVAILABLE/IN_PROGRESS/COMPLETED. It is a **session-level state** that represents active monitoring.

```typescript
// Represented as session state, not step state
type WaitingState = {
  status: 'waiting';
  enteredAt: Date;
  kpoi: KeyPointOfInterest;
  observations: Array<{ timestamp: Date; price: number; note: string }>;
  currentPrice: number;
  priceDistanceFromKpoiPercentage: number;
  // NOT completable — you don't "complete" waiting, price arrives or it doesn't
};
```

**Key behaviors of the waiting state:**
- The session is in `WAITING` status
- No component state machine is running
- The trader can record observations (free-form notes with price/timestamp)
- The trader cannot modify Phase A components (they're locked)
- The trader can **optionally** switch to another instrument (start a new session or scalp)
- The session transitions to execution when `price arrives at KPOI` event fires
- The session can also transition back to planning (setup invalidated: price never arrived, structure changed, etc.)

### Edge Case: WAITING ⇄ EXECUTION Round-Trip

If price arrives at the KPOI and execution components (POI Contact, Opposing Move, Drop to M15/M30, Derived F&C) are started but the entry sequence does not reach confirmation — for example, the break is observed but the retest is not clean, or the retest is observed but the rejection quality is insufficient — the session MUST be able to return to WAITING rather than forcing a "skipped" verdict.

**Transition rule**: If the Entry Sequence's internal progression is at `break_observed`, `awaiting_retest`, `retest_observed`, or `awaiting_rejection` (i.e., the setup has not fully played out but price has NOT invalidated the KPOI), the trader may choose to return to WAITING. All execution component state is preserved as-is. When price re-engages the KPOI, execution resumes from the saved progression state.

**This is NOT an invalidation.** The execution components remain COMPLETED; only the entry sequence resets its internal progression to `awaiting_break`. The session status returns to `WAITING` and the timer restarts.

**Guard condition for this transition:**
```
G-B2-TO-WAITING | Entry progression < 'entered' AND KPOI not invalidated → Allow return to WAITING
```

This guard prevents two illegal transitions:
1. Cannot return to WAITING if entry was already confirmed (entered) — must proceed to Management.
2. Cannot return to WAITING if the KPOI itself is invalidated — must go back to Phase A.

### Execution Component States (Phase B2)

Same component state machine as Phase A (LOCKED → AVAILABLE → IN_PROGRESS → COMPLETED), but with these special rules:

#### POI Contact — Special Rule

```
This component can complete with status "not_yet" or "approaching"
without creating an invalid state. The session stays in WAITING.
Only "contacted" triggers progression to Execution Opposing Move.
```

#### Entry Sequence — Collapsed (Old Steps 7-10)

The entry sequence is a **single component** with an internal progression tracker:

```
Entry Sequence Component States:
  LOCKED → AVAILABLE → IN_PROGRESS → COMPLETED
                                        (or SKIPPED if no trade)

Internal progression (tracked within the single component):
  awaiting_break → break_observed → awaiting_retest → retest_observed
  → awaiting_rejection → rejection_observed → entered / skipped
```

This means:
- The entire break → retest → rejection → entry process is ONE component
- The user can see progression internally
- But there's only ONE COMPLETED event (when entry is confirmed or skipped)
- No state management overhead for 4 separate state cycles

### Phase B Guards

| Guard | Condition |
|-------|-----------|
| G-PHASE-B1-ENTER | Phase A is COMPLETED, session status can be PLANNING→WAITING |
| G-PHASE-B1-EXIT | Price contact event fires (contacted) OR invalidation |
| G-PHASE-B2-ENTER | Price contact status is "contacted" |
| G-PHASE-B2-COMPLETE | Entry Sequence is COMPLETED (entered or skipped) |
| G-PHASE-B2-SKIP | Entry confirmed as "skipped" (no trade taken) → transitions directly to Phase D Review |

---

## 5. Phase C States — Management

### Phase C Flow

```
Phase B COMPLETED
    │
    ▼
Phase C: ACTIVE
    │
    ├── Trade Management Decision ──→ [COMPLETED]
    │         │
    │         ▼
    ├── Exit Record ──→ [COMPLETED]
    │
    ▼
Phase C: COMPLETED → Phase D Trigger
```

### Trade Management Decision — Separate from Entry

Unlike the current design (where Scalp vs Hold is Step 12, after Entry as Step 11), the corrected workflow has Trade Management as part of the MANAGEMENT phase, separate from the entry sequence. This means:

1. The trader enters → THEN decides management approach
2. The management decision can reference the entry parameters
3. The target is explicitly tied to a derived level from the execution analysis

### Exit Record — NEW Component

The current workflow has no explicit "Exit" step. The corrected workflow adds an Exit Record component in the Management phase.

| Field | Type | Description |
|-------|------|-------------|
| Exit Price | number | Price at exit |
| Exit Reason | enum | target_hit / stop_loss_hit / manual_exit / time_exit |
| Description | text | What happened at exit |
| Risk-to-Reward | number | Computed automatically |
| Timestamp | Date | When exit occurred |

---

## 6. Phase D States — Review

### Phase D Flow

```
Phase C COMPLETED
    │
    ▼
Phase D: ACTIVE
    │
    └── Session Review ──→ [COMPLETED]
    │
    ▼
Phase D: COMPLETED → SESSION COMPLETED
```

### Session Review — Terminal Component

Once Session Review is completed, the session is immutable. No further edits are permitted.

---

## 7. Cross-Phase Transitions

### Complete State Machine (Session Level)

```
                    ╔════════════════════╗
                    ║    SESSION START   ║
                    ╚════════════════════╝
                              │
                              ▼
                    ╔════════════════════╗
         ┌─────────║  PHASE A: PLANNING ║←────────┐
         │         ╚════════════════════╝         │
         │           │          ▲                  │
         │           │          │ (invalidated)    │
         │           ▼          │                  │
         │         ╔════════════════════╗         │
         │         ║  PHASE B1: WAITING ║─────────┘
         │         ╚════════════════════╝
         │           │
         │           │ (price arrives)
         │           ▼
         │         ╔════════════════════╗
         │         ║ PHASE B2: EXECUTION║
         │         ╚════════════════════╝
         │           │
         │           │ (entered)
         │           ▼
         │         ╔════════════════════╗
         │         ║ PHASE C: MGMT     ║
         │         ╚════════════════════╝
         │           │
         │           │ (exited)
         │           ▼
         │         ╔════════════════════╗
         │         ║ PHASE D: REVIEW   ║
         │         ╚════════════════════╝
         │           │
         │           ▼
         │         ╔════════════════════╗
         │         ║ SESSION COMPLETED ║
         │         ╚════════════════════╝
         │
         └── Alternate path: No trade (skipped)
             Phase B2 → skip entry → Phase D (Review)
```

### Invariant: Phase Order

```
PLANNING → WAITING → EXECUTION → MANAGEMENT → REVIEW
```

Phases CANNOT be reordered. The session CANNOT skip a phase.

### Invariant: Phase Finality

Once a phase is `COMPLETED`, the session CANNOT return to it unless a subsequent phase detects a critical setup failure and explicitly requests re-planning.

### Invalidation Cascade

```
Phase A component invalidated →
  → All later Phase A components invalidated
  → Phase B (waiting state) cancelled
  → Session returns to PLANNING

Phase B component invalidated →
  → All later Phase B components invalidated (not Phase A — planning is still valid)
  → Phase C cancelled if started
  → Session returns to WAITING or earlier execution component

Phase C component invalidated →
  → Phase D cannot start
  → Phase C components before the change are still valid

Phase D invalidated →
  → Session cannot complete
  → Must redo Phase D
```

---

## 8. Event Catalog

### Internal Events (Fired by Component State Changes)

| Event | Trigger | Effect |
|-------|---------|--------|
| `PLANNING_COMPLETE` | All Phase A components COMPLETED | Session transitions from PLANNING to WAITING |
| `PRICE_ARRIVED` | POI Contact status = contacted | Session transitions from WAITING to EXECUTING |
| `TRADE_ENTERED` | Entry Sequence = entered | Session transitions from EXECUTING to IN_TRADE |
| `TRADE_SKIPPED` | Entry Sequence = skipped | Session moves to Phase D (Review) |
| `TRADE_EXITED` | Exit Record completed | Phase C complete, moves to Phase D |
| `SESSION_REVIEWED` | Session Review completed | Session becomes COMPLETED |
| `SETUP_INVALIDATED` | Any component becomes INVALIDATED | See invalidation cascade above |

### External Events (User Actions)

| Event | Trigger | Effect |
|-------|---------|--------|
| `START_SESSION` | User creates new session | Phase A: Instrument Selection becomes AVAILABLE |
| `START_COMPONENT` | User clicks "Start" on an AVAILABLE component | Component → IN_PROGRESS |
| `COMPLETE_COMPONENT` | User clicks "Complete" on an IN_PROGRESS component | Component → COMPLETED (if validations pass) |
| `RECORD_OBSERVATION` | User adds a note during waiting | Appended to WaitingState.observations |
| `CONFIRM_PRICE_ARRIVAL` | User reports price has reached KPOI | POI Contact → contacted |
| `CONFIRM_ENTRY` | User confirms trade entered | Entry Sequence → entered |
| `REPORT_EXIT` | User reports trade exited | Exit Record created |
| `COMPLETE_REVIEW` | User submits session review | Session completes |
| `INVALIDATE_COMPONENT` | User edits a completed component | Component → INVALIDATED, cascade triggers |

### System Events (Automatic)

| Event | Trigger | Effect |
|-------|---------|--------|
| `SESSION_TIMEOUT` | No activity for extended period | Warning shown, auto-save triggered |
| `PRICE_PROXIMITY_ALERT` | Price within X% of KPOI | Notification (if integrated with price feed) |
| `COMPONENT_STALE` | Component completed but too much real time elapsed | Advisory warning |

---

## 9. Guard Conditions

### Session-Level Guards

| Guard | Condition | Action If Failed |
|-------|-----------|-----------------|
| G-SESSION-START | No other active session for this instrument | Block new session creation |
| G-PHASE-TRANSITION | Current phase is COMPLETED | Block phase skip |
| G-COMPLETION | All components in current phase are COMPLETED | Block premature phase completion |

### Component-Level Guards

| Guard | Condition | Action If Failed |
|-------|-----------|-----------------|
| G-COMPONENT-AVAILABLE | All dependency components COMPLETED | Lock the component |
| G-COMPONENT-VALIDATE | All validation rules pass | Block COMPLETED transition |
| G-COMPONENT-INVALIDATE | Prior component not IN_PROGRESS | Block invalidation |

### Entry Sequence Guards

| Guard | Condition | Action If Failed |
|-------|-----------|-----------------|
| G-ENTRY-PROGRESSION | Step N completed before step N+1 | Block progression UI |
| G-ENTRY-DIRECTION | Entry direction matches Phase A final bias | Warning (non-blocking) |
| G-ENTRY-SL-LEVEL | Stop loss references a derived level | Block entry until fixed |

---

## 10. Current → New State Mapping

### Old Step → New Component Mapping

| Old (13 Steps) | New (14 Components) |
|----------------|---------------------|
| Step 1: HTF Bias | → **Multiple**: Instrument Selection, Monthly Analysis, Weekly Analysis, Daily Analysis (top-down cascade) |
| Step 2: HTF POI | → KPOI Identification (renamed, with timeframe constraint H4-H8) |
| (none) | → **NEW**: Waiting State (session-level monitoring) |
| Step 3: POI Contact | → POI Contact (kept, semantics same) |
| Step 4: Opposing Move | → Execution Opposing Move (redefined: move INTO POI, not counter-swing AT POI) |
| Step 5: Drop To M15/M30 | → Drop to M15/M30 (kept) |
| Step 6: Floors & Ceilings | → Derived Floors & Ceilings (connected to opposing move, role-flip explicit) |
| Step 7: Structural Shift | **REMOVED** — collapsed into Entry Sequence |
| Step 8: Break Confirmation | **REMOVED** — collapsed into Entry Sequence |
| Step 9: Retest Confirmation | **REMOVED** — collapsed into Entry Sequence |
| Step 10: Rejection Confirmation | **REMOVED** — collapsed into Entry Sequence |
| Step 11: Trade Entry | → Entry Sequence (unified with break/retest/rejection) |
| Step 12: Scalp vs Hold | → Trade Management Decision (target tied to derived levels) |
| (none) | → **NEW**: Exit Record |
| Step 13: Journal & Score | → Session Review (semantically the same) |

### State Count Comparison

| Aspect | Current | New | Difference |
|--------|---------|-----|------------|
| Step/Component states | 13 × 5 = 65 | 13 × 5 = 65 | Same count, different grouping |
| Session-level states | ACTIVE, COMPLETED, PAUSED | PLANNING, WAITING, EXECUTING, IN_TRADE, COMPLETED | +2 (WAITING, IN_TRADE) |
| Internal progression states | 0 | 7 (in Entry Sequence) | +7 |
| State admin overhead | High (65 independent slots) | Medium (grouped in phases) | Reduced complexity |
| Monitoring capability | None | Waiting state with observations | **NEW CAPABILITY** |
