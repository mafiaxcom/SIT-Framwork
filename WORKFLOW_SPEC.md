# Workflow Specification — Trading Process Application

## Overview

This document defines the complete specification for the 13-step mentor workflow. Every step is specified with its purpose, inputs, validations, completion criteria, allowed outputs, failure conditions, dependencies, and transition rules.

This specification is the single source of truth for the workflow. No other document or implementation artifact defines what constitutes a valid workflow step.

---

## Workflow Diagram

```
[HTF Bias] ──→ [HTF POI] ──→ [POI Contact] ──→ [Opposing Move]
                                                      │
                                                      ▼
                                              [Drop To M15/M30]
                                                      │
                                                      ▼
                                              [Floors & Ceilings]
                                                      │
                                                      ▼
                                              [Structural Shift]
                                                      │
                                                      ▼
                                              [Break Confirmation]
                                                      │
                                                      ▼
                                              [Retest Confirmation]
                                                      │
                                                      ▼
                                              [Rejection Confirmation]
                                                      │
                                                      ▼
                                              [Trade Entry]
                                                      │
                                                      ▼
                                              [Scalp vs Hold]
                                                      │
                                                      ▼
                                              [Journal & Score]
```

**Direction:** Strictly left-to-right / top-to-bottom. No back-edges except the invalidation cascade (see Section 14).

---

## Step 1 — HTF Bias

### Purpose
Establish the overall market bias on a higher timeframe (e.g., Daily, H4). This is the foundational directional view that informs all subsequent analysis. The trader must commit to a bias direction before proceeding.

### Inputs
- **Instrument**: The trading instrument being analyzed (e.g., EUR/USD, BTC/USD)
- **Higher Timeframe**: The timeframe selected for bias determination (e.g., Daily, H4, H1)
- **Bias Direction**: Bullish, Bearish, or Neutral — the trader's directional bias
- **Basis from Price Action**: Free-form text describing the price action evidence supporting this bias (e.g., market structure, trendlines, order flow observation)
- **Confidence Level**: A qualitative assessment of confidence (e.g., High, Medium, Low)
- **Timestamp**: When the bias determination was made

### Required Validations
1. Instrument must be a non-empty valid trading instrument identifier.
2. Higher Timeframe must be a recognized timeframe (M1, M5, M15, M30, H1, H4, D1, W1, MN).
3. Bias Direction must be one of: Bullish, Bearish, Neutral.
4. Basis from Price Action must be non-empty and at least a minimum length (e.g., 50 characters) to prevent trivial inputs.
5. Confidence Level must be one of: High, Medium, Low.
6. Timestamp must be valid and not in the future.

### Completion Criteria
All of the following must be true:
1. All required inputs are present and validated.
2. The Basis from Price Action is substantive (meets minimum character threshold).
3. A clear bias direction has been selected (no ambiguity allowed — "Neutral" is a valid deliberate choice, not a default).
4. The trader has confirmed commitment to this bias for the remainder of the session.

### Allowed Outputs
- A confirmed bias direction (Bullish / Bearish / Neutral)
- A recorded basis from price action
- A confidence level assessment
- Start timestamp for the session

### Failure Conditions
1. Missing or empty instrument identifier.
2. Invalid timeframe selection.
3. No bias direction selected.
4. Basis from price action too short or empty.
5. Bias direction changed after confirmation without proper invalidation.
6. Session already exists with a different instrument (new instrument = new session).

### Dependencies
- No prior workflow dependencies (this is the first step).
- The trader must have selected an instrument and timeframe before initiating this step.

### Transition Rules
- Completed HTF Bias → HTF POI becomes available.
- Any change to HTF Bias after completion → invalidate all steps 2 through 13.

---

## Step 2 — HTF POI

### Purpose
Identify specific price levels on the higher timeframe that align with the established bias. These are the Points of Interest — price zones where the trader expects price to react based on higher-timeframe structure.

### Inputs
- **HTF Bias Reference**: Link to the completed HTF Bias output (immutable reference, not editable)
- **POI Levels**: One or more identified price levels or zones. Each level includes:
  - Level type (e.g., Order Block, Supply Zone, Demand Zone, Fair Value Gap, Support, Resistance, Liquidity Level)
  - Price level or zone boundaries (numeric price values)
  - Level description (free text explaining the significance)
- **Timeframe of POI Identification**: The timeframe used to identify the POIs
- **POI Identification Notes**: Free text describing how the POI was identified from market structure

