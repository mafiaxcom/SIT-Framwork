# Workflow Reality UI — Interface Restructuring Plan

**Status**: Design specification  
**Source**: WORKFLOW_REALITY_SPEC.md + WORKFLOW_REALITY_DOMAIN.md + WORKFLOW_REALITY_STATEMACHINE.md  
**Purpose**: Defines UI changes needed to reflect the corrected mentor workflow

---

## Table of Contents

1. [Design Principles](#1-design-principles)
2. [Current UI Architecture](#2-current-ui-architecture)
3. [Phase-Based Navigation](#3-phase-based-navigation)
4. [Phase A — Planning Interface](#4-phase-a--planning-interface)
5. [Phase B1 — Waiting Interface (NEW)](#5-phase-b1--waiting-interface-new)
6. [Phase B2 — Execution Interface](#6-phase-b2--execution-interface)
7. [Phase C — Management Interface](#7-phase-c--management-interface)
8. [Phase D — Review Interface](#8-phase-d--review-interface)
9. [Component Redesign Summary](#9-component-redesign-summary)
10. [Migration: Current → New UI](#10-migration-current--new-ui)

---

## 1. Design Principles

1. **Phase is primary, step is secondary.** The UI should group work by phase (Planning / Waiting / Execution / Management / Review), not display a flat list of 13 steps.
2. **Waiting is a distinct state.** The waiting phase has its own view — not a gap between steps.
3. **Entry Sequence is one screen.** Break → Retest → Rejection → Entry is a unified flow with internal progression, not four separate forms.
4. **Levels have provenance.** Every price level shown in the UI traces back to its source (which opposing move, which past floor, etc.).
5. **Charts are essential.** The mentor's process is visual — levels must be shown on price charts, not just typed in forms.
6. **Sidebar shows phases, not all components.** The navigation sidebar should show the 4 phases, not all 13 components. The user expands a phase to see its components.
7. **State is visible.** The current phase and session status should be prominent.

---

## 2. Current UI Architecture

### Current Layout (Approximate)

```
┌────────────────────────────────────────────────┐
│ Header: Session Info, Status                    │
├──────────┬─────────────────────────────────────┤
│ Sidebar  │ Main Content Area                    │
│ (13 step │ (form for current active step        │
│  list)   │  or step details)                     │
│          │                                      │
│  1. HTF  │                                      │
│  2. POI  │                                      │
│  3. ...  │                                      │
│          │                                      │
├──────────┴─────────────────────────────────────┤
│ Footer: Navigation controls                     │
└────────────────────────────────────────────────┘
```

### Current Problems

1. **Flat 13-step list** — no grouping, no phase awareness
2. **No waiting view** — after KPOI identification, the UI has nothing meaningful until price arrives
3. **Form-heavy** — Steps 7-10 (Structural Shift through Rejection) are 4 separate forms for one technique
4. **No chart integration** — the mentor's workflow is fundamentally visual (drawing channels, marking levels on charts)
5. **No level provenance** — floors/ceilings in Step 6 don't show their connection to the opposing move
6. **No monitoring state** — no timer, no observation recording, no price proximity display

---

## 3. Phase-Based Navigation

### New Layout

```
┌────────────────────────────────────────────────┐
│ Header: Instrument | Phase: [Pill Badge]        │
│         Status: [Waiting 00:34:12]              │
│         ⚡ Price vs KPOI: 15pts above           │
├──────────┬─────────────────────────────────────┤
│ Phase    │ Main Content Area                    │
│ Selector │ (dynamically rendered based on       │
│          │  selected phase + component)         │
│ ▶ PLAN   │                                      │
│          │  • Monthly        ✓                  │
│          │  • Weekly         ✓                  │
│          │  • Daily          ✓                  │
│          │  • KPOI           ◉ IN PROGRESS      │
│          │                                      │
│ ⏳ WAIT  │                                      │
│          │  • Monitoring     ● ACTIVE           │
│          │                                      │
│ ▶ EXEC   │                                      │
│          │  • POI Contact                       │
│          │  • Opposing Move                     │
│          │  • Drop to M15/M30                   │
│          │  • Floors & Ceilings                 │
│          │  • Entry Sequence                    │
│          │                                      │
│ ▶ MGMT   │                                      │
│          │  • Trade Mgmt                        │
│          │  • Exit                              │
│          │                                      │
│ ▶ REVIEW │                                      │
│          │  • Session Review                    │
│          │                                      │
├──────────┴─────────────────────────────────────┤
│ Status bar: Component progress / controls       │
└────────────────────────────────────────────────┘
```

### Phase Selector Behavior

| Phase | Icon | Status Badge | Click Behavior |
|-------|------|-------------|----------------|
| PLAN | ▶ | ✓ COMPLETE / ◉ IN PROGRESS / ○ LOCKED | Expands to show 5 planning components |
| WAIT | ⏳ | ● ACTIVE / ○ WAITING | Shows monitoring dashboard |
| EXEC | ▶ | ✓ COMPLETE / ◉ IN PROGRESS / ○ LOCKED | Expands to show 5 execution components |
| MGMT | ▶ | ✓ COMPLETE / ◉ IN PROGRESS / ○ LOCKED | Expands to show 2 management components |
| REVIEW | ▶ | ✓ COMPLETE / ◉ IN PROGRESS / ○ LOCKED | Expands to show 1 review component |

### Expected Change: Sidebar Component List

The current flat sidebar with 13 step names is replaced with a collapsible phase list. This reduces **visual complexity by ~60%** (5 phases instead of 13 steps, with nested expansion).

---

## 4. Phase A — Planning Interface

### 4.1 Monthly Analysis Panel

**Purpose**: Record monthly bias with channel drawing

**UI**:
```
┌──────────────────────────────────────────────┐
│ Monthly Analysis              [✓ Complete]   │
├──────────────────────────────────────────────┤
│  Channel Top: [___price___]                  │
│  Channel Bottom: [___price___]               │
│  Channel Position: [Top │ Middle │ Bottom]   │
│  Bias: [Bullish │ Bearish │ Sideways]        │
│  Evidence:                                    │
│  ┌────────────────────────────────────────┐  │
│  │ Lower low with rejection...            │  │
│  └────────────────────────────────────────┘  │
│                                              │
│  📊 Chart View: [Monthly chart with           │
│     channel overlay and bias indicator]       │
│                                              │
│  [Complete Monthly Analysis]                 │
└──────────────────────────────────────────────┘
```

**Key difference from current Step 1**: This is ONE panel focused ONLY on the monthly timeframe. The user records the monthly channel, position within it, and bias. No "HTF" ambiguity — it's explicitly monthly.

### 4.2 Weekly Analysis Panel

**Purpose**: Confirm bias, identify macro opposing move

**UI**:
```
┌──────────────────────────────────────────────┐
│ Weekly Analysis                [✓ Complete]   │
├──────────────────────────────────────────────┤
│  Monthly Bias Confirmation: [✓ Confirms]      │
│  Structure: [Uptrend │ Downtrend │ Ranging]   │
│                                              │
│  ── Macro Opposing Move ──                   │
│  Direction: [Bullish │ Bearish]              │
│  Top: [___price___]                           │
│  Bottom: [___price___]                        │
│  Rationale: [______________]                  │
│                                              │
│  Past Floors on Weekly:                      │
│  ┌───────────────────────┬─────────┬──────┐  │
│  │ Price │ Evidence      │ Strength│ ... │  │
│  ├───────────────────────┼─────────┼──────┤  │
│  │ 45000 │ Rejected,     │ Strong  │      │  │
│  │       │ finally broke │         │      │  │
│  └───────────────────────┴─────────┴──────┘  │
│  [+ Add Past Floor]                          │
│                                              │
│  📊 Chart View: [Weekly chart with            │
│     opposing move highlighted, past floors]   │
│                                              │
│  [Complete Weekly Analysis]                  │
└──────────────────────────────────────────────┘
```

**Key difference from current**: The macro opposing move is introduced here. Past floors at the WEEKLY level are identified.

### 4.3 Daily Analysis Panel

**Purpose**: Refine structure, identify more past floors

**UI**:
```
┌──────────────────────────────────────────────┐
│ Daily Analysis                 [✓ Complete]   │
├──────────────────────────────────────────────┤
│  Structure: [________________________________] │
│                                              │
│  Past Floors within Macro Opposing Move:     │
│  ┌──────────────────┬──────┬─────────┬─────┐ │
│  │ Price │ Reason   │ Str  │ TF      │ ... │ │
│  ├──────────────────┼──────┼─────────┼─────┤ │
│  │ 44600 │ Failed   │ Str  │ Daily   │     │ │
│  │       │ break    │ ong  │         │     │ │
│  └──────────────────┴──────┴─────────┴─────┘ │
│  [+ Add Past Floor]                          │
│                                              │
│  Observations: [_____________________________]│
│  📊 Chart View: [Daily chart with past floors]│
│                                              │
│  [Complete Daily Analysis]                    │
└──────────────────────────────────────────────┘
```

### 4.4 KPOI Identification Panel

**Purpose**: Identify the specific zone to wait for price

**UI**:
```
┌──────────────────────────────────────────────┐
│ Key Point of Interest         [◉ In Progress] │
├──────────────────────────────────────────────┤
│  Zone Type: [Demand │ Supply]                 │
│                                              │
│  Upper Boundary: [___price___]               │
│  Lower Boundary: [___price___]               │
│                                              │
│  Identified On: [H4 │ H6 │ H8 │ H12]         │
│  Zone Role: [Reversal │ Continuation │ Break] │
│                                              │
│  Order Block (if identifiable):              │
│  Upper: [____price____]                       │
│  Lower: [____price____]                       │
│                                              │
│  Responsible for Breaking Past Floor:         │
│  [Select a past floor from daily analysis▼]   │
│                                              │
│  Confidence: [High │ Medium │ Low]            │
│  Rationale:                                   │
│  ┌────────────────────────────────────────┐  │
│  │ The demand zone at the past floor...   │  │
│  └────────────────────────────────────────┘  │
│                                              │
│  📊 Chart View: [H4/H8 chart with KPOI       │
│     highlighted, past floors marked,         │
│     macro opposing move shown]               │
│                                              │
│  [Complete KPOI Identification]              │
└──────────────────────────────────────────────┘
```

**Key differences from current Step 2**:
- Must be between H4 and H8 (enforced by dropdown)
- Connected to a specific past floor
- Zone role reversal/continuation/break classification
- Order block is optional but encouraged

---

## 5. Phase B1 — Waiting Interface (NEW)

### 5.1 Monitoring Dashboard

**Purpose**: Active waiting with observations and price proximity monitoring

**UI**:
```
┌──────────────────────────────────────────────┐
│ ⏳ Waiting Phase              ● Active       │
├──────────────────────────────────────────────┤
│  ╔══════════════════════════════════════════╗ │
│  ║ KPOI Zone: 44,200 — 44,500              ║ │
│  ║ Current Price: 44,150                    ║ │
│  ║ Distance: 50pts (0.1%) BELOW zone        ║ │
│  ║ Entered Waiting: 14:32:01                ║ │
│  ║ ⏱ Elapsed: 00:34:12                     ║ │
│  ║                                          ║ │
│  ║  📊 Mini Chart: [KPOI zone highlighted,  ║ │
│  ║     price approaching from below]        ║ │
│  ╚══════════════════════════════════════════╝ │
│                                              │
│  Observations:                                │
│  ┌────────────────────────────────────────┐  │
│  │ 14:35 — Price rejected at 44,100,     │  │
│  │         bouncing towards zone          │  │
│  │ 14:42 — Still below zone, structure   │  │
│  │         intact                         │  │
│  └────────────────────────────────────────┘  │
│                                              │
│  [✏ Add Observation]                         │
│                                              │
│  ── Actions ──                               │
│  [⚡ Report Price Arrival] (price reached zone)│
│  [× Invalidate Setup] (price never coming)    │
│  [🔄 Switch Instrument] (multi-instrument)     │
└──────────────────────────────────────────────┘
```

**Key design decisions**:
- Large, prominent KPOI zone display
- Timer showing waiting duration
- Price distance from KPOI (computed)
- Observation log — free-form timestamped notes
- Quick actions: report price arrival, invalidate, switch instrument

**Mobile/Low-attention state**:
The waiting dashboard should work as a compact card that fits in a small panel, since the trader may be monitoring multiple instruments simultaneously.

---

## 6. Phase B2 — Execution Interface

### 6.1 POI Contact Panel

**Purpose**: Record that price has arrived at the KPOI

**UI**:
```
┌──────────────────────────────────────────────┐
│ POI Contact                    [◉ In Progress]│
├──────────────────────────────────────────────┤
│  KPOI Zone: 44,200 — 44,500                  │
│  Current Price: 44,350 ✓ WITHIN ZONE          │
│                                              │
│  Contact Status: [Contacted ✓]               │
│  Contact Price: [44,350]                      │
│  Initial Reaction: [Rejection │Absorption│…] │
│                                              │
│  Price Action Description:                    │
│  ┌────────────────────────────────────────┐  │
│  │ Price entered zone, immediate wick    │  │
│  │ rejection at 44,500 — sellers present │  │
│  └────────────────────────────────────────┘  │
│                                              │
│  [Complete POI Contact]                       │
└──────────────────────────────────────────────┘
```

### 6.2 Execution Opposing Move Panel (REDEFINED)

**Purpose**: Mark the price movement that pushed INTO the KPOI

**UI**:
```
┌──────────────────────────────────────────────┐
│ Execution Opposing Move      [◉ In Progress]  │
├──────────────────────────────────────────────┤
│  ⚠ This is the move OF price INTO the KPOI,  │
│     NOT a counter-swing that happened AT it.  │
│                                              │
│  Direction of Move into KPOI: [Bullish│Bearish]│
│  Price Range: [44,100] → [44,500]            │
│  Swing Count: 3                              │
│  Character: [Momentum │ Grinding │ Erratic]   │
│                                              │
│  Description:                                 │
│  ┌────────────────────────────────────────┐  │
│  │ Price pushed from 44,100 to 44,500    │  │
│  │ in 3 swings, each with strong         │  │
│  │ momentum — aggressive move into zone  │  │
│  └────────────────────────────────────────┘  │
│                                              │
│  📊 Chart View: [Movement INTO POI           │
│     highlighted with arrows]                 │
│                                              │
│  [Complete Opposing Move]                    │
└──────────────────────────────────────────────┘
```

**CRITICAL UI CHANGE**: The form header should show a tooltip or info box clarifying that "Opposing Move = the move that brought price to this zone." This prevents the misunderstanding present in the current app.

### 6.3 Drop to M15/M30 Panel

**Purpose**: Select execution timeframe

**UI**:
```
┌──────────────────────────────────────────────┐
│ Drop to Execution TF         [◉ In Progress]  │
├──────────────────────────────────────────────┤
│  Select Timeframe: [M15 │ M30]               │
│  Rationale: [________________________________] │
│                                              │
│  Lower TF Structure:                          │
│  ┌────────────────────────────────────────┐  │
│  │ M15 shows clear swings within the     │  │
│  │ opposing move, 5 identifiable levels  │  │
│  └────────────────────────────────────────┘  │
│                                              │
│  [Complete Timeframe Drop]                    │
└──────────────────────────────────────────────┘
```

### 6.4 Derived Floors & Ceilings Panel (REDEFINED)

**Purpose**: Mark the ceiling/floor levels from the opposing move that become floors/ceilings on reversal

**UI**:
```
┌──────────────────────────────────────────────┐
│ Derived Floors & Ceilings    [◉ In Progress]  │
├──────────────────────────────────────────────┤
│  Reversal Direction: [Buy (away from KPOI)]   │
│  Role Flip Rule: Ceilings → Floors           │
│                                              │
│  Derived Levels (from opposing move):        │
│  ┌──────┬────────┬────────┬──────┬─────────┐ │
│  │Price │Orig    │Rev     │Str   │Broken?  │ │
│  ├──────┼────────┼────────┼──────┼─────────┤ │
│  │44300 │Ceiling │Floor   │Strong│No       │ │
│  │44200 │Ceiling │Floor   │Mod   │No       │ │
│  │44100 │Ceiling │Floor   │Weak  │No       │ │
│  └──────┴────────┴────────┴──────┴─────────┘ │
│  [+ Add Level]                                │
│                                              │
│  📊 Chart View: [M15/M30 with opposing move  │
│     levels marked, "becomes floor" labels]    │
│                                              │
│  [Complete F&C Identification]               │
└──────────────────────────────────────────────┘
```

**Key differences from current Step 6**:
- Levels are explicitly tied to the opposing move (the move INTO the POI)
- Each level has an "original role" (ceiling within the opposing move) and "reversal role" (floor on reversal)
- The role flip rule is displayed prominently
- "Broken?" tracks whether the level has already been breached on the reversal attempt

---

### 6.5 Entry Sequence Panel (UNIFIED — replaces Steps 7-10 + 11)

**Purpose**: Single unified interface for break → retest → rejection → entry

**UI**:
```
┌──────────────────────────────────────────────┐
│ Entry Sequence                [◉ In Progress] │
├──────────────────────────────────────────────┤
│  ── STEP 1: LEVEL BREAK ──                   │
│  Which derived level broke? [44300 ▼]        │
│  Break observed: [✓ Yes │ ○ No]              │
│                                              │
│  ── STEP 2: RETEST ──                       │
│  Retest observed: [✓ Yes │ ○ No]             │
│  Description:                                 │
│  ┌────────────────────────────────────────┐  │
│  │ Price returned to 44300 after break,  │  │
│  │ tapped exactly and held               │  │
│  └────────────────────────────────────────┘  │
│                                              │
│  ── STEP 3: REJECTION ──                    │
│  Rejection observed: [✓ Yes │ ○ No]          │
│  Quality: [Clear │ Moderate │ Unclear]        │
│                                              │
│  ── STEP 4: ENTRY ──                        │
│  Entry confirmed: [✓ Yes │ ○ No]             │
│  Direction: [Long │ Short]                   │
│  Entry Price: [44,350]                        │
│  Stop Loss: [44,100] (references: 44100)      │
│  Size: [0.5 lots]                             │
│  Rationale:                                    │
│  ┌────────────────────────────────────────┐  │
│  │ All 3 conditions met, clear rejection │  │
│  └────────────────────────────────────────┘  │
│                                              │
│  📊 Chart View: [M15/M30 with levels,        │
│     break arrow, retest tap, rejection wick] │
│                                              │
│  [Confirm Entry]  [Skip — No Trade]          │
└──────────────────────────────────────────────┘
```

**Key differences from current Steps 7-11**:
- **ONE** form instead of **FIVE** separate forms
- Internal progression: each step unlocks the next
- Can collapse/expand sections based on progression
- "Skip — No Trade" option for when setup doesn't materialize
- Stop loss references a derived level
- Rationale links back to the sequence

---

## 7. Phase C — Management Interface

### 7.1 Trade Management Decision Panel

**Purpose**: Decide scalp vs hold with level-referenced target

**UI**:
```
┌──────────────────────────────────────────────┐
│ Trade Management Decision [◉ In Progress]     │
├──────────────────────────────────────────────┤
│  Decision: [Scalp │ Hold]                     │
│  Rationale: [________________________________] │
│                                              │
│  Target Level: [44400 ▼] (from derived F&C)   │
│  Target Price: 44,400                         │
│                                              │
│  Exit Criteria:                                │
│  ┌────────────────────────────────────────┐  │
│  │ Exit if price reaches 44400 or SL     │  │
│  │ hit at 44100. Max hold 2 hours.       │  │
│  └────────────────────────────────────────┘  │
│                                              │
│  Contingency: [______________________________] │
│                                              │
│  [Complete Decision]                          │
└──────────────────────────────────────────────┘
```

### 7.2 Exit Record Panel (NEW)

**Purpose**: Record the exit

**UI**:
```
┌──────────────────────────────────────────────┐
│ Exit Record                   [◉ In Progress] │
├──────────────────────────────────────────────┤
│  Exit Price: [44,400]                          │
│  Exit Reason:                                 │
│  [Target Hit │ Stop Loss │ Manual │ Time]     │
│                                              │
│  Description:                                  │
│  ┌────────────────────────────────────────┐  │
│  │ Price hit target exactly, 1:2 R:R     │  │
│  └────────────────────────────────────────┘  │
│                                              │
│  Risk-to-Reward: 1:2.0 (computed)            │
│                                              │
│  [Record Exit]                                │
└──────────────────────────────────────────────┘
```

---

## 8. Phase D — Review Interface

### 8.1 Session Review Panel

**Purpose**: Journal reflections and view score

**UI**:
```
┌──────────────────────────────────────────────┐
│ Session Review                [◉ In Progress] │
├──────────────────────────────────────────────┤
│  Outcome:                                      │
│  [Setup Played Out │ Did Not Play Out │        │
│   No Trade │ Abandoned │ Early Exit]           │
│                                              │
│  Process Reflection:                           │
│  ┌────────────────────────────────────────┐  │
│  │ Followed process well, waited for     │  │
│  │ clear rejection before entry.         │  │
│  └────────────────────────────────────────┘  │
│                                              │
│  Emotional State: [___________________________]│
│  What Went Well: [_____________________________]│
│  What To Improve: [____________________________]│
│  Key Lesson: [_________________________________]│
│                                              │
│  ── Score ──                                  │
│  Process Adherence: ████████░░ 82/100         │
│  ┌─ Breakdown ──────────────────────────┐    │
│  │ Planning:      90/100  ✓             │    │
│  │ Waiting:       85/100  ✓             │    │
│  │ Execution:     78/100  ⚠ retest      │    │
│  │ Management:    75/100  ⚠ contingency │    │
│  └──────────────────────────────────────┘    │
│                                              │
│  [Complete Session Review]                    │
└──────────────────────────────────────────────┘
```

---

## 9. Component Redesign Summary

### Current Forms vs New Forms

| Current (13 forms) | New (14 components) | Change |
|--------------------|--------------------|--------|
| Step 1: HTF Bias (single form) | Panel 1: Monthly Analysis | **Split into 3+ forms** (Monthly → Weekly → Daily) |
| | Panel 2: Weekly Analysis | **NEW** |
| | Panel 3: Daily Analysis | **NEW** |
| Step 2: HTF POI form | Panel 4: KPOI Identification | **Renamed**, timeframe constrained |
| (none) | Dashboard: Waiting Phase | **NEW** |
| Step 3: POI Contact form | Panel 5: POI Contact | **Minor changes** |
| Step 4: Opposing Move form | Panel 6: Execution Opposing Move | **Redefined** (move INTO POI) |
| Step 5: Drop To M15/M30 form | Panel 7: Drop to M15/M30 | **Minor changes** |
| Step 6: Floors & Ceilings form | Panel 8: Derived F&C | **Redefined** (connected to opposing move) |
| Step 7: Structural Shift form | | **REMOVED** |
| Step 8: Break Confirmation form | → Panel 9: Entry Sequence | **COLLAPSED into one** |
| Step 9: Retest Confirmation form | | |
| Step 10: Rejection Confirmation form | | |
| Step 11: Trade Entry form | | |
| Step 12: Scalp vs Hold form | Panel 10: Trade Management | **Target tied to derived levels** |
| (none) | Panel 11: Exit Record | **NEW** |
| Step 13: Journal & Score form | Panel 12: Session Review | **Minor changes** |

### Form Count

- **Current**: 13 forms (for 13 steps)
- **New**: 12 panels + 1 monitoring dashboard = 13 UI surfaces
- **Net change**: Same count, dramatically different distribution

### Key New UI Elements

1. **Phase sidebar** — collapsible phase list replaces flat 13-step list
2. **Waiting dashboard** — monitoring view with timer, observations, price proximity
3. **Entry sequence inline progression** — break/retest/rejection/entry on one screen
4. **Chart panels** — every component should have a chart view (even if initially static)
5. **Level provenance display** — each level shows its origin (opposing move, past floor, etc.)

### UI Components to Create/Modify

| Component | Status | Priority |
|-----------|--------|----------|
| PhaseSidebar | **New** | P0 |
| MonthlyAnalysisPanel | **New** | P0 |
| WeeklyAnalysisPanel | **New** | P0 |
| DailyAnalysisPanel | **New** | P0 |
| KpoiIdentificationPanel | **Modify** (from HTF POI) | P0 |
| WaitingDashboard | **New** | P0 |
| PoiContactPanel | **Minor modify** | P0 |
| ExecutionOpposingMovePanel | **Redesign** (new semantics) | P0 |
| DropToM15M30Panel | **Minor modify** | P0 |
| DerivedFloorsCeilingsPanel | **Redesign** (connected to OM) | P0 |
| EntrySequencePanel | **New** (replaces 5 forms) | P0 |
| TradeManagementPanel | **Modify** (target level binding) | P0 |
| ExitRecordPanel | **New** | P0 |
| SessionReviewPanel | **Minor modify** | P0 |
| ObservationLog | **New** (sub-component of waiting) | P1 |
| PriceProximityIndicator | **New** (sub-component) | P1 |
| LevelProvenanceBadge | **New** (sub-component) | P1 |

---

## 10. Migration: Current → New UI

### Phase 1: Sidebar Restructuring (No Data Migration)

1. Replace flat 13-step sidebar with phase-based collapsible sidebar
2. Map current steps to phases
3. Add phase status indicators
4. Add waiting phase placeholder (locked initially)

### Phase 2: Add Waiting Dashboard

1. Implement WaitingDashboard component
2. Add observation log
3. Add price proximity display (even if manual entry)
4. Wire KPOI completion → waiting state activation

### Phase 3: Redesign Opposing Move & Floors/Ceilings

1. Redefine OpposingMovePanel with corrected semantics
2. Redesign FloorsAndCeilingsPanel with level derivation from opposing move
3. Add level provenance display

### Phase 4: Collapse Entry Sequence

1. Create unified EntrySequencePanel (replaces 5 forms)
2. Add internal progression state
3. Add "Skip — No Trade" option
4. Remove StructuralShiftPanel, BreakConfirmationPanel, RetestConfirmationPanel, RejectionConfirmationPanel
5. Migrate TradeEntryPanel data into EntrySequencePanel

### Phase 5: Add Exit & Polish

1. Create ExitRecordPanel
2. Bind TradeManagementPanel target to derived levels
3. Split HTF Bias into Monthly/Weekly/Daily panels
4. Rename HTF POI → KPOI
5. Rename Journal & Score → Session Review
