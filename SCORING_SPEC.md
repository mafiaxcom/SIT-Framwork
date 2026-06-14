# Scoring Specification — Trading Process Application

## Overview

This document defines the complete scoring system for the Trading Process Application. The scoring system measures process adherence only. It explicitly excludes all outcome-based metrics including PnL, win rate, profit factor, and account growth.

---

## Section 1 — Core Philosophy

### 1.1 Score Process, Not Outcome

The scoring system is built on a single principle: the score reflects how well the trader followed the process, not whether the trade was profitable.

A perfectly executed process that results in a loss scores HIGHER than a poorly executed process that happens to be profitable. This is intentional and non-negotiable.

### 1.2 What Is Scored

1. **Workflow Compliance** — Did the trader complete all steps in sequence?
2. **Step Completion Quality** — How thoroughly was each step completed?
3. **Process Adherence** — Did the trader follow process rules (e.g., avoiding unnecessary invalidations)?

### 1.3 What Is NOT Scored

The following are explicitly excluded from scoring. If any scoring mechanism or metric references these, it is invalid:

- PnL (realized or unrealized)
- Win rate or loss rate
- Risk-to-reward ratio
- Sharpe ratio or similar risk-adjusted returns
- Profit factor
- Account balance or equity
- Maximum drawdown
- Any metric derived from trade outcome

---

## Section 2 — Score Categories

### 2.1 Workflow Compliance (Weight: 30%)

**Purpose:** Measures whether the trader completed all 13 steps in the correct sequence without skipping.

#### Sub-Categories

| Sub-Category | Weight Within Category | Description |
|-------------|----------------------|-------------|
| Step Coverage | 50% | Percentage of the 13 steps that reached COMPLETED state |
| Sequential Completion | 30% | Whether steps were completed in order (no out-of-sequence attempts) |
| Session Completion | 20% | Whether the session reached COMPLETED state (Step 13 done) |

#### Calculation

```
workflowComplianceSubScore = (stepCoverage × 0.50 + sequentialCompletion × 0.30 + sessionCompletion × 0.20)
```

**stepCoverage** = (number of steps completed / 13) × 100

**sequentialCompletion** = If any step N was started before step N-1 was completed, apply penalty:
- Base: 100
- Penalty per out-of-sequence attempt: -10 (minimum 0)

**sessionCompletion** = 100 if session is COMPLETED, 0 if ABANDONED

### 2.2 Step Completion Quality (Weight: 35%)

**Purpose:** Measures the quality and thoroughness of each completed step.

#### Per-Step Scoring

Each step is scored on three dimensions:

| Dimension | Weight Per Step | Description |
|-----------|----------------|-------------|
| Input Completeness | 40% | Percentage of required fields that were filled with substantive content |
| Validation Pass Rate | 30% | Percentage of validations that passed on first attempt (before corrections) |
| Time Appropriateness | 15% | Whether time spent was within reasonable bounds (not too fast, not excessively slow) |
| Depth of Analysis | 15% | Quality and depth of free-text analysis inputs |

#### Input Completeness Scoring

For each step, the required fields defined in WORKFLOW_SPEC.md are evaluated:

```
inputCompleteness = (number of required fields filled with substantive content / total required fields) × 100
```

*Substantive content* means the input is non-empty and exceeds a minimum threshold of meaningful content (e.g., for free-text fields, minimum character count).

#### Validation Pass Rate Scoring

```
firstAttemptPassRate = (number of validations passed on first attempt / total validations) × 100
```

This penalizes steps where the trader had to correct inputs after initial validation failures.

#### Time Appropriateness Scoring

Each step type defines an expected time range (minimum and maximum appropriate time):

| Step Type | Minimum Time (suggested) | Maximum Time (suggested) |
|-----------|------------------------|------------------------|
| HTF Bias | 30 seconds | No maximum (thorough analysis encouraged) |
| HTF POI | 60 seconds | No maximum |
| POI Contact | 10 seconds | No maximum (observation-dependent) |
| Opposing Move | 30 seconds | No maximum |
| Drop To M15/M30 | 30 seconds | No maximum |
| Floors & Ceilings | 60 seconds | No maximum |
| Structural Shift | 30 seconds | No maximum |
| Break Confirmation | 30 seconds | No maximum |
| Retest Confirmation | 30 seconds | No maximum |
| Rejection Confirmation | 30 seconds | No maximum |
| Trade Entry | 30 seconds | No maximum |
| Scalp vs Hold | 15 seconds | No maximum |
| Journal & Score | 120 seconds | No maximum |

```
timeScore = 
  if actualTime < minimumTime:
    (actualTime / minimumTime) × 50  (penalty — completed too fast, potential insufficient analysis)
  else:
    100  (no upper limit penalty — thoroughness is never penalized)
```

#### Depth of Analysis Scoring

For free-text fields, depth is assessed on:
- Length (character count above minimum threshold)
- Use of domain-relevant terminology (optional, may be too subjective)
- Internal consistency with other fields (e.g., bias direction consistent with POI levels)

