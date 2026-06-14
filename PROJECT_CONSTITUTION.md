# Trading Process Application — Project Constitution

## Preamble

This document establishes the foundational governance for the Trading Process Application. Every design decision, feature, and line of code must trace its authority to this constitution. No decision may contradict it. No exception may bypass it.

---

## Section 1 — Project Mission

**The single mission of this application is to enforce the mentor-defined trading workflow with absolute fidelity.**

This application exists solely as a workflow enforcement mechanism. It guides a trader through exactly 13 steps in exactly one order. It validates that each step is completed before the next becomes available. It scores process adherence and nothing else.

The application is a discipline tool, not an analysis tool. It does not think for the trader. It does not suggest what the trader should think. It verifies that the trader followed the prescribed process.

---

## Section 2 — Core Philosophy

### 2.1 Process Over Outcome

The application cares only about whether the trader followed the process. The outcome of the trade — profit or loss — is irrelevant to the application's purpose. A trade executed in perfect compliance with the workflow is a success regardless of PnL. A trade that skips steps or reorders them is a failure regardless of PnL.

### 2.2 Discipline Over Guesswork

The workflow exists to instill trading discipline. The application exists to enforce that discipline. Every feature must ask: does this make the trader more disciplined, or does it enable skipping or shortcutting the process?

### 2.3 Enforcement Over Suggestion

The application does not suggest. It does not recommend. It does not nudge. It enforces. If a step must be completed before the next step, the application prevents access to the next step — it does not merely display a warning.

### 2.4 Recording Over Prediction

The application records what the trader observed and decided at each step. It does not predict what will happen next. It does not calculate probabilities. It does not generate signals. It is a journal with structure, not a crystal ball.

---

## Section 3 — Non-Goals

The following are explicitly outside the scope of this application. No feature may be added that moves toward any of these non-goals.

### 3.1 Trading Signal Generation

The application MUST NOT generate buy/sell signals. It MUST NOT suggest trade direction. It MUST NOT indicate entry timing. The trader brings their own analysis; the application only records and validates it.

### 3.2 Market Prediction

The application MUST NOT forecast price movement. It MUST NOT calculate probabilities of price reaching a level. It MUST NOT provide any form of market timing.

### 3.3 Trading Advice

The application MUST NOT give advice. It MUST NOT evaluate the quality of a trade idea. It MUST NOT suggest position sizing. It MUST NOT recommend stop-loss or take-profit levels. These are the trader's decisions, recorded in the workflow.

### 3.4 Brokerage Functionality

The application MUST NOT execute trades. It MUST NOT connect to brokerage APIs. It MUST NOT relay orders to any exchange or broker.

### 3.5 Charting and Technical Analysis

The application MUST NOT render charts. It MUST NOT compute technical indicators. It MUST NOT display price data in visual form. The trader performs their analysis on their charting platform; the application records their conclusions.

### 3.6 Portfolio Tracking

The application MUST NOT track account balance. It MUST NOT calculate PnL. It MUST NOT compute win rate. It MUST NOT generate performance reports. Profitability tracking is explicitly excluded.

### 3.7 Idea Generation

The application MUST NOT generate trade ideas. It MUST NOT scan markets for setups. It MUST NOT alert the trader to opportunities. The trader decides what to analyze; the application enforces the analysis process.

---

## Section 4 — The Immutable Workflow

The following 13 steps constitute the mentor workflow. These steps are immutable — they cannot be removed, reordered, merged, skipped, or made optional. Every feature of the application exists to support, validate, or enforce these steps.

### 4.1 Sequence

1. HTF Bias
2. HTF POI
3. POI Contact
4. Opposing Move
5. Drop To M15/M30
6. Floors & Ceilings
7. Structural Shift
8. Break Confirmation
9. Retest Confirmation
10. Rejection Confirmation
11. Trade Entry
12. Scalp vs Hold
13. Journal & Score

### 4.2 Workflow Rules

**Rule W1 — No Removal.** No step may be removed from the workflow. Every session must pass through all 13 steps.

**Rule W2 — No Reordering.** Steps must be completed in sequence 1 through 13. No step may be initiated before all prior steps are completed.

**Rule W3 — No Merging.** No two steps may be combined. Each step retains its identity, its inputs, its validations, and its outputs independently.

**Rule W4 — No Skipping.** Every step must be completed. The application must prevent advancement past an incomplete step.

