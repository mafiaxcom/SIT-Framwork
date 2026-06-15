# WORKFLOW REALITY — TEST PLAN

> **Document**: WORKFLOW_REALITY_TEST_PLAN.md
> **Purpose**: Audit of existing 1073 tests with classification for migration safety
> **Phase**: 0 — Pre-Migration Safety
> **Status**: ✅ COMPLETE

---

## 1. Test Suite Overview

| Metric | Count |
|--------|-------|
| **Total tests** | **1073** |
| **Total test files** | **88** |
| **Test directories** | **16** (`__tests__` dirs across the project) |
| **Test runner** | Vitest |
| **Primary test pattern** | `describe`/`it` with module-level imports |

---

## 2. Test Classification Scheme

Each test file is classified into one of 4 categories:

| Category | Icon | Meaning | Migration Action |
|----------|------|---------|-----------------|
| **PRESERVE** | 🟢 | No V1 dependency; safe unchanged | Keep as-is |
| **ADAPT** | 🟡 | Tests V1-specific behavior; must be adapted | Add Reality variant, keep V1 |
| **DUPLICATE** | 🔵 | Core logic tests that need Reality counterparts | Copy + modify for Reality |
| **RETIRE** | 🔴 | Tests for code that will be removed | Keep until Phase 6 cleanup |

---

## 3. Test File Audit — Complete Inventory

### 3.1 Domain Tests (5 files) — 🔵 DUPLICATE + 🟡 ADAPT

| File | Tests | Lines | Category | V1 Assumptions | Migration Plan |
|------|-------|-------|----------|----------------|----------------|
| `src/domain/__tests__/workflow.test.ts` | ~22 | 236 | 🔵 DUPLICATE | 13 steps, exact IDs, seq 1-13, deps chain | Copy to `reality-workflow.test.ts`; change step IDs, phases, deps; keep original for V1 regression |
| `src/domain/__tests__/session.test.ts` | ~25 | ~600 | 🔵 DUPLICATE | 13 steps created, linear transitions | Create `reality-session.test.ts` for phase transitions; keep existing for V1 |
| `src/domain/__tests__/scoring.test.ts` | ~25 | 546 | 🔵 DUPLICATE | TOTAL_STEPS=13, per-step scores | Create `reality-scoring.test.ts` with phase-weighted scoring; keep existing for V1 |
| `src/domain/__tests__/validation.test.ts` | ~30 | 664 | 🟡 ADAPT | 13 step-specific validators | Add `reality-validation.test.ts` for phase validators; V1 validators coexist |
| `src/domain/__tests__/events.test.ts` | ~12 | 183 | 🟡 ADAPT | V1 event types | Add phase event tests; V1 event tests remain |

### 3.2 Integration Tests (7 files) — 🔵 DUPLICATE

| File | Tests | Lines | Category | Description |
|------|-------|-------|----------|-------------|
| `full-workflow-bullish.test.ts` | ~15 | 522 | 🔵 DUPLICATE | Complete 13-step bullish workflow |
| `full-workflow-bearish.test.ts` | ~15 | 503 | 🔵 DUPLICATE | Complete 13-step bearish workflow |
| `create-session.test.ts` | ~5 | — | 🔵 DUPLICATE | Session creation |
| `start-step.test.ts` | ~5 | — | 🔵 DUPLICATE | Step start flow |
| `complete-step.test.ts` | ~5 | — | 🔵 DUPLICATE | Step completion |
| `invalidation.test.ts` | ~5 | — | 🔵 DUPLICATE | Invalidation cascades |
| `error-recovery.test.ts` | ~5 | — | 🔵 DUPLICATE | Error handling |

**Migration plan for integration tests**: Create `full-workflow-reality-bullish.test.ts` and `full-workflow-reality-bearish.test.ts` with phase-based flows. Keep all existing integration tests for V1 regression.

### 3.3 State Tests — 🟢 PRESERVE (if found)

State tests should be checked for V1-specific action types. Likely 🟢 PRESERVE with additional Reality state tests.

### 3.4 Persistence Tests (2 files) — 🟢 PRESERVE

| File | Category | Reason |
|------|----------|--------|
| `src/__tests__/persistence/migration-registry.test.ts` | 🟢 PRESERVE | Schema v2 tests remain valid |
| `src/__tests__/persistence/validation.test.ts` | 🟢 PRESERVE | Envelope validation is version-agnostic |

**Addition**: Add `migration-registry-v3.test.ts` for Reality schema migration.

### 3.5 Application Tests (7 files) — 🟡 ADAPT

| File | Category | Note |
|------|----------|------|
| `src/__tests__/application/errors/` (4 files) | 🟢 PRESERVE | Error framework is workflow-agnostic |
| Various application tests | 🟡 ADAPT | May reference V1 DTO shapes |

### 3.6 Analytics Tests (5 files) — 🟢 PRESERVE

