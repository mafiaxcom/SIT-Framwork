# Workflow Reality Specification — Canonical Mentor Workflow

**Status**: CANONICAL — supersedes all prior workflow specifications  
**Source**: 4 mentor transcript files (see citations throughout)  
**Instruments**: VIX 75, VIX 25, and synthetic indices (Deriv)  
**Domain Constraint**: Forex examples in transcripts are educational references only — the target system is Deriv synthetic indices  
**Date**: 2026-06-14

---

## Table of Contents

1. [Workflow Architecture](#1-workflow-architecture)
2. [Phase A — Top-Down Analysis (Planning)](#2-phase-a--top-down-analysis-planning)
   - A1: Instrument Selection
   - A2: Monthly Bias
   - A3: Weekly Bias + Macro Opposing Move
   - A4: Daily Bias + Past Floors
   - A5: H4/H8 Analysis + Key Point of Interest
3. [Phase B — Waiting & Monitoring](#3-phase-b--waiting--monitoring)
   - B1: Waiting State
4. [Phase C — Execution (Reaction)](#4-phase-c--execution-reaction)
   - C1: POI Contact
   - C2: Opposing Move (Execution-Level)
   - C3: Drop to M15/M30
   - C4: Floors & Ceilings
   - C5: Entry Sequence (Break → Retest → Rejection → Entry)
5. [Phase D — Trade Management](#5-phase-d--trade-management)
   - D1: Trade Management Decision (Scalp vs Hold)
   - D2: Exit / Target
6. [Phase E — Review](#6-phase-e--review)
   - E1: Journal & Score
7. [Workflow Summary Table](#7-workflow-summary-table)
8. [Transcript Citations Index](#8-transcript-citations-index)

---

## 1. Workflow Architecture

The mentor teaches **one repeatable process** applied consistently across all instruments:

> "With V75 1S quickly — same thing really, there's nothing that changes, it's literally the same thing" — market analysis.txt, L374-L375

> "Same procedure. I'm going to start on the weekly. Clearly, we have a low, lower low buying momentum." — market analysis.txt, L548-L551

The workflow has **5 phases** and **14 stages**:

```
PHASE A: TOP-DOWN ANALYSIS (Planning)
  A1: Instrument Selection
  A2: Monthly Bias
  A3: Weekly Bias + Macro Opposing Move
  A4: Daily Bias + Past Floors
  A5: H4/H8 Analysis → Key Point of Interest

PHASE B: WAITING & MONITORING
  B1: Waiting State

PHASE C: EXECUTION (Reaction)
  C1: POI Contact (price arrives at KPOI)
  C2: Execution Opposing Move
  C3: Drop to M15/M30
  C4: Floors & Ceilings (derived from opposing move)
  C5: Entry Sequence (Break → Retest → Rejection → Entry)

PHASE D: TRADE MANAGEMENT
  D1: Trade Management Decision (Scalp vs Hold)
  D2: Exit / Target

PHASE E: REVIEW
  E1: Journal & Score
```

---

## 2. Phase A — Top-Down Analysis (Planning)

### A1: Instrument Selection

**Purpose**: Select the instrument to analyze. Each instrument gets an independent full top-down analysis. The process is identical for every instrument.

**Inputs**:
- Instrument identifier (VIX 75, VIX 25, Step Index, V50, etc.)

**Outputs**:
- Selected instrument
- Session initialized for this instrument + timeframe combination

**Transcript Citations**:
> "So we're going to start with the step index." — market analysis.txt, L10-L11
> "I'm going to move over to V10 1S right now." — market analysis.txt, L158
> "Move over to V75 1S." — market analysis.txt, L370
> "V25. Same procedure." — market analysis.txt, L547
> "I want us to have a look at V50." — market analisys and live trade.txt, L16
> "I want to talk about maybe V25." — market analisys and live trade.txt, L424

---

### A2: Monthly Bias

**Purpose**: Establish the foundational directional bias from the highest timeframe. The mentor ALWAYS starts here. This is non-negotiable.

> "I always start every analysis on the monthly time frame." — market analysis.txt, L14
> "When I approach the chart, I want to start on the highest timeframe possible, and that is the monthly." — top down analysis, L4-L5
> "As usual, I've always mentioned that I will always start every analysis on the monthly timeframe." — market analisys and live trade.txt, L20

**Process**:
1. Observe the monthly candle(s)
2. Draw a channel connecting most recent highs and lows
3. Determine if the market is buying or selling
4. Assess channel position (top, bottom, middle)

> "I could say that we're moving in a channel. This would be the bottom of my channel. And if I'm to try to get like the most recent highs as well, this would be the top of my channel. So notice... Each time we touch the top of the channel, we drop." — top down analysis, L63-L69

> "Obviously, is that for all these months we've been selling. But in the same breath, we have this low and we've just created a lower low and we have rejections currently." — market analysis.txt, L16-L18

**Inputs**:
- Instrument context (from A1)
- Monthly price data

**Key Observations** (recorded as free-text):
- Monthly channel (top line, bottom line)
- Current position in channel
- Monthly bias (Bullish / Bearish / Sideways)
- Evidence notes (e.g., "lower low with rejection" / "buying momentum" / "range-bound")

**Outputs**:
- Primary directional speculation (Bullish / Bearish / Sideways)
- Monthly channel boundaries
- Key observation notes

**Validations**:
1. Monthly bias must be explicitly stated (Bullish, Bearish, or Sideways)
2. Evidence notes must be non-empty

**Completion Criteria**:
1. Monthly chart reviewed
2. Channel drawn (or explicitly noted if unreliable)
3. Primary bias stated
4. Evidence documented

---

### A3: Weekly Bias + Macro Opposing Move

**Purpose**: Confirm the monthly bias on the weekly timeframe and identify the macro opposing move. This opposing move guides where to look for past floors.

**Step 1 — Confirm Weekly Bias**
> "If you head over to the weekly timeframe, what you'll notice is that we have a strong rejection." — market analysis.txt, L20
> "Head over to the weekly timeframe. What do we see? Nice, clear, beautiful market structure." — market analysis.txt, L169-L171

> "On the weekly time frame we have this strong rejection here right so obviously what that means is that the market has been buying." — market analysis.txt, L22-L25

> "For the past two weeks, we've been selling." — market analisys and live trade.txt, L444

**Step 2 — Identify Market Structure**
> "We have a low here and we have a higher low and we have a high that we are approaching. So I'm very much buy biased." — market analysis.txt, L172-L176

> "Clearly, we have a low, lower low buying momentum. The past two weeks, we've been buying." — market analysis.txt, L549-L552

**Step 3 — Mark the Macro Opposing Move (CRITICAL)**
> "So now that we have buy momentum, what I always do is I always also look at what the opposing move could be." — market analysis.txt, L40

> "The reason why we mark the opposing move is that we want to essentially look for a better way of joining this, considering past market movement within the opposing move." — top down analysis, L156-L157

> "I mark my opposing move. I don't want to be sell biased, although yes, it is possible you could sell, but I can't ignore two weeks of buying." — market analysis.txt, L556-L557

> "Opposing move is the sell movement that is opposing the current buy movement." — market analysis.txt, L52-L53 (when current bias is buy)

> "If we're pushing down right now. When we're pushing down our opposing move would be the buy move right." — market analisys and live trade.txt, L474-L476

**CRITICAL DEFINITION**: The macro opposing move is the PREVIOUS swing that goes AGAINST the current directional bias. It is identified at the WEEKLY level during top-down analysis. It is NOT the same as the execution-level opposing move (Phase C2).

**Inputs**:
- Monthly bias (from A2)
- Weekly price data

**Outputs**:
- Weekly bias confirmation (aligned with monthly or divergence noted)
- Weekly structure type (Uptrend: HH/HL / Downtrend: LH/LL / Ranging)
- Weekly channel (if identifiable)
- **Macro Opposing Move boundaries** — a price range

**Validations**:
1. Weekly bias must not contradict monthly bias without explanation
2. Macro opposing move must be marked with directional label
3. Weekly structure must be classified

**Completion Criteria**:
1. Weekly chart reviewed
2. Macro structure identified (higher highs/lows or lower highs/lows)
3. Macro opposing move marked and documented
4. Weekly channel drawn

---

### A4: Daily Bias + Past Floors

**Purpose**: Scale to the daily timeframe to identify past floors within the macro opposing move. These past floors become the building blocks for the entry strategy.

**Step 1 — Identify Daily Structure**
> "I'm going to scale down and we head over to the daily time frame. And what you see on the daily time frame is that for the past two days, there's been buying." — market analysis.txt, L41-L43

**Step 2 — Mark Past Floors Within the Macro Opposing Move**
> "Head over to the daily time frame, I start scaling down. It's a process, right? And whatever past flaws I spot, I mark them." — market analysis.txt, L328-L330

> "This is a past flaw. We got here, failed to break, and then we finally broke." — market analysis.txt, L332-L334

> "A past flaw is: When the market was pushing down, we would have gotten to a specific point and failed to break. Then we continue to the downside, we get to a specific point and we fail to break." — market analisys and live trade.txt, L135-L138

> "This is a past floor simply because as we're pushing to the downside, we got here and we failed to break and then we finally broke." — market analysis.txt, L61-L63

**PAST FLOOR DEFINITION**: A level where price arrived, failed to break through (rejected), and then finally broke. The "failure to break" indicates supply/demand at that level. The "finally broke" indicates the supply/demand was exhausted. The leftover supply/demand at that level becomes a reference for future price interaction.

**Inputs**:
- Weekly bias + macro opposing move (from A3)
- Daily price data

**Outputs**:
- Daily structure assessment
- Past floor levels within the macro opposing move (price levels + descriptions)
- Additional observations (channels, order blocks)

**Validations**:
1. At least one past floor must be identified within the opposing move
2. Each past floor must have a price level (or zone) and evidence description

**Completion Criteria**:
1. Daily chart reviewed
2. Past floors marked (at minimum the ones most relevant to the trading plan)
3. Past floors are explicitly WITHIN the macro opposing move

**Transcript Citations**:
> "And this is my opposing move, this is the sell move. I then have to scale down and look for what I call past floors." — market analysis.txt, L53-L54

> "I mark my opposing move on the weekly... Head over to the daily time frame, I have my opposing move in and this opposing move is obviously affecting this and I'll then mark my past flaws." — market analysis.txt, L405-L407

---

### A5: H4/H8 Analysis → Key Point of Interest (KPOI)

**Purpose**: Scale to the H4/H8 range to identify the specific price zone (Key Point of Interest) where the mentor will wait for price. This is the zone identified as having high-probability demand or supply based on the top-down cascade.

> "On the H4 timeframe, I'm now looking for an area where I would want to look for a trade." — market analysis.txt, L97-L98

> "Your zone for waiting should be between H4 and H8. Your key point of interest." — top down analysis, L593-L594

**The KPOI is typically:**
- A demand zone (for buy bias) or supply zone (for sell bias)
- The order block responsible for breaking a past floor
- A zone where multiple confluence factors align

> "This is the demand zone that is responsible for the break of that pass flow." — market analysis.txt, L440-L443

> "I have a high over here and I could say that this is a higher high that has been printed at this past flow. And where would the most recent low be? ... at that most recent low, we also have a demand that ensured that the price broke above this past flow." — market analysis.txt, L99-L105

> "I don't want to confuse you with that, but can you see why I would want to be looking for buys in this region?" — top down analysis, L366-L368

**Inputs**:
- Daily bias + past floors (from A4)
- Macro opposing move boundaries
- H4/H8 price data

**Outputs**:
- **Key Point of Interest (KPOI)** — specific price zone (upper + lower boundary)
- Timeframe of identification (H4, H6, H8, or H12)
- Zone type (Demand / Supply)
- Responsible order block (if identifiable)
- Which past floor the zone is associated with
- Confluence factors (channel touch, order block, past floor alignment, etc.)
- Confidence level

**Validations**:
1. KPOI must have a defined upper and lower price boundary
2. KPOI must be between H4 and H8 timeframe per mentor guidance
3. Zone type must be Demand or Supply (not both)
4. Rationale for zone selection must be documented

**Completion Criteria**:
1. KPOI identified with clear price boundaries
2. Zone rationale connects back to the macro opposing move and past floors
3. Timeframe of identification is recorded
4. Mentor's instruction: "by the end of it all, I want to wait here to either buy or sell" (top down analysis, L590)

> "At the end of it all, I want to wait here to either buy or sell." — top down analysis, L590

---

## 3. Phase B — Waiting & Monitoring

### B1: Waiting State

**Purpose**: Actively wait for price to reach the KPOI. This is not "doing nothing" — it is active monitoring. The mentor emphasizes this as the largest portion of trading.

> "Our job is to wait there and wait for specific signs or should I say conditions to arise for us to assume that the market will move in our desired direction and then we play ball. So big chunk of what we do is just wait." — market analysis.txt, L314-L318

> "One would need to wait and see how the market is coming in." — market analysis.txt, L150-L151

> "This is why this requires a lot of patience, unless you're scalping. The patience could sometimes be unbearable." — market analysis.txt, L200-L204

> "I'd rather wait for that. I'd rather wait for that." — market analysis.txt, L494-L495

> "There's a lot of patience required and there's a lot of psychological strength that is required." — floors and ceilings entry strategy, L92-L93

**State Characteristics**:
- The session IS active but the trader is in monitoring mode
- No analytical work to complete — the analysis is done
- The trader checks periodically whether price has reached the KPOI
- During this time, the trader may scalp other instruments (explicitly mentioned)
- The trader may set pending orders if not actively watching
- **Duration is unbounded** — could be hours, days, or the setup becomes invalid

> "The only time I actually sometimes use pending orders is if I'm not actively on the chart. Sometimes, as much as I'm always scouting the charts, maybe I'm off to bed, I will set a pending order." — market analysis.txt, L521-L523

**Inputs**:
- KPOI zone (from A5)
- Instrument (from A1)

**Outputs**:
- Waiting state active
- No completion — price arrival triggers the next phase

**Validations**:
1. KPOI must be identified before entering waiting state
2. Time in waiting state is tracked but not limited

**Completion Criteria**:
- This state does NOT "complete" in the traditional sense
- It transitions to Phase C when price arrives at the KPOI
- The trader may also declare the setup invalid (KPOI never reached, or structure changed)

> "If the demand is too high, we can then break. And if we break, that's good news still. We will just be now waiting for the order block." — market analysis.txt, L218-L220

> "I need to mark next past floors like this one... If we break above significantly, I'll be looking for the demand zone responsible." — market analysis.txt, L586-L589

(Price can break past the KPOI, in which case the mentor adjusts to a new KPOI — the order block responsible for the break.)

---

## 4. Phase C — Execution (Reaction)

### C1: POI Contact (Price Arrives at KPOI)

**Purpose**: Price has arrived at the KPOI. The mentor observes how price interacts with the zone.

> "If you start seeing rejections you just get in." — market analysis.txt, L151

> "Let's scale down, let's head over to the H4 timeframe. Exactly, right? This is what we're looking forward to." — market analysis.txt, L211-L213

> "Now we have our zone... I want to make it another color so that you don't get confused. And we're going to know that this is where prices started engaging." — floors and ceilings entry strategy, L137-L140

**Inputs**:
- KPOI zone (from A5)
- Price data showing arrival at KPOI

**Outputs**:
- Contact confirmed
- Initial price action at zone (rejection, absorption, slicing through)
- Contact timestamp

**Validations**:
1. Price must have demonstrably reached the KPOI zone
2. Initial reaction must be observed and described

---

### C2: Opposing Move (Execution-Level)

**Purpose**: Identify and mark the specific price movement that pushed INTO the KPOI. At this execution level, the opposing move is the counter-directional price action that arrived at the zone. Its ceilings (for buys) or floors (for sells) become the framework for entries.

> "Mark the opposing move, which would be this movement into your key point of interest. Remember, this is our key point of interest. Mark it, this as your opposing move." — market analysis.txt, L269-L271

> "So I'm going to use the color orange, and that would show me what a past floor is... This is a past floor over here. Why is this a past floor? Look what happened is we're pushing down. Can you see? For one week, we even tried to buy, but we failed, and then we finally broke." — top down analysis, L240-L247

> "Wait for whatever demand you're anticipating to activate to start pushing to the upside. And then before all of that happens, you want to have marked what we'd call the opposing move and those past flaws on the lower timeframes, obviously." — market analysis.txt, L272-L275

**CRITICAL — THIS IS THE ERROR IN THE CURRENT APP**:
The execution opposing move is the movement **INTO** the KPOI, not a counter-swing that happens AT/NEAR the POI after contact. The ceilings created during this move into the zone become the floors that must break for the directional move to continue.

**Inputs**:
- KPOI zone (from A5)
- POI Contact data (from C1)
- Lower timeframe price data showing the move into the zone

**Outputs**:
- Execution opposing move boundaries
- Dominant direction of the move into the zone
- Number and strength of key levels within the move

**Validations**:
1. The opposing move must be the movement INTO the KPOI
2. Its direction must oppose the expected trade direction

**Transition**:
After identification, the mentor drops to M15/M30 to mark individual floor/ceiling levels within this opposing move.

---

### C3: Drop to M15/M30

**Purpose**: Shift analysis to M15 or M30 for precision execution. The higher timeframes provide direction; the lower timeframe provides entry precision.

> "Head over to the M30 timeframe." — market analysis.txt, L117

> "We're going to scale down and you're going to want to look at this information on the lower time frames by M15, M30." — floors and ceilings entry strategy, L49-L50

> "So on those lower timeframes, M15, this is the market pushing into your area." — floors and ceilings entry strategy, L416-L417

> "M5 could be a bit too noisy, but you need a bit more experience to utilize that." — floors and ceilings entry strategy, L411

**Inputs**:
- Execution opposing move (from C2)
- KPOI zone (from A5)

**Outputs**:
- Selected execution timeframe (M15 or M30)
- Reason for selection

**Validations**:
1. Timeframe must be M15 or M30 (not M5, not H1)

---

### C4: Floors & Ceilings (Derived from the Opposing Move)

**Purpose**: On the M15/M30, mark the exact ceiling levels that price broke as it moved INTO the KPOI. When price reverses direction (away from KPOI, in the expected trade direction), **these ceilings become floors** (for buys) or **floors become ceilings** (for sells).

> "You need to draw them, okay? And you need to use the momentum. And what you're going to do is you're going to look for entries at past ceilings and past floors." — floors and ceilings entry strategy, L97-L100

> "On the M15, this is the market pushing into your area. We have gotten into our area. It is very essential for us to then mark up these zones because they tell us information pertaining to how the market, since it was moving to the upside, kept breaking ceilings. Now, you must understand, if we're now pushing to the downside, because of our huge key point of interest on the higher timeframes, these ceilings become floors that we should break and we should retest." — floors and ceilings entry strategy, L416-L419

> "And you want to look at this movement out of this zone here... we want to look at those ceilings and floors on the M15 and M30 and see how we can get an entry." — floors and ceilings entry strategy, L134

> "We have all these past ceilings and floors that you really need to draft up." — floors and ceilings entry strategy, L97-L98

**THIS IS THE CORRECT DEFINITION**: Floors & Ceilings at this stage are the **levels created by the opposing move's price action** (the move INTO the KPOI). When the market reverses in the expected direction:
- For a BUY setup: The ceilings that price broke while pushing into the KPOI BECOME FLOORS. As price pushes up (away from KPOI), it should break these floors.
- For a SELL setup: The floors that price broke while pushing into the KPOI BECOME CEILINGS. As price pushes down, it should break these ceilings.

**Inputs**:
- M15/M30 price data
- Execution opposing move (from C2)
- KPOI zone (from A5)

**Outputs**:
- M15/M30 level map — individual price levels with:
  - Original role (Ceiling or Floor within the opposing move)
  - New role (what it becomes on reversal)
  - Strength (Strong / Moderate / Weak)
  - Whether it has already been broken

**Validations**:
1. At least 2-3 levels should be marked for the entry sequence
2. Each level must have a price
3. Each level must specify its role (ceilings within the move into KPOI)

---

### C5: Entry Sequence (Break → Retest → Rejection → Entry)

**Purpose**: Execute the entry. This is ONE unified sequence, not separate analytical steps. The mentor describes it as a single technique: "break, retest, rejection, enter."

> "We break this properly and we retest this and there's a proper rejection, probably somewhere around here... you're going to enter, you're going to put your stop loss here." — floors and ceilings entry strategy, L442-L445

> "Once we break a floor like this, it is highly likely that we just look for a retest here. And once that retest is valid, which is usually signified by a pure rejection of that level." — floors and ceilings entry strategy, L72-L74

> "We have broken above this past floor and we have retested this one, right? So this constitutes an entry." — market analisys and live trade.txt, L255-L257

> "We break, retest, rejection. As soon as we're rejecting, you punish. Stops here, targets here." — floors and ceilings entry strategy, L362-L363

> "Break, retest, rejection, entry." — floors and ceilings entry strategy, L385-L420 (entire sequence taught as one unit)

**Sequence (Recorded in ONE step):**
1. **Level broken**: Which floor/ceiling was broken
2. **Retest observed**: Price returned to the broken level (Yes / No)
3. **Rejection observed**: Price rejected from the retest (Yes / No) — with rejection quality
4. **Entry recorded**: Price, direction, stop loss, position size
5. **Stop loss placement**: Must reference a level from the M15/M30 level map
6. **Target**: The next level from the M15/M30 level map

**Inputs**:
- M15/M30 level map (from C4)
- Live price action

**Outputs**:
- Entry record (price, direction, size, stop loss, timestamp)
- Which level was broken for the entry
- Retest confirmation
- Rejection quality assessment

**Validations**:
1. A level from the M15/M30 map must be referenced as the broken level
2. Stop loss must reference a level from the M15/M30 map
3. Stop loss must be on the correct side of entry
4. Position size must be non-empty
5. Direction must align with the original bias from Phase A

---

## 5. Phase D — Trade Management

### D1: Trade Management Decision (Scalp vs Hold)

**Purpose**: Make an explicit decision about how the trade will be managed. The mentor treats this as a deliberate choice, not a reactive one.

> "You need to decide: are you scalping the market or are you trying to hold?" — floors and ceilings entry strategy, L87

> "If you're scalping, your first target is here. You don't have to hold." — floors and ceilings entry strategy, L77-L78

> "If you don't want to scalp, it's fine. You just might need a bigger stop loss in case of the wild movements." — floors and ceilings entry strategy, L424-L425

> "Both work. But you as a trader, you know, it's just like... different market conditions differently." — floors and ceilings entry strategy, L686-L693

**Inputs**:
- Entry parameters (from C5)
- M15/M30 level map (from C4)
- Current market conditions

**Outputs**:
- Management decision: Scalp or Hold
- Decision rationale
- Target price/level (must reference a level from C4)
- Exit criteria

**Validations**:
1. Decision must be explicit (Scalp or Hold — no default)
2. Target must reference a specific level from the M15/M30 map
3. Exit criteria must be documented

---

### D2: Exit / Target

**Purpose**: Record when and why the trade was exited.

> "Your target is the next zone." — floors and ceilings entry strategy, L377

> "If we're scalpers, what are we doing? Our target is here. We get out." — floors and ceilings entry strategy, L497-L499

**Inputs**:
- Management decision (from D1)
- Exit trigger (target reached, stop loss hit, manual decision)

**Outputs**:
- Exit price
- Exit timestamp
- Which target level was hit (from C4 level map)
- Outcome description

**Validations**:
1. Exit price must be recorded
2. Exit reason must be documented

---

## 6. Phase E — Review

### E1: Journal & Score

**Purpose**: Review the session, journal reflections, and compute a process-adherence score.

> "I want to share my WhatsApp just to show you guys what crazy things that I see... the crazy things that I see in terms of like results." — market analysis.txt, L627-L628

> "There's no medal for holding a trade for a long time. This is a painful reality that I had to learn in my own trading journey." — market analysis.txt, L499-L500

> "It's all about risk to reward. You have to also use stop loss in case that is a losing trade." — market analysis.txt, L621-L622

**Inputs**:
- All phase outputs (A1 through D2)
- Trade outcome

**Outputs**:
- Process reflection
- What went well
- What to improve
- Key lesson
- Process-adherence score

**Session Outcome (Process-based, NOT PnL-based):**
- Setup Played Out According To Plan
- Setup Did Not Play Out As Planned
- Process Followed, No Trade Taken
- Session Abandoned
- Early Exit

**Validations**:
1. Session outcome must be process-based (not profit/loss)
2. All reflection fields must be non-empty

---

## 7. Workflow Summary Table

| # | Phase | Step | Type | Depends On | Duration |
|---|-------|------|------|------------|----------|
| A1 | Planning | Instrument Selection | Setup | — | Minutes |
| A2 | Planning | Monthly Bias | Analysis | A1 | Minutes |
| A3 | Planning | Weekly Bias + Macro Opposing Move | Analysis | A2 | Minutes |
| A4 | Planning | Daily Bias + Past Floors | Analysis | A3 | Minutes |
| A5 | Planning | H4/H8 → Key Point of Interest | Analysis | A4 | Minutes-Hours |
| B1 | Waiting | Waiting State | **Monitoring** | A5 | Hours-Days |
| C1 | Execution | POI Contact | **Reaction** | B1 | Seconds-Minutes |
| C2 | Execution | Execution Opposing Move | Analysis | C1 | Minutes |
| C3 | Execution | Drop to M15/M30 | Setup | C2 | Minutes |
| C4 | Execution | Floors & Ceilings (Derived) | Analysis | C3 | Minutes |
| C5 | Execution | Entry Sequence | **Execution** | C4 | Variable |
| D1 | Mgmt | Scalp vs Hold | Decision | C5 | Minutes |
| D2 | Mgmt | Exit / Target | **Execution** | D1 | Variable |
| E1 | Review | Journal & Score | Review | D2 | Minutes |

**Total: 14 stages across 5 phases** (versus current 13 steps in a flat sequence)

---

## 8. Transcript Citations Index

| Concept | Primary Citation | Secondary Citation |
|---------|-----------------|-------------------|
| Start on monthly | market analysis.txt L14 | top down analysis L4-L5 |
| Weekly bias | market analysis.txt L20 | market analysis.txt L169 |
| Macro opposing move | market analysis.txt L40 | top down analysis L156-L157 |
| Past floor definition | market analysis.txt L61-L63 | market analisys L135-L138 |
| Scale to daily | market analysis.txt L41 | market analysis.txt L328 |
| Past floors in opposing move | market analysis.txt L53-L54 | market analysis.txt L405-L407 |
| H4 analysis | market analysis.txt L97-L98 | top down analysis L593-L594 |
| KPOI is waiting zone | market analysis.txt L150-L151 | top down analysis L590 |
| Waiting is most of trading | market analysis.txt L314-L318 | market analysis.txt L200-L204 |
| Execution opposing move | market analysis.txt L269-L271 | market analysis.txt L272-L275 |
| Drop to M15/M30 | market analysis.txt L117 | floors and ceilings L49-L50 |
| Ceilings become floors | floors and ceilings L416-L419 | floors and ceilings L418-L419 |
| Break → retest → rejection | floors and ceilings L72-L74 | floors and ceilings L362-L363 |
| Entry after rejection | floors and ceilings L442-L445 | floors and ceilings L419-L420 |
| Scalp vs hold decision | floors and ceilings L87 | floors and ceilings L77-L78 |
| Target is next zone | floors and ceilings L377 | floors and ceilings L377-L378 |
| Pending orders | market analysis.txt L521-L523 | — |
| Same process every instrument | market analysis.txt L374-L375 | market analysis.txt L548-L551 |