**Rule W5 — No Alternatives.** There is exactly one workflow path. No branching, no conditional steps, no optional paths.

**Rule W6 — No Optional Steps.** Every step is mandatory. There is no concept of "optional" anywhere in the workflow.

### 4.3 Forward-Only Progression

Under normal operation, progression is strictly forward. Step N must be completed before Step N+1 can be initiated. This is enforced by the state machine, not by convention.

### 4.4 The Invalidation Rule

If a user edits a previously completed step, all subsequent steps become invalid. The state machine must cascade the invalidation forward. The user must re-complete the edited step and all subsequent steps before the session can reach completion.

This is the ONLY exception to forward-only progression, and it is itself a strict process: edit → invalidate cascade → re-complete in sequence.

---

## Section 5 — Anti-Drift Rules

Before any feature, enhancement, or change is proposed, the following five questions must be asked. If any answer is YES, the proposed feature must be rejected.

### Question 1: Direct Workflow Support

> Does this feature directly support the execution, validation, recording, or scoring of an immutable workflow step?

If YES → proceed to Question 2.
If NO → reject the feature.

### Question 2: Existing Representation

> Is this responsibility already represented — explicitly or implicitly — in an existing workflow step or in the scoring/journaling system?

If YES → reject the feature (it duplicates existing functionality or adds unnecessary complexity).
If NO → proceed to Question 3.

### Question 3: Duplicate Responsibility

> Does this feature create overlapping or duplicate responsibility with an existing feature, step, or system?

If YES → reject the feature.
If NO → proceed to Question 4.

### Question 4: Complexity vs. Compliance

> Does this feature increase system complexity without directly improving workflow compliance, enforcement, or scoring fidelity?

If YES → reject the feature.
If NO → proceed to Question 5.

### Question 5: Signal/Advice Drift

> Does this feature move the application toward signal generation, forecasting, market analysis, or trading advice?

If YES → reject the feature. This is the most important gate. Any drift toward analysis or advice corrupts the application's core mission.
If NO → the feature may proceed to governance review.

---

## Section 6 — Success Metrics

The application's success is measured by the following metrics, ordered by priority.

### 6.1 Workflow Compliance Rate

Percentage of completed sessions where all 13 steps were completed in sequence without invalidation events. Target: 100% for compliant sessions.

### 6.2 Step Completion Rate

Percentage of started steps that reach completion. Measures whether the workflow is usable and intuitive.

### 6.3 Session Completion Rate

Percentage of started sessions that reach step 13 (Journal & Score). Measures end-to-end workflow adherence.

### 6.4 Average Score

Mean process-adherence score across completed sessions. Measures quality of process compliance.

### 6.5 Invalidation Frequency

Count of invalidation events per session. High frequency indicates poor upfront analysis. This is a diagnostic metric for the trader, not a performance metric.

### 6.6 Non-Goals for Metrics

The following MUST NOT appear anywhere in the application's metrics, analytics, or reports:
- PnL (realized or unrealized)
- Win rate or loss rate
- Risk-to-reward ratio
- Account balance or equity
- Profit factor
- Sharpe ratio or similar risk-adjusted return metrics
- Any metric derived from trade outcome rather than process

---

## Section 7 — Architectural Principles

### 7.1 Domain-Driven Design

The application is modeled around its domain: trading process enforcement. The domain model must be encapsulated behind domain services. Infrastructure concerns must be separated from business logic.

### 7.2 State Machine Enforcement

Workflow progression must be enforced by a formal state machine, not by application logic scattered across components. The state machine is the single source of truth for what step a session is on and what transitions are valid.

### 7.3 Immutability and Invalidation

Completed steps are immutable. When a step is completed, its inputs and outputs are frozen. The only way to change a completed step is through the invalidation mechanism, which cascades.

### 7.4 Explicit Boundaries

Every component has explicit responsibilities. No component may reach into another component's domain. Communication between boundaries must be through well-defined interfaces.

### 7.5 Validation at Entry

All inputs must be validated at the point of entry. Invalid inputs must be rejected before they enter the domain model. The domain model must never be in an invalid state.

### 7.6 Audit Trail

Every state transition must be recorded. Every invalidation event must be logged. Every completion must be timestamped. The application must provide a complete, immutable history of each session.

---