### Required Validations
1. HTF Bias Reference must point to a valid, completed Step 1.
2. At least one POI Level must be specified.
3. Each POI Level must have a valid type from the defined POI type enum.
4. Each POI Level must have valid numeric price boundaries (upper > lower, or exact level).
5. Each POI Level must have a non-empty description.
6. The POI level must be consistent with the HTF Bias (e.g., a bullish bias should have POIs that make sense for long entries — this is a consistency check, not a market prediction).
7. Timeframe must be higher or equal to the next step's timeframe (M15/M30).

### Completion Criteria
All of the following must be true:
1. HTF Bias is referenced and completed.
2. At least one POI level is fully specified.
3. All POI levels pass validation.
4. The POI description demonstrates reasoning consistent with the HTF bias.
5. The trader confirms the POI levels are identified.

### Allowed Outputs
- One or more POI levels with types, prices, and descriptions
- Reference back to the HTF Bias that motivated these levels
- Timestamp of POI identification

### Failure Conditions
1. HTF Bias not yet completed.
2. No POI levels specified.
3. POI level prices are invalid (e.g., upper <= lower for a zone).
4. POI levels inconsistent with the stated bias (flagged but not blocked; consistency is advisory).
5. POI identification attempted on a timeframe lower than the analysis threshold.

### Dependencies
- **Requires**: Step 1 (HTF Bias) completed.
- **Precedes**: Step 3 (POI Contact).

### Transition Rules
- Completed HTF POI → POI Contact becomes available.
- Any change to Step 1 after Step 2 is completed → Steps 2 through 13 invalidated (Step 2 must be re-evaluated if the bias changed).
- Any change to Step 2 after completion → Steps 3 through 13 invalidated.

---

## Step 3 — POI Contact

### Purpose
Confirm that price has made contact with (or is approaching) the identified POI levels. This step validates that the setup is still active and that price is behaving as expected relative to the POI.

### Inputs
- **HTF POI Reference**: Link to the completed Step 2 output
- **Contact Status**: Has price made contact? (Contacted / Approaching / Not Yet / Invalidation)
- **Contact Price Level**: Which specific POI level was contacted
- **Price Action at Contact**: Free text describing the price behavior at the level (e.g., wick, close, rejection, absorption)
- **Contact Timestamp**: When contact occurred or was observed
- **Post-Contact Observation**: Free text describing what happened after contact (optional, if contact has occurred)

### Required Validations
1. HTF POI Reference must point to a valid, completed Step 2.
2. Contact Status must be one of: Contacted, Approaching, Not Yet, Invalidation.
3. If Contact Status is "Contacted" or "Approaching", the Contact Price Level must reference a valid POI from Step 2.
4. If Contact Status is "Contacted", Price Action at Contact must be non-empty.
5. Contact Timestamp must be valid.

### Completion Criteria
All of the following must be true:
1. HTF POI is referenced and completed.
2. Contact Status is determined.
3. If contact has occurred, price action is described.
4. The trader confirms the POI contact assessment.

### Allowed Outputs
- Contact status (Contacted / Approaching / Not Yet / Invalidation)
- Specific POI level referenced
- Price action description if contacted
- Contact timestamp

### Failure Conditions
1. HTF POI not yet completed.
2. Contact Status "Contacted" selected but no price action provided.
3. Contact Status references a POI level that doesn't exist in Step 2.
4. "Invalidation" status selected without explanation (requires notes on why POI is invalid).

### Dependencies
- **Requires**: Step 2 (HTF POI) completed.
- **Precedes**: Step 4 (Opposing Move).

### Transition Rules
- Completed POI Contact → Opposing Move becomes available (note: this step can complete with "Not Yet" or "Approaching" status — the session continues but the trader is monitoring).
- Any change to Steps 1-2 after Step 3 completion → Steps 3 through 13 invalidated.

---

## Step 4 — Opposing Move

### Purpose
Identify the counter-trend price move that occurs at or near the POI. This is the price action that goes against the prevailing direction before the expected continuation. The opposing move confirms that the POI is functioning as expected — price reacts and moves away temporarily before the structural shift.

### Inputs
- **POI Contact Reference**: Link to the completed Step 3 output
- **Opposing Move Direction**: The direction of the opposing move (Up / Down / Sideways)
- **Opposing Move Magnitude**: Qualitative or quantitative description of the move extent
- **Opposing Move Price Action**: Free text describing the character of the opposing move (e.g., momentum, absorption, liquidity sweep)
- **Opposing Move Confirmed**: Yes/No — whether the trader confirms this is a valid opposing move
- **Moving to Lower Timeframe**: Yes/No — whether the trader is ready to drop to lower timeframe

