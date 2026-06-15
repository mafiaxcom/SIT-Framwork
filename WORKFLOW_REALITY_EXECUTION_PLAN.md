# WORKFLOW REALITY — EXECUTION PLAN

> **Document**: WORKFLOW_REALITY_EXECUTION_PLAN.md
> **Purpose**: Branch strategy, PR sequence, and execution workflow for the Reality migration
> **Phase**: 0 — Pre-Migration Safety
> **Status**: ✅ COMPLETE

---

## 1. Branch Strategy

### 1.1 Branch Naming Convention

```
reality/{phase}-{descriptive-name}
```

Examples:
- `reality/1-reality-domain-types`
- `reality/1-reality-workflow-def`
- `reality/2-reality-session-lifecycle`
- `reality/2-reality-scoring`
- `reality/3-prototype-integration`

### 1.2 Branch Hierarchy

```
main (V1 production)
  └── reality/0-pre-migration       ←── Phase 0 (THIS BRANCH)
       │                                 Only docs + 7 flag lines
       ├── reality/1-domain-types    ←── Phase 1a
       ├── reality/1-workflow-def    ←── Phase 1b
       ├── reality/2-session         ←── Phase 2a
       ├── reality/2-scoring         ←── Phase 2b
       ├── reality/2-validation      ←── Phase 2c
       ├── reality/2-events          ←── Phase 2d
       ├── reality/3-prototype       ←── Phase 3
       ├── reality/4-parallel         ←── Phase 4
       └── reality/5-cutover          ←── Phase 5
              └── reality/6-cleanup    ←── Phase 6
```

**Key rule**: Every branch is based on `main`, not on another `reality/` branch. This ensures:
- Each PR can be individually reviewed
- Each PR can be individually reverted
- No cross-branch dependency chains
- V1 is never blocked by Reality work-in-progress

---

## 2. Phase Execution Sequence

### Phase 0 — Pre-Migration Safety (6 documents, 2 file edits) ✅ COMPLETE

| Step | File Change | Branch | PR Size |
|------|------------|--------|---------|
| WORKFLOW_V1_BASELINE.md | New doc | `reality/0-pre-migration` | Docs only |
| WORKFLOW_REALITY_DEPENDENCY_GRAPH.md | New doc | `reality/0-pre-migration` | Docs only |
| WORKFLOW_REALITY_FEATURE_FLAG_SPEC.md | New doc | `reality/0-pre-migration` | Docs only |
| WORKFLOW_REALITY_TEST_PLAN.md | New doc | `reality/0-pre-migration` | Docs only |
| WORKFLOW_REALITY_EXECUTION_PLAN.md | New doc | `reality/0-pre-migration` | Docs only |
| Add 7 flags to `featureFlags/flags.ts` | 2 lines | `reality/0-pre-migration` | < 10 lines |
| Phase 0 Certification Report | New doc | `reality/0-pre-migration` | Docs only |

**Merge**: Direct to `main` (docs only + 2 lines of code, all flags default false)

---

### Phase 1 — Side-by-Side Domain Types

#### 1a: Reality Domain Types (`reality/1-domain-types`)

**Files to create:**
| New File | Contents |
|----------|----------|
| `src/domain/reality-types.ts` | PhaseStatus enum, PhaseId type, PhaseDefinition interface, RealitySession type, RealityScoring types |
| `src/domain/reality-fixtures.ts` | Test fixtures for Reality types |

**Files to modify:**
| File | Change |
|------|--------|
| `src/domain/index.ts` | Export Reality types |
| `src/featureFlags/flags.ts` | Already done in Phase 0 |

**No V1 files touched. No existing behavior changed.**

**Test files to create:**
- `src/domain/__tests__/reality-types.test.ts`

**PR checklist:**
- [ ] All 1073 existing V1 tests pass
- [ ] New Reality type tests pass
- [ ] LSP clean on all new files
- [ ] No V1 files modified

---

#### 1b: Reality Workflow Definition (`reality/1-workflow-def`)

**Files to create:**
| New File | Contents |
|----------|----------|
| `src/domain/reality-workflow.ts` | Phase definitions, component registry, phase navigation functions |
| `src/domain/reality-constants.ts` | Phase constants (5 phases, 14 components) |

**Files to modify:**
| File | Change |
|------|--------|
| `src/domain/index.ts` | Export Reality workflow |

**Test files to create:**
- `src/domain/__tests__/reality-workflow.test.ts`