## Section 8 — Single Source of Truth Principles

### 8.1 Workflow Definition

The workflow definition (Section 4 of this constitution and the full WORKFLOW_SPEC.md) is the single source of truth for:
- What steps exist
- What order they appear in
- What validates and completes each step
- What transitions are allowed

No other document, configuration, or code may define steps, their order, or their completion criteria.

### 8.2 State Machine

The state machine (defined in STATE_MACHINE.md) is the single source of truth for:
- What states a step or session can be in
- What transitions are valid
- What guard conditions apply
- What happens on invalidation

No other component may make independent decisions about state transitions or validity.

### 8.3 Scoring System

The scoring system (defined in SCORING_SPEC.md) is the single source of truth for:
- What is scored
- How scores are calculated
- What weighting is applied
- What is explicitly excluded from scoring

No other component may define scoring criteria, add score categories, or change weighting.

### 8.4 Domain Model

The domain model (defined in DOMAIN_MODEL.md) is the single source of truth for:
- What entities and aggregates exist
- What fields and constraints they have
- What relationships exist between them
- What invariants must be maintained

No implementation may add, remove, or modify domain concepts without updating the domain model specification.

---

## Section 9 — Governance Rules

### 9.1 Change Authority

Changes to this constitution require consensus among:
- The project architect (DDD Lead)
- A domain expert representing the mentor
- A reviewer verifying workflow fidelity

### 9.2 Change Types

**Constitutional Changes** — Modifications to Sections 1-5 and 9-10. These alter the fundamental mission, workflow, or governance. Require full consensus.

**Specification Changes** — Modifications to Sections 6-8 or to WORKFLOW_SPEC.md, DOMAIN_MODEL.md, STATE_MACHINE.md, SCORING_SPEC.md, or COMPONENT_ARCHITECTURE.md. Require architect + domain expert approval.

**Implementation Changes** — Changes to IMPLEMENTATION_PLAN.md. Require architect approval.

### 9.3 Workflow Immutability Exception

No exception to workflow immutability (Section 4.2) shall be granted. The 13-step workflow is the foundation of the application.

If the mentor defines a new workflow, that supersedes this one, but the immutability principle remains — all 13 steps of the new workflow become immutable.

### 9.4 Feature Addition Process

1. Feature proposal
2. Anti-drift review (Section 5)
3. Workflow impact analysis
4. Domain model impact analysis
5. State machine impact analysis
6. Scoring system impact analysis
7. Architecture review
8. Approval per Section 9.2

---

## Section 10 — Future Change Process

### 10.1 Workflow Evolution

If the mentor workflow changes (steps added, removed, or reordered):

1. The workflow definition in Section 4 and WORKFLOW_SPEC.md must be updated atomically.
2. The domain model must be reviewed for impact on entities and aggregates.
3. The state machine must be updated to reflect new transition topology.
4. The scoring system must be reviewed for impact on scoring categories.
5. The component architecture must be reviewed.
6. The implementation plan must be updated.
7. The constitution version must be incremented.

All changes must be made in a single coordinated release. No partial adoption.

### 10.2 Technology Migration

Technology choices are implementation details and do not require constitutional changes. However, any technology migration must:

1. Preserve all domain model invariants.
2. Preserve all state machine rules.
3. Preserve all workflow enforcement mechanisms.
4. Preserve all scoring calculations.
5. Pass the anti-drift review (Section 5).

### 10.3 Constitutional Amendments

Amendments to this constitution follow the change authority rules in Section 9. Every amendment must:

1. Identify the section being amended.
2. State the reason for amendment.
3. Provide the exact new text.
4. Document what remains unchanged.
5. Be approved per Section 9.2.

---

## Appendix — Key Terms

| Term | Definition |
|------|------------|
| Session | A single pass through all 13 workflow steps for one instrument/timeframe analysis |
| Step | One of the 13 workflow stages (1-indexed, fixed order) |
| Completion | A step whose validations pass and whose outputs have been recorded |
| Invalidation | Automatic reset of later steps when an earlier step is edited |
| Workflow Compliance | Following all 13 steps in the correct sequence without skipping |
| Process Adherence | The quality and thoroughness with which each step is executed |
| Anti-Drift | The active prevention of feature expansion beyond workflow enforcement |

---

*Version 1.0 — Ratified by the architectural authority as the governing document for the Trading Process Application.*