### Required Validations
1. POI Contact Reference must point to a valid, completed Step 3.
2. Opposing Move Direction must be one of: Up, Down, Sideways.
3. Opposing Move Magnitude must be non-empty.
4. Opposing Move Price Action must be non-empty.
5. Opposing Move Confirmed must be explicitly Yes or No (no default).
6. If "Ready to Drop" is Yes, Opposing Move must be Confirmed.

### Completion Criteria
All of the following must be true:
1. POI Contact is referenced and completed.
2. Opposing move is identified with direction, magnitude, and price action.
3. The trader has confirmed whether a valid opposing move exists.
4. The trader has indicated readiness to proceed to lower timeframe (or is waiting for further development).

### Allowed Outputs
- Opposing move direction and characteristics
- Confirmation of opposing move validity
- Indication of readiness to move to lower timeframe
- Notes on opposing move quality

### Failure Conditions
1. POI Contact not yet completed.
2. Opposing Move Confirmed = Yes but price action description is insufficient.
3. Opposing Move Confirmed = No but the trader proceeds to drop timeframe anyway (flagged, blocked if attempted).
4. No opposing move identified after extended observation (session may need to be abandoned).

### Dependencies
- **Requires**: Step 3 (POI Contact) completed.
- **Precedes**: Step 5 (Drop To M15/M30).

### Transition Rules
- Completed Opposing Move → Drop To M15/M30 becomes available.
- Steps 1-3 modifications → invalidate steps 4 through 13.

---

## Step 5 — Drop To M15/M30

### Purpose
Shift analysis focus to a lower timeframe (M15 or M30) for precise trade execution analysis. The higher timeframe provides direction; the lower timeframe provides precision. This step formalizes the timeframe transition that many traders skip.

### Inputs
- **Opposing Move Reference**: Link to the completed Step 4 output
- **Lower Timeframe Selection**: M15 or M30 (the chosen execution timeframe)
- **Lower Timeframe Structure**: Free text describing the market structure observed on the lower timeframe
- **Alignment Check**: Does the lower timeframe structure align with the HTF bias? (Yes / No / Partial)
- **Executable Level Identified**: Yes/No — whether a clear executable level is visible on the lower timeframe

### Required Validations
1. Opposing Move Reference must point to a valid, completed Step 4.
2. Lower Timeframe must be M15 or M30 (no other options — this is a design constraint from the mentor workflow).
3. Lower Timeframe Structure must be non-empty and substantive.
4. Alignment Check must be one of: Yes, No, Partial.
5. Executable Level Identified must be Yes or No.

### Completion Criteria
All of the following must be true:
1. Opposing Move is referenced and completed.
2. Lower timeframe is selected (M15 or M30).
3. Lower timeframe structure is described.
4. Alignment between lower timeframe structure and HTF bias is assessed.
5. Executable level identification is declared.

### Allowed Outputs
- Selected lower timeframe (M15 or M30)
- Lower timeframe structure description
- Alignment assessment between timeframes
- Declaration of identifiable executable level

### Failure Conditions
1. Opposing Move not yet completed.
2. Timeframe selected is not M15 or M30 (e.g., M5 or H1 — not allowed by the mentor workflow).
3. Lower timeframe structure description is empty.
4. No alignment assessment made.
5. Executable level identification not declared.

### Dependencies
- **Requires**: Step 4 (Opposing Move) completed.
- **Precedes**: Step 6 (Floors & Ceilings).

### Transition Rules
- Completed Drop To M15/M30 → Floors & Ceilings becomes available.
- Steps 1-4 modifications → invalidate steps 5 through 13.

---

## Step 6 — Floors & Ceilings

### Purpose
Identify precise support (floors) and resistance (ceilings) levels on the M15/M30 timeframe. Unlike the HTF POI (which identifies broad zones), floors and ceilings are precise levels for entry, stop-loss, and target placement.

### Inputs
- **Lower Timeframe Reference**: Link to the completed Step 5 output
- **Floors (Support Levels)**: One or more identified support levels, each with:
  - Price level (numeric)
  - Level strength (Strong / Moderate / Weak)
  - Type (e.g., Swing Low, Order Block, Liquidity Level)
  - Description
- **Ceilings (Resistance Levels)**: One or more identified resistance levels, each with:
  - Price level (numeric)
  - Level strength (Strong / Moderate / Weak)
  - Type (e.g., Swing High, Order Block, Liquidity Level)
  - Description