**PR checklist:**
- [ ] All 1073 existing V1 tests pass
- [ ] Reality workflow definition verified against WORKFLOW_REALITY_SPEC.md
- [ ] Phase dependency graph validated (no circular dependencies)

---

### Phase 2 — Core Domain Logic (4 parallel branches)

#### 2a: Reality Session Lifecycle (`reality/2-session`)

**New file:** `src/domain/reality-session.ts`
- `createRealitySession()` — creates 5-phase session
- `startPhase()` — phase-level start
- `completePhase()` — phase gate completion
- `startRealityStep()` — component-level start within phase
- `completeRealityStep()` — component-level completion within phase

**Test file:** `src/domain/__tests__/reality-session.test.ts`

---

#### 2b: Reality Scoring (`reality/2-scoring`)

**New file:** `src/domain/reality-scoring.ts`
- Phase-weighted scoring model
- Component-level quality scoring
- 5 weight categories instead of 3

**Test file:** `src/domain/__tests__/reality-scoring.test.ts`

---

#### 2c: Reality Validation (`reality/2-validation`)

**New dir:** `src/domain/reality-validators/`
- Phase-specific validators
- Top-down analysis cascade validator
- Entry sequence validator (break → retest → rejection → entry as single unit)
- Cross-phase consistency validator
- Waiting/monitoring phase validator
- Trade management validator

**Test file:** `src/domain/__tests__/reality-validation.test.ts`

---

#### 2d: Reality Events (`reality/2-events`)

**New file:** `src/domain/reality-events.ts`
- Phase-level event types (PHASE_STARTED, PHASE_COMPLETED)
- Component event types
- Top-down analysis event

**Test file:** `src/domain/__tests__/reality-events.test.ts`

---

### Phase 3 — Integration Prototype

#### 3a: Reality Application Layer (`reality/3-application`)

**New files:**
- `src/application/dtos/reality-session-dto.ts`
- `src/application/dtos/reality-score-dto.ts`
- `src/application/commands/reality-commands.ts`
- `src/application/commands/reality-mappers.ts`

---

#### 3b: Reality State Management (`reality/3-state`)

**New files:**
- `src/state/reality-types.ts`
- `src/state/reality-reducers.ts`
- `src/state/reality-selectors.ts`

---

#### 3c: Reality Persistence (`reality/3-persistence`)

**New files:**
- `src/persistence/migrations/v3-reality-migration.ts` (schema v2 → v3)

**Modified files:**
- `src/persistence/types.ts`: `CURRENT_SCHEMA_VERSION = 3`

---

#### 3d: Reality Integration Tests (`reality/3-tests`)

**New test files:**
- `src/__tests__/application/integration/full-workflow-reality-bullish.test.ts`
- `src/__tests__/application/integration/full-workflow-reality-bearish.test.ts`
- `src/__tests__/persistence/migration-registry-v3.test.ts`

---

### Phase 4 — Parallel Run (Feature-Flag Integration)

**Branch:** `reality/4-parallel`

**Files to modify (add dispatch points):**
| File | Change |
|------|--------|
| `src/domain/session.ts` | Add `if (flags.enableWorkflowReality)` dispatch |
| `src/domain/scoring.ts` | Add Reality scoring dispatch |
| `src/domain/validation.ts` | Add Reality validation dispatch |
| `src/domain/events.ts` | Add Reality event dispatch |
| `src/state/manager.ts` | Add Reality state dispatch |
| `src/application/commands/mappers.ts` | Add Reality DTO dispatch |

**Pattern for every dispatch:**
```typescript
export function createSession(deps, flags) {
  if (flags.enableWorkflowReality) {
    return createRealitySession(deps);
  }
  return createV1Session(deps); // Exactly as before
}
```

**New test file:**
- `src/__tests__/application/integration/workflow-coexistence.test.ts`

**PR checklist:**
- [ ] V1 path unchanged (behavior: identical)
- [ ] V1 path hit when flags default (CI: all V1 tests pass)
- [ ] Reality path hit when flag on (CI: all Reality tests pass)
- [ ] No V1-only regressions

---

### Phase 5 — Cut-Over

**Branch:** `reality/5-cutover`

**Default flag change:**
- `enableWorkflowV1UI: false` (new sessions use Reality)
- `enableWorkflowReality: true`

**Modified files:**
- `src/featureFlags/flags.ts`: Update defaults

