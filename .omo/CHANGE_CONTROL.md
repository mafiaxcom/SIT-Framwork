# Change Control Policy — Workflow Reality Platform

## Purpose

Govern modifications to the certified Workflow Reality baseline while enabling platform evolution.

## Scope

This policy applies to all changes that interact with, depend on, or modify the Workflow Reality domain model, state machine, validation system, or mentor workflow interpretation.

## Change Classes

### Class A — Workflow Changes 🚫

**Definition:** Changes that alter the certified mentor workflow, state machine, validation behavior, or domain interpretation.

**Examples:**
- Workflow stage additions, removals, or reordering
- State machine transition changes (`LEGAL_SESSION_TRANSITIONS`, `LEGAL_PHASE_TO_PHASE_TRANSITIONS`, `LEGAL_ENTRY_TRANSITIONS`, `LEGAL_WAITING_TRANSITIONS`)
- Validator behavior changes (severity, logic, rule addition/removal)
- Domain workflow interpretation changes
- Mentor workflow reinterpretation
- Certified specification modifications

**Requirements:**

| Gate | Description |
|------|-------------|
| **Transcript Evidence** | Mentor transcript or documented methodology backing the proposed change |
| **Specification Update** | WORKFLOW_REALITY_SPEC.md must be updated to reflect the change |
| **State Machine Impact** | All affected transition tables must be re-verified |
| **Validation Impact** | All affected validation rules must be re-verified |
| **Certification Review** | Full audit against certified baseline required |
| **Approval** | Documented approval before implementation begins |

**No Class A change may be merged without evidence.**

---

### Class B — Platform Enhancements ✅

**Definition:** Additions that observe the workflow without modifying it.

**Examples:**
- Analytics dashboards and reporting
- Session insights and metrics
- UX improvements and UI refinements
- Progress indicators and workflow visualization
- Export/import functionality
- Search and navigation features

**Requirements:**

| Gate | Description |
|------|-------------|
| **Standard Review** | Code review per normal development process |
| **Regression Suite** | Full test suite must pass (minimum 1,436 tests) |
| **Certification** | Not required |

**Constraint:** Platform enhancements must not alter workflow behavior, state machine transitions, or validator logic.

---

### Class C — Maintenance 🔧

**Definition:** Technical improvements that preserve behavior.

**Examples:**
- Code refactoring (preserving behavior)
- Dependency updates
- Test improvements and coverage expansion
- Build and tooling improvements
- Documentation updates
- Bug fixes (workflow behavior-preserving)

**Requirements:**

| Gate | Description |
|------|-------------|
| **Regression Suite** | Full test suite must pass |
| **Certification** | Not required |

**Constraint:** Maintenance must not alter the certified workflow behavior or domain interpretation.

---

## Governance Process

### For All Changes

1. Classify the change (A, B, or C)
2. Fulfill the requirements for the change class
3. Pass regression suite
4. Merge via normal development process

### For Class A Changes (Additional)

5. Attach transcript evidence to the change proposal
6. Update all affected specification documents
7. Submit for certification review
8. Obtain documented approval before implementation

---

## Verification

All changes must pass:

| Check | Class A | Class B | Class C |
|-------|---------|---------|---------|
| Regression suite (1,436+ tests) | ✅ | ✅ | ✅ |
| Transcript evidence | ✅ | — | — |
| Spec impact analysis | ✅ | — | — |
| State machine impact | ✅ | — | — |
| Validation impact | ✅ | — | — |
| Certification review | ✅ | — | — |

---

## Exceptions

Emergency bug fixes that restore certified behavior (not modify it) may bypass Class A requirements but must be documented within 5 business days. Any fix that changes workflow behavior requires full Class A process.

---

*Effective: 2026-06-14 | Baseline: workflow-reality-v1.0-certified*