- **Current Position Relative to Levels**: Free text describing where price currently sits relative to identified floors and ceilings

### Required Validations
1. Lower Timeframe Reference must point to a valid, completed Step 5.
2. At least one Floor and one Ceiling must be identified (both sides of the range are required).
3. Each level must have valid numeric price values.
4. Each level must have a strength assessment.
5. Each level must have a type from the defined level type enum.
6. Floors must be below Ceilings (logical consistency check — supports below resistances).
7. Current position description must be non-empty.

### Completion Criteria
All of the following must be true:
1. Lower timeframe analysis is referenced and completed.
2. At least one floor and one ceiling are identified and validated.
3. All levels have strength assessments.
4. Price position relative to levels is described.
5. The trader confirms the floor/ceiling identification.

### Allowed Outputs
- Identified floor levels with prices, strengths, and types
- Identified ceiling levels with prices, strengths, and types
- Current price position description
- Notes on level significance

### Failure Conditions
1. Drop To M15/M30 not yet completed.
2. No floors or no ceilings identified (both required).
3. Floor levels above ceiling levels (inversion).
4. Level descriptions empty or trivial.
5. No strength assessment for identified levels.

### Dependencies
- **Requires**: Step 5 (Drop To M15/M30) completed.
- **Precedes**: Step 7 (Structural Shift).

### Transition Rules
- Completed Floors & Ceilings → Structural Shift becomes available.
- Steps 1-5 modifications → invalidate steps 6 through 13.

---

## Step 7 — Structural Shift

### Purpose
Identify a shift in market structure on the lower timeframe. A structural shift occurs when price breaks a key swing point, indicating that the opposing move has ended and the directional move aligned with the HTF bias is beginning. This is the transition point from counter-trend to trend-following analysis.

### Inputs
- **Floors & Ceilings Reference**: Link to the completed Step 6 output
- **Market Structure Prior to Shift**: Free text describing the structure just before the shift
- **Shift Identification**: The specific structural event observed (e.g., Break of Structure (BOS), Change of Character (CHoCH), Market Structure Shift (MSS))
- **Shift Type**: One of: Break of Structure (BOS), Change of Character (CHoCH), Market Structure Shift (MSS)
- **Level Broken**: Which floor or ceiling level was broken (reference to Step 6)
- **Shift Description**: Free text describing the shift event in detail
- **Direction of Shift**: Bullish / Bearish — the direction of the structural shift

### Required Validations
1. Floors & Ceilings Reference must point to a valid, completed Step 6.
2. Market Structure Prior to Shift must be non-empty.
3. Shift Identification must be non-empty and substantive.
4. Shift Type must be one of: BOS, CHoCH, MSS.
5. Level Broken must reference a valid level from Step 6.
6. Shift Description must be non-empty.
7. Direction of Shift must be one of: Bullish, Bearish.

### Completion Criteria
All of the following must be true:
1. Floors & Ceilings are referenced and completed.
2. Market structure shift is clearly identified.
3. The broken level is referenced from Step 6.
4. The shift direction is stated.
5. The trader confirms the structural shift identification.

### Allowed Outputs
- Pre-shift market structure description
- Shift type classification (BOS / CHoCH / MSS)
- Specific level that was broken
- Shift direction
- Detailed shift description

### Failure Conditions
1. Floors & Ceilings not yet completed.
2. No structural shift identified (trader cannot proceed — if no shift exists, the setup is invalid).
3. Shift type not selected from defined types.
4. Level broken does not match any identified floor or ceiling.
5. Shift direction contradicts the shift type definitions (e.g., bearish structural shift identified in a bullish bias context without explanation).

### Dependencies
- **Requires**: Step 6 (Floors & Ceilings) completed.
- **Precedes**: Step 8 (Break Confirmation).

### Transition Rules
- Completed Structural Shift → Break Confirmation becomes available.
- Steps 1-6 modifications → invalidate steps 7 through 13.

---

## Step 8 — Break Confirmation

### Purpose
Confirm that the structural shift has produced a clean break of the identified level. The break must be validated by price action — not just a momentary spike but a confirmed breakthrough with follow-through or acceptance.

### Inputs
- **Structural Shift Reference**: Link to the completed Step 7 output
- **Break Confirmed**: Yes / No — whether the break is confirmed
- **Break Evidence**: Free text describing the evidence for the break (e.g., candle close beyond level, retest and continuation, volume/participation observation)
- **Break Quality**: Clean / Messy / Indecisive — assessment of the break quality
- **Candle Close Beyond Level**: Yes / No / Partial — whether there was a confirmed candle close past the level
- **Time Since Break**: Short observation / Moderate observation / Extended observation