**Rollback plan:** Revert the defaults → V1 works again instantly.

---

### Phase 6 — Cleanup

**Branch:** `reality/6-cleanup`

**Files to remove:**
- `src/domain/types.ts` (V1 types — ONLY if fully superseded)
- `src/domain/workflow.ts` (V1 workflow def)
- `src/domain/session.ts` (V1 session lifecycle)
- `src/domain/scoring.ts` (V1 scoring)
- `src/domain/validation.ts` (V1 validators)
- `src/domain/events.ts` (V1 events)
- V1 DTOs, V1 commands, V1 state types/reducers
- All V1 test files
- `/workflow_v1` feature flags

**Note**: Schema v2 reader must be kept for backward compatibility with existing persisted sessions.

---

## 3. PR Standards

### 3.1 Every PR must include

1. **Description** referencing the relevant spec document
2. **No V1 regression** — all V1 tests pass with default flags
3. **No LSP errors** — `lsp_diagnostics` clean across all changed files
4. **New Reality tests** — covering the new behavior
5. **TypeScript strict** — no `as any`, no `@ts-ignore`
6. **CHANGELOG entry** (if applicable)

### 3.2 PR Size Limits

| Phase | Max Files | Max Lines Changed | Rationale |
|-------|-----------|-------------------|-----------|
| Phase 0 | — | 10 | Docs + flag defs |
| Phase 1 | 5 | 500 | New types only |
| Phase 2 | 3 per branch | 400 per branch | Core domain, isolated |
| Phase 3 | 10 | 1500 | Integration |
| Phase 4 | 8 | 300 | Dispatch points only |
| Phase 5 | 1 | 2 | Default change |
| Phase 6 | 50+ | 5000 | Cleanup (one-time) |

### 3.3 Review Requirements

| Phase | Required Reviewers | Review Focus |
|-------|-------------------|--------------|
| Phase 0 | 1 | Completeness |
| Phase 1 | 2 | Type safety, spec alignment |
| Phase 2 | 2 | Domain correctness, edge cases |
| Phase 3 | 2 | Integration correctness |
| Phase 4 | 2 | V1 non-regression, dispatch safety |
| Phase 5 | 1 | Default change review |
| Phase 6 | 1 | Deletion completeness |

---

## 4. CI Matrix

```yaml
# .github/workflows/reality-migration.yml
jobs:
  v1-regression:
    runs-on: ubuntu-latest
    steps:
      - run: npm ci
      - run: npm test  # Default flags = V1 only
  
  reality-validation:
    runs-on: ubuntu-latest
    env:
      VITE_ENABLE_WORKFLOW_REALITY: "true"
    steps:
      - run: npm ci
      - run: npm test  # Reality tests + V1 tests (V1 should still pass)
  
  type-check:
    runs-on: ubuntu-latest
    steps:
      - run: npm ci
      - run: npx tsc --noEmit --strict
  
  lint:
    runs-on: ubuntu-latest
    steps:
      - run: npm ci
      - run: npm run lint
```

---

## 5. Timeline Estimate

| Phase | Branches | Estimated PRs | Developer-Days | Risk |
|-------|----------|---------------|----------------|------|
| **0** (Pre-Migration) | 1 | 1 | 1-2 | ✅ None |
| **1** (Domain Types) | 2 | 2 | 2-3 | 🟢 Low |
| **2** (Core Logic) | 4 (parallel) | 4 | 4-6 | 🟡 Medium |
| **3** (Integration) | 4 (parallel) | 4 | 3-5 | 🟡 Medium |
| **4** (Parallel Run) | 1 | 1 | 2-3 | 🔴 High |
| **5** (Cut-Over) | 1 | 1 | 0.5 | 🟡 Medium |
| **6** (Cleanup) | 1 | 1 | 1-2 | 🟢 Low |

**Total**: 14 PRs, ~14-22 developer-days, 6-8 calendar weeks with 1-2 developers.

---

## 6. Rollback Procedures

| Scenario | Action | RTO |
|----------|--------|-----|
| Reality flag breaks V1 | Revert dispatch PR | < 1 hour |
| Schema v3 migration corrupts data | Restore from v2 backup; run v2 reader | < 2 hours |
| Reality prototype has logic bug | Revert individual reality branch | < 1 day |
| Full Reality rollout fails | Set defaults: `enableWorkflowReality: false` | < 1 hour |
| Emergency | Git revert the PR, deploy previous main | < 30 min |