This dimension is inherently more subjective. It should be implemented as:
- A baseline score of 70 for meeting all minimum requirements
- Increments of 5-10 for each indicator of above-minimum depth (detailed descriptions, specific price levels, structural reasoning)
- Maximum of 100

#### Per-Step Total

```
perStepQuality = (inputCompleteness × 0.40) + (firstAttemptPassRate × 0.30) + (timeScore × 0.15) + (depthScore × 0.15)
```

#### Overall Step Completion Quality

```
stepCompletionQualityScore = average(perStepQuality for all 13 steps)
```

Notes:
- Steps that are INVALIDATED at session end are scored based on their last COMPLETED state (if any).
- Steps that never reached COMPLETED are scored as 0.
- If session was abandoned, only completed steps contribute to the average.

### 2.3 Process Adherence (Weight: 35%)

**Purpose:** Measures how well the trader adhered to the process in terms of behavior and discipline.

#### Sub-Categories

| Sub-Category | Weight Within Category | Description |
|-------------|----------------------|-------------|
| Invalidation Frequency | 40% | How many invalidation events occurred during the session |
| Journal Completeness | 30% | How thorough the journal entries are (Step 13) |
| Consistency | 30% | Whether analysis across steps remained logically consistent |

#### Invalidation Frequency Scoring

```
invalidationBase = 100
invalidationPenalty = min(100, numberOfInvalidations × 25)

invalidationScore = max(0, invalidationBase - invalidationPenalty)
```

| Invalidations | Score | Interpretation |
|--------------|-------|----------------|
| 0 | 100 | Perfect — no prior-step edits needed |
| 1 | 75 | Single edit — acceptable, shows reflection |
| 2 | 50 | Two edits — room for improvement in upfront analysis |
| 3 | 25 | Three edits — significant revision needed |
| 4+ | 0 | Multiple edits — suggests analysis discipline issues |

#### Journal Completeness Scoring

Evaluated on Step 13 journal entries:

| Journal Field | Weight | Scoring Criteria |
|--------------|--------|-----------------|
| Process Reflection | 25% | Non-empty: 100; Empty: 0 |
| Emotional State | 20% | Non-empty: 100; Empty: 0 |
| What Went Well | 25% | Non-empty: 100; Empty: 0; Substantive (≥100 chars): +10 bonus |
| What To Improve | 25% | Non-empty: 100; Empty: 0; Substantive (≥100 chars): +10 bonus |
| Key Lesson | 25% | Non-empty: 100; Empty: 0; Specific (names specific step/behavior): +10 bonus |

*(Note: weights sum to >100% to allow bonus points, max capped at 100)*

```
journalScore = min(100, average of all journal field scores with bonuses)
```

#### Consistency Scoring

Evaluates whether trader inputs remain logically consistent across steps:

Consistency checks (non-exhaustive):
1. HTF Bias direction should be consistent with POI level types identified.
2. Break direction (Step 8) should align with structural shift direction (Step 7).
3. Rejection direction (Step 10) should align with HTF Bias (Step 1).
4. Trade direction (Step 11) should be consistent with overall bias (Step 1).
5. Stop loss placement should reference a valid level from Step 6.

```
consistencyScore = base 100 - (number of inconsistencies × 15)
Minimum: 0
```

Each inconsistency is determined by cross-step validation. The system flags potential inconsistencies but does not block progression — however, unflagged inconsistencies count against the consistency score.

---

## Section 3 — Total Score Formula

### 3.1 Formula

```
totalScore = max(0, min(100,
    (workflowComplianceScore × 0.30) +
    (stepCompletionQualityScore × 0.35) +
    (processAdherenceScore × 0.35)
))
```

### 3.2 Component Weights

| Component | Weight | Rationale |
|-----------|--------|-----------|
| Workflow Compliance | 30% | Important but binary — most sessions should score high here if the state machine works. Lower weight reflects that the state machine enforces compliance; the score component rewards full completion. |
| Step Completion Quality | 35% | Highest weight. This is the most meaningful differentiator — how thoroughly does the trader execute each step? |
| Process Adherence | 35% | Equal highest weight. This captures the trader's process discipline — invalidation frequency, journal quality, and consistency. |

### 3.3 Score Buckets

| Range | Label | Interpretation |
|-------|-------|----------------|
| 90-100 | Excellent | Outstanding process adherence |
| 75-89 | Good | Solid process with minor improvement areas |
| 50-74 | Satisfactory | Meets minimum requirements, significant room for improvement |
| 25-49 | Needs Work | Multiple process gaps identified |
| 0-24 | Review Required | Fundamental process issues |

---

## Section 4 — Edge Cases

### 4.1 Abandoned Session Scoring

If a session is abandoned:
- **Workflow Compliance**: stepCoverage = completed steps / 13; sessionCompletion = 0
- **Step Completion Quality**: Average of only the steps that reached COMPLETED. Steps that never started are excluded from the average.
- **Process Adherence**: invalidationScore computed normally; journalScore = 0 (no journal); consistencyScore based only on completed steps.