### Required Validations
1. Structural Shift Reference must point to a valid, completed Step 7.
2. Break Confirmed must be Yes or No (required selection — not a default).
3. Break Evidence must be non-empty if Break Confirmed is Yes.
4. Break Quality must be selected from: Clean, Messy, Indecisive.
5. Candle Close Beyond Level must be Yes, No, or Partial.
6. Time Since Break must be selected.

### Completion Criteria
All of the following must be true:
1. Structural Shift is referenced and completed.
2. Break confirmation assessment is made.
3. Break quality is assessed.
4. Evidence for the break determination is recorded.
5. The trader confirms the break assessment.

### Allowed Outputs
- Break confirmation status (Yes / No)
- Break quality assessment (Clean / Messy / Indecisive)
- Candle close confirmation
- Evidence documentation
- Observation duration

### Failure Conditions
1. Structural Shift not yet completed.
2. Break Confirmed = Yes but no evidence provided.
3. Break Confirmed = Yes but Break Quality is not selected.
4. Break Confirmed = Yes but Candle Close Beyond Level is No (contradiction — flagged for trader review).
5. No assessment made after extended observation (session may need timeout handling).

### Dependencies
- **Requires**: Step 7 (Structural Shift) completed.
- **Precedes**: Step 9 (Retest Confirmation).

### Transition Rules
- Completed Break Confirmation → Retest Confirmation becomes available.
- Steps 1-7 modifications → invalidate steps 8 through 13.

---

## Step 9 — Retest Confirmation

### Purpose
Confirm that price has retested the broken level. After a break, price often returns to the level before continuing. The retest validates that the level has flipped from support to resistance (or vice versa) and that the market accepts the new level.

### Inputs
- **Break Confirmation Reference**: Link to the completed Step 8 output
- **Retest Occurred**: Yes / No / In Progress — whether retest has occurred
- **Level Retested**: Which level from Step 6 was retested (reference)
- **Retest Price Action**: Free text describing how price interacted with the level during retest
- **Retest Quality**: Clean / Messy / No Clear Retest — assessment
- **Level Role Flipped**: Yes / No / Partial — whether the level shows role reversal (former support now resistance, or vice versa)
- **Retest Confirmation**: Yes / No — whether the trader confirms the retest

### Required Validations
1. Break Confirmation Reference must point to a valid, completed Step 8.
2. Retest Occurred must be one of: Yes, No, In Progress.
3. If Retest Occurred is Yes, Level Retested must reference a valid level.
4. If Retest Occurred is Yes, Retest Price Action must be non-empty.
5. If Retest Occurred is Yes, Retest Quality must be selected.
6. Level Role Flipped must be one of: Yes, No, Partial.
7. Retest Confirmation must be Yes or No.

### Completion Criteria
All of the following must be true:
1. Break Confirmation is referenced and completed.
2. Retest status is determined.
3. If retest occurred, price action and quality are described.
4. Level role flip is assessed.
5. The trader confirms the retest assessment.

### Allowed Outputs
- Retest occurrence status
- Specific level retested
- Retest price action description
- Retest quality assessment
- Level role flip assessment

### Failure Conditions
1. Break Confirmation not yet completed.
2. Retest Confirmation = Yes but Retest Occurred = No (contradiction).
3. Retest Occurred = Yes but no level referenced.
4. Retest Occurred = Yes but no price action described.
5. Retest Observed = Yes but quality assessment missing.

### Dependencies
- **Requires**: Step 8 (Break Confirmation) completed.
- **Precedes**: Step 10 (Rejection Confirmation).

### Transition Rules
- Completed Retest Confirmation → Rejection Confirmation becomes available.
- Steps 1-8 modifications → invalidate steps 9 through 13.

---

## Step 10 — Rejection Confirmation

### Purpose
Confirm that price was rejected from the retested level. Rejection is the final confirmation before trade entry — it shows that the market respects the level and is moving away in the expected direction. This is the gate before trade entry.

### Inputs
- **Retest Confirmation Reference**: Link to the completed Step 9 output
- **Rejection Observed**: Yes / No / In Progress — whether rejection has occurred
- **Rejection Evidence**: Free text describing the rejection price action (e.g., wick, engulfing candle, pin bar, multiple timeframe confirmation)
- **Rejection Quality**: Clear / Moderate / Unclear
- **Rejection Direction**: The direction price moved after rejection (should align with HTF bias)
- **Rejection Confirmation**: Yes / No — trader confirms rejection
- **Ready for Entry**: Yes / No — trader readiness to proceed to trade entry

