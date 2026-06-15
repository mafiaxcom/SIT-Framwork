# WORKFLOW REALITY — FEATURE FLAG SPECIFICATION

> **Document**: WORKFLOW_REALITY_FEATURE_FLAG_SPEC.md
> **Purpose**: Design the feature flag architecture for safely running V1 + Reality Workflows in parallel
> **Phase**: 0 — Pre-Migration Safety
> **Status**: ✅ COMPLETE

---

## 1. Design Principles

1. **Dual-workflow co-existence**: Both V1 and Reality Workflows must be selectable at compile-time and runtime
2. **Zero risk to V1 users**: Default configuration runs V1; Reality is opt-in
3. **Incremental rollout**: Individual Reality components can be enabled/disabled independently
4. **Test isolation**: Tests can override flags per-suite
5. **Production-safe**: Flag toggles don't affect persisted data or ongoing sessions
6. **Coordination-free**: No backend dependency; flags are local-context-injected

---

## 2. Existing Flag Framework (Baseline)

Current flag system in `src/featureFlags/`:

```typescript
// flags.ts
export interface FeatureFlags {
  enableAdvancedAnalytics: boolean;    // Default: true
  enableExperimentalUI: boolean;       // Default: false
  enableDiagnosticsPanel: boolean;     // Default: false
  enableAuditLogging: boolean;         // Default: true
  enableGlobalSearch: boolean;         // Default: true
  enableCommandPalette: boolean;       // Default: true
  enableKeyboardShortcuts: boolean;    // Default: true
  enableNavigationHistory: boolean;    // Default: true
  enableRecentActivity: boolean;       // Default: true
  enableFavorites: boolean;            // Default: true
  enableSavedSearches: boolean;        // Default: true
  enableAdvancedFiltering: boolean;    // Default: true
}
```

**Pattern**: Interface + DEFAULT_FLAGS + Context Provider + `useFeatureFlag()` hook.

---

## 3. Proposed Workflow Flags

### 3.1 New Flag Definitions

Add to `src/featureFlags/flags.ts`:

```typescript
export interface FeatureFlags {
  // ... existing flags unchanged ...

  // ── Workflow Reality Migration Flags ──
  
  /** Master switch: enable Reality Workflow engine (Phase 1+) */
  enableWorkflowReality: boolean;
  
  /** Show V1 workflow UI (default true; set false to switch to Reality) */
  enableWorkflowV1UI: boolean;
  
  /** Enable Reality-specific analysis components (entry sequence, phase nav) */
  enableRealityEntrySequence: boolean;
  enableRealityPhaseNavigation: boolean;
  enableRealityWaitingPhase: boolean;
  enableRealityPhaseScoring: boolean;
  
  /** Enable data migration from V1 schema v2 to Reality schema v3 */
  enableSchemaV3Migration: boolean;
}
```

### 3.2 Default Values

```typescript
export const DEFAULT_FLAGS: FeatureFlags = {
  // ... existing flags unchanged ...
  
  // ── Workflow Reality Migration Flags ──
  enableWorkflowReality: false,           // SAFE: off by default
  enableWorkflowV1UI: true,               // SAFE: on by default
  enableRealityEntrySequence: false,       // SAFE: off by default
  enableRealityPhaseNavigation: false,     // SAFE: off by default
  enableRealityWaitingPhase: false,        // SAFE: off by default
  enableRealityPhaseScoring: false,        // SAFE: off by default
  enableSchemaV3Migration: false,          // SAFE: off by default
};
```

### 3.3 Flag Lifecycle

| Phase | Flag Changes | Rationale |
|-------|-------------|-----------|
| **Phase 0** (Pre-Migration) | Add all flags, all default `false` | Infrastructure only |
| **Phase 1** (Side-by-Side) | `enableWorkflowReality: false` still; `enableWorkflowV1UI: true` | V1 still primary |
| **Phase 2** (Prototype) | `enableRealityEntrySequence: true` for dev; all others `false` | Iterative testing |
| **Phase 3** (Integration) | `enableSchemaV3Migration: true` in pre-prod | Data migration testing |
| **Phase 4** (Parallel Run) | All Reality flags on for opt-in beta users; V1 still default | Shadow mode |
| **Phase 5** (Cut-over) | `enableWorkflowReality: true`; `enableWorkflowV1UI: false` | Reality becomes default |
| **Phase 6** (Cleanup) | Remove V1 flags, remove V1 code | Final |

---

## 4. Flag Dispatch Architecture

### 4.1 Runtime Dispatch Pattern

Every V1 ↔ Reality dispatch point uses this pattern:

```typescript
// Pattern: V1 dispatch (current)
export function startStep(session, stepId) {
  // ... V1 logic
}

// Pattern: Reality dispatch (new)
export function startStep(session, stepId, flags: FeatureFlags) {
  if (flags.enableWorkflowReality) {
    return startRealityStep(session, stepId);
  }
  // V1 fallback (default)
  return startV1Step(session, stepId);
}
```

