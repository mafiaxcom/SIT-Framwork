# Release Checklist

> Governance procedure for Workflow Reality releases.
> Follow this checklist before every release to ensure certification discipline.

---

## 1. Baseline Integrity

- [ ] Baseline snapshot exists at `.omo/baseline/workflow-reality-v1.0-certified.json`
- [ ] Baseline validator count matches `RULE_REGISTRY.size`
- [ ] Baseline transition count matches state machine tables
- [ ] Baseline phase count matches `PHASE_COMPONENT_ORDER.size`

## 2. Validation Registry

- [ ] `RULE_REGISTRY` snapshot test passes (size check)
- [ ] All required V-\* rule group IDs are present
- [ ] No rules were added or removed without change control

## 3. State Machine

- [ ] State machine snapshot test passes
- [ ] Phase count unchanged
- [ ] Transition count unchanged
- [ ] No orphan states

## 4. Certification Documents

- [ ] All PHASE_\*_CERTIFICATION.md documents intact
- [ ] `.omo/WORKFLOW_REALITY_BASELINE.md` intact
- [ ] `.omo/CHANGE_CONTROL.md` intact
- [ ] `.omo/MIGRATION_CLOSURE.md` intact

## 5. Workflow Integrity

- [ ] `verifyWorkflowIntegrity()` returns `healthy: true`
- [ ] All violations (if any) are documented and resolved

## 6. Session Reliability

- [ ] `serializeSession()` / `deserializeSession()` round-trip tests pass
- [ ] Session recovery tests pass (partial, interrupted, archived)
- [ ] `sessionPersistenceHealth()` reports no corruption

## 7. Analytics

- [ ] WorkflowMetrics layer initialized
- [ ] ValidatorMetrics layer initialized
- [ ] Analytics dashboards render without errors

## 8. Test Suite

- [ ] Full regression suite passes (`npm test`)
- [ ] New tests for this release are included and passing
- [ ] No tests deleted or disabled

## 9. Governance

- [ ] Release metadata created at `release-metadata.json`
- [ ] Change classification documented
- [ ] This checklist completed and signed off

---

## Sign-Off

| Role | Name | Date | Signature |
|------|------|------|-----------|
| Engineering | | | |
| QA | | | |
| Product | | | |

---

## Release Record

| Field | Value |
|-------|-------|
| Release Version | |
| Release Date | |
| Change Class | |
| Baseline Version | |
| Validator Count | |
| Test Count | |
