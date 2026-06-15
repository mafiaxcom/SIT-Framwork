# Workflow Reality Domain Model — Type Definitions & Data Flow

**Status**: Design specification  
**Source**: WORKFLOW_REALITY_SPEC.md (canonical) + 4 mentor transcripts  
**Purpose**: Defines all TypeScript types, interfaces, validation rules, and data flow for the corrected mentor workflow

---

## Table of Contents

1. [Design Principles](#1-design-principles)
2. [Phase A — Top-Down Analysis Types](#2-phase-a--top-down-analysis-types)
3. [Phase B — Waiting & Execution Types](#3-phase-b--waiting--execution-types)
4. [Phase C — Trade Management Types](#4-phase-c--trade-management-types)
5. [Phase D — Review Types](#5-phase-d--review-types)
6. [Session Aggregate](#6-session-aggregate)
7. [Validation Rules](#7-validation-rules)
8. [Data Flow](#8-data-flow)
9. [Migration from Current Types](#9-migration-from-current-types)

---

## 1. Design Principles

1. **No PnL anywhere.** Every type excludes profit/loss/win-rate. Process only.
2. **Timeframe cascade is explicit.** Monthly → Weekly → Daily → H4/H8 → M15/M30 is typed, not free-text.
3. **Phase separation.** Types are organized by phase (Planning / Waiting / Execution / Management / Review), not by step number.
4. **Levels carry provenance.** Every price level knows WHERE it came from (which higher-level concept, which opposing move, etc.).
5. **Entry sequence is atomic.** Break → Retest → Rejection → Entry is ONE data structure with a progression flag, not 4 separate step outputs.
6. **Waiting is a state, not a type.** The waiting phase has no "output" type — it's a session state with a duration timer.

---

## 2. Phase A — Top-Down Analysis Types

### 2.1 Price Range (shared primitive)

```typescript
interface PriceRange {
  upper: number;
  lower: number;
}
```

### 2.2 Past Floor

```typescript
interface PastFloor {
  price: number;
  /** Description of why this is a past floor: "rejected here, then finally broke" */
  evidence: string;
  /** Timeframe where this past floor was identified */
  identifiedOnTimeframe: 'weekly' | 'daily';
  /** Strength assessment */
  strength: 'strong' | 'moderate' | 'weak';
}
```

### 2.3 Instrument Selection

```typescript
interface InstrumentSelection {
  instrument: string;
  selectedAt: Date;
}
```

### 2.4 Monthly Analysis

```typescript
interface MonthlyBias {
  bullish | bearish | sideways;
}

interface MonthlyAnalysis {
  instrument: string;
  /** Primary bias from monthly chart */
  bias: MonthlyBias;
  /** Channel boundaries on monthly */
  channel: PriceRange;
  /** Position within channel */
  channelPosition: 'top' | 'middle' | 'bottom';
  /** Evidence text */
  evidence: string;
  completedAt: Date;
}
```

### 2.5 Weekly Analysis — Macro Opposing Move Lives Here

```typescript
type TrendStructure = 'uptrend' | 'downtrend' | 'ranging';

interface MacroOpposingMove {
  /** Direction of the opposing macro swing */
  direction: 'bullish' | 'bearish';
  /** Price boundaries of the macro opposing move */
  boundaries: PriceRange;
  /** Rationale for marking this as the opposing move */
  rationale: string;
}

interface WeeklyAnalysis {
  /** Confirmation of monthly bias */
  biasConfirmation: MonthlyBias;
  /** Is there divergence? */
  divergence: 'none' | 'partial' | 'full';
  /** Structure type */
  structure: TrendStructure;
  /** Weekly channel */
  channel: PriceRange | null;
  /** ⭐ Macro opposing move — marks the swing AGAINST current bias */
  macroOpposingMove: MacroOpposingMove;
  /** Past floors identified on weekly */
  pastFloors: PastFloor[];
  evidence: string;
  completedAt: Date;
}
```

### 2.6 Daily Analysis

```typescript
interface DailyAnalysis {
  /** Structure assessment */
  structure: string;
  /** Past floors within the macro opposing move (IDENTIFIED here) */
  pastFloorsWithinOpposingMove: PastFloor[];
  /** Additional observations */
  observations: string;
  completedAt: Date;
}
```

### 2.7 Key Point of Interest

```typescript
type ZoneType = 'demand' | 'supply';
type KpoiTimeframe = 'H4' | 'H6' | 'H8' | 'H12';
type ConfidenceLevel = 'high' | 'medium' | 'low';

interface KeyPointOfInterest {
  /** The zone type */
  zoneType: ZoneType;
  /** Precise price zone boundaries */
  zonePriceRange: PriceRange;
  /** Timeframe where the KPOI was identified */
  identificationTimeframe: KpoiTimeframe;
  /** The order block responsible for the zone (if identifiable) */
  orderBlock: PriceRange | null;
  /** Reference to which past floor this KPOI is associated with */
  responsibleForBreakingPastFloor: string;
  /** The zone's role: reversal, continuation, or break-away */
  zoneRole: 'reversal' | 'continuation' | 'break-away';
  /** Free-text confluence rationale */
  rationale: string;
  /** Confidence */
  confidence: ConfidenceLevel;
  completedAt: Date;
}
```

### 2.8 Top-Down Analysis Aggregate (Facade)

```typescript
interface TopDownAnalysis {
  instrumentSelection: InstrumentSelection;
  monthlyAnalysis: MonthlyAnalysis;
  weeklyAnalysis: WeeklyAnalysis;
  dailyAnalysis: DailyAnalysis;
  keyPointOfInterest: KeyPointOfInterest;

  /** Computed final bias from the cascade */
  finalBias: MonthlyBias;
  /** Does the bias cascade agree? */
  cascadeAgreement: 'full' | 'partial' | 'warning';
  /** Overall confidence */
  overallConfidence: ConfidenceLevel;

  completedAt: Date;
}
```

---

## 3. Phase B — Waiting & Execution Types

### 3.1 Waiting State (Phase B — State, not Step Output)

```typescript
interface WaitingState {
  /** The KPOI being monitored */
  kpoiReference: KeyPointOfInterest;
  /** When waiting started */
  enteredAt: Date;
  /** Duration elapsed (computed) */
  durationMs: number;
  /** Observations recorded while waiting */
  observations: WaitingObservation[];
  /** Current price relative to KPOI */
  priceRelativeToKpoi: 'above' | 'within' | 'below';
  /** Can switch to another instrument while waiting */
  relatedInstruments: string[];
}

interface WaitingObservation {
  timestamp: Date;
  note: string;
  price: number;
}
```

### 3.2 POI Contact (Phase B → C Transition)

```typescript
type ContactStatus = 'contacted' | 'approaching' | 'not_yet' | 'invalidated';
type InitialReaction = 'rejection' | 'absorption' | 'slicing_through' | 'hovering';

interface PoiContact {
  /** Reference to KPOI */
  kpoiReference: KeyPointOfInterest;
  /** Status */
  contactStatus: ContactStatus;
  /** Which specific part of the KPOI zone was contacted */
  contactPrice: number;
  /** How price reacted initially */
  initialReaction: InitialReaction;
  /** Description of the price action at contact */
  priceActionDescription: string;
  contactObservedAt: Date;
}
```

### 3.3 Execution Opposing Move — The Move INTO the POI

```typescript
type MoveDirection = 'bullish' | 'bearish';

interface ExecutionOpposingMove {
  /** Reference to the POI contact event */
  poiContactReference: PoiContact;
  /** Direction of the move that pushed INTO the POI */
  direction: MoveDirection;
  /** Price range of the entire move into the POI */
  priceRange: PriceRange;
  /** Number of identifiable swing levels within the move */
  swingCount: number;
  /** Character of the move */
  character: 'momentum' | 'grinding' | 'erratic' | 'absorption';
  /** Notes */
  description: string;
  identifiedAt: Date;
}
```

### 3.4 Drop to Execution Timeframe

```typescript
type ExecutionTimeframe = 'M15' | 'M30';

interface ExecutionTimeframeSwitch {
  opposingMoveReference: ExecutionOpposingMove;
  selectedTimeframe: ExecutionTimeframe;
  rationale: string;
  switchedAt: Date;
}
```

### 3.5 Derived Floors & Ceilings (from Opposing Move)

```typescript
interface DerivedLevel {
  /** Price of the level */
  price: number;
  /** Original role WITHIN the opposing move */
  originalRole: 'ceiling' | 'floor';
  /** After reversal, what it BECOMES */
  reversalRole: 'floor' | 'ceiling';
  /** Strength */
  strength: 'strong' | 'moderate' | 'weak';
  /** Was this level already broken on the reversal attempt? */
  isBroken: boolean;
  /** Notes */
  notes: string;
}

interface DerivedFloorsCeilings {
  timeframeReference: ExecutionTimeframeSwitch;
  /** The levels derived from the opposing move's price action */
  levels: DerivedLevel[];
  /** Direction of the expected reversal (away from KPOI) */
  reversalDirection: MoveDirection;
  /** 
   * For BUY setups: ceilings → floors (price broke ceilings on way into KPOI,
   * now must break them as floors on way out)
   * For SELL setups: floors → ceilings (price broke floors on way into KPOI,
   * now must break them as ceilings on way out)
   */
  roleFlipRule: 'ceilings_become_floors' | 'floors_become_ceilings';
  completedAt: Date;
}
```

### 3.6 Entry Sequence (Unified — collapses old Steps 7-10)

```typescript
type RejectionQuality = 'clear' | 'moderate' | 'unclear';

interface EntrySequence {
  levelsReference: DerivedFloorsCeilings;

  // ─── THE SEQUENCE (recorded as it progresses) ───

  /** Which derived level was broken (reference by index or price) */
  levelBroken: number; // index into DerivedFloorsCeilings.levels
  /** Timestamp of the break observation */
  breakObservedAt: Date | null;

  /** Was a retest observed? */
  retestObserved: boolean;
  /** Timestamp of retest */
  retestObservedAt: Date | null;
  /** Retest description */
  retestDescription: string;

  /** Was rejection observed at the retested level? */
  rejectionObserved: boolean;
  /** Rejection quality if observed */
  rejectionQuality: RejectionQuality | null;
  /** Rejection timestamp */
  rejectionObservedAt: Date | null;

  // ─── ENTRY CONFIRMATION ───

  /** Was the trade entered? */
  entryConfirmed: boolean;
  /** Entry price */
  entryPrice: number | null;
  /** Direction (must match Phase A bias) */
  direction: 'long' | 'short' | null;
  /** Position size */
  positionSize: number | null;
  /** Stop loss price */
  stopLoss: number | null;
  /** Which level from DerivedFloorsCeilings is the stop basis */
  stopLossLevelReference: number | null; // index
  /** Entry timestamp */
  enteredAt: Date | null;
  /** Rationale linking entry back to prior analysis */
  entryRationale: string;

  /** Overall status of the entry sequence */
  status: 'awaiting_break' | 'break_observed' | 'awaiting_retest' | 'retest_observed' | 'awaiting_rejection' | 'rejection_observed' | 'entered' | 'skipped';
}
```

---

## 4. Phase C — Trade Management Types

### 4.1 Trade Management Decision

```typescript
type ManagementType = 'scalp' | 'hold';

interface TradeManagementDecision {
  entryReference: EntrySequence;
  decision: ManagementType;
  rationale: string;
  /** Target price — MUST reference a derived level */
  targetLevel: number; // index into DerivedFloorsCeilings.levels
  /** Target price */
  targetPrice: number;
  /** Exit criteria description */
  exitCriteria: string;
  /** Contingency plan */
  contingencyPlan: string;
  decidedAt: Date;
}
```

### 4.2 Exit Record

```typescript
type ExitReason = 'target_hit' | 'stop_loss_hit' | 'manual_exit' | 'time_exit';

interface ExitRecord {
  managementReference: TradeManagementDecision;
  exitPrice: number;
  exitReason: ExitReason;
  exitDescription: string;
  /** Risk-to-reward computed */
  riskReward: number;
  exitedAt: Date;
}
```

---

## 5. Phase D — Review Types

### 5.1 Session Outcome (Process-Based)

```typescript
type SessionOutcome =
  | 'setup_played_out_as_planned'
  | 'setup_did_not_play_out'
  | 'process_followed_no_trade'
  | 'session_abandoned'
  | 'early_exit';
```

### 5.2 Session Journal & Score

```typescript
interface SessionReview {
  outcome: SessionOutcome;
  processReflection: string;
  emotionalState: string;
  whatWentWell: string;
  whatToImprove: string;
  keyLesson: string;
  /** Computed by the system */
  processAdherenceScore: number; // 0-100
  scoreBreakdown: Record<string, number>;
  completedAt: Date;
}
```

---

## 6. Session Aggregate

```typescript
type SessionPhase = 'planning' | 'waiting' | 'execution' | 'management' | 'review';

type SessionStatus =
  | 'in_planning'
  | 'waiting'
  | 'execution'
  | 'in_trade'
  | 'completed';

/**
 * ComponentStatus mirrors the existing StepStatus from current domain/types.ts.
 * Each component in a phase follows the same LOCKED → AVAILABLE → IN_PROGRESS → COMPLETED lifecycle,
 * with INVALIDATED as a rollback state.
 */
type ComponentStatus =
  | 'locked'
  | 'available'
  | 'in_progress'
  | 'completed'
  | 'invalidated';

interface TradingSession {
  id: string;
  status: SessionStatus;
  currentPhase: SessionPhase;

  // Phase A: Planning
  topDownAnalysis: TopDownAnalysis | null;

  // Phase B: Waiting
  waitingState: WaitingState | null;

  // Phase C: Execution
  poiContact: PoiContact | null;
  executionOpposingMove: ExecutionOpposingMove | null;
  executionTimeframe: ExecutionTimeframeSwitch | null;
  derivedFloorsCeilings: DerivedFloorsCeilings | null;
  entrySequence: EntrySequence | null;

  // Phase D: Management
  tradeManagement: TradeManagementDecision | null;
  exitRecord: ExitRecord | null;

  // Phase E: Review
  sessionReview: SessionReview | null;

  // Metadata
  createdAt: Date;
  updatedAt: Date;
  completedAt: Date | null;

  // Audit trail
  phaseTransitions: PhaseTransition[];
}

interface PhaseTransition {
  fromPhase: SessionPhase | null;
  toPhase: SessionPhase;
  transitionedAt: Date;
  reason: string;
}
```

---

## 7. Validation Rules

### 7.1 Top-Down Analysis Cascade Rules

| Rule | Condition | Message |
|------|-----------|---------|
| V-MONTHLY-1 | Monthly bias must be explicitly chosen | "Monthly bias must be Bullish, Bearish, or Sideways" |
| V-MONTHLY-2 | Monthly channel must have upper > lower | "Channel top must be above channel bottom" |
| V-MONTHLY-3 | Evidence must be >= 50 chars | "Provide sufficient evidence for monthly bias" |
| V-WEEKLY-1 | Weekly bias must not contradict monthly without divergence note | "Weekly bias contradicts monthly — document divergence" |
| V-WEEKLY-2 | Macro opposing move direction must oppose weekly bias | "Macro opposing move must oppose the weekly bias direction" |
| V-WEEKLY-3 | Macro opposing move must have valid price boundaries | "Opposing move boundaries must be a valid price range" |
| V-DAILY-1 | At least one past floor required within opposing move | "Identify at least one past floor within the macro opposing move" |
| V-DAILY-2 | Each past floor must have price + evidence | "Each past floor requires a price level and evidence description" |
| V-KPOI-1 | Zone price range must have upper > lower | "KPOI upper boundary must be above lower boundary" |
| V-KPOI-2 | Timeframe must be H4, H6, H8, or H12 | "KPOI must be identified between H4 and H8 range" |
| V-KPOI-3 | KPOI must be inside macro opposing move | "KPOI must be within the macro opposing move boundaries" |
| V-KPOI-4 | Zone type must be Demand (for bull) or Supply (for bear) | "Zone type must align with final bias" |

### 7.1a Waiting Phase Validation Rules

Waiting phase observations must be validated when recorded. These rules apply to each `WaitingObservation` entry.

| Rule | Condition | Message |
|------|-----------|---------|
| V-WAIT-1 | Observation timestamp must be present | "Each waiting observation requires a timestamp" |
| V-WAIT-2 | Observation note must be non-empty (≥ 10 chars) | "Each waiting observation requires a descriptive note" |
| V-WAIT-3 | Observation price must be a valid positive number | "Each waiting observation requires a valid market price" |

### 7.2 Execution Rules

| Rule | Condition | Message |
|------|-----------|---------|
| V-OPMOVE-1 | Execution opposing move direction must oppose trade direction | "Opposing move direction must oppose expected trade direction" |
| V-OPMOVE-2 | Move must have identifiable swings (>= 2) | "The move into the KPOI should contain at least 2 swing points" |
| V-DROP-1 | Timeframe must be M15 or M30 only | "Execution timeframe must be M15 or M30 per mentor workflow" |
| V-DROP-2 | Drop must occur AFTER opposing move identification | "Must identify the opposing move before dropping timeframe" |
| V-FC-1 | At least 2 derived levels required | "Identify at least 2 levels from the opposing move's price action" |
| V-FC-2 | Each level must have originalRole and reversalRole | "Each derived level must specify original and reversal role" |
| V-FC-3 | Levels must be within the execution opposing move range | "Derived levels must fall within the opposing move's price range" |
| V-ENTRY-1 | Level broken must reference a derived level | "Broken level must be from the derived floors & ceilings" |
| V-ENTRY-2 | If rejection observed, rejection quality required | "Assess rejection quality when rejection is observed" |
| V-ENTRY-3 | Entry direction must match final bias | "Entry direction must align with Phase A final bias" |
| V-ENTRY-4 | Stop loss must reference a derived level | "Stop loss must reference a derived floor or ceiling level" |
| V-ENTRY-5 | Stop loss must be on correct side of entry | "Stop loss must be below entry for long, above entry for short" |
| V-ENTRY-6 | Break must be observed before retest progression | "Level must be broken before a retest can be recorded" |
| V-ENTRY-7 | Retest must be observed before rejection progression | "Retest must be observed before assessing rejection quality" |

### 7.3 Management & Review Rules

| Rule | Condition | Message |
|------|-----------|---------|
| V-MGMT-1 | Decision must be Scalp or Hold (explicit) | "Trade management decision must be explicitly Scalp or Hold" |
| V-MGMT-2 | Target must reference a derived level | "Target must reference a level from the derived floors & ceilings" |
| V-MGMT-3 | Exit criteria must be non-empty | "Define specific criteria for trade exit" |
| V-EXIT-1 | Exit reason must be from allowed set | "Exit reason must be target_hit, stop_loss_hit, manual_exit, or time_exit" |
| V-EXIT-2 | Risk-to-reward ratio must be computed | "Compute risk-to-reward ratio for every exit" |
| V-REVIEW-1 | Outcome must be process-based | "Session outcome must be process-based, not PnL-based" |
| V-REVIEW-2 | All reflection fields must be non-empty | "Complete all journal reflection fields" |

---

## 8. Data Flow

### 8.1 Session Lifecycle Data Flow

```
PHASE A — PLANNING
════════════════════
  InstrumentSelection ─→ MonthlyAnalysis ─→ WeeklyAnalysis ─→ DailyAnalysis ─→ KeyPointOfInterest
                                                                                         │
                                                                                         ▼
PHASE B — WAITING
════════════════════
                                                                                   WaitingState
                                                                                         │
                                                                                    (price arrives)
                                                                                         │
                                                                                         ▼
PHASE C — EXECUTION
════════════════════
                                                                              PoiContact
                                                                                   │
                                                                                   ▼
                                                                         ExecutionOpposingMove
                                                                                   │
                                                                                   ▼
                                                                       ExecutionTimeframeSwitch
                                                                                   │
                                                                                   ▼
                                                                       DerivedFloorsCeilings
                                                                                   │
                                                                                   ▼
                                                                          EntrySequence
                                                                              │
                                                                     (entered / skipped)
                                                                              │
                                                                              ▼
PHASE D — MANAGEMENT
════════════════════
                                                                   TradeManagementDecision
                                                                              │
                                                                              ▼
                                                                         ExitRecord
                                                                              │
                                                                              ▼
PHASE E — REVIEW
════════════════════
                                                                       SessionReview
```

### 8.2 Level Provenance Chain

Every price level in the system traces back to the top-down analysis:

```
MacroOpposingMove (weekly) → contains →
  PastFloor (daily) → connected to →
    KPOI (H4/H8) → monitors →
      ExecutionOpposingMove (move into POI) → contains →
        DerivedLevel (M15/M30) → used for →
          EntrySequence (break → retest → rejection → entry)
```

### 8.3 Reference Integrity

Each phase's output references the prior phase's output:

- `WeeklyAnalysis.macroOpposingMove` → used in `DailyAnalysis.pastFloorsWithinOpposingMove`
- `KeyPointOfInterest` → monitored in `WaitingState`
- `PoiContact.kpoiReference` → triggers `ExecutionOpposingMove`
- `ExecutionOpposingMove` → drives `DerivedFloorsCeilings.levels`
- `DerivedFloorsCeilings.levels` → referenced by `EntrySequence.levelBroken`
- `DerivedFloorsCeilings.levels` → referenced by `TradeManagementDecision.targetLevel`
- `DerivedFloorsCeilings.levels` → referenced by `EntrySequence.stopLossLevelReference`

---

## 9. Migration from Current Types

### Types to Remove (from current src/domain/types.ts)

```typescript
// REMOVE — replaced by TopDownAnalysis
interface HtfBiasInputs { ... }
interface HtfBiasOutputs { ... }

// REMOVE — replaced by KeyPointOfInterest
interface HtfPoiInputs { ... }
interface HtfPoiOutputs { ... }

// REMOVE — replaced by PoiContact
interface PoiContactInputs { ... }
interface PoiContactOutputs { ... }

// REMOVE — replaced by ExecutionOpposingMove
interface OpposingMoveInputs { ... }
interface OpposingMoveOutputs { ... }

// REMOVE — replaced by DerivedFloorsCeilings
interface FloorsAndCeilingsInputs { ... }
interface FloorsAndCeilingsOutputs { ... }

// REMOVE — replaced by EntrySequence
interface StructuralShiftInputs { ... }
interface StructuralShiftOutputs { ... }
interface BreakConfirmationInputs { ... }
interface BreakConfirmationOutputs { ... }
interface RetestConfirmationInputs { ... }
interface RetestConfirmationOutputs { ... }
interface RejectionConfirmationInputs { ... }
interface RejectionConfirmationOutputs { ... }

// REMOVE — replaced by TradeManagementDecision
interface ScalpVsHoldInputs { ... }
interface ScalpVsHoldOutputs { ... }

// REMOVE — replaced by SessionReview
interface JournalAndScoreInputs { ... }
interface JournalAndScoreOutputs { ... }
```

### Types to Add

```typescript
// ALL types defined in sections 2-6 above
```

### Types to Modify (Existing Types That Need Update)

```typescript
// MODIFY — TradeEntry → EntrySequence (collapses into unified sequence)
// MODIFY — WorkflowStep enum → remove StructuralShift, BreakConfirmation, RetestConfirmation, RejectionConfirmation
// MODIFY — WorkflowStep enum → add InstrumentSelection, MonthlyAnalysis, WeeklyAnalysis, DailyAnalysis
// MODIFY — WorkflowStep enum → rename HTF_BIAS → TopDownAnalysis (or remove and replace)
// MODIFY — WorkflowStep enum → rename HTF_POI → KeyPointOfInterest
// MODIFY — WorkflowStep enum → rename SCALP_VS_HOLD → TradeManagementDecision
// MODIFY — WorkflowStep enum → rename JOURNAL_AND_SCORE → SessionReview
```

### Data Migration Strategy

1. **Existing sessions with old types** → freeze as immutable historical records. No attempt to migrate old data to new types.
2. **New sessions** → use new domain types from creation.
3. **Schema version bump** → `currentVersion` in persistence layer incremented; migration script keeps old records readable but not editable.
4. **UI adapters** → old session viewer renders read-only; new session creator uses new types.