### Required Validations
1. Retest Confirmation Reference must point to a valid, completed Step 9.
2. Rejection Observed must be one of: Yes, No, In Progress.
3. If Rejection Observed is Yes, Rejection Evidence must be non-empty.
4. If Rejection Observed is Yes, Rejection Quality must be selected.
5. Rejection Direction must be one of: Bullish, Bearish, Sideways.
6. Rejection Confirmation must be Yes or No.
7. Ready for Entry must be Yes or No.

### Completion Criteria
All of the following must be true:
1. Retest Confirmation is referenced and completed.
2. Rejection status is assessed.
3. If rejection occurred, evidence and quality are recorded.
4. Rejection direction is noted.
5. The trader confirms the rejection assessment.
6. Readiness for entry is declared.

### Allowed Outputs
- Rejection status (Yes / No / In Progress)
- Rejection evidence description
- Rejection quality assessment
- Rejection direction
- Declaration of entry readiness

### Failure Conditions
1. Retest Confirmation not yet completed.
2. Rejection Confirmation = Yes but Rejection Observed = No.
3. Ready for Entry = Yes but Rejection Confirmation = No (blocked — cannot proceed to entry without confirmed rejection).
4. Rejection direction contradicts HTF bias without explanation (flagged for review).
5. No rejection observed after extended observation.

### Dependencies
- **Requires**: Step 9 (Retest Confirmation) completed.
- **Precedes**: Step 11 (Trade Entry).

### Transition Rules
- Completed Rejection Confirmation → Trade Entry becomes available.
- Steps 1-9 modifications → invalidate steps 10 through 13.
- If Ready for Entry = No, the session remains at this step until readiness is declared.

---

## Step 11 — Trade Entry