### 4.2 Dispatch Points (10 locations)

| Location | File Pattern | Dispatching To |
|----------|-------------|---------------|
| Session creation | `session.ts → createSession()` | V1: 13 steps; Reality: 5-phase |
| Step start | `session.ts → startStep()` | V1: linear; Reality: phase-based |
| Step completion | `session.ts → completeStep()` | V1: unlock next; Reality: phase gate |
| Invalidation | `session.ts → invalidateSteps()` | V1: linear cascade; Reality: phase-scoped |
| Scoring | `scoring.ts → calculateScore()` | V1: 13-step; Reality: phase-weighted |
| Validation dispatch | `validation.ts → validateStepInputs()` | V1: 13 validators; Reality: phase validators |
| State reducer | `state/reducers.ts` | V1: step actions; Reality: phase actions |
| DTO mapping | `mappers.ts → toSessionDTO()` | V1: 13-step; Reality: phase DTOs |
| Persistence read | `persistence/` | V1: schema v2; Reality: schema v3 |
| UI routing | `ui/components/sessions/` | V1: step components; Reality: phase components |

### 4.3 Type-Level Isolation

Leverage TypeScript discriminated unions for compile-time safety:

```typescript
// V1 types stay in domain/types.ts
// Reality types go in domain/reality-types.ts

// Dispatch type (used by state/manager.ts)
type WorkflowEngine = 
  | { kind: 'v1' }
  | { kind: 'reality'; flags: RealityFlags };

// Session is now a union
type AnalysisSession = V1Session | RealitySession;
```

---

## 5. Testing Strategy with Flags

### 5.1 Test Flag Overrides

Each test suite that validates Reality behavior must set flags:

```typescript
// reality-scoring.test.ts
const realityFlags: FeatureFlags = {
  ...DEFAULT_FLAGS,
  enableWorkflowReality: true,
  enableRealityPhaseScoring: true,
};

describe('Reality Scoring', () => {
  it('calculates phase-weighted scores', () => {
    const score = calculateScore(session, realityFlags);
    // ...
  });
});
```

### 5.2 Test Matrix

| Test Suite | Flags | Coverage |
|------------|-------|----------|
| V1 tests (existing) | Default (all false) | V1 unchanged |
| Reality domain tests | `enableWorkflowReality: true` | New phase behavior |
| Reality integration tests | All Reality flags on | End-to-end Reality flow |
| Coexistence tests | V1 + Reality flags varied | Both engines simultaneously |

### 5.3 CI Matrix

```yaml
matrix:
  workflow:
    - flags: "v1"        # DEFAULT_FLAGS
    - flags: "reality"   # enableWorkflowReality: true
```

---

## 6. Implementation Plan for Flags

### Step 1: Add flag definitions (Phase 0 — NOW)

Add 7 new flags to `src/featureFlags/flags.ts`. All default `false`. No code changes elsewhere.

### Step 2: Add flag context wiring (Phase 0 — NOW)

If the current context provider supports overrides (check `FeatureFlagProvider.tsx`), add the new flags there. No behavioral impact.

### Step 3: Add dispatch points (Phase 1)

As each Reality module is created, add the dispatch `if/else` using `flags.enableWorkflowReality`. V1 path is the else branch (unchanged).

### Step 4: Remove flags (Phase 6)

After full cut-over, delete V1 flags and simplify dispatch to direct Reality calls.

---

## 7. Rollback Safety

| Scenario | Action | Safety |
|----------|--------|--------|
| Reality has bug | Toggle flag off → back to V1 | ✅ Instant, no data loss |
| Migration corrupts data | Schema v3 rollback → read v2 | ✅ V2 reader preserved |
| Reality too slow | Phase flags off → V1 only | ✅ No performance impact |
| User prefers V1 | Don't enable Reality flags | ✅ V1 unchanged |
| Test regression | CI runs both matrices | ✅ Both workflows tested |

---

## 8. Flag File Changes Summary

### Modified files:

| File | Change |
|------|--------|
| `src/featureFlags/flags.ts` | Add 7 new boolean fields to `FeatureFlags` interface |
| `src/featureFlags/flags.ts` | Add 7 new entries to `DEFAULT_FLAGS` |
| `src/featureFlags/useFeatureFlag.ts` | No change (generic hooks work with any interface) |
| `src/featureFlags/FeatureFlagContext.tsx` | No change (generic context) |
| `src/featureFlags/FeatureFlagProvider.tsx` | No change (passes through any flags) |
| `src/featureFlags/index.ts` | No change (re-exports auto-include new fields) |

### Total: **2 lines added** to `flags.ts` (interface + defaults).
