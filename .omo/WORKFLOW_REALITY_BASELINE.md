# Workflow Reality — Certified Baseline

## Certification Summary

| Property | Value |
|----------|-------|
| **Certification Date** | 2026-06-14 |
| **Certification Verdict** | **FULL GO** |
| **Migration Status** | COMPLETE |
| **Certified By** | Sisyphus |
| **Reference Baseline** | `workflow-reality-v1.0-certified` |

---

## Certified Scope

### 9 Workflow Stages

The following stages constitute the certified mentor workflow:

1. **Instrument Selection** — Instrument chosen and documented
2. **Monthly Analysis** — Market structure identified, long-term directional bias established
3. **Weekly Analysis** — Macro opposing move identified, weekly directional context established
4. **Daily Analysis** — Past floors identified, daily structure documented
5. **KPOI Identification** — H4/H8 key point of interest identified
6. **Waiting Phase** — Passive monitoring with observation journal
7. **Execution Phase** — Drop to M15/M30, opposing move, floors/ceilings, break → retest → rejection → entry sequence
8. **Trade Management** — Explicit scalp/hold decision with target level
9. **Exit Recording & Review** — Exit record with risk/reward, process-based session review

### Certified State Machine

The state machine at [`src/domain/reality-state-machine.ts`](file:///F:/SIT/src/domain/reality-state-machine.ts) defines:

- 5 session lifecycle transitions (`LEGAL_SESSION_TRANSITIONS`)
- 5 phase-to-phase transitions (`LEGAL_PHASE_TO_PHASE_TRANSITIONS`)
- 8 entry sequence transitions (`LEGAL_ENTRY_TRANSITIONS`)
- 4 waiting phase transitions (`LEGAL_WAITING_TRANSITIONS`)
- Phase-component ordering (`PHASE_COMPONENT_ORDER`)
- Event-to-transition mapping (`EVENT_SESSION_TRANSITIONS`)

All transitions verified: no orphan states, no unreachable states, no invalid transitions.

### Mentor-Aligned Workflow

The certified workflow maps directly to mentor transcripts. Each stage, transition, and validation rule is backed by documented mentor methodology. Workflow drift sources (H4H8Analysis, nearestLiquidity, nextKeyLevel, SKIPPED) have been removed.

### Workflow Reality Specifications

All certified specification documents are listed in the [Archive Reference Index](archive/README.md).

---

## Validation Coverage

### Semantic Validation Rules — 31/31 Implemented

| Group | Rules | Type | Phase |
|-------|-------|------|-------|
| V-TOPDOWN-1 | Monthly bias must be set | Workflow-critical | Phase 3 |
| V-TOPDOWN-2 | Weekly must confirm or diverge from monthly | Workflow-critical | Phase 3 |
| V-TOPDOWN-3 | Daily must not contradict weekly | Workflow-critical | Phase 3 |
| V-TOPDOWN-4 | Cascade alignment must be evaluated | Workflow-critical | Phase 3 |
| V-TOPDOWN-5 | KPOI must reference higher timeframe | Workflow-critical | Phase 3 |
| V-DAILY-1 | Past floor minimum in daily analysis | Workflow-critical | Phase 5A |
| V-WAIT-1 | Observation must have timestamp | Workflow-critical | Phase 3 |
| V-WAIT-2 | Observation note must be ≥10 chars | Workflow-critical | Phase 3 |
| V-WAIT-3 | Observation price must be valid | Workflow-critical | Phase 3 |
| V-WAIT-4 | WAITING→EXECUTION requires POI contact | Workflow-critical | Phase 3 |
| V-WAIT-5 | No bias analysis during WAITING | Workflow-critical | Phase 3 |
| V-WAIT-6 | No entry modification during WAITING | Workflow-critical | Phase 3 |
| V-ENTRY-1 | Entry sequence must start at AWAITING_BREAK | Workflow-critical | Phase 3 |
| V-ENTRY-2 | Break must be confirmed before retest | Workflow-critical | Phase 3 |
| V-ENTRY-3 | Retest must be confirmed before rejection | Workflow-critical | Phase 3 |
| V-ENTRY-4 | Rejection must be confirmed before entry | Workflow-critical | Phase 3 |
| V-ENTRY-5 | Entry must be at ENTRY_READY level | Workflow-critical | Phase 3 |
| V-ENTRY-6 | No skipping entry sequence steps | Workflow-critical | Phase 3 |
| V-ENTRY-7 | Sequence invalidation must reset to WAITING | Workflow-critical | Phase 3 |
| V-ENTRY-8 | Stop loss must be on correct side of entry | Workflow-critical | Phase 5A |
| V-OPP-1 | Opposing move must reference POI contact | Workflow-critical | Phase 3 |
| V-OPP-2 | Opposing move must occur after POI | Workflow-critical | Phase 3 |
| V-OPP-3 | Opposing move direction/range defined | Workflow-critical | Phase 3 |
| V-OPP-4 | Floors/ceilings require opposing move | Workflow-critical | Phase 3 |
| V-OPP-5 | Entry sequence requires opposing move | Workflow-critical | Phase 3 |
| V-PHASE-1 | Phase transition must follow legal path | Workflow-critical | Phase 3 |
| V-PHASE-2 | Phase completion requires all components | Workflow-critical | Phase 3 |
| V-MGMT-1 | Trade management plan completeness | Workflow-critical | Phase 5A |
| V-DROP-1 | Execution timeframe must be M15 or M30 | Quality enhancement | Phase 5B |
| V-EXIT-1 | Exit record completeness | Quality enhancement | Phase 5B |
| V-REVIEW-1 | Session review completeness | Quality enhancement | Phase 5B |

### Validation Architecture

- **Engine**: `validateTransition()`, `validateSession()`, `validateComponent()` at [`src/domain/reality-validation-engine.ts`](file:///F:/SIT/src/domain/reality-validation-engine.ts)
- **Registry**: 31 rules at [`src/domain/reality-validation-rules.ts`](file:///F:/SIT/src/domain/reality-validation-rules.ts)
- **Status Manager**: Component lifecycle derivation at [`src/domain/reality-component-status-manager.ts`](file:///F:/SIT/src/domain/reality-component-status-manager.ts)

---

## Testing Baseline

| Metric | Value |
|--------|-------|
| Test files | **97** |
| Total tests | **1,436** |
| Passing | **1,436** |
| Failing | **0** |
| Build | **PASS** |
| Regression status | **CLEAN** |

---

## Baseline Protection Statement

This document defines the certified Workflow Reality baseline as of 2026-06-14.

**Future workflow changes require:**

1. Transcript evidence supporting the proposed change
2. Specification impact analysis (WORKFLOW_REALITY_SPEC.md)
3. State machine impact analysis (`reality-state-machine.ts`)
4. Validation impact analysis (`reality-validation-rules.ts`)
5. Certification review and approval

No workflow change may be merged without evidence. The Change Control Policy at `.omo/CHANGE_CONTROL.md` governs all modifications to this baseline.

**The certified baseline is frozen.** Development that respects the mentor workflow may proceed under the Post-Certification Roadmap.

---

*Generated: 2026-06-14 | Migration: CLOSED | Platform: ACTIVE*