### Purpose
Record the trade entry parameters. This step is about documenting the execution details — not about signal generation or entry timing (those are the trader's decisions based on steps 1-10). The application records what was done, not whether it was "correct."

### Inputs
- **Rejection Confirmation Reference**: Link to the completed Step 10 output
- **Entry Price**: The price at which the trade was entered (numeric)
- **Position Direction**: Long / Short — aligned with the analysis
- **Position Size**: The size of the position (numeric or descriptive — e.g., "0.5 lots", "1 contract")
- **Stop Loss Price**: The stop loss level (numeric)
- **Stop Loss Basis**: Which floor/ceiling level was used as the basis for the stop loss (reference to Step 6)
- **Take Profit Price**: The take profit level (numeric — optional for scalp trades)
- **Take Profit Basis**: Which floor/ceiling level or risk multiple was used (optional)
- **Entry Timestamp**: When the trade was entered
- **Entry Rationale**: Free text linking the entry decision back to the preceding analysis

### Required Validations
1. Rejection Confirmation Reference must point to a valid, completed Step 10.
2. Entry Price must be a valid positive numeric value within the instrument's price range.
3. Position Direction must be Long or Short.
4. Position Size must be non-empty.
5. Stop Loss Price must be a valid numeric value and on the correct side of entry (below entry for Long, above entry for Short).
6. Stop Loss must reference a valid level from Step 6.
7. Take Profit Price (if provided) must be on the correct side of entry (above entry for Long, below entry for Short).
8. Entry Rationale must be non-empty and substantive.

### Completion Criteria
All of the following must be true:
1. Rejection Confirmation is referenced and completed.
2. Entry parameters are fully specified (price, direction, size, stop loss).
3. Stop loss references a valid floor or ceiling.
4. Entry rationale connects to the analysis.
5. The trader confirms the entry details are correct.

### Allowed Outputs
- Recorded entry parameters (price, direction, size)
- Stop loss level with basis reference
- Take profit level with basis reference (if applicable)
- Entry timestamp
- Entry rationale linking to preceding analysis

### Failure Conditions
1. Rejection Confirmation not yet completed.
2. Entry Price is missing or invalid.
3. Stop Loss is on the wrong side of entry (invalid risk management).
4. Take Profit is on the wrong side of entry (invalid direction).
5. Stop Loss does not reference a valid level from Step 6.
6. Entry Rationale is empty (trade entered without documented reasoning — most critical failure).

### Dependencies
- **Requires**: Step 10 (Rejection Confirmation) completed.
- **Precedes**: Step 12 (Scalp vs Hold).

### Transition Rules
- Completed Trade Entry → Scalp vs Hold becomes available.
- Steps 1-10 modifications → invalidate steps 11 through 13.

---

## Step 12 — Scalp vs Hold

### Purpose
Make a conscious decision about trade management approach. The trader decides whether this is a scalp (quick exit for small profit) or a hold (let the trade run with a wider target). The key is that this decision is made deliberately and recorded, not made reactively during the trade.

### Inputs
- **Trade Entry Reference**: Link to the completed Step 11 output
- **Management Decision**: Scalp / Hold — the chosen approach
- **Decision Rationale**: Free text explaining why this approach is chosen
- **Scalp Target** (if Scalp): The target price for the scalp exit
- **Hold Target Range** (if Hold): The target zone or structural target for the hold
- **Primary Exit Criteria**: Free text describing what conditions will trigger exit
- **Adjustment Plan**: Free text describing if/how the plan may adjust (optional)

### Required Validations
1. Trade Entry Reference must point to a valid, completed Step 11.
2. Management Decision must be Scalp or Hold (no default, must be explicitly chosen).
3. Decision Rationale must be non-empty.
4. If Scalp, a Scalp Target price must be provided.
5. If Hold, a Hold Target Range must be described.
6. Primary Exit Criteria must be non-empty.

### Completion Criteria
All of the following must be true:
1. Trade Entry is referenced and completed.
2. A clear management decision (Scalp or Hold) is made.
3. The rationale for the decision is recorded.
4. Exit criteria are defined for the chosen approach.
5. The trader confirms the management decision.

### Allowed Outputs
- Management decision (Scalp / Hold)
- Decision rationale
- Target price or range based on decision
- Exit criteria description

### Failure Conditions
1. Trade Entry not yet completed.
2. No management decision made (cannot proceed without choosing).
3. Management Decision selected but no rationale provided.
4. Scalp selected but no scalp target set.
5. Hold selected but no hold target range described.
6. Exit criteria not defined (most critical failure — trade management is impossible without exit criteria).

### Dependencies
- **Requires**: Step 11 (Trade Entry) completed.
- **Precedes**: Step 13 (Journal & Score).

### Transition Rules
- Completed Scalp vs Hold → Journal & Score becomes available.
- Steps 1-11 modifications → invalidate steps 12 through 13.

---

## Step 13 — Journal & Score

### Purpose
Complete the session with a structured self-assessment. The trader journals their reflections on the session and the system computes a process-adherence score. This is the terminal step — after this, the session is complete and no further changes are permitted.

### Inputs
- **Scalp vs Hold Reference**: Link to the completed Step 12 output
- **Session Outcome**: The outcome of the trade (choose from allowed values only — see Section -Allowed Outputs- below)
- **Process Reflection**: Free text reflecting on how well the process was followed
- **Emotional State**: Free text describing the trader's emotional state during the session
- **What Went Well**: Free text listing aspects of process adherence that were strong
- **What To Improve**: Free text listing aspects of process adherence to work on
- **Key Lesson**: The single most important takeaway from this session
- **Scoring Context**: All prior steps' completion timestamps, invalidation events, and validation records

### Required Validations
1. Scalp vs Hold Reference must point to a valid, completed Step 12.
2. Session Outcome must be from the allowed set (see below) — explicitly NOT "profit" or "loss."
3. Process Reflection must be non-empty and substantive.
4. Emotional State should be non-empty (strongly recommended).
5. What Went Well must be non-empty.
6. What To Improve must be non-empty.
7. Key Lesson must be non-empty.

### Completion Criteria
All of the following must be true:
1. Scalp vs Hold is referenced and completed.
2. Journal entries are complete (reflection, emotional state, strengths, improvements, lesson).
3. Score calculation has been performed.
4. The trader confirms the session summary.
5. The session is marked as complete.

### Allowed Outputs
**Session Outcome allowed values (NOT profit/loss — these are process outcomes):**
- Setup Played Out According To Plan
- Setup Did Not Play Out As Planned
- Process Followed, No Trade Taken (valid outcome — trader may decide not to trade)
- Session Abandoned (trade analysis incomplete — still journaled for learning)
- Early Exit (trade was closed before full setup played out)

**Score Outputs:**
- Per-step completion quality scores
- Workflow compliance score
- Process adherence score
- Total process score (0-100)
- Score breakdown

**Journal Outputs:**
- Process reflection
- Emotional state
- Strengths identified
- Improvement areas
- Key lesson

### Failure Conditions
1. Scalp vs Hold not yet completed.
2. Journal entries incomplete (any required field empty).
3. Score calculation fails (should not happen — scoring must be deterministic).
4. Session Outcome is based on PnL rather than process (must be rejected by validation — this is a critical anti-pattern).
5. The trader attempts to exit without completing all journal fields.

### Dependencies
- **Requires**: Step 12 (Scalp vs Hold) completed.
- **Precedes**: Nothing — this is the terminal step.

### Transition Rules
- Completed Journal & Score → Session marked as COMPLETED.
- All steps frozen. No further edits allowed. Session is immutable.
- The only exception is an explicit session reopening, which requires re-completion of all steps (new session).

---

## Step Ownership Matrix

| Step | Owner | Responsibility |
|------|-------|----------------|
| HTF Bias | Trader | Determines and records market bias |
| HTF POI | Trader | Identifies and records points of interest |
| POI Contact | Trader | Monitors and records price contact |
| Opposing Move | Trader | Identifies and records counter-swing |
| Drop To M15/M30 | Trader | Shifts timeframe focus |
| Floors & Ceilings | Trader | Identifies key support/resistance |
| Structural Shift | Trader | Identifies market structure change |
| Break Confirmation | Trader | Confirms structure break |
| Retest Confirmation | Trader | Confirms level retest |
| Rejection Confirmation | Trader | Confirms level rejection |
| Trade Entry | Trader | Records entry parameters |
| Scalp vs Hold | Trader | Decides trade management |
| Journal & Score | Trader + System | Trader journals, system scores |

**System Responsibility:** For all 13 steps, the system validates inputs, enforces sequence, manages state transitions, computes scores, and provides the interface for recording.

**Trader Responsibility:** For all 13 steps, the trader provides the analysis content, makes the decisions, and confirms completion.

---

## Workflow Invariants

### W-I1 — Sequential Progression
For a step N to enter COMPLETED state, all steps 1 through N-1 must be in COMPLETED state. This is the foundational invariant.

### W-I2 — No Skip
There must be no path through the system that allows a step N+1 to be accessed if step N is not COMPLETED.

### W-I3 — Invalidation Cascade
If step N is edited after completion, all steps N+1 through 13 must transition to INVALIDATED state immediately and atomically.

### W-I4 — Immutable Completion
Once a step is COMPLETED, its inputs and outputs cannot be modified except through the invalidation mechanism (which requires explicit re-completion after the edit).

### W-I5 — Single Active Session
A trader should have exactly one active session per instrument-timeframe combination. Starting a new session for the same instrument-timeframe implies abandonment of the prior session.

### W-I6 — Time Monotonicity
Step completion timestamps must be monotonically non-decreasing across steps 1 through 13. A step cannot be completed before its preceding step's completion timestamp.

### W-I7 — Deterministic Scoring
The score for a given set of step inputs must be deterministic. The same inputs in the same sequence must produce the same score every time.

### W-I8 — PnL Isolation
No step input, output, validation, or score field may reference PnL, profit, loss, win rate, or account balance. The workflow is PnL-agnostic by design.

### W-I9 — Completability
At every step, the trader must be able to complete the step (even if the completion declaration is "no setup identified" or "not applicable"). The workflow cannot deadlock.

### W-I10 — Session Finality
A COMPLETED session (Step 13 complete) is final. No modifications are possible. Any further analysis creates a new session.

---

## Workflow Transition Diagram (State Machine View)

```
Step N: [LOCKED] ──(prev completed)──→ [AVAILABLE]
        [AVAILABLE] ──(user starts)──→ [IN_PROGRESS]
        [IN_PROGRESS] ──(validations pass)──→ [COMPLETED]
        [COMPLETED] ──(prior step edited)──→ [INVALIDATED]
        [INVALIDATED] ──(prior step re-completed)──→ [AVAILABLE]
```

See STATE_MACHINE.md for complete transition table and guard conditions.

---

## Appendix — Step Type Enum (Canonical)

The following enum values constitute the canonical step identifiers. These must be used for all step type references across the application.

```
HTF_BIAS = 1
HTF_POI = 2
POI_CONTACT = 3
OPPOSING_MOVE = 4
DROP_TO_M15_M30 = 5
FLOORS_AND_CEILINGS = 6
STRUCTURAL_SHIFT = 7
BREAK_CONFIRMATION = 8
RETEST_CONFIRMATION = 9
REJECTION_CONFIRMATION = 10
TRADE_ENTRY = 11
SCALP_VS_HOLD = 12
JOURNAL_AND_SCORE = 13
```

No other step type values may exist. No step may be referenced by any other identifier.