### 4.2 Invalidation at End of Session

If a session has INVALIDATED steps at the time of session completion (should not happen by design, but handled for robustness):
- Steps in INVALIDATED state are scored based on their last COMPLETED inputs/outputs.
- The invalidation penalty already accounts for the invalidation event.
- The session cannot reach COMPLETED with INVALIDATED steps (guard condition).

### 4.3 Session with No Trade

If the trader completes all steps but Step 10 (Rejection Confirmation) concludes "No rejection" and no trade is taken:
- Steps 11 and 12 can be marked with a "no trade" variant of completion.
- Step 13 (Journal & Score) session outcome = PROCESS_FOLLOWED_NO_TRADE_TAKEN.
- Scoring proceeds normally. "No trade" is a valid process outcome and does not penalize the score.

### 4.4 Partial Session Scoring (for in-progress review)

If a user requests a partial score before session completion:
- Only completed steps contribute.
- Workflow compliance is computed only for completed steps.
- Session completion component is set to 0.
- This is an "in-progress" score and should be marked as such.

### 4.5 Multiple Sessions Comparison

Scores across different sessions are comparable ONLY if they use the same instrument-timeframe pair. Cross-instrument comparison is advisory only, as different instruments may require different analysis thoroughness.

### 4.6 Score Floor and Ceiling

- Minimum possible score: 0 (no positive floor).
- Maximum possible score: 100 (absolute ceiling).
- The formula ensures both bounds are clamped.

---

## Section 5 — Scoring Formula Definitions (Canonical)

### 5.1 Constants

```
MINIMUM_TIME_MULTIPLIER = 0.50  // penalty factor for time < minimum
OUT_OF_SEQUENCE_PENALTY = 10     // per out-of-sequence attempt
INVALIDATION_PENALTY = 25        // per invalidation event
INCONSISTENCY_PENALTY = 15       // per detected inconsistency
```

### 5.2 Formula Collection

```
Workflow Compliance:
  stepCoverage = (completedSteps / 13) × 100
  sequentialCompletion = max(0, 100 - (outOfSequenceAttempts × OUT_OF_SEQUENCE_PENALTY))
  sessionCompletion = isSessionCompleted ? 100 : 0
  workflowComplianceScore = (stepCoverage × 0.50) + (sequentialCompletion × 0.30) + (sessionCompletion × 0.20)

Step Completion Quality (per step):
  inputCompleteness = (filledRequiredFields / totalRequiredFields) × 100
  firstAttemptPassRate = (passedFirstAttempt / totalValidations) × 100
  timeScore = (actualTime < minimumTime) ? (actualTime / minimumTime) × 50 : 100
  depthScore = determined by depth analysis algorithm
  perStepQuality = (inputCompleteness × 0.40) + (firstAttemptPassRate × 0.30) + (timeScore × 0.15) + (depthScore × 0.15)

  stepCompletionQualityScore = average(perStepQuality for all 13 steps)

Process Adherence:
  invalidationScore = max(0, 100 - (invalidationCount × INVALIDATION_PENALTY))
  journalScore = computed per journal completeness formula
  consistencyScore = max(0, 100 - (inconsistencyCount × INCONSISTENCY_PENALTY))
  processAdherenceScore = (invalidationScore × 0.40) + (journalScore × 0.30) + (consistencyScore × 0.30)

Total Score:
  totalScore = clamp(
    (workflowComplianceScore × 0.30) +
    (stepCompletionQualityScore × 0.35) +
    (processAdherenceScore × 0.35),
    min = 0,
    max = 100
  )
```

---

## Section 6 — Score Display Rules

### 6.1 What to Display

- Total score (0-100) for completed sessions
- Score breakdown (three components with their sub-scores)
- Per-step quality scores
- Invalidation count and impact
- Score bucket label (Excellent / Good / Satisfactory / Needs Work / Review Required)

### 6.2 What NOT to Display

- Any PnL metric
- Any win rate or trade outcome metric
- Historical score trend (this borders on performance tracking)
- Comparison to other traders (no leaderboards, no percentiles)

### 6.3 Display Context

The score must always be displayed with the following context:
- What the score measures: "Process Adherence Score — measures how well you followed the trading workflow"
- What it does NOT measure: "This score is NOT based on profit or loss"
- Date and session identifier

---

## Section 7 — Score Integrity

### 7.1 Determinism

The scoring algorithm must be deterministic. Given identical session data, the score must be identical every time.

### 7.2 Audit Trail

Every score computation must be logged with:
- Session ID
- All component scores
- Timestamp of computation
- Version of the scoring algorithm used

### 7.3 Versioning

The scoring algorithm is versioned. When the algorithm changes:
- Historical scores remain valid (they were computed with the version active at the time).
- New scores use the current version.
- The version must be stored alongside the score.

### 7.4 Tamper Prevention

Scores cannot be manually adjusted. The score value is derived exclusively from the session data through the scoring algorithm. Any score anomaly must be addressed by examining the session data, not by overriding the score.
