# Workflow Reality — Archive Reference Index

## Purpose

Catalog all migration certification documents and audit artifacts for the Workflow Reality migration program.

## Index

### Certification Documents

| Reference | File | Description |
|-----------|------|-------------|
| **certification-phase-0** | [`PHASE_0_CERTIFICATION.md`](../../PHASE_0_CERTIFICATION.md) | Pre-migration safety certification — feature flag strategy, dependency graph, execution plan, baseline catalogue. Verdict: CONDITIONAL GO. |
| **certification-phase-1** | [`PHASE_1_CERTIFICATION.md`](../../PHASE_1_CERTIFICATION.md) | Reality domain type system — 25 enums, 30+ interfaces, branded IDs, type system integrity tests. |
| **certification-phase-2** | [`PHASE_2_CERTIFICATION.md`](../../PHASE_2_CERTIFICATION.md) | Reality workflow state machine — transition tables, guard functions, pure transition functions, 166 new tests. |
| **certification-phase-3** | [`PHASE_3_CERTIFICATION.md`](../../PHASE_3_CERTIFICATION.md) | Validation engine — 25 rule validators, validation orchestration, component status management. |
| **certification-phase-4** | [`PHASE_4_CERTIFICATION.md`](../../PHASE_4_CERTIFICATION.md) | Reality UI integration — 12 new files (3,413 lines), 6 phase views, 51 new UI tests. |
| **certification-phase-4-audit** | (embedded in Phase 4 certification) | Remediation certification audit — C1/C2/C3/C4 findings with resolution verification. |
| **phase-5a-report** | [`PHASE_5A_CERTIFICATION.md`](../../PHASE_5A_CERTIFICATION.md) | Validation integrity completion — 3 workflow-critical validators (V-DAILY-1, V-ENTRY-8, V-MGMT-1), 17 tests. |
| **phase-5b-report** | (delivered 2026-06-14) | Validation completeness — 3 quality-enhancement validators (V-DROP-1, V-EXIT-1, V-REVIEW-1), 21 tests. |

### Audit Documents

| Reference | File | Description |
|-----------|------|-------------|
| **final-readiness-audit** | (delivered 2026-06-14) | Phase 5 Final Readiness Audit — full evaluation across all 7 sections. Verdict: FULL GO. |

### Program Closure Documents

| Reference | File | Description |
|-----------|------|-------------|
| **certified-baseline** | [`WORKFLOW_REALITY_BASELINE.md`](../WORKFLOW_REALITY_BASELINE.md) | Certified baseline definition — scope, validation coverage, testing baseline, protection statement. |
| **change-control-policy** | [`CHANGE_CONTROL.md`](../CHANGE_CONTROL.md) | Three-class change control policy — workflow changes (Class A), platform enhancements (Class B), maintenance (Class C). |
| **migration-closure** | [`MIGRATION_CLOSURE.md`](../MIGRATION_CLOSURE.md) | Program closure document — phase completion, audit resolution, final metrics. |
| **post-certification-roadmap** | [`POST_CERTIFICATION_ROADMAP.md`](../POST_CERTIFICATION_ROADMAP.md) | Future development tracks — baseline preservation, analytics, hardening, UX, advanced insights. |

### Supporting Documents (External to .omo)

| Reference | Location |
|-----------|----------|
| WORKFLOW_REALITY_SPEC.md | `WORKFLOW_REALITY_SPEC.md` (root) |
| WORKFLOW_REALITY_STATEMACHINE.md | `WORKFLOW_REALITY_STATEMACHINE.md` (root) |
| WORKFLOW_REALITY_DOMAIN.md | `WORKFLOW_REALITY_DOMAIN.md` (root) |
| WORKFLOW_REALITY_READINESS_AUDIT.md | `WORKFLOW_REALITY_READINESS_AUDIT.md` (root) |

---

## Document Conventions

- Certification documents are stored in the project root with the prefix `PHASE_N_CERTIFICATION.md`.
- Program closure documents are stored in `.omo/`.
- All path references are relative to the repository root.

---

*Index generated: 2026-06-14 | Program: CLOSED*