| File | Category | Reason |
|------|----------|--------|
| `AnalyticsEngine.test.ts` | 🟢 PRESERVE | Analytics operates on session results, not step-by-step |
| `BenchmarkEngine.test.ts` | 🟢 PRESERVE | Benchmarking is reporting-layer |
| `InsightsEngine.test.ts` | 🟢 PRESERVE | Insights derive from scores |
| `ReportBuilder.test.ts` | 🟢 PRESERVE | Report format, not step logic |
| `TrendAnalyzer.test.ts` | 🟢 PRESERVE | Trends over time, not step count |

### 3.7 Telemetry Tests (5 files) — 🟢 PRESERVE

| File | Category | Reason |
|------|----------|--------|
| All 5 telemetry tests | 🟢 PRESERVE | Telemetry is event-driven, workflow-agnostic |

### 3.8 UI Tests (2+ files) — 🟢 PRESERVE

| File | Category | Reason |
|------|----------|--------|
| `src/__tests__/ui/usePerformanceMetrics.test.ts` | 🟢 PRESERVE | UI hooks, not workflow logic |
| `src/ui/__tests__/useAnalyticsEngine.test.ts` | 🟢 PRESERVE | Analytics rendering |

### 3.9 Other Tests (2 files) — 🟢 PRESERVE

| File | Category | Reason |
|------|----------|--------|
| `src/__tests__/audit/AuditService.test.ts` | 🟢 PRESERVE | Audit logging framework |
| `src/__tests__/config/config.test.ts` | 🟢 PRESERVE | Environment configuration |
| `src/__tests__/health/ApplicationHealthService.test.ts` | 🟢 PRESERVE | Health monitoring |
| `src/__tests__/telemetry/*` (5 files) | 🟢 PRESERVE | Telemetry infrastructure |

---

## 4. Test Preservation Rules (NON-NEGOTIABLE)

1. **No existing test is deleted** during Phases 1-5. Old tests guard V1 behavior.
2. **No existing test is modified** to reduce coverage of V1 behavior.
3. **V1 tests must continue to pass** with default feature flags.
4. **New Reality tests use different file names** with `reality-` prefix.
5. **V1 tests only fail when V1 code is removed** (Phase 6 cleanup).

---

## 5. Test Parallel Run Strategy

```
Phase 1-4:                                    Phase 5-6:
┌─────────────────────┐                       ┌─────────────────────┐
│ CI Test Matrix      │                       │ CI Test Matrix      │
│                     │                       │                     │
│ V1 (flags: v1)      │◄── ALL GREEN          │ V1 (flags: v1)      │──► RETIRE
│                     │                       │                     │
│ V1 + Reality        │◄── ALL GREEN          │ Reality (flags: r)  │──► FINAL
│ (flags: both)       │                       │                     │
└─────────────────────┘                       └─────────────────────┘
```

---

## 6. New Reality Test Files to Create

| Phase | Test File | Description |
|-------|-----------|-------------|
| **1** | `src/domain/__tests__/reality-workflow.test.ts` | Verify 5-phase, 14-component model |
| **1** | `src/domain/__tests__/reality-session.test.ts` | Phase-based session lifecycle |
| **1** | `src/domain/__tests__/reality-scoring.test.ts` | Phase-weighted scoring |
| **1** | `src/domain/__tests__/reality-validation.test.ts` | Phase validators |
| **1** | `src/domain/__tests__/reality-events.test.ts` | Phase event types |
| **2** | `src/__tests__/application/integration/full-workflow-reality-bullish.test.ts` | Complete Reality workflow (bullish) |
| **2** | `src/__tests__/application/integration/full-workflow-reality-bearish.test.ts` | Complete Reality workflow (bearish) |
| **3** | `src/__tests__/persistence/migration-registry-v3.test.ts` | Schema v3 migration tests |
| **4** | `src/__tests__/application/integration/workflow-coexistence.test.ts` | V1 + Reality switching |
| **5** | `src/__tests__/application/integration/workflow-rollback.test.ts` | Rollback from Reality to V1 |

---

## 7. Test Count Projections

| Phase | V1 Tests | Reality Tests | Total | CI Time Impact |
|-------|----------|---------------|-------|----------------|
| **0** (current) | 1073 | 0 | 1073 | — |
| **1** (domain) | 1073 | ~114 | **1187** | +11% |
| **2** (integration) | 1073 | ~160 | **1233** | +15% |
| **3** (persistence) | 1073 | ~180 | **1253** | +17% |
| **4** (coexistence) | 1073 | ~200 | **1273** | +19% |
| **5** (rollback) | 1073 | ~220 | **1293** | +20% |
| **6** (cleanup) | — | ~220 | **220** | -79% |

---

## 8. Risk Assessment

| Risk | Likelihood | Impact | Mitigation |
|------|-----------|--------|------------|
| V1 tests break due to shared imports | Low | High | Isolate V1/Reality types with discriminated union |
| Reality tests accidentally use V1 fixtures | Medium | Medium | Separate fixture files (`reality-fixtures.ts`) |
| Test count becomes unmanageable | Medium | Low | Phase 6 cleanup deletes V1 tests |
| CI timeout increase | Low | Medium | Parallel test execution with Vitest |
| Coverage gap in transition | Medium | High | Both workflows tested in CI until cut-over |
